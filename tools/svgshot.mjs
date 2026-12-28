import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const [src, out, w = 2400, h = 520] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.setContent(readFileSync(src, "utf8"));
await p.screenshot({ path: out });
await b.close();
