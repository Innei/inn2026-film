import { hits } from "./timing.js";
// 五 · 来路 — the five lines shrink onto the second staff of his real score page (the piano, the busy one) and draw its notes
// in line, left to right, before the page itself develops under them: the music has been his all along.
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const INK = "#2b2520";
const coverOf = (W, H, size) => (name, s, u, v) => {
  const [iw, ih] = size[name], sc = Math.max(W / iw, H / ih) * s, w = iw * sc, h = ih * sc;
  return [Math.min(0, Math.max(W - w, W / 2 - u * w)), Math.min(0, Math.max(H - h, H / 2 - v * h)), w, h];
};
const subOf = (SUBS, t) => { const s = SUBS.find(([a, b]) => t >= a && t < b); return s ? { text: s[2], a: ramp(t, s[0], s[0] + 0.45) * (1 - ramp(t, s[1] - 0.45, s[1])) } : null; };
export const STAFF = (H, i) => H * (0.43 + i * 0.035); // the five lines, shared by 记忆的残片 → 来路 → 终幕

// the piano treble staff, second row of the live screenshot (resume.innei.in/lab/score, 3600×1890): lines at y 765…807
const MEL = { u0: 0.562, u1: 0.796, v0: 765 / 1890, v1: 807 / 1890 };
// its notes, traced without the staff lines (tools/notes.mjs, crop 880×112 at 2010,722)
const NOTES = { x: 2010 / 3600, y: 722 / 1890, w: 880 / 3600, h: 112 / 1890 };
const theme = hits("laiwu", "theme");
const bow = hits("laiwu", "reveal-bow")[3];
const SUBS = [
  [6.0, 11.9, "当时想给这个页面配一段 BGM，找一首自己喜欢的曲子放上去也就可以了。"],
  [12.1, 17.3, "后来又想，既然整个网站都是自己做的，音乐是不是也可以尝试一下？"],
  [17.5, 24.4, "于是花了一段时间去研究编曲、混音和母带，还把《来路》做成了可以边听边看的交互式五线谱。"],
];
export const LAIWU = { images: { score: "assets/photos/score-live.jpg" }, lines: { scoreRow2: "lines/score-row2.json" } };
export function laiwu(t, tm, F, size, len, horizonY) {
  const W = F.w, H = F.h, plates = [{ kind: 3, rect: [0, 0, W, H], a: 1 }], segs = [], inks = [];
  // close on the second staff while its notes are drawn (it spans most of the frame), then pull back to the whole page
  const [iw, ih] = size.score, push = io(ramp(t, 11, 23)), s0 = Math.min((W * 0.86) / iw, (H * 0.9) / ih), s1 = s0 * (1 + 0.28 * push);
  const w1 = iw * s1, h1 = ih * s1, fx = lerp(0.5, 0.66, push), fy = lerp(0.5, 0.42, push);
  const far = [W / 2 - fx * w1, H / 2 - fy * h1, w1, h1];
  const sz = (W * 0.84) / ((MEL.u1 - MEL.u0) * iw), U = (MEL.u0 + MEL.u1) / 2, V = (MEL.v0 + MEL.v1) / 2;
  const near = [W / 2 - U * iw * sz, STAFF(H, 2) - V * ih * sz, iw * sz, ih * sz];
  // On the last sentence, cut back inside the interactive page before the staff comes free.
  const z = t < bow ? io(ramp(t, 10.6, 15.2)) : 0.38 * (1 - io(ramp(t, bow, 23.4))), rect = near.map((v, i) => lerp(v, far[i], z)), w = rect[2], h = rect[3];
  // the notes are drawn first, in line, left to right; the page develops under them
  const notesP = theme.slice(1, 8).reduce((sum, at) => sum + io(ramp(t, at, at + 0.62)), 0) / 7, notesA = 1 - ramp(t, 9.6, 11.0);
  if (notesP > 0 && notesA > 0) inks.push({ name: "scoreRow2", rect: [rect[0] + NOTES.x * w, rect[1] + NOTES.y * h, NOTES.w * w, NOTES.h * h], p: notesP, f: [0, 0.5], alpha: notesA, lw: 1.5 });
  const page = ramp(t, theme[7] + 0.5, theme[8]) * (1 - ramp(t, 23.4, 25.0));
  if (page > 0) {
    plates.push({ kind: 1, rect: [rect[0] + 0.01 * H - 10, rect[1] + 0.02 * H - 10, w + 20, h + 20], a: page * 0.8 });
    plates.push({ name: "score", rect, a: page });
    if (t >= bow) {
      // Follow the last two measures of the reveal.
      const x = rect[0] + lerp(U, MEL.u1, ramp(t, theme[16], 24)) * w;
      segs.push({ a: [x, rect[1] + NOTES.y * h], b: [x, rect[1] + (NOTES.y + NOTES.h) * h],
        lw: H * 0.004, color: "#b8452e", alpha: 0.82 * (1 - ramp(t, 23, 23.5)) });
    }
  }
  const into = io(ramp(t, theme[0], theme[4])), back = io(ramp(t, 23.6, 26.4));
  const k = into * (1 - back);
  for (let i = 0; i < 5; i++) {
    const my = rect[1] + lerp(MEL.v0, MEL.v1, i / 4) * h, fy0 = STAFF(H, i);
    let y = lerp(fy0, my, k);
    const x0 = lerp(0, rect[0] + MEL.u0 * w, k), x1 = lerp(W, rect[0] + MEL.u1 * w, k);
    // at the end only the top line is left; it settles where the sunset horizon will be
    const keep = i === 0 ? 1 : 1 - ramp(t, 26.1, 27.1);
    if (i === 0) y = lerp(y, horizonY, io(ramp(t, 27.0, 29.6)));
    const a = (1 - ramp(t, 9.8, 10.8) * (1 - back)) * keep;
    segs.push({ a: [x0, y], b: [x1, y], lw: lerp(1.1, 0.8, k), alpha: a });
  }
  return { bg: [0.02, 0.02, 0.02], plates, segs, inks, grain: 0.08, sub: subOf(SUBS, t),
    cap: t > 7 && t < 23.6 ? { text: "2026.10　简历 Lab · 来路", a: ramp(t, 7, 7.6) * (1 - ramp(t, 23, 23.6)) } : null };
}
