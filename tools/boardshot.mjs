import { chromium } from "playwright";
const [url, out, ...ts] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto(url); const t0 = Date.now();
for (const t of ts) { const w = +t * 1000 - (Date.now() - t0); if (w > 0) await p.waitForTimeout(w); await p.screenshot({ path: out + "-" + t + ".png" }); }
await b.close();