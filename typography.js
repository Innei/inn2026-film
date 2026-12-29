// Shared by the player and the offline glyph collector.
import { ASK, REPLY, LETTER } from "./acts/dream.js";
export { CHAPTERS } from "./acts/card.js";

export const PLAYER = { image: "画面缓冲中", audio: "配乐缓冲中", imageRetry: "画面加载失败 · 重试", audioRetry: "配乐加载失败 · 重试", replay: "重播" };
export const noticeY = F => -Math.min(F.top / 2, 64);
export const replayY = F => F.h + Math.min(F.top / 2, 76);
export const TITLE = "在真实与虚构之间", HINT = "点击开始　·　建议戴耳机", PLACEHOLDER = "有问题，尽管问";
export const faceOf = o => o.draw != null ? "pencil" : o.weight >= 600 && o.font === "serif" ? "bold" : o.font || "ui";

const clamp = x => Math.min(1, Math.max(0, x));
export const subtitleY = F => F.h + Math.min(F.top * 0.44, 80);

function title(g, { a, k, y }, W, H) {
  const size = H * 0.12, cy = H * 0.26 + y;
  for (const [i, c] of [...TITLE].entries()) {
    const x = W / 2 + (i - 3.5) * size * 1.25;
    const style = { size, align: "center", color: "#fffaf0" };
    const real = "真实".includes(c), sketch = "虚构".includes(c);
    if (real || sketch) {
      g.line(c, x, cy, { ...style, face: "outline", draw: clamp(k * 1.6), alpha: a });
      if (sketch) g.line(c, x + size * 0.021, cy - size * 0.014, { ...style, face: "outline", draw: clamp(k * 1.6 - 0.25), alpha: a * 0.6 });
    }
    if (!sketch) g.line(c, x, cy, { ...style, face: "title", alpha: a * (real ? clamp((k - 0.5) * 2.4) : clamp((k - 0.35) * 3)) });
  }
  const year = { size: Math.max(7, H * 0.025), align: "center", gap: H * 0.013 };
  g.line("2026", W / 2, cy + H * 0.113 + 1, { ...year, color: "#1a425e", alpha: a * 0.75 });
  g.line("2026", W / 2, cy + H * 0.113, { ...year, color: "#fffaf0", alpha: a });
}

function chat(g, ink, { time: t, scale, a }, tm, W, H) {
  const sent = t >= 3.9, n = Math.floor(clamp((t - 0.6) / 3) * ASK.length);
  const typed = sent ? "" : ASK.slice(0, n);
  const unit = H * (W < 700 ? 0.059 : 0.041) * scale;
  const width = unit * 29.5, left = (W - width) / 2;
  const top = H / 2 - 7.65 * unit, bottom = top + 12.45 * unit;
  const bubble = g.measure(ASK, "ui", unit) + 2 * unit, opacity = a * clamp((t - 3.9) / 0.25);
  ink.pill(left + width - bubble, top, bubble, 2.1 * unit, "#2b2a28", opacity);
  g.line(ASK, left + width - unit, top + 1.05 * unit, { size: unit, align: "right", alpha: opacity });
  const reply = REPLY.map(([start, s, aside], i) => {
    const part = s.slice(0, Math.max(0, Math.floor((t - start) * 30)));
    g.line(part, left, top + (3.62 + i * 1.82) * unit, { size: unit * (aside ? 0.9 : 1), color: aside ? "#a39b91" : "#d7d2c9", alpha: a });
    return part;
  });
  ink.pill(left, bottom, width, 2.9 * unit, "#121211", a, "#2f2e2c");
  const x = left + 1.15 * unit, y = bottom + 1.45 * unit;
  g.line(typed || PLACEHOLDER, x, y, { size: unit, color: typed ? "#ece8e1" : "#77726b", alpha: a });
  if (!sent && ((t >= 0.6 && t <= 3.6) || Math.sin(tm * 6.5) > 0)) {
    ink.rect(x + g.measure(typed, "ui", unit) + 1, y - unit * 0.5, 1.5, unit, { color: "#e9e6e0", alpha: a });
  }
  return { keys: sent ? 0 : n, text: sent ? [ASK, ...reply].join("\n") : typed };
}

// Balance long lines around a clause break. Keep punctuation and Latin words together.
function wrap(g, text, size, width) {
  const measure = s => g.measure(s, "serif", size, size * 0.07);
  const lines = [];
  while (measure(text) > width) {
    const target = measure(text) / Math.ceil(measure(text) / width);
    let best = Infinity, cut = 1;
    for (let i = 1; i < text.length; i++) {
      const w = measure(text.slice(0, i));
      if (w > width) break;
      if (/[，。！、？：”）》]/.test(text[i]) || /[“（《]/.test(text[i-1]) || /[a-z0-9]{2}/i.test(text.slice(i-1, i+1))) continue;
      const clause = /[，。？！]/.test(text[i-1]) || text.startsWith("以后", i);
      const score = Math.abs(w - target) + (clause ? 0 : size * 5);
      if (score < best) { best = score; cut = i; }
    }
    lines.push(text.slice(0, cut).trimEnd());
    text = text.slice(cut).trimStart();
  }
  return [...lines, text];
}

export function drawType(g, ink, s, F, tm, controls) {
  const { w: W, h: H, top: bar } = F, clip = [0, 0, W, H];
  g.begin(F);
  for (const [i, o] of s.wins.entries()) {
    const h = Math.min(24, Math.max(9, o.h * 0.15));
    const x = o.x + h * 1.75, y = o.y + h * 0.52;
    let right = Math.min(W, o.x + o.w - h * 1.15);
    for (const next of s.wins.slice(i + 1)) {
      if (next.y < y && next.y + next.h > y && next.x + next.w > x) right = Math.min(right, next.x);
    }
    if (right > x) g.line(o.title, x, y, { size: h * 0.5, alpha: o.alpha * 0.92, clip: [0, 0, right, H] });
  }
  for (const o of s.texts) g.line(o.s, o.x, o.y, { clip, ...o, face: faceOf(o) });
  if (s.title) title(g, s.title, W, H);
  if (s.stamp) {
    const style = { face: "mono", size: H * 0.05, align: "right", gap: H * 0.003, alpha: s.stamp.a };
    const x = W * 0.958, y = H * 0.91;
    for (const dx of [-1, 1]) g.line(s.stamp.text, x + dx, y, { ...style, color: "#ff751b", alpha: s.stamp.a * 0.42 });
    g.line(s.stamp.text, x, y, { ...style, color: "#ffa34e" });
  }
  s.letter.forEach((alpha, i) => {
    const size = H * (W < 700 ? 0.077 : 0.046);
    if (alpha) g.line(LETTER[i][1], W / 2, H / 2 + (i-1) * size * (W < 700 ? 1.6 : 2), {
      face: "serif", color: "#2d2621", size, align: "center", gap: size * 0.09, alpha });
  });
  const conversation = s.chat.a > 0 ? chat(g, ink, s.chat, tm, W, H) : null;
  if (s.cap) g.line(s.cap.text, Math.max(18, W * 0.03), -Math.min(bar / 2, 80), {
    size: 11, gap: 3.74, alpha: s.cap.a * 0.55, maxWidth: W * 0.9 });
  const subY = subtitleY(F);
  if (controls.hint) g.line(HINT, W / 2, subY, { size: 12, gap: 3.36, align: "center", alpha: 0.65 });
  if (s.sub) {
    const size = Math.min(25, Math.max(14, H * 0.04));
    const width = W * 0.93, preferred = s.sub.lines;
    const lines = preferred?.length === 2 && preferred.every(l => g.measure(l, "serif", size, size * 0.07) <= width)
      ? preferred : wrap(g, s.sub.text, size, width);
    const y = lines.length > 1 && bar < size * 3.8 ? H - size * 2.1 : subY;
    lines.forEach((line, i) => {
      const cy = y + (i - (lines.length - 1) / 2) * size * 1.5;
      const style = { face: "serif", size, align: "center", gap: size * 0.07, alpha: s.sub.a };
      if (y < H) {
        for (const dx of [-1, 1]) for (const dy of [-1, 1])
          g.line(line, W / 2 + dx, cy + dy, { ...style, color: "#000000" });
      }
      g.line(line, W / 2, cy, style);
    });
  }
  if (controls.notice) g.line(controls.notice, W / 2 + (controls.retry ? 0 : 10), noticeY(F),
    { size: 13, gap: 2, align: "center", alpha: 0.94 });
  if (controls.replay) g.line(PLAYER.replay, W / 2 + 12, replayY(F), { size: 14, gap: 3, align: "center" });
  if (controls.time && (!s.sub || bar > 60)) {
    const y = H + bar - 16, x = W + F.left - 14;
    g.line(controls.time, x, y, { face: "mono", align: "right", size: 11, gap: 0.85, alpha: 0.55 });
    g.line(controls.name, x - g.measure(controls.time, "mono", 11, 0.85) - 11, y, { size: 11, align: "right", gap: 1, alpha: 0.55 });
  }
  if (controls.hover) g.line(controls.hover.name, controls.hover.x - F.left, H + bar - 34, { size: 12, align: "center", gap: 1.4 });
  g.flush();
  return conversation;
}
