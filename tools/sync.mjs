// Check what the viewer actually sees on either side of a score attack. Run after rendering and updating hits.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { POST } from "../acts/post.js";
import { compose, CUES, AT, DURATION } from "../film.js";
import { CARDS } from "../acts/card.js";
import { SIZES } from "../assets.js";
import { HITS, MARK } from "../acts/timing.js";

const cue = CUES[0];
const spans = JSON.parse(readFileSync(new URL("../music/film.sections.json", import.meta.url)));
const path = new URL("../" + cue.src, import.meta.url).pathname;
const duration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]));
assert(Math.abs(duration - cue.from - cue.dur) < 0.03, "Cue truncates or outlasts the soundtrack");
assert(Math.abs(cue.dur + cue.at - AT.credits) < 0.001, "Credits should start as the score ends");
for (const span of spans) {
  const entrance = MARK[span.mark];
  assert(Math.abs(entrance - cue.at + cue.from - span.start) <= 0.001, span.mark + " has drifted from the render");
}

const scene = t => compose(t, t, { w: 1440, h: 1440 / 2.39 }, SIZES);
let checked = 0;
function changes(times, state) {
  for (const t of times) {
    assert.notDeepEqual(state(scene(t - 1/30)), state(scene(t + 1/30)), "Missed picture cue at " + t);
    checked++;
  }
}
// The card needs a readable hold of its own. Keep the moving pencil clear
// of the wordmark even where it runs diagonally across the title's right edge.
for (const { from, to, title } of CARDS) {
  for (const w of [390, 1440]) {
    const F = { w, h: w / 2.39 };
    let hold = 0;
    for (let t = from; t < to; t += 1/30) {
      const s = compose(t, t, F, SIZES);
      assert(!s.sub && !s.cap && !s.stamp && !s.title, "Competing text during " + title);
      const line = s.texts.find(o => o.s === title);
      if (!line || line.alpha < 0.2) continue;
      if (line.alpha > 0.95) hold += 1/30;
      const half = (title.length * line.size + (title.length - 1) * line.gap) / 2;
      for (const pen of s.segs.filter(g => g.alpha > 0.2)) {
        const [[x0, y0], [x1, y1]] = [pen.a, pen.b].sort((a,b) => a[0]-b[0]);
        const left = Math.max(x0, line.x - half), right = Math.min(x1, line.x + half);
        if (left > right) continue;
        const at = x => y0 + (x - x0) / (x1 - x0 || 1) * (y1 - y0);
        const dy = [at(left) - line.y, at(right) - line.y];
        const margin = line.size / 2 + pen.lw / 2;
        assert(Math.min(...dy) > margin || Math.max(...dy) < -margin, "Stroke crosses " + title + " at " + t);
      }
    }
    assert(hold > 1.35, "Too little reading time for " + title);
  }
}
changes(["departure-harp", "pencil-keys", "page-keys"].map(k => HITS[k][0]),
  s => s.texts.some(o => o.alpha > 0));

// The two adjacent close-ups use the same painting. Check which half is in focus.
changes(HITS["winter-thread"].slice(2, 8), s => s.plates.filter(p => p.name).map(p =>
  [p.name, (720 - p.rect[0]) / p.rect[2] > 0.5]));
// Stay in the same room as the chapter changes, without a jump in framing.
const [lift, home] = HITS["winter-thread"].slice(-3);
changes([lift, home], s => s.plates.at(-1).name);
const before = scene(AT.idle - 1/60).plates.at(-1), after = scene(AT.idle + 1/60).plates.at(-1);
assert.equal(before.name, after.name);
assert(before.rect[2] > after.rect[2] && before.rect.every((v, i) => Math.abs(v - after.rect[i]) < 20),
  "Camera jumps on the way out from the keyboard");
