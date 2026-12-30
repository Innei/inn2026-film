// 寒冬未尽 — marina → hand → code → product → old badges → last ride down → back to work at home.
import { frameShot } from "./shots.js";
import { duskShot } from "./idle.js";
import { hits, MARK } from "./timing.js";
import { horizonAt } from "./prologue.js";
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
export const WINTER = { images: {
  marina: "assets/photos/sanya-4256.jpg", drawer: "assets/drawer-badges.jpg",
  commute: "assets/commute.jpg", elevator: "assets/elevator.jpg",
} };
const PHOTO_HORIZON = 0.64; // the waterline under the yachts
const [, , wake, hand, code, product, drawer, lobby, , lift, home] = hits("winter", "winter-thread");
const end = MARK.Idle - MARK.Winter;
const SUBS = [
  [0.35, 3.82, "以前我觉得，即便 AI 能写代码，"],
  [3.91, 9.16, "工程架构、产品设计这些，还是有一定门槛的。"],
  [9.25, drawer - 0.06, "现在越来越多没有接触过编程的人也能做出自己的产品了。"],
  [drawer, lobby - 0.45, "我会的这些，好像也没什么竞争力了。"],
  [lobby - 0.38, lift - 0.08, "我以为，35 岁才会有中年危机。"],
  [lift, home - 0.08, "可我 26 岁，才工作四年，就在想，"],
  [home, end, "不做程序员，我还能做什么？"],
];
export function winter(t, tm, F, size) {
  const W = F.w, H = F.h, hy = horizonAt(26, F, size), plates = [], segs = [], wins = [];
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
  // Follow the badge out of the office. The last shot keeps widening into Idle.
  if (t >= drawer && t < lobby) {
    const k = io(ramp(t, drawer, lobby));
    const rect = frameShot(size.drawer, screen, 1.05 + 0.4 * k, 0.49 + 0.08 * k, 0.52);
    plates.push({ name: "drawer", rect, a: 1 });
  } else if (t >= lobby && t < lift) {
    const k = ramp(t, lobby, lift);
    plates.push({ name: "commute", rect: frameShot(size.commute, screen, 1.02 + 0.09 * k, 0.5, 0.5), a: 1 });
  } else if (t >= lift && t < home) {
    const k = io(ramp(t, lift, home));
    plates.push({ name: "elevator", rect: frameShot(size.elevator, screen, 1.01 + 0.09 * k, 0.5, 0.5), a: 1 });
  } else if (t >= home) {
    plates.push(duskShot(F, size, (t - home) / (end - home)));
  }
  if (t < 1.4) segs.push({ a: [0, hy], b: [W, hy], lw: 1.3, alpha: 1 - ramp(t, 0.2, 1.4) });
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.24) * (1 - ramp(t, b - 0.24, b));
  return { bg: [0.02, 0.02, 0.02], plates, segs, wins, grain: 0.08, sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null };
}
