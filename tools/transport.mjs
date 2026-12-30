// Real input against the built player, with individual requests held/rejected.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
const url = new URL(process.argv[2] || "http://127.0.0.1:41740/");
url.searchParams.set("noplay", "1");
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit;
  const browser = await engine.launch(mobile ? {} : { channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1100, height: 700 }, hasTouch: mobile, isMobile: mobile });
    // Ordinary ending. The date-gated coda has separate playback checks.
    await p.clock.setFixedTime(new Date("2027-02-01T12:00:00Z"));
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    const bar = p.locator("#prog"), frame = p.locator("#frame");
    let fail = true;
    await p.route("**/lines/classroom.json*", route => fail ? route.abort() : route.continue());
    // Also test a stalled MP3 independently of the visual downloads.
    let release;
    const music = new Promise(resolve => release = resolve);
    if (!mobile) await p.route("**/score-film.mp3*", async route => {
      await music;
      await route.continue();
    });
    await p.goto(url.href, { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => window.__cut);
    const drag = async (from, to) => {
      await p.mouse.move(from, 694);
      await p.mouse.down();
      await p.mouse.move(to, 668, { steps: 6 }); // release outside the bar
      await p.mouse.up();
    };
    const duration = await p.evaluate(() => __cut.duration);
    const atPixel = x => duration * x / p.viewportSize().width;
    const time = () => p.evaluate(() => __cut.t);
    const advancing = async () => {
      const before = await time();
      await p.waitForFunction(t => __cut.playing && __cut.t > t + 0.3 &&
        __cut.audioFilm !== null && Math.abs(__cut.audioFilm - __cut.t) < 0.2, before);
    };
    if (mobile) await frame.tap(); else await frame.click();
    await p.waitForFunction(() => __cut.playing);
    await drag(240, 480);
    await p.waitForFunction(() => document.querySelector("#status").textContent.includes("缓冲"));
    const at = await time();
    assert(Math.abs(at - atPixel(480)) < 0.2);
    await p.waitForSelector("#notice:enabled");
    assert.equal(await time(), at);
    fail = false;
    await p.click("#notice");
    if (!mobile) {
      await p.waitForFunction(() => document.querySelector("#status").textContent.includes("配乐缓冲"));
      assert.equal(await time(), at);
      release();
    }
    await advancing();
    await frame.click();
    await drag(480, 550);
    const paused = await time();
    await p.waitForTimeout(500);
    assert.equal(await time(), paused);
    assert.equal(await p.evaluate(() => __cut.playing), false);
    await frame.click();
    if (mobile) await bar.tap({ position: { x: 755, y: 7 } });
    else await drag(550, 755);
    await advancing();
    assert(Math.abs(await time() - atPixel(755)) < 2);
    if (mobile) {
      await p.keyboard.press("ArrowRight");
      assert(await time() > atPixel(755) + 2);
    } else {
      await p.mouse.wheel(0, 400);
      await p.waitForFunction(t => __cut.t > t, atPixel(755) + 4);
    }
    await advancing();
    await p.evaluate(() => { __cut.seek(__cut.duration - 0.4); __cut.play(); });
    await p.waitForSelector("#replay:visible");
    assert.equal(await p.evaluate(() => __cut.playing), false);
    assert.match(await p.locator("#transcript").textContent(), /Claude Opus 5\.5/);
    if (mobile) await p.tap("#replay"); else await p.click("#replay");
    await advancing();
    assert(await time() < 5);
    assert(await p.locator("#replay").isHidden());
    assert.deepEqual(errors, []);
    console.log(engine.name(), "drag, retry, paused seek, jump and replay passed");
  } finally { await browser.close(); }
}
