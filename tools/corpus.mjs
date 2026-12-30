// Both layouts matter. The letter moves from the paper to the subtitle track on phones.
import { compose, DURATION } from "../film.js";
import { SIZES } from "../assets.js";
import { ASK, REPLY, LETTER } from "../acts/dream.js";
import { CHAPTERS, PLAYER, HINT, PLACEHOLDER, TITLE, faceOf } from "../typography.js";

export function corpus() {
  const sets = {};
  function add(face, s) {
    const set = sets[face] ??= new Set();
    for (const c of s) set.add(c);
  }
  add("title", TITLE);
  add("chapter", "新年快乐");
  add("outline", "真实虚构");
  add("ui", Object.values(PLAYER).join("") + HINT + PLACEHOLDER + ASK + REPLY.map(r => r[1]).join("") + CHAPTERS.map(c => c[1]).join("") + "2026");
  add("mono", "0123456789: /'");
  add("serif", LETTER.map(l => l[1]).join(""));
  for (const w of [1440, 390]) {
    const F = { w, h: w / 2.39 };
    for (let t = 0; t < DURATION; t += 0.05) {
      const s = compose(t, t, F, SIZES);
      if (s.sub) add("serif", s.sub.text);
      if (s.cap) add("ui", s.cap.text);
      if (s.stamp) add("mono", s.stamp.text);
      for (const o of s.texts) add(faceOf(o), o.s);
      for (const o of s.wins) add("ui", o.title);
    }
  }
  return Object.fromEntries(Object.entries(sets).map(([k, chars]) => [k, [...chars].sort().join("")]));
}
