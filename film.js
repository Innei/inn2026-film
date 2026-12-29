// The whole film: which act plays when, how each act's own clock maps onto the music, and the audio cues.
import { dream, PRINTS } from "./acts/dream.js";
import { prologue, PROLOGUE } from "./acts/prologue.js";
import { idle, IDLE } from "./acts/idle.js";
import { maker, MAKER } from "./acts/maker.js";
import { abroad, ABROAD } from "./acts/abroad.js";
import { memory, LETTER_ART } from "./acts/memory.js";
import { laiwu, LAIWU } from "./acts/laiwu.js";
import { credits } from "./acts/ending.js";
import { POST } from "./acts/post.js";
import { finale, FINALE, sunsetHorizon } from "./acts/finale.js";
import { AT, MARK, TIMING, DURATION, warp } from "./acts/timing.js";
export { AT, DURATION };
import { winter, WINTER } from "./acts/winter.js";
import { departure, paper, intertitle } from "./acts/card.js";
import { step } from "./acts/step.js";
import { written } from "./acts/written.js";

// The chat clock drives the typing and the drawing together.
const chatWarp = warp([[0, 0], [0.6, 0.6], [4, 3.6], [4.4, 3.9], [14.5, 9.0], [18, 10.7]]);
const RUN = {
  prologue, winter, idle, maker, departure, abroad, step, page: paper, written, memory2: memory, finale, credits,
  dream: (t, tm, F, size) => dream(t, tm, F, size, "story"),
  memory: (t, tm, F, size) => dream(chatWarp(t), tm, F, size, "chat"),
  laiwu: (t, tm, F, size, len) => laiwu(t, tm, F, size, len, sunsetHorizon(F, size)),
};
export const ACTS = TIMING.map(act => ({ ...act, run: RUN[act.id] }));
export const CUES = [
  // music/film.score, rendered with the resume's samples by music/render.mjs; it starts at 0:02 and is one continuous take
  { src: "assets/score-film.mp3", at: MARK.Sea, from: 0, dur: AT.credits - MARK.Sea },
];
export const IMAGES = Object.fromEntries([
  ...[...PRINTS, "215-31"].map((n) => [n, `assets/photos/${n}.jpg`]),
  ["classroom", "assets/classroom.jpg"], ["dinner", "assets/dinner.jpg"], ...Object.entries(PROLOGUE.images), ...Object.entries(IDLE.images), ...Object.entries(MAKER.images), ...Object.entries(ABROAD.images), ...Object.entries(LAIWU.images), ...Object.entries(FINALE.images), ...Object.entries(WINTER.images), ...Object.entries(LETTER_ART), ...Object.entries(POST.images),
]);
export const LINES = { gyudon: "lines/gyudon.json", classroom: "lines/classroom.json", dinner: "lines/dinner.json", ...PROLOGUE.lines, ...IDLE.lines, ...ABROAD.lines, ...FINALE.lines, ...LAIWU.lines };

export function compose(t, tm, F, size) {
  const out = { bg: [0.02, 0.02, 0.02], plates: [], inks: [], segs: [], wisps: [], sparks: [], polys: [], texts: [], wins: [], rects: [], chat: { a: 0, scale: 1 },
    sub: null, cap: null, letter: [0, 0, 0], grain: 0.08, title: null, stamp: null, keys: null };
  for (const act of ACTS) {
    if (t < act.from || (t >= act.to && act.to !== DURATION)) continue;
    const s = act.run(act.local(t), tm, F, size, act.length);
    if (s.bg) out.bg = s.bg;
    for (const k of ["plates", "inks", "segs", "wisps", "sparks", "polys", "texts", "wins", "rects"]) if (s[k]) out[k].push(...s[k]);
    if (s.keys != null) out.keys = s.keys;
    for (const k of ["sub", "cap", "title", "stamp"]) if (s[k] && s[k].a > 0) out[k] = s[k];
    if (s.chat && s.chat.a > 0) out.chat = s.chat;
    if (s.letter) out.letter = s.letter;
    if (s.grain != null) out.grain = s.grain;
  }
  intertitle(t, F, out);
  return out;
}
