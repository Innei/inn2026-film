// A painting used to suppress its own line drawing in the streamer. Check visible strokes
// away from the horizon, including after seeking far enough to evict the opening assets.
import { MARK } from "../acts/timing.js";
import { chromium } from "playwright";

const url = new URL(process.argv[2] || "http://127.0.0.1:41730/");
url.searchParams.set("noplay", "1");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
  await page.goto(url.href);
  await page.waitForFunction(() => window.__cut);
  for (const time of [MARK.Title - 3, MARK.Finale + 11, MARK.Title - 3]) {
    await page.evaluate(async (t) => {
      __cut.seek(t);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, time);
    await page.waitForFunction(() => {
      const canvas = document.querySelector("#ink");
      const { width, height } = canvas;
      const data = canvas.getContext("2d").getImageData(0, height / 2, width, height / 2).data;
      let pixels = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 32) pixels++;
      return pixels > width;
    }, null, { timeout: 5000, polling: 100 });
    console.log("Water drawn at", time);
  }
} finally {
  await browser.close();
}
