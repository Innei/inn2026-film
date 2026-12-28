// Safari's engine with an iPhone profile: does the film clock advance after starting, and does anything throw?
import { webkit, devices } from "playwright";
const [url = "http://127.0.0.1:41730/"] = process.argv.slice(2);
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices["iPhone 15 Pro landscape"] });
const p = await ctx.newPage(); const errs = [], logs = [];
p.on("pageerror", (e) => errs.push(String(e.stack || e.message).slice(0, 400)));
p.on("console", (m) => { if (["error", "warning"].includes(m.type())) logs.push(m.type() + ": " + m.text().slice(0, 200)); });
await p.goto(url); await p.waitForFunction(() => document.body.classList.contains("ready"), null, { timeout: 60000 });
await p.tap("#hint").catch(() => p.click("#hint"));
const samples = [];
for (let i = 0; i < 8; i++) { await p.waitForTimeout(1000); samples.push(await p.evaluate(() => ({ t: +__cut.t.toFixed(2), playing: __cut.playing, audio: __cut.audioFilm == null ? null : +__cut.audioFilm.toFixed(2), held: __cut.held().length }))); }
console.log(JSON.stringify({ samples, errs, logs: logs.slice(0, 12) }, null, 1));
await b.close();
