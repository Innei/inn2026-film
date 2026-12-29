// favicon PNGs and the OG card, rendered with Chrome
import { MARK, DURATION } from "../acts/timing.js";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const root = new URL("..", import.meta.url).pathname;
const b = await chromium.launch({ channel: "chrome" });
const icon = async (svg, size, out) => {
  const p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await p.screenshot({ path: root + out, omitBackground: true }); await p.close();
};
if (!process.argv.includes("--og-only")) {
  await icon(readFileSync(root + "favicon.svg", "utf8"), 32, "favicon-32.png");
  await icon(readFileSync("/tmp/fav-sq.svg", "utf8"), 180, "apple-touch-icon.png");
  await icon(readFileSync(root + "favicon.svg", "utf8"), 512, "icon-512.png");
}
// OG: the title frame, the 2.39 frame filling the card width, words in the bars
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.goto((process.env.FILM_URL || "http://127.0.0.1:41730/") + "?t=" + (MARK.Title + 3) + "&noplay");
await p.waitForFunction(() => document.body.classList.contains("ready")); await p.waitForTimeout(1500);
await p.addStyleTag({ content: "#hint,#prog,#time,#cap,#sub{display:none!important}" });
await p.evaluate((duration) => {
  const d = document.createElement("div");
  d.innerHTML = '<span>INNEI · 2026 年终短片</span><span>' + duration + ' · 配乐《来路》</span>';
  Object.assign(d.style, { position: "fixed", left: "40px", right: "40px", bottom: "22px", display: "flex", justifyContent: "space-between", font: "15px/1 -apple-system, 'PingFang SC', sans-serif", letterSpacing: ".22em", color: "rgba(239,230,214,.7)", zIndex: 99 });
  document.body.appendChild(d);
}, Math.floor(DURATION / 60) + " 分 " + Math.floor(DURATION % 60) + " 秒");
await p.waitForTimeout(300);
await p.screenshot({ path: root + "og.jpg", type: "jpeg", quality: 88 });
await b.close();
