// Exercise the local date boundary at completion, including a tab left open
// across midnight. A paused seek to the last frame should still show credits.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const url = new URL(process.argv[2] || "http://127.0.0.1:41730/");
url.searchParams.set("noplay", "1");
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit;
  const browser = await engine.launch(mobile ? {} : { channel: "chrome" });
  try {
    const page = await browser.newPage({ timezoneId: "Asia/Singapore", hasTouch: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 700 } });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const date = local => page.clock.setFixedTime(new Date(local + "+08:00"));
    await date("2026-12-30T23:59:59");
    // Observe actual stereo buffers sent to Web Audio, including a user tap.
    await page.addInitScript(() => {
      window.reports = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.numberOfChannels === 2) {
          const left = this.buffer.getChannelData(0), right = this.buffer.getChannelData(1);
          let peak = 0, energy = 0, stereo = 0;
          for (let i = 0; i < left.length; i++) {
            peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
            energy += left[i] ** 2 + right[i] ** 2;
            stereo += Math.abs(left[i] - right[i]);
          }
          window.reports.push({ peak, energy, stereo });
        }
        return start.apply(this, args);
      };
    });
    await page.goto(url.href);
    await page.waitForFunction(() => window.__cut);
    const frame = page.locator("#frame"), replay = page.locator("#replay");
    const transcript = () => page.locator("#transcript").textContent();
    const finish = () => page.evaluate(() => { __cut.seek(__cut.duration - 0.22); __cut.play(); });
    await finish();
    await replay.waitFor({ state: "visible" });
    assert.match(await transcript(), /Claude Opus/);
    assert(!await page.evaluate(() => __cut.held().includes("bay")));
    await date(mobile ? "2027-01-15T23:59:59" : "2026-12-31T00:00:00");
    await page.evaluate(() => __cut.seek(__cut.duration));
    await page.waitForFunction(() => __cut.held().includes("bay"));
    assert.match(await transcript(), /Claude Opus/);
    await finish();
    await page.waitForFunction(() => __cut.t === __cut.duration && __cut.playing);
    assert(await replay.isHidden());
    await frame.click();
    assert(!await page.evaluate(() => __cut.playing));
    await frame.click();
    await page.waitForFunction(() => document.querySelector("#transcript").textContent.includes("新年快乐"));
    assert(await replay.isHidden());
    await replay.waitFor({ state: "visible" });
    assert.match(await transcript(), /新年快乐\s+2027/);
    const hasInk = () => page.evaluate(() => {
      const c = document.querySelector("#ink");
      return c.getContext("2d").getImageData(0, 0, c.width, c.height).data.some(v => v > 10);
    });
    assert(!await hasInk());
    const reports = await page.evaluate(() => window.reports);
    assert(reports.length >= 5 && reports.every(r => r.peak > 0 && r.peak < 0.25 && r.stereo > 0),
      "Missing or clipped stereo firework audio");
    assert(Math.max(...reports.map(r => r.energy)) > Math.min(...reports.map(r => r.energy)) * 1.5,
      "Small and large breaks sound equally powerful");
    if (mobile) await frame.tap(); else await frame.click();
    await page.waitForTimeout(1250);
    assert(await hasInk(), "Touch should light another firework");
    assert.equal(await page.evaluate(() => window.reports.length), reports.length + 1, "Missing interactive sound");
    await replay.click();
    await page.waitForFunction(() => __cut.playing && __cut.t < 5);
    await page.evaluate(() => __cut.seek(__cut.duration - 1));
    await date("2027-01-16T00:00:00");
    await finish();
    await replay.waitFor({ state: "visible" });
    assert.match(await transcript(), /Claude Opus/);
    assert.deepEqual(errors, []);
    console.log(engine.name(), "local dates, pause, greeting, tap, replay and expiry passed");
  } finally { await browser.close(); }
}
