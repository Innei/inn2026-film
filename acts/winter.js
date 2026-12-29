// 寒冬未尽 — marina → hand → code → product → the work badges in the drawer → 35 crossed out for 26.
import { frameShot } from "./shots.js";
import { hits } from "./timing.js";
import { horizonAt } from "./prologue.js";
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const INK = "#2b2520", RED = "#b8452e", SERIF = "serif";
export const WINTER = { images: { marina: "assets/photos/sanya-4256.jpg", drawer: "assets/drawer-badges.jpg" } };
const PHOTO_HORIZON = 0.64; // the waterline under the yachts
const [, , wake, hand, code, product, drawer, paper, doubt, age, room] = hits("winter", "winter-thread");
const [m35, mStrike, m26] = hits("winter", "winter-marks");
const SUBS = [
  [0.4, 4.3, "今年的年终总结怎么也绕不开 AI。"],
  [4.4, 10.3, "以前觉得即便 AI 能写代码，工程架构、产品设计这些还是有一定门槛的。"],
  [10.4, 14.95, "现在越来越多没有接触过编程的人也能做出自己的产品了。"],
  [drawer, paper - 0.1, "我原本掌握的这些技能，好像也就没有多少竞争力了。"],
  [paper, mStrike - 0.12, "以前我还挺乐观的，觉得程序员到了 35 岁才会有中年危机。"],
  [mStrike, age - 0.1, "没想到自己才工作了四年，"],
  [age, 33.35, "26 岁就已经开始考虑以后不做程序员还能做些什么了。"],
  [33.45, 37.9, "可能是程序员的最后一个寒冬了，再也没有下一次了。"],
];
export function winter(t, tm, F, size) {
  const W = F.w, H = F.h, hy = horizonAt(38, F, size), plates = [], inks = [], segs = [], texts = [], wins = [];
  // the prologue's paper and line give way to the photo; its waterline sits on the same line
  const photoA = ramp(t, 0.0, 1.4) * (1 - ramp(t, wake, wake + 0.4));
  plates.push({ kind: 3, rect: [0, 0, W, H], a: 1 });
  if (photoA > 0) {
    const [pw, ph] = size.marina, sc = Math.max(W / pw, H / ph) * (1.04 + 0.05 * ramp(t, 0, wake)), w = pw * sc, h = ph * sc;
    const x = W / 2 - w / 2 - W * 0.02 * ramp(t, 0, wake), y = Math.min(0, Math.max(H - h, hy - PHOTO_HORIZON * h));
    plates.push({ name: "marina", rect: [x, y, w, h], a: photoA });
  }
  // On successive piano notes, follow the hand to the monitor. The design fills
  // the screen, then the three options cut to three badges and an empty lanyard.
  const screen = [0, 0, W, H];
  if (t >= wake && t < hand) {
    const rect = frameShot(size.wake, screen, 1.06, 0.5, 0.42 + 0.26 * io(ramp(t, wake, hand)));
    plates.push({ name: "wake", rect, a: ramp(t, wake, wake + 0.35), sat: 1 - ramp(t, wake, hand) * 0.6 });
  }
  if (t >= hand && t < product + 0.4) {
    const rect = t < code ? frameShot(size.room, screen, 2.3 + 0.15 * io(ramp(t, hand, code)), 0.23, 0.61)
      : frameShot(size.room, screen, 2.45 + 0.4 * io(ramp(t, code, product)), 0.87, 0.31);
    plates.push({ name: "room", rect, a: 1 });
    if (t >= code && t < product) {
      const k = ramp(t, code, product);
      wins.push({ x: W * 0.45, y: H * 0.19, w: W * 0.29, h: H * 0.54,
        title: "AI　·　Settings layout", lines: Math.floor(k * 22),
        dot: k < 0.85 ? "#e8b26a" : "#9fd8a8", alpha: ramp(k, 0, 0.12) * (1 - ramp(k, 0.9, 1)) });
    }
  }
  if (t >= product && t < drawer) {
    const rect = frameShot(size["ryugi-artboard"], screen, 1.08 - 0.08 * io(ramp(t, product, drawer)), 0.5, 0.35);
    plates.push({ name: "ryugi-artboard", rect, a: 1, clip: [0, 0, W * io(ramp(t, product, product + 0.4)), H] });
  }
  if (t >= drawer && t < paper) {
    const k = io(ramp(t, drawer, paper));
    const rect = frameShot(size.drawer, screen, 1 + 0.56 * k, 0.58 + 0.07 * k, 0.56);
    plates.push({ name: "drawer", rect, a: 1, p: 1 - ramp(t, paper - 1.7, paper), f: [0.62, 0.58] });
  }
  // the line: gone under the photo, back on the paper, and the only thing left at the end
  const lineA = 1 - ramp(t, 0.2, 1.4) + ramp(t, 18.4, 19.6);
  segs.push({ a: [0, hy], b: [W, hy], lw: 1.3, alpha: clamp(lineA) });
  // The strike stays anchored to 35 as focus moves to the age he is now.
  const move = io(ramp(t, mStrike + 0.35, m26 + 1.45)), close = io(ramp(t, age, age + 1.1));
  const gone = 1 - ramp(t, room, room + 1.8), old = gone * (1 - 0.74 * close);
  const x35 = W / 2 - H * (0.18 * move + 0.18 * close), x26 = x35 + H * 0.36;
  const sz = H * 0.24, label = H * (W < 700 ? 0.052 : 0.035);
  const base = hy - H * 0.125;
  const number = { y: base, size: sz, align: "center", base: "alphabetic" };
  texts.push({ ...number, s: "35", x: x35, alpha: old, draw: ramp(t, m35, m35 + 1.8), color: INK });
  texts.push({ s: "岁　中年危机", x: x35, y: base + H * 0.062, size: label, font: SERIF, align: "center", color: INK, alpha: 0.72 * ramp(t, doubt, doubt + 0.48) * old });
  const strike = io(ramp(t, mStrike, mStrike + 0.45));
  if (strike > 0) segs.push({ a: [x35 - sz * 0.62, base - sz * 0.32], b: [x35 + sz * (1.24 * strike - 0.62), base - sz * (0.32 + 0.08 * strike)], lw: Math.max(1.5, H * 0.004), alpha: old, color: RED });
  texts.push({ ...number, s: "26", x: x26, size: sz * (0.93 + 0.24 * close), alpha: gone, draw: ramp(t, m26, m26 + 1.65), color: RED });
  texts.push({ s: "工作四年", x: x26, y: base + H * 0.062, size: label * 1.08, font: SERIF, align: "center", color: RED, alpha: ramp(t, m26 + 1.35, age - 0.4) * gone });
  if (t > room && t < 38) {
    const rect = frameShot(size.room, [0, 0, W, H], 1.65, 0.43, 0.31);
    inks.push({ name: "room", rect, p: ramp(t, room, 35.5), f: [0.43, 0.31], alpha: 0.52 * (1 - ramp(t, 35.5, 38)) });
  }
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.24) * (1 - ramp(t, b - 0.24, b));
  return { bg: [0.02, 0.02, 0.02], plates, inks, segs, texts, wins, grain: 0.08, sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null };
}
