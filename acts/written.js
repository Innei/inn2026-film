import { hits } from "./timing.js";
// 字里行间的我 — the flat line of the call becomes the line he dictates on. The year's sections come out as he says
// them, out of order and loose; then they are put in order, the way AI tidies what he said. Then the page goes dark
// into the chat.
import { STEP_Y } from "./step.js";
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const INK = "#2b2520", SERIF = "serif";
const SUBS = [
  [0.4, 5.4, "现在还能分得清哪些是自己写的，哪些是 AI 辅助写的吗？"],
  [5.8, 11.0, "就比如这篇年终总结，很多内容都是我自己口述，再交给 AI 去整理的。"],
];
// the essay's own headings, in its order
const HEADS = ["寒冬未尽", "被偷走的闲暇", "字里行间的我", "虚构与真实", "他乡的日常", "造物的乐趣", "一个人的生意", "日常的褶皱", "梦里又见故人", "明日未明"];
// the order he says them in, and where each lands loose on the page
const SAID = [4, 0, 8, 5, 1, 9, 3, 6, 2, 7];
const LOOSE = (() => { let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); return HEADS.map(() => [0.14 + r() * 0.72, 0.16 + r() * 0.6, (r() - 0.5) * 0.08]); })();
const [first, second, third] = hits("written", "written-keys");
// Three short bursts of dictation, each started by a piano attack.
const TYPE = (k) => k < 3 ? first + k * 0.38 : k < 7 ? second + (k - 3) * 0.42 : third + (k - 7) * 0.38;
export function written(t, tm, F) {
  const W = F.w, H = F.h, segs = [], texts = [];
  const y0 = STEP_Y(H), lineA = 1 - ramp(t, 0.4, 1.4);
  segs.push({ a: [W * 0.2, y0], b: [W * 0.8, y0], lw: 1.3, alpha: lineA });
  const tidy = io(ramp(t, 6.2, 8.4)), dark = ramp(t, 10.4, 12.0);
  let keys = 0;
  SAID.forEach((h, k) => {
    const s = HEADS[h], t0 = TYPE(k), n = Math.floor(clamp((t - t0) / 0.36) * s.length);
    if (n <= 0) return;
    keys += n;
    const [u, v] = LOOSE[h], row = (h - 4.5) * H * 0.068;
    const x = lerp(W * u, W * 0.5, tidy), y = lerp(H * v, H * 0.5 + row, tidy);
    texts.push({ s: s.slice(0, n), x, y, size: H * lerp(0.03 + 0.012 * ((h * 7) % 3), 0.034, tidy), font: SERIF, align: "center", color: INK, alpha: (1 - dark) * lerp(0.75, 1, tidy) });
  });
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.45) * (1 - ramp(t, b - 0.45, b));
  return { bg: [0.02, 0.02, 0.02], plates: [{ kind: 3, rect: [0, 0, W, H], a: 1 - dark }], segs, texts, grain: 0.08, keys,
    sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null };
}
