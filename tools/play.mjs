// node tools/play.mjs — real playback: audio clock, frame pacing per section, scrub-back, portrait layout
import { chromium } from "playwright";
import { TIMING } from "../acts/timing.js";
const url = process.argv[2] || "http://127.0.0.1:41730/?noplay";
const b = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForSelector("body.ready", { timeout: 20000 });
  await p.mouse.click(720, 400);
  await p.waitForTimeout(3000);
  const s1 = await p.evaluate(() => ({ t: __cut.t, playing: __cut.playing, audio: __cut.audioOK, audioFilm: __cut.audioFilm }));
  console.log("after 3s play:", JSON.stringify(s1));
  for (const at of TIMING.map(act => act.from + 2)) {
    await p.evaluate((at) => { __cut.seek(at); __cut.play(); }, at);
    const r = await p.evaluate(() => new Promise((ok) => { const d = []; let l = performance.now(), n = 0;
      const f = (now) => { d.push(now - l); l = now; if (++n < 120) requestAnimationFrame(f); else ok(d); }; requestAnimationFrame(f); }));
    r.sort((a, b) => a - b);
    console.log("t=" + at, "frame ms median", r[60].toFixed(1), "p95", r[114].toFixed(1), "max", r[119].toFixed(1), "-> t", JSON.stringify(await p.evaluate(() => [__cut.t.toFixed(2), __cut.audioFilm && __cut.audioFilm.toFixed(2)])));
  }
  await p.evaluate(() => { __cut.seek(__cut.duration - 0.5); __cut.play(); }); await p.waitForTimeout(1200);
  console.log("end:", JSON.stringify(await p.evaluate(() => ({ t: __cut.t, playing: __cut.playing }))));
  await p.mouse.wheel(0, -800); await p.waitForTimeout(100);
  console.log("wheel back 800px ->", (await p.evaluate(() => __cut.t)).toFixed(2));
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  m.on("pageerror", (e) => errs.push("mobile: " + e.message));
  await m.goto(url); await m.waitForSelector("body.ready", { timeout: 20000 });
  for (const t of [8, 46]) { await m.evaluate((t) => __cut.seek(t), t); await m.waitForTimeout(150); await m.screenshot({ path: "/tmp/cc-m" + t + ".jpg", quality: 85 }); }
  console.log(errs.length ? "ERRORS:\n" + errs.join("\n") : "no page errors");
} finally { await b.close(); }
