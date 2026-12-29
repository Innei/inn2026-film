// A chapter starts with its intertitle. Shorter scenes within it remain seekable,
// but only a change of subject earns a pause in the music.
import { HITS } from "../music/hits.js";
import { AT, MARK } from "./timing.js";
import { STEP_Y } from "./step.js";

const titleBar = (MARK.Winter - MARK.Title) / 4;
export const CARDS = [
  { from: MARK.Winter - titleBar, to: MARK.Winter, number: "第一章", title: "寒冬未尽" },
  { from: MARK.Departure, to: MARK.Tokyo, number: "第二章", title: "他乡的日常" },
  { from: MARK.Pencil, to: MARK.Spring, number: "第三章", title: "梦里又见故人" },
  { from: MARK.Page, to: MARK.Written, number: "第四章", title: "字里行间的我" },
  { from: HITS["line-keys"][1], to: MARK.Finale, number: "终章", title: "明日未明" },
];
export const CHAPTERS = [
  [0, "序"], ...CARDS.map(({ from, title }) => [from, title]),
  [AT.idle, "被偷走的闲暇"], [AT.maker, "造物者"], [AT.memory, "记忆的残片"], [AT.laiwu, "来路"], [HITS.answer[1], "原文与片尾"],
].sort(([a], [b]) => a - b);

const ease = x => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

// Leave the desk as a tracing. The street on the next page is drawn in the same ink.
export function departure(t, tm, F, size) {
  const [iw, ih] = size.roomDawn, scale = Math.max(F.w / iw, F.h / ih) * 1.02;
  const w = iw * scale, h = ih * scale;
  return { ...paper(t, tm, F), inks: [{ name: "roomDawn", rect: [(F.w-w)/2, (F.h-h)/2, w, h],
    p: 1, alpha: 0.27 * (1 - ease(t / 0.42)), lw: 1 }] };
}

export function paper(t, tm, F) {
  return { plates: [{ kind: 3, rect: [0, 0, F.w, F.h], a: 1 }] };
}

// Keep the horizon or the line left by the previous scene. Only the lettering
// and a short vermilion stroke appear, with no simultaneous dialogue or location.
export function intertitle(t, F, scene) {
  const card = CARDS.find(c => c.from <= t && t < c.to);
  if (!card) return;
  const { w, h } = F, x = w / 2, u = (t - card.from) / (card.to - card.from);
  const enter = ease(u / 0.22), exit = ease((u - 0.79) / 0.21);
  const a = enter * (1 - exit), start = ease((u - 0.07) / 0.21);
  // At either end of the film the horizon is already on the page.
  const horizon = scene.segs.find(s => s.alpha > 0 && s.b[0] - s.a[0] >= w * 0.99);
  const call = card.from === MARK.Page;
  // The chopsticks sweep up across the lower right, especially close to
  // the last character when the lettering is enlarged for portrait playback.
  const pencil = card.from === MARK.Pencil;
  const y = horizon ? horizon.a[1] : call ? STEP_Y(h)
    : pencil ? h * (w < 700 ? 0.30 : 0.38) : h * 0.43;
  if (!horizon) {
    const half = w * 0.3 * (call ? 1 : a);
    scene.segs.push({ a: [x-half, y], b: [x+half, y], alpha: call ? 1 : a * 0.65, lw: call ? 1.3 : 1 });
  }
  const unit = h * (w < 700 ? 1.35 : 1);
  const span = unit * 0.09;
  scene.segs.push({ a: [x - span + 2 * span * exit, y], b: [x - span + 2 * span * enter, y],
    alpha: a, lw: Math.max(1.6, h * 0.004), color: "#ad402b" });
  scene.texts.push(
    { s: card.number, font: "serif", align: "center", x, y: y - unit * 0.081, size: unit * 0.038, gap: unit * 0.011, color: "#a03824", alpha: a },
    { s: card.title, font: "chapter", align: "center", x, y: y + unit * (0.134 + (1-start) * 0.018),
      size: unit * 0.091, gap: unit * 0.022, color: "#302721", alpha: start * (1-exit) },
  );
}
