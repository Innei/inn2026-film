import { hits } from "./timing.js";
// 序幕 · 海的那边 — one line becomes the horizon, the sea is drawn around it and painted in from the glint;
// the title rests in the sky; at the end the sea goes back to lines and only the horizon stays, to become the desk edge.
import { OPENING } from "./stamp.js";
export const PROLOGUE = { images: { sea: "assets/sea-day.jpg", sanyaSea: "assets/photos/sanya-sea.jpg", wake: "assets/photos/sanya-4262.jpg" }, lines: { sea: "lines/sea.json" } };
const PHOTO_HORIZON = 0.606; // 2026-12-26, on the boat off 凤凰岛
export const HORIZON = 0.408; // in sea-day image coordinates
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const GLINT = [0.368, 0.5], TIP = [0.329, 0.124], WATER = [0.372, 0.79];
// The third stroke of the harp roll meets the last frame of the photograph.
const [, , wash] = hits("prologue", "sea-wash");
const [glint] = hits("prologue", "sea-glint");
const [title, second, third] = hits("prologue", "motif");
const SUBS = [
  [0.5, 6.7, "去年没想到，今年会在三亚写年终总结。"],
  [6.8, title, "更没想到，AI 写代码越快，我睡得越晚。"],
];
// glitter on the water: fixed points along the sun path, each with its own flicker
const SPARKS = (() => {
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 90 }, () => {
    const v = 0.43 + Math.pow(r(), 0.8) * 0.52, spread = 0.04 + (v - 0.43) * 0.55;
    return [GLINT[0] + (r() - 0.5) * spread * 2, v, 0.6 + r() * 1.6, r() * 6.3, 0.7 + r() * 1.8];
  });
})();

// where the horizon sits on screen at prologue time t (the next act picks the line up from here)
export function horizonAt(t, F, size) {
  const W = F.w, H = F.h, k = io(ramp(t, 6, 24)), [iw, ih] = size.sea, sc = Math.max(W / iw, H / ih) * (1 + 0.06 * k), h = ih * sc;
  const y = Math.min(0, Math.max(H - h, H / 2 - lerp(0.5, 0.46, k) * h));
  return y + HORIZON * h;
}
export function prologue(t, tm, F, size) {
  const W = F.w, H = F.h;
  const cover = (name, s, u, v) => {
    const [iw, ih] = size[name], sc = Math.max(W / iw, H / ih) * s, w = iw * sc, h = ih * sc;
    return [Math.min(0, Math.max(W - w, W / 2 - u * w)), Math.min(0, Math.max(H - h, H / 2 - v * h)), w, h];
  };
  const k = io(ramp(t, 6, 24));
  const r = cover("sea", 1 + 0.06 * k, lerp(0.5, 0.45, k), lerp(0.5, 0.46, k));
  const at = (p) => [r[0] + p[0] * r[2], r[1] + p[1] * r[3]];
  const plates = [], inks = [], segs = [], sparks = [];

  const hy0 = r[1] + HORIZON * r[3];
  // reality first: the photo from the boat, its horizon on the same line as the painting's
  plates.push({ kind: 3, rect: [0, 0, W, H], a: ramp(t, 3.6, 5.0) });
  const photoA = ramp(t, 0, 0.9) * (1 - ramp(t, 4.8, 7.0));
  if (photoA > 0) {
    const [pw, ph] = size.sanyaSea, sc = Math.max(W / pw, H / ph) * (1.02 + 0.03 * ramp(t, 0, 7)), w = pw * sc, h = ph * sc;
    const y = Math.min(0, Math.max(H - h, hy0 - PHOTO_HORIZON * h));
    plates.push({ name: "sanyaSea", rect: [W / 2 - w / 2, y, w, h], a: photoA, sat: 1 - 0.85 * ramp(t, 3.8, 5.8), exp: 1 + 0.08 * ramp(t, 4, 6) });
  }
  const P = ramp(t, wash, 13.5) * (1 - ramp(t, 19, 22));
  if (P > 0) plates.push({ name: "sea", rect: r, a: 1, p: P, f: GLINT });
  const lp = ramp(t, 4.6, 8.6) * (1 - ramp(t, 21, 23.6));
  const la = 1 - 0.9 * ramp(t, 11.5, 14) * (1 - ramp(t, 18.5, 19.5));
  inks.push({ name: "sea", rect: r, p: lp, f: [GLINT[0], HORIZON], alpha: la, lw: 1.05 });

  // the first line of the film: the horizon, drawn left to right, kept after everything else is gone
  const hy = r[1] + HORIZON * r[3];
  const draw = io(ramp(t, 1.8, 4.2));
  const ha = clamp(1 - 0.85 * ramp(t, 11, 13.5) + 0.85 * ramp(t, 18.5, 20)), onPaper = ramp(t, 4.0, 5.4);
  if (draw > 0) {
    segs.push({ a: [0, hy], b: [W * draw, hy], lw: 1.3, alpha: ha * (1 - onPaper), color: "#fffaf0" });
    segs.push({ a: [0, hy], b: [W * draw, hy], lw: 1.3, alpha: ha * onPaper });
  }

  // the fishing line, alive while the sea is painted
  const live = ramp(t, glint, 12) * (1 - ramp(t, 18, 19.5));
  const tip = at(TIP), end = at(WATER);
  end[0] += Math.sin(tm * 0.9) * H * 0.004; end[1] += Math.sin(tm * 0.6 + 1) * H * 0.002;
  segs.push({ a: tip, b: end, lw: 0.8, alpha: 0.55 * live, color: "#fffbef" });
  for (const [u, v, rad, ph, sp] of SPARKS) {
    const f = Math.pow(Math.max(0, Math.sin(tm * sp + ph)), 10);
    if (f > 0.02) { const q = at([u, v]); sparks.push([q[0], q[1], rad * (H / 800) * (0.6 + v), f * live * 0.9]); }
  }

  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.6) * (1 - ramp(t, b - 0.6, b));
  return { stamp: OPENING(t),
    bg: [0.02, 0.02, 0.02], plates, inks, segs, sparks, grain: 0.08,
    sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null,
    title: { a: fade(title, 21.2), y: (1 - ramp(t, title, third)) * H * 0.02, k: 0.5 * (ramp(t, title, second) + ramp(t, second, third)) },
  };
}
