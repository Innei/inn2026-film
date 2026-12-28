// node tools/frames.mjs [url] — screenshots at key times into /tmp/cc-<t>.jpg
import { chromium } from "playwright";
const url = process.argv[2] || "http://127.0.0.1:41730/";
const times = (process.argv[3] || "0,3,8,11,14,16.5,19,21,22.5,24.5,26,28,33,36.5,38.5,41,46,49,51,54,56").split(",").map(Number);
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForSelector("body.ready", { timeout: 20000 });
  for (const t of times) {
    await p.evaluate((t) => window.__cut.seek(t), t); await p.waitForTimeout(140);
    await p.screenshot({ path: "/tmp/cc-" + t + ".jpg", quality: 88 });
  }
  console.log(errs.length ? "ERRORS:\n" + errs.join("\n") : "no page errors");
} finally { await b.close(); }
