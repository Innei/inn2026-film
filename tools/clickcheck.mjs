import { chromium } from "playwright";
const run = async (args, url) => {
  const b = await chromium.launch({ channel: "chrome", args });
  const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url, { waitUntil: "load" }); await p.waitForSelector("body.ready", { timeout: 20000 }); await p.waitForTimeout(1500);
  const onLoad = await p.evaluate(() => ({ t: +__cut.t.toFixed(2), playing: __cut.playing }));
  let clickErr = null;
  if (!onLoad.playing) { try { await p.click("#hint", { timeout: 3000 }); } catch (e) { clickErr = e.message.split("\n")[0]; } await p.waitForTimeout(1200); }
  const afterHint = await p.evaluate(() => ({ t: +__cut.t.toFixed(2), playing: __cut.playing, audio: __cut.audioOK }));
  await p.mouse.click(720, 400); await p.waitForTimeout(400);
  const afterFrameClick = await p.evaluate(() => ({ playing: __cut.playing }));
  await b.close();
  return { onLoad, clickErr, afterHint, afterFrameClick, errs };
};
console.log(JSON.stringify({
  gestureRequired: await run(["--autoplay-policy=document-user-activation-required"], "http://127.0.0.1:41730/"),
  autoplayAllowed: await run(["--autoplay-policy=no-user-gesture-required"], "http://127.0.0.1:41730/"),
}, null, 1));
