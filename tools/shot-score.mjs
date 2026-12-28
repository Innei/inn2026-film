import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 3 });
  await p.goto("https://resume.innei.in/lab/score/", { waitUntil: "networkidle", timeout: 30000 });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: process.argv[2] });
  console.log("ok", await p.title());
} finally { await b.close(); }
