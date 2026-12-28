import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage(); const logs = [];
p.on("console", (m) => logs.push(m.type() + ": " + m.text())); p.on("pageerror", (e) => logs.push("err: " + e.message));
await p.goto("http://127.0.0.1:41730/", { waitUntil: "load" }); await p.waitForSelector("body.ready", { timeout: 20000 });
const seq = [];
for (let i = 0; i < 8; i++) { await p.waitForTimeout(500); seq.push(await p.evaluate(() => [+__cut.t.toFixed(2), __cut.playing])); }
console.log(JSON.stringify({ seq, logs }));
await b.close();