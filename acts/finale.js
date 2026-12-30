// 终 · 明日未明 — the staff's last line becomes the sunset horizon. While he is still waiting for things to settle
// the sea is only drawn; it takes colour when he says where he is (三亚). The real sky from the plane window and the
// lights below it run the camera date on through the last week of the year; back in the room of act one, the futures
// he lists are laid over each other; one stroke wipes them — 谁知道呢 — and the date turns over. New year's morning,
// the window open, the camera out of the drawer. The horizon gives way to the original essay.
import { triptych } from "./shots.js";
import { ENDING } from "./stamp.js";
import { horizonAt } from "./prologue.js";
import { article } from "./ending.js";
import { hits } from "./timing.js";
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const coverOf = (W, H, size) => (name, s, u, v) => {
  const [iw, ih] = size[name], sc = Math.max(W / iw, H / ih) * s, w = iw * sc, h = ih * sc;
  return [Math.min(0, Math.max(W - w, W / 2 - u * w)), Math.min(0, Math.max(H - h, H / 2 - v * h)), w, h];
};
const subOf = (SUBS, t) => { const s = SUBS.find(([a, b]) => t >= a && t < b); return s ? { text: s[2], a: ramp(t, s[0], s[0] + 0.45) * (1 - ramp(t, s[1] - 0.45, s[1])) } : null; };
export const STAFF = (H, i) => H * (0.43 + i * 0.035); // the five lines, shared by 记忆的残片 → 来路 → 终幕

export const FINALE = {
  images: { sunset: "assets/sea-sunset.jpg", wing: "assets/photos/sanya-4194.jpg", clouds: "assets/photos/sanya-4196.jpg", landing: "assets/photos/sanya-4197.jpg",
    futureProduct: "assets/future-product.jpg", futureOther: "assets/future-other.jpg", futureSomeone: "assets/future-someone.jpg", morning: "assets/morning.jpg" },
  lines: { sunset: "lines/sunset.json" },
};
const SUN = [0.4825, 0.381], HORIZON = 0.408, CAMERA = [0.49, 0.66];
export const LEN = 68;
const SUBS = [
  [0.2, 4.2, "总想着等工作稳定了再去考虑这些事情。"],
  [4.4, 9.1, "可是回头想想，从毕业到现在的四年里，我好像从来没有真正稳定过。"],
  [9.3, 13.6, "如果未来只会越来越不确定，那我究竟还要等到什么时候呢？"],
  [15.4, 20.0, "写这篇年终总结的时候，我还在三亚。"],
  [20.4, 25.8, "明天就要回去了，回到那个熟悉的房间，打开电脑，继续和 AI 打交道。"],
  [31.4, 35.8, "也许明年这个时候，我已经不再是一名程序员了。"],
  [37.6, 40.4, "也许我还在做自己的产品，"],
  [40.45, 43.75, "也许已经去做了一份和现在毫不相关的工作。"],
  [43.8, 47.0, "或许也会遇到一个喜欢的人。"],
  [48.0, 50.6, "谁知道呢。"],
  [51.0, 55.2, "我依然对这个世界充满了好奇，也依然对未来感到恐惧。"],
  [55.6, 60.6, "如果这个世界真的是虚构的，那就在这个虚构的世界里，继续好好生活吧。"],
];
// the futures, each in on its own line, all held together until the stroke
const FUTURES = [["futureProduct", hits("finale", "product")[0], 0.84, 0.5], ["futureOther", hits("finale", "other-work")[0], 0.3, 0.5], ["futureSomeone", hits("finale", "someone")[0], 0.435, 0.5]];
const WIPE = [47.3, 48.0];
// the date runs on with the score, one day per note
const outline = hits("finale", "outline");
const DATE_TICKS = hits("finale", "date-ticks");
const [paint] = hits("finale", "sunset-harp"), morning = hits("finale", "morning"), answer = hits("finale", "answer");
export const sunsetHorizon = (F, size) => { const r = coverOf(F.w, F.h, size)("sunset", 1, 0.5, 0.5); return r[1] + HORIZON * r[3]; };

export function finale(t, tm, F, size) {
  if (t >= answer[1]) return article(t - answer[1], answer[2] - answer[1], LEN - answer[1], F, size);
  const W = F.w, H = F.h, cover = coverOf(W, H, size), plates = [], inks = [], segs = [], sparks = [];
  const line0 = horizonAt(26, F, size); // the film's first line, where it will end
  // paper under everything drawn
  plates.push({ kind: 3, rect: [0, 0, W, H], a: 1 });

  // 0–23: the sunset, drawn while he waits, coloured when he lands on 三亚
  const r = cover("sunset", 1 + 0.05 * io(ramp(t, 0, 28)), lerp(0.5, 0.48, ramp(t, 0, 28)), 0.5);
  const at = (p) => [r[0] + p[0] * r[2], r[1] + p[1] * r[3]];
  const hy = r[1] + HORIZON * r[3];
  const sea = 1 - ramp(t, 21, 23.25);
  segs.push({ a: [0, hy], b: [W, hy], lw: 1.3, alpha: sea * (1 - 0.9 * ramp(t, 15, 17)) });
  const P = ramp(t, paint, 19.5);
  if (P > 0 && sea > 0) plates.push({ name: "sunset", rect: r, a: sea, p: P, f: SUN });
  // Each piano touch adds a band of detail, from the horizon out to the sides.
  const drawn = outline.reduce((sum, at) => sum + io(ramp(t, at, at + 1.3)), 0) / outline.length;
  if (sea > 0) inks.push({ name: "sunset", rect: r, p: drawn, f: [SUN[0], HORIZON], alpha: (1 - 0.9 * ramp(t, 15.4, 18.0)) * sea, lw: 1.05 });
  const live = ramp(t, 17, 19) * (1 - ramp(t, 20.25, 21));
  let s = 17; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const v = 0.42 + Math.pow(rnd(), 0.8) * 0.5, u = SUN[0] + (rnd() - 0.5) * (0.05 + (v - 0.42) * 0.6) * 2, rad = 0.6 + rnd() * 1.6, ph = rnd() * 6.3, sp = 0.7 + rnd() * 1.8;
    const f = Math.pow(Math.max(0, Math.sin(tm * sp + ph)), 10);
    if (f > 0.02) { const q = at([u, v]); sparks.push([q[0], q[1], rad * (H / 800) * (0.6 + v), f * live * 0.85]); }
  }

  // Match the horizon to the wing, then look down through the clouds to the lights.
  if (t > 21 && t < 28.5) {
    const k = io(ramp(t, 21.75, 28.5)), [iw, ih] = size.wing, sc = Math.max(W / iw, H / ih) * (1.02 + 0.05 * k), w = iw * sc, h = ih * sc;
    plates.push({ name: "wing", rect: [W / 2 - w / 2, Math.min(0, Math.max(H - h, hy - 0.422 * h)), w, h], a: ramp(t, 21, 23.25) });
  }
  if (t > 27 && t < 34.4) {
    const rect = cover("clouds", 1.04, 0.5, lerp(0.28, 0.57, io(ramp(t, 27, 34.4))));
    plates.push({ name: "clouds", rect, a: ramp(t, 27, 28.5) });
  }
  const la = ramp(t, 33.0, 34.4) * (1 - ramp(t, 36.4, 37.6));
  if (la > 0) plates.push({ name: "landing", rect: cover("landing", 1.03 + 0.04 * ramp(t, 33, 37.6), 0.5, 0.5), a: la });

  // 36.4–47.3: the room of act one, and the futures laid over it, all at once by the end
  const room = cover("room", 1.02, 0.5, 0.5), wipeX = W * io(ramp(t, WIPE[0], WIPE[1]));
  const ra = ramp(t, 36.4, 37.6);
  if (ra > 0 && t < WIPE[1] + 0.1) {
    plates.push({ name: "room", rect: room, a: ra });
    triptych(plates, F, size, t, FUTURES, WIPE[1], [0, 0.23, 0.46, 1]);
    // the stroke: paper follows the pencil across
    if (wipeX > 0) plates.push({ kind: 3, rect: [0, 0, wipeX, H], a: 1 });
  }
  if (t >= WIPE[0]) {
    const done = ramp(t, WIPE[1], WIPE[1] + 0.2);
    segs.push({ a: [0, line0], b: [Math.max(wipeX, done * W), line0], lw: 1.6 - 0.3 * done, alpha: 1 - ramp(t, 50.2, 51.4) });
  }

  // 50.6–61: new year's morning, the window open, the camera out of the drawer; it develops from the camera
  const ma = ramp(t, morning[0], morning[1]) * (1 - ramp(t, answer[0], answer[1]));
  if (ma > 0) {
    const rect = t < morning[4] ? cover("morning", 1.82 - 0.11 * ramp(t, 50.6, 55.85), ...CAMERA)
      : cover("morning", 1.05 - 0.05 * io(ramp(t, 55.85, 61.8)), 0.5, 0.5);
    plates.push({ name: "morning", rect, a: ma, p: ramp(t, morning[0], morning[3]), f: CAMERA });
  }

  return { bg: [0.02, 0.02, 0.02], plates, inks, segs, sparks, grain: 0.08, sub: subOf(SUBS, t),
    stamp: ENDING(t, { on: 29.2, ticks: DATE_TICKS, off: 36.4, ny: 47.9, end: answer[1] - 1.6 }),
    cap: t > 14.6 && t < 26 ? { text: "2026.12　三亚", a: ramp(t, 14.6, 15.2) * (1 - ramp(t, 25.4, 26)) } : null };
}
