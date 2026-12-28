// Prints the film's cue points: every change of subtitle, caption, title, card and the set of plates on screen.
import { compose, IMAGES, DURATION, ACTS } from "../film.js";
import { execSync } from "node:child_process";
const size = {};
for (const [k, p] of Object.entries(IMAGES)) {
  try { const [w, h] = execSync(`magick identify -format "%w %h" "${p}[0]"`, { cwd: new URL("..", import.meta.url).pathname }).toString().split(" ").map(Number); size[k] = [w, h]; } catch { size[k] = [1000, 1000]; }
}
const F = { w: 1440, h: 602 };
let prev = {};
const out = [];
for (let t = 0; t < DURATION; t += 0.1) {
  const s = compose(t, t, F, size);
  const cur = {
    act: ACTS.find((a) => t >= a.from && t < a.to)?.id,
    sub: s.sub && s.sub.a > 0.5 ? s.sub.text : "",
    cap: s.cap && s.cap.a > 0.5 ? s.cap.text : "",
    title: s.title && (s.title.a ?? 1) > 0.5 ? (s.title.text || JSON.stringify(s.title).slice(0, 40)) : "",
    card: s.card ? "card" : "",
    plates: [...new Set((s.plates || []).filter((p) => p.name && (p.a ?? 1) > 0.5).map((p) => p.name))].join(","),
    chat: s.chat ? "chat" : "", letter: s.letter ? "letter" : "",
  };
  for (const k of Object.keys(cur)) if (cur[k] !== prev[k]) out.push(`${t.toFixed(1).padStart(6)}  ${k.padEnd(6)} ${cur[k] || "—"}`);
  prev = cur;
}
console.log(out.join("\n"));
