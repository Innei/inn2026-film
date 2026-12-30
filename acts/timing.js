// Section markers live on the rendered music clock. Each drawing keeps its own coordinates
// so a tempo change affects motion, captions and scrubbing together, including across ritardandos.
import { HITS, SECTIONS, AUDIO_SECONDS } from "../music/hits.js";
export { HITS };

export const MARK = Object.fromEntries(SECTIONS.map(({ mark, t }) => [mark, t]));
const musicEnd = MARK.Sea + AUDIO_SECONDS;
const hold = 5;
export const DURATION = musicEnd + hold;
export function warp(points) {
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (!Number.isFinite(x + y) || (i && (x <= points[i - 1][0] || y <= points[i - 1][1])))
      throw new Error("Invalid timing anchor: " + JSON.stringify(points));
  }
  return (t) => {
    if (t <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) if (t <= points[i][0]) {
      const [a, x] = points[i - 1], [b, y] = points[i];
      return x + ((t - a) / (b - a)) * (y - x);
    }
    return points.at(-1)[1];
  };
}

// [act, music entrance, animation length, additional (music time, animation time) anchors]
const seq = [
  ["prologue", 0, 26, [MARK.Title, 14]],
  ["winter", MARK.Winter, MARK.Idle - MARK.Winter],
  ["idle", MARK.Idle, 48, [MARK.Sleep, 24], [MARK.Dawn, 42]],
  ["maker", MARK.Cards, 36, [MARK.Market, 15], [MARK.Opc, 30]],
  ["departure", MARK.Departure, 1],
  ["abroad", MARK.Tokyo, 34, [MARK.Train, 9], [MARK.Fog, 12], [MARK.Kyoto, 16], [MARK.Kyoto + 15, 31]],
  ["dream", MARK.Meals, 86, [MARK.Pencil, 12], [MARK.Spring, 15], [MARK.Door, 28], [MARK.Dinner, 34], [MARK.After, 58]],
  ["step", MARK.Step, 12],
  ["page", MARK.Page, 1],
  ["written", MARK.Written, 12],
  ["memory", MARK.Hush, 18],
  ["memory2", MARK.Letter, 80, [MARK.World, 8], [MARK.Turn, 20], [MARK.Last, 60]],
  ["laiwu", MARK.Reveal, 30, [MARK.Line, 24]],
  ["finale", MARK.Finale, 68, [MARK.End, 60]],
  ["credits", musicEnd, hold],
];
export const TIMING = seq.map(([id, from, length, ...anchors], i) => {
  const to = seq[i + 1]?.[1] ?? DURATION;
  const points = [[from, 0], ...anchors, [to, length]];
  return { id, from, to, length, local: warp(points) };
});
export const AT = Object.fromEntries(TIMING.map(({ id, from }) => [id, from]));
AT.end = DURATION;

// Look up attacks in animation coordinates once, never in the render loop.
export function hits(id, part) {
  const { from, to, local } = TIMING.find(a => a.id === id);
  const notes = HITS[part].filter(t => t >= from && t < to).map(local);
  if (!notes.length) throw new Error("Missing " + part + " in " + id);
  return notes;
}
