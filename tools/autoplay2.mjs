import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage();
await p.goto("http://127.0.0.1:41730/?noplay", { waitUntil: "load" }); await p.waitForSelector("body.ready", { timeout: 20000 });
const r = await p.evaluate(async () => { const out = {}; out.unlock = await __cut.unlock(); const a = new Audio("assets/score-film.mp3"); try { await a.play(); out.raw = "ok"; a.pause(); } catch (e) { out.raw = e.name + ": " + e.message; } return out; });
console.log(JSON.stringify(r)); await b.close();