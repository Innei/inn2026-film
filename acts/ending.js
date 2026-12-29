// A reader's copy of the post. The last piano attack pulls the camera back
// from the headline; the date at the foot of the page replaces the old date card.
import { POST } from "./post.js";

const ink = "#2b2520", red = "#9e462d";
const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
function ease(x, a, b) {
  const t = ramp(x, a, b);
  return t * t * (3 - 2 * t);
}
const tiles = Object.keys(POST.images);
const paper = (w, h) => ({ kind: 3, rect: [0, 0, w, h], a: 1 });

export function article(t, attack, end, { w: W, h: H }, size) {
  const plates = [paper(W, H)], texts = [], segs = [];
  const alpha = ease(t, 0, 0.38) * (1 - ease(t, end - 0.42, end));
  const u = ramp(t, attack, end - 1.22);
  // Smooth acceleration and braking with a long, nearly constant-speed middle.
  const k = u * u * (3 - 2 * u);
  const pull = ease(u, 0, 0.2) * (1 - ease(u, 0.76, 1));
  const width = W * (0.76 - 0.31 * pull), scale = width / POST.width;
  const x = (W - width) / 2 + W * 0.095 * pull;
  const top = H * (0.12 + k * 0.58) - k * POST.height * scale;
  const blur = 4 * u * (1 - u);
  // Each tile includes the neighbouring rows for the shutter blur. Clip at
  // the shared boundary so no fragment is drawn twice, even at fractional DPR.
  for (const [i, name] of tiles.entries()) {
    const row = i * POST.tile, y = top + row * scale;
    const h = Math.min(POST.tile, POST.height - row) * scale;
    if (y >= H || y + h <= 0) continue;
    const inset = i === 0 ? 0 : POST.bleed;
    plates.push({ kind: 5, name, a: alpha, rect: [x, y - inset * scale, width, size[name][1] * scale],
      clip: [x, y, width, h], f: [blur * 7 / size[name][1], 0] });
  }
  // Keep a still, legible table of contents while the actual paragraphs fly by.
  const focus = (0.46 * H - top) / scale;
  const opacity = alpha * ease(pull, 0.42, 1);
  if (opacity > 0) {
    const active = POST.sections.findLastIndex(([y]) => y <= focus);
    const step = H * 0.076, start = (H - (POST.sections.length - 1) * step) / 2;
    POST.sections.forEach(([, s], i) => {
      const on = i === active, y = start + step * i;
      texts.push({ s, x: x - W * 0.072, y, size: H * 0.039, font: "serif", align: "right",
        gap: H * 0.004, color: on ? red : ink, alpha: opacity * (on ? 1 : 0.4) });
      if (on) segs.push({ a: [x - W * 0.06, y], b: [x - W * 0.03, y], alpha: opacity, lw: H * 0.004, color: red });
    });
  }
  return { plates, texts, segs, grain: 0.065 };
}

// Hold on the signature after playback stops. Bring back the first horizon
// as a fine rule between the filmmaker and the collaborators.
export function credits(t, tm, { w: W, h: H }) {
  const reach = ease(t, 0, 0.72) * W * 0.21, line = H * 0.495;
  const texts = [];
  function label(s, y, size, gap, delay, font, color = ink) {
    const alpha = ease(t, delay, delay + 0.55);
    texts.push({ s, x: W / 2, y: H * (y + 0.02 * (1 - alpha)), size: H * size * (W < 600 && color === red ? 1.45 : 1), gap: H * gap,
      align: "center", font, color, alpha });
  }
  label("原文与制作", 0.2, 0.033, 0.013, 0, "serif", red);
  label("Innei", 0.342, 0.128, 0.007, 0.08, "chapter");
  label("AI 协作", 0.604, 0.033, 0.01, 0.29, "serif", red);
  label("GPT-6.3-Astra     ·     Claude Opus 5.5", 0.735, W < 600 ? 0.074 : 0.062, 0.002, 0.39, "serif");
  return { plates: [paper(W, H)], texts, grain: 0.065,
    segs: [{ a: [W / 2 - reach, line], b: [W / 2 + reach, line], alpha: 0.55, lw: Math.max(0.7, H * 0.0018) }] };
}
