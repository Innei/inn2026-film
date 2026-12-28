// 寒冬未尽 — the real Sanya winter: a sunny marina full of people on holiday. Nothing in the picture changes when the
// words turn to being laid off; the cold is only in the words. Then paper: 35 written in pencil, struck through, 26 in red.
// The numbers go, one line is left, and it becomes the desk edge of act one.
import { HITS, SECTIONS } from "../music/hits.js";
import { horizonAt } from "./prologue.js";
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const INK = "#2b2520", RED = "#b8452e", SERIF = '"Songti SC", "STSong", serif';
export const WINTER = { images: { marina: "assets/photos/sanya-4256.jpg" } };
const PHOTO_HORIZON = 0.64; // the waterline under the yachts
const SUBS = [
  [0.4, 4.2, "这几天在三亚，冬天有很多人来这里度假。"],
  [4.5, 8.4, "看着身边的人，会觉得 AI 好像离他们的生活很遥远。"],
  [9.6, 14.2, "23 年我自己离职，去了一家创业公司。24 年第一次被裁员，25 年又被裁了，"],
  [14.5, 18.2, "到了 26 年年底，又面临着同样的问题。"],
  [19.0, 24.6, "以前我还挺乐观的，觉得程序员到了 35 岁才会有中年危机。"],
  [25.0, 30.6, "没想到自己才工作了四年，26 岁就已经开始考虑以后不做程序员还能做些什么了。"],
  [31.0, 36.6, "但这一次我真的觉得可能是程序员的最后一个寒冬了，再也没有下一次了。"],
];
// the pencil marks land on the score's winter-marks: write 35, strike it, write 26
const MARKS = (() => {
  const w = SECTIONS.find((s) => s.mark === "Winter"), h = HITS["winter-marks"];
  return w && h && h.length >= 3 ? h.slice(0, 3).map((x) => x - w.t) : [19.6, 25.6, 26.2];
})();
export function winter(t, tm, F, size) {
  const W = F.w, H = F.h, hy = horizonAt(38, F, size), plates = [], segs = [], texts = [];
  // the prologue's paper and line give way to the photo; its waterline sits on the same line
  const photoA = ramp(t, 0.0, 1.4) * (1 - ramp(t, 18.0, 19.4));
  plates.push({ kind: 3, rect: [0, 0, W, H], a: 1 - ramp(t, 0.0, 1.4) + ramp(t, 18.0, 19.4) });
  if (photoA > 0) {
    const [pw, ph] = size.marina, sc = Math.max(W / pw, H / ph) * (1.04 + 0.05 * ramp(t, 0, 19.4)), w = pw * sc, h = ph * sc;
    const x = W / 2 - w / 2 - W * 0.02 * ramp(t, 0, 19.4), y = Math.min(0, Math.max(H - h, hy - PHOTO_HORIZON * h));
    plates.push({ name: "marina", rect: [x, y, w, h], a: photoA });
  }
  // the line: gone under the photo, back on the paper, and the only thing left at the end
  const lineA = 1 - ramp(t, 0.2, 1.4) + ramp(t, 18.4, 19.6);
  segs.push({ a: [0, hy], b: [W, hy], lw: 1.3, alpha: clamp(lineA) });
  // 35, struck through, 26
  const x35 = W * 0.44, gone = 1 - ramp(t, 32.0, 34.0), sz = H * 0.2;
  const [m35, mStrike, m26] = MARKS;
  texts.push({ s: "35", x: x35, y: hy - H * 0.14, size: sz, font: SERIF, weight: 300, align: "center", base: "alphabetic", alpha: gone, draw: ramp(t, m35, m35 + 1.8), color: INK });
  texts.push({ s: "岁　中年危机", x: x35, y: hy - H * 0.085, size: H * 0.028, font: SERIF, align: "center", color: INK, alpha: 0.6 * ramp(t, m35 + 1.6, m35 + 2.4) * gone });
  const strike = io(ramp(t, mStrike, mStrike + 0.45));
  if (strike > 0) segs.push({ a: [x35 - sz * 0.62, hy - H * 0.2], b: [x35 - sz * 0.62 + sz * 1.24 * strike, hy - H * 0.215], lw: 2.4, alpha: gone, color: RED });
  const x26 = x35 + sz * 1.35;
  texts.push({ s: "26", x: x26, y: hy - H * 0.2, size: sz * 0.72, font: SERIF, weight: 300, align: "center", base: "alphabetic", alpha: gone, draw: ramp(t, m26, m26 + 1.8), color: RED });
  texts.push({ s: "工作四年", x: x26, y: hy - H * 0.14, size: H * 0.028, font: SERIF, align: "center", color: RED, alpha: 0.7 * ramp(t, m26 + 1.6, m26 + 2.4) * gone });
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.45) * (1 - ramp(t, b - 0.45, b));
  return { bg: [0.02, 0.02, 0.02], plates, segs, texts, grain: 0.08, scratch: t >= mStrike ? 1 : 0,
    sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null,
    cap: { text: "寒冬未尽", a: fade(19.6, 35.4) } };
}