checked++;
changes([...HITS["agents-keys"], ...HITS["agents-pizz"]], s => s.wins.at(-1)?.title);
changes(HITS["deal-pizz"], s => s.plates.filter(p => p.name && p.a > 0).map(p => p.name));
changes(HITS["date-ticks"], s => s.stamp?.text);
// Read the turns from the rendered scene, including the transition to the
// signature. At each crossing the two pages should meet on a piano attack.
const letterOnsets = [MARK.World, ...HITS["letter-tune"], ...HITS["last-keys"]];
let previousEdge, turns = 0;
for (let t = MARK.Letter; t < MARK.Reveal; t += 1/60) {
  const { plates } = scene(t);
  const fold = plates.find(p => p.kind === 4);
  if (!fold) { previousEdge = undefined; continue; }
  if (previousEdge != null) assert(fold.p < previousEdge, "Page turned backwards at " + t);
  if (previousEdge > 0.5 && fold.p <= 0.5) {
    assert(letterOnsets.some(note => Math.abs(note-t) < 1/30), "Off-beat page at " + t);
    const [a,b] = plates.filter(p => p.kind === 3).map(p => p.clip);
    assert(a[0] === 0 && a[2] === b[0] && Math.abs(b[0]+b[2]-1440) < 0.01, "Page gap at " + t);
    checked++; turns++;
  }
  previousEdge = fold.p;
}
assert(turns > 0, "No letter turns rendered");
changes(HITS["letter-harp"].slice(-5), s => s.segs.length);
changes(["product", "other-work", "someone"].map(k => HITS[k][0]), s => s.plates.filter(p => p.clip).length);
changes(HITS["after-keys"].filter((t, i, a) => !i || t - a[i - 1] > 1).slice(1, 4),
  s => s.letter.filter(a => a > 0).length);
for (const t of HITS["card-pizz"]) {
  const height = at => Math.max(...scene(at).plates.filter(p => p.border).map(p => p.rect[3]));
  assert(height(t) > height(t - 0.35) && height(t) >= height(t + 0.25), "Card did not settle at " + t);
  checked++;
}
// The low piano accent belongs to the loss, while the chart is still visible.
const [peak, loss, flat, revenue] = HITS["market-hits"];
const visible = (t, text) => scene(t).texts.some(o => o.s === text && o.alpha > 0.5);
assert(visible(peak + 0.25, "买在了山顶") && !visible(peak + 0.25, "-50%"));
assert(!visible(loss - 1/30, "-50%") && visible(loss + 1/30, "-50%"), "Loss misses the bass attack");
assert(visible(loss + 0.5, "买在了山顶") && visible(loss + 0.5, "-50%"), "Hold the loss before the OPC transition");
assert(!visible(flat, "-50%") && !visible(revenue - 0.1, "MRR $100") && visible(revenue + 0.25, "MRR $100"));
checked += 3;
// Follow the actual viewport through the scan, including both zooms.
const seen = new Set();
for (let t = HITS.answer[1] + 1/60; t < AT.credits; t += 1/60) {
  const s = scene(t), pages = s.plates.filter(p => p.name in POST.images);
  assert(pages.length, "Missing page at " + t);
  for (const [i, p] of pages.entries()) {
    seen.add(p.name);
    if (i) {
      const prev = pages[i - 1].clip;
      assert(Math.abs(prev[1] + prev[3] - p.clip[1]) < 0.01, "Page seam at " + t);
    }
    for (const label of s.texts) assert(label.x < p.clip[0], "Index overlaps text at " + t);
  }
}
assert.deepEqual([...seen], Object.keys(POST.images), "Skipped or reordered article tiles");
const visibleCredits = t => scene(t).texts.filter(o => o.alpha > 0.95).map(o => o.s).join(" ");
const credits = visibleCredits(DURATION);
for (const name of ["Innei", "GPT-6.3-Astra", "Claude Opus 5.5"]) assert(credits.includes(name), "Missing credit for " + name);
assert.equal(visibleCredits(DURATION - 3), credits, "Hold the credits through playback end");

console.log(spans.length, "sections aligned,", checked, "picture cues checked, MP3", duration, "seconds");
