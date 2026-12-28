import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required"] }); const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.addInitScript(() => { const o = AudioBufferSourceNode.prototype.start; window.__starts = []; AudioBufferSourceNode.prototype.start = function (...a) { window.__starts.push([this.buffer?.duration, window.__cut?.t]); return o.apply(this, a); }; });
await p.goto("http://127.0.0.1:41730/?noplay"); await p.waitForFunction(() => document.body.classList.contains("ready"));
await p.evaluate(() => { __cut.seek(62.4); __cut.play(); }); await p.waitForTimeout(2200);
console.log(JSON.stringify({ starts: await p.evaluate(() => window.__starts.filter(([d]) => d > 0.2)), errs }));
await b.close();