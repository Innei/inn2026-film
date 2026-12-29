import { hits } from "./timing.js";
// 迈出一步 — after the two pairs of chopsticks: a voice call. The line between two people starts nervous and jagged
// and settles into an even breath; it ends as a flat line, which the next act writes on.
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const INK = "#2b2520";
const SUBS = [
  [0.2, 5.8, "以前的我连打电话都很害怕，更不用说在社交软件上和一个陌生人开语音了。"],
  [6.0, 11.4, "现在想想，能主动去认识一个人，对我来说已经是很大的改变了。"],
];
const beats = hits("step", "step-keys");
export const STEP_Y = (H) => H * 0.5;
export function step(t, tm, F) {
  const W = F.w, H = F.h, y0 = STEP_Y(H), polys = [], segs = [];
  const grow = io(ramp(t, 0, beats[1])), calm = io(ramp(t, beats[1], beats[7])), flat = io(ramp(t, beats[8], beats.at(-1)));
  const pulse = Math.max(...beats.map(at => t < at ? 0 : Math.exp(-7 * (t - at))));
  const half = W * 0.3 * grow, n = 220, pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = W / 2 - half + 2 * half * u, edge = Math.sin(Math.PI * u);
    // nervous: fast, uneven spikes; calm: one slow breath
    const nerv = (Math.sin(u * 91 + t * 13) * 0.6 + Math.sin(u * 37 - t * 21) * 0.4) * Math.abs(Math.sin(u * 7 + t * 3));
    const breath = Math.sin(u * 12 - t * 2.2) * 0.55;
    const amp = H * (0.07 + pulse * 0.07) * edge * (1 - flat);
    pts.push([x, y0 + amp * ((1 - calm) * nerv + calm * breath)]);
  }
  if (grow > 0) polys.push({ pts, lw: 1.4, alpha: 1, color: INK });
  // the two ends: two people
  for (const s of [-1, 1]) segs.push({ a: [W / 2 + s * half, y0 - H * 0.012], b: [W / 2 + s * half, y0 + H * 0.012], lw: 1.4, alpha: grow * (1 - flat) });
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.45) * (1 - ramp(t, b - 0.45, b));
  return { bg: [0.02, 0.02, 0.02], plates: [{ kind: 3, rect: [0, 0, W, H], a: 1 }], polys, segs, grain: 0.08,
    sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null };
}
