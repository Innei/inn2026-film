// Verify actual pixels without browser fonts. Isolate the transparent lettering from
// the moving grain underneath, compare both passes and check the layer isn't blank.
import { strict as assert } from "node:assert";
import { chromium, webkit } from "playwright";
import { CARDS } from "../acts/card.js";
import { AT } from "../film.js";
import { HITS, MARK } from "../acts/timing.js";

const url = new URL(process.argv[2] || "http://127.0.0.1:41730/");
url.searchParams.set("noplay", "1");
for (const [engine, width, height] of [[chromium, 1280, 720], [webkit, 390, 844]]) {
  const browser = await engine.launch(engine === chromium ? { channel: "chrome" } : {});
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: engine === webkit ? 2 : 1 });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    await page.route("**/*", route => {
      if (route.request().resourceType() !== "font") return route.continue();
      errors.push("Font requested: " + route.request().url());
      return route.abort();
    });
    await page.addInitScript(() => {
      for (const method of ["measureText", "fillText", "strokeText"]) {
        CanvasRenderingContext2D.prototype[method] = () => { throw new Error("Browser text API: " + method); };
      }
    });
    await page.goto(url.href);
    await page.waitForFunction(() => window.__cut);
    // The article is on the plate canvas. Mixing physical pixels and frame
    // coordinates in its edge fade erased the entire upper half at 2x.
    for (const at of [(HITS.answer[1] + HITS.answer[2]) / 2, AT.credits - 0.8]) {
      await page.evaluate(t => __cut.seek(t), at);
      await page.waitForFunction(() => {
        const gl = document.querySelector("#gl").getContext("webgl2");
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const data = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
        const ink = [0, 0];
        for (let i = 0; i < w * h; i++) if (data[i * 4] < 145) ink[Number(i >= w * h / 2)]++;
        return ink.every(n => n > w * h * 0.0005 && n < w * h * 0.2);
      }, null, { timeout: 5000 });
    }
    await page.addStyleTag({ content: "#frame,#prog{visibility:hidden}" });
    async function frame(t) {
      await page.evaluate(async t => {
        __cut.seek(t);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, t);
      return page.screenshot();
    }
    const hide = await page.addStyleTag({ content: "#type{visibility:hidden}" });
    const blank = await frame(AT.end);
    await hide.evaluate(el => el.remove());
    const times = [0, 2.1, 5.2, MARK.Title + 3, AT.winter + 9.6, AT.winter + 27, AT.dream + 63, AT.memory + 11, AT.memory2 + 21, AT.memory2 + 33.75, AT.memory2 + 42.8, AT.credits - 3, AT.end - 3, AT.end,
      ...CARDS.map(c => (c.from + c.to) / 2)];
    const reference = [];
    for (const t of times) {
      const first = await frame(t);
      assert(!blank.equals(first), "Empty lettering at " + t);
      reference.push(first);
    }
    await page.addStyleTag({ content: "*{font:0/0 monospace!important; color:transparent!important; text-shadow:none!important}" });
    for (const i of times.keys()) {
      const after = await frame(times[i]);
      assert(reference[i].equals(after), "Browser-dependent lettering at " + times[i]);
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), width, times.length, "frames identical with browser text disabled");
  } finally { await browser.close(); }
}
