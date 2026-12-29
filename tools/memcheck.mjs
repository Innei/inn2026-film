import { AT, DURATION } from "../acts/timing.js";
import { chromium } from "playwright";
const [url = "http://127.0.0.1:41730/?noplay", mobile] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required", "--enable-precise-memory-info"] });
const ctx = mobile ? await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }) : await b.newContext({ viewport: { width: 1440, height: 810 } });
const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => document.body.classList.contains("ready"), null, { timeout: 60000 });
let peak = 0, peakAt = 0, maxHeld = 0, heap = 0;
const sample = async () => { const [mb, n, t, h] = await p.evaluate(() => [__cut.gpuMB(), __cut.held().length, __cut.t, performance.memory?.usedJSHeapSize || 0]); if (mb > peak) { peak = mb; peakAt = t; } maxHeld = Math.max(maxHeld, n); heap = Math.max(heap, h); };
// play stretches across the film at 4x by seeking forward in steps, letting the streamer catch up at each
for (let t = 0; t < DURATION; t += 2) { await p.evaluate((x) => __cut.seek(x), t); await p.waitForTimeout(120); await sample(); }
// random jumps
for (const x of [AT.finale, 20, AT.step, AT.abroad, AT.laiwu, AT.idle, DURATION - 1]) { await p.evaluate((v) => __cut.seek(v), x); await p.waitForTimeout(900); await sample(); }
const blanks = await p.evaluate(async (at) => { __cut.seek(at); await new Promise((r) => setTimeout(r, 1500)); return __cut.held().length; }, AT.abroad + 6);
console.log(JSON.stringify({ peakTextureMB: Math.round(peak), peakAt, maxHeld, jsHeapMB: Math.round(heap / 1048576), heldAfterJump: blanks, errs }));
await b.close();
