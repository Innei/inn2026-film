// The whole film: which act plays when, how each act's own clock maps onto the music, and the audio cues.
import { dream, PRINTS } from "./acts/dream.js";
import { prologue, PROLOGUE } from "./acts/prologue.js";
import { idle, IDLE } from "./acts/idle.js";
import { maker, MAKER } from "./acts/maker.js";
import { abroad, ABROAD } from "./acts/abroad.js";
import { memory } from "./acts/memory.js";
import { laiwu, LAIWU } from "./acts/laiwu.js";
import { finale, FINALE, sunsetHorizon } from "./acts/finale.js";
import { card } from "./acts/card.js";
import { winter, WINTER } from "./acts/winter.js";
import { step } from "./acts/step.js";
import { written } from "./acts/written.js";

// piecewise-linear map from film time to an act's own time
const warp = (pts) => (t) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) {
    const [a, x] = pts[i - 1], [b, y] = pts[i];
    return x + ((t - a) / (b - a)) * (y - x);
  }
  return pts[pts.length - 1][1];
};
// the acts in order, with their lengths; every act runs on its own clock from 0
const SEQ = [["prologue", 38], ["winter", 38], ["idle", 48], ["maker", 36], ["abroad", 34], ["dream", 86], ["step", 12], ["written", 12],
  ["memory", 18], ["memory2", 80], ["laiwu", 30], ["finale", 68]];
export const AT = {};
{ let t = 0; for (const [id, len] of SEQ) { AT[id] = t; t += len; } AT.end = t; }
// the dream: the nine prints land on the nine plucks of the score, the gyudon print when the plucks stop; the letter to her on the piano's touches
// (written against the old 150–236 placement, shifted to wherever the dream now starts)
const shift = (pts, from, to) => pts.map(([a, b]) => [a - from + to, b]);
const storyWarp = warp(shift([[150, 9.9], [151.5, 10.75], [151.875, 11.45], [153, 12.05], [153.375, 12.6], [153.75, 13.1], [154.5, 13.55], [154.875, 13.95], [155.25, 14.3], [156, 14.75], [158.2, 18.4], [160.6, 22.4], [163.5, 26.4], [168, 31.4], [178, 35.6],
  [184, 39.6], [188, 43.6], [200, 47.4], [206, 50.8], [207.5, 51.0], [212, 52.8], [216, 53.7], [224, 54.6], [236, 56]], 150, AT.dream));
const chatWarp = warp(shift([[236, 0], [238, 0.6], [241.5, 3.6], [242, 3.9], [251, 9.0], [254, 10.7]], 236, AT.memory));
const RUN = {
  prologue, winter, idle, maker, abroad, step, written, memory2: memory, finale,
  dream: (t, tm, F, size) => dream(storyWarp(t + AT.dream), tm, F, size, "story"),
  memory: (t, tm, F, size) => dream(chatWarp(t + AT.memory), tm, F, size, "chat"),
  laiwu: (t, tm, F, size, len) => laiwu(t, tm, F, size, len, sunsetHorizon(F, size)),
};
export const ACTS = SEQ.map(([id, len]) => ({ id, from: AT[id], to: AT[id] + len, run: RUN[id] }));
export const DURATION = AT.end;
export const CUES = [
  // music/film.score, rendered with the resume's samples by music/render.mjs; it starts at 0:02 and is one continuous take
  { src: "assets/score-film.mp3", at: 2, from: 0, dur: AT.end - 2 },
];
export const IMAGES = Object.fromEntries([
  ...[...PRINTS, "215-31"].map((n) => [n, `assets/photos/${n}.jpg`]),
  ["classroom", "assets/classroom.jpg"], ["dinner", "assets/dinner.jpg"], ...Object.entries(PROLOGUE.images), ...Object.entries(IDLE.images), ...Object.entries(MAKER.images), ...Object.entries(ABROAD.images), ...Object.entries(LAIWU.images), ...Object.entries(FINALE.images), ...Object.entries(WINTER.images),
]);
export const LINES = { gyudon: "lines/gyudon.json", classroom: "lines/classroom.json", dinner: "lines/dinner.json", ...PROLOGUE.lines, ...IDLE.lines, ...ABROAD.lines, ...FINALE.lines };

export function compose(t, tm, F, size) {
  const out = { bg: [0.02, 0.02, 0.02], plates: [], inks: [], segs: [], wisps: [], sparks: [], polys: [], texts: [], wins: [], chat: { a: 0, scale: 1 },
    sub: null, cap: null, letter: [0, 0, 0], grain: 0.08, card: null, title: null, stamp: null, keys: null, scratch: null };
  for (const act of ACTS) {
    if (t < act.from || t >= act.to) continue;
    const s = act.run(t - act.from, tm, F, size, act.to - act.from);
    if (s.bg) out.bg = s.bg;
    for (const k of ["plates", "inks", "segs", "wisps", "sparks", "polys", "texts", "wins"]) if (s[k]) out[k].push(...s[k]);
    if (s.keys != null) out.keys = s.keys;
    if (s.scratch != null) out.scratch = s.scratch;
    for (const k of ["sub", "cap", "card", "title", "stamp"]) if (s[k] && s[k].a > 0) out[k] = s[k];
    if (s.chat && s.chat.a > 0) out.chat = s.chat;
    if (s.letter) out.letter = s.letter;
    if (s.grain != null) out.grain = s.grain;
  }
  return out;
}
