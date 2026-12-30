import { drawShell, horizon, shell } from "./fireworks.js";

// This coda has its own clock. The score, chapters and five-second signature
// always play to the same frame, even when midnight falls during the film.
export function newYearAt(date) {
  return date >= new Date(2026, 11, 31) && date < new Date(2027, 0, 16);
}

const length = 7.6;
const clamp = x => Math.min(1, Math.max(0, x));
function ease(t, a, b) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}

export class NewYear {
  elapsed = 0;
  shots = [
    shell("chrysanthemum", 0.5, 0.335, 0.315, 1.22, "#ffab45"),
    shell("peony", 0.235, 0.38, 0.212, 2.31, "#ff536b"),
    shell("cross", 0.77, 0.32, 0.228, 2.66, "#58caff"),
    shell("willow", 0.145, 0.285, 0.245, 3.55),
    shell("bouquet", 0.834, 0.425, 0.208, 4.37),
  ];
  get done() { return this.elapsed >= length; }
  advance(dt) {
    this.elapsed += dt;
    while (this.shots.length && this.elapsed > this.shots[0].at + 2.7) this.shots.shift();
  }
  launch(x, y) {
    const last = this.shots.at(-1);
    if (last && this.elapsed - last.start < 0.1) return;
    const choices = ["willow", "peony", "cross", "bouquet", "chrysanthemum"].filter(k => k !== last?.kind);
    const kind = choices[Math.floor(Math.random() * choices.length)];
    const radius = 0.16 + Math.random() * 0.13;
    if (this.shots.length >= 6) this.shots.shift();
    this.shots.push(shell(kind, x, Math.min(0.55, Math.max(radius * 0.78, y)), radius, this.elapsed));
  }
  // Turn the fine rule in the signature into the horizon.
  overlay(s, { w, h }) {
    const t = this.elapsed, k = ease(t, 0, 1.45);
    for (const label of s.texts) label.alpha *= 1 - ease(t, 0, 0.56);
    const y = h * (0.495 + (horizon - 0.495) * k), inset = w * 0.29 * (1 - k);
    s.segs = [{ a: [inset, y], b: [w - inset, y], lw: Math.max(0.7, h * 0.0018),
      color: k < 0.5 ? "#2b2520" : "#ffcf86", alpha: 0.55 * (1 - ease(t, 1, 1.65)) }];
    const night = ease(t, 0.35, 1.6);
    s.plates[0].a = 1 - night;
    s.bg = [0.012, 0.06, 0.14];
    s.plates.push({ name: "bay", rect: [0, 0, w, h], a: night });
    s.grain = 0.065 - night * 0.032;
    const reveal = ease(t, 3.4, 4.65);
    s.texts.push({ s: "新年快乐", font: "chapter", size: h * 0.134, x: w / 2, y: h * (0.352 + 0.024 * (1 - reveal)),
      align: "center", gap: h * (0.047 + 0.035 * (1 - reveal)), color: "#fff0ca", alpha: reveal });
    s.texts.push({ s: "2027", font: "mono", size: h * 0.044, x: w / 2, y: h * 0.512,
      align: "center", gap: h * 0.024, color: "#ffca83", alpha: ease(t, 4.45, 5.3) });
  }
  draw(ink, { w, h }) {
    const g = ink.g;
    g.save();
    g.setTransform(ink.dpr, 0, 0, ink.dpr, 0, 0);
    g.globalCompositeOperation = "lighter";
    g.lineCap = "round";
    for (const shot of this.shots) drawShell(g, w, h, shot, this.elapsed, ink.dpr);
    g.restore();
  }
}
