// Distances are fractions of the picture height. Randomness belongs to a
// launch, never to a frame: trails retrace the actual path even after a pause.
const TAU = 2 * Math.PI;
const gold = "#ffad4a", ivory = "#fff0b6", ice = "#68ccff", rose = "#ff5466", mint = "#56ffd1";
const range = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = x => Math.max(0, Math.min(1, x));
export const horizon = 0.75;

// Linear drag relative to the breeze, and gravity. At large t, horizontal
// speed tends to the wind speed and vertical speed to terminal velocity.
function position(star, t) {
  const d = (1 - Math.exp(-star.drag * t)) / star.drag;
  return [star.x + star.vx * d + star.wind * (t - d), star.y + star.vy * d + star.fall * (t - d)];
}

export function shell(kind, x, y, radius, start, color) {
  const willow = kind === "willow", peony = kind === "peony";
  const cross = kind === "cross", bouquet = kind === "bouquet";
  const tint = color || (willow ? gold : pick([gold, rose, ice, mint]));
  const wind = range(0.006, 0.023);
  const flight = range(0.47, 0.64) + (horizon - y) * 0.63;
  const distance = clamp((0.32 - radius) * 5 + range(-0.12, 0.24));
  const shot = { kind, x, y, radius, start, flight, at: start + flight, tint, distance,
    delay: 0.095 + 0.28 * distance, lean: range(-0.105, 0.105), stars: [], breaks: [] };
  function star(angle, reach, life, trail, hue, parent, speed = 2.6) {
    const drag = speed * range(0.92, 1.08);
    const v = reach * drag;
    const s = { x: parent?.x ?? 0, y: parent?.y ?? 0, born: parent?.time ?? 0,
      vx: v * Math.cos(angle) + (parent?.vx ?? 0), vy: v * Math.sin(angle) + (parent?.vy ?? -0.035),
      wind, drag, fall: range(0.21, 0.29) / drag, life, trail, hue, phase: range(0, TAU),
      weight: range(0.75, 1.3), flash: range(12, 29) };
    shot.stars.push(s);
    return s;
  }
  const offset = range(0, TAU);
  // Evenly cover a sphere, then project it. The outer edge is denser than
  // the centre. The inner pistil burns on a different clock.
  if (!cross && !bouquet) {
    const count = willow ? 108 : peony ? 174 : 136;
    for (let i = 0; i < count; i++) {
      const angle = offset + i * 2.39996 + range(-0.03, 0.03);
      const r = radius * Math.sqrt(1 - (i / count) ** 2) * range(0.95, 1.05);
      if (willow) {
        const s = star(angle, r, range(1.8, 2.68), range(0.53, 0.88), gold, null, 2.35);
        s.vy = s.vy * 0.78 - 0.15;
        s.fall *= 1.7;
      } else {
        const s = star(angle, r, range(1.12, 1.52), peony ? 0 : range(0.24, 0.42), tint);
        if (!peony) s.tip = tint === gold ? ivory : tint;
      }
    }
    if (!willow) for (let i = 0; i < 52; i++) {
      star(offset + i * 2.4, radius * range(0.24, 0.45), range(0.7, 1.05), peony ? 0 : 0.14, tint === gold ? ice : gold);
    }
  } else {
    // A crossette splits each parent into four. In a bouquet each drifting
    // centre opens into a small independent globe (千輪).
    const n = cross ? 14 : 10;
    for (let i = 0; i < n; i++) {
      const delay = cross ? range(0.38, 0.52) : range(0.48, 0.78);
      const angle = offset + i * 2.4;
      const comet = star(angle, radius * range(0.52, 1.05), delay, cross ? 0.31 : 0.16, cross ? tint : gold);
      const [px, py] = position(comet, delay);
      const k = Math.exp(-delay * comet.drag);
      const origin = { x: px, y: py, time: delay, vx: comet.vx * k, vy: comet.vy * k + (1 - k) * comet.fall };
      shot.breaks.push(origin);
      const hue = cross ? ivory : pick([rose, gold, ice, mint, ivory]);
      const count = cross ? 4 : 32;
      const phase = range(0, TAU);
      for (let j = 0; j < count; j++) {
        const reach = radius * (cross ? 0.29 : 0.29 * Math.sqrt(1 - (j / count) ** 2));
        star(phase + j * (cross ? TAU / 4 : 2.4), reach, cross ? range(0.93, 1.18) : range(0.61, 0.96), cross ? 0.46 : 0.045, hue, origin, cross ? 3.5 : 4.7);
      }
    }
  }
  return shot;
}

// Reuse soft sprites for every ember. No per-particle gradients or canvas
// readbacks on the hot path, including on high-density phone displays.
const halos = new Map();
function glow(g, x, y, radius, color, alpha, height = radius) {
  if (alpha < 0.01) return;
  if (!halos.has(color)) {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const ctx = c.getContext("2d"), gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [r, a] of [[0,"ff"],[0.13,"a0"],[0.38,"46"],[0.7,"13"],[1,"00"]]) gradient.addColorStop(r, color + a);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
    halos.set(color, c);
  }
  g.globalAlpha = clamp(alpha);
  g.drawImage(halos.get(color), x - radius, y - height, 2 * radius, 2 * height);
}

function rocket(g, shot, x, y, h, t) {
  const sea = horizon * h;
  for (let i = 0; i < 65; i++) {
    const age = i * 0.007, u = 1 + (t - age) / shot.flight;
    if (u < 0 || u > 1) continue;
    const px = x + h * (shot.lean * (1 - u) + 0.003 * Math.sin(u * 16) + age * 0.015 * Math.sin(i * 4));
    const py = y + (sea - y) * (1 - u) * (1 - 0.82 * u) + h * age * age * 0.08;
    const a = (1 - i / 65) ** 2;
    glow(g, px, py, h * 0.009, gold, a * 0.45);
    g.globalAlpha = a * (0.7 + 0.3 * Math.sin(i * 7));
    g.fillStyle = ivory;
    g.fillRect(px, py, Math.max(0.85, h * 0.002), Math.max(1, h * 0.004));
    if (!i) {
      glow(g, px, py, h * 0.044, gold, 0.85);
      glow(g, px, py, h * 0.012, ivory, 1);
    }
  }
}

function starLight(g, s, t, x, y, h, willow, pixel) {
  const age = t - s.born;
  if (age < 0 || age > s.life) return;
  const fade = clamp((1 - age / s.life) * 3);
  const [u, v] = position(s, age);
  const px = x + h * u, py = y + h * v;
  if (py > horizon * h) return;
  const flicker = Math.sin(s.phase + age * s.flash);
  const light = fade * (willow && age > 0.65 ? 0.58 + 0.42 * flicker : 0.86 + 0.14 * flicker);
  const hue = s.tip && age < 0.38 + 0.035 * Math.sin(s.phase) ? gold : s.tip || s.hue;
  // Keep a one-device-pixel core on phones. Let the halo keep shrinking
  // with the sky so the separate globes in 千輪 do not merge into white.
  const scale = h * (s.trail ? 0.0033 : 0.0056) * s.weight;
  const size = Math.max(pixel, scale);
  if (s.trail) {
    const segments = willow ? 9 : 4;
    let ax = px, ay = py;
    for (let j = 1; j <= segments; j++) {
      const k = j / segments, back = Math.max(0, age - k * s.trail);
      const [tx, ty] = position(s, back);
      const bx = x + h * tx, by = y + h * ty;
      g.strokeStyle = willow || s.tip ? gold : hue;
      g.lineWidth = size * (0.98 - k * 0.65);
      g.globalAlpha = clamp(fade * (1 - k * 0.92) * (0.78 + flicker * 0.15));
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      if (willow || s.tip) {
        const jitter = h * k * 0.007;
        g.fillStyle = ivory;
        g.globalAlpha = fade * (0.5 + 0.5 * Math.sin(s.phase + j * 21 + t * 13));
        g.fillRect(bx + jitter * Math.sin(j + s.phase), by + jitter * Math.cos(j * 2), size * 0.68, size * 0.72);
      }
      ax = bx; ay = by;
      if (back === 0) break;
    }
  }
  const smallBloom = s.born > 0 && s.trail < 0.1;
  const bloom = smallBloom ? 0.2 + 0.38 * clamp(age * 5) : 0.83;
  glow(g, px, py, scale * (smallBloom ? 4 : 5.6), hue, light * bloom);
  g.globalAlpha = clamp(light);
  g.fillStyle = s.trail ? ivory : hue;
  g.fillRect(px - size / 2, py - size / 2, size, size);
  // Break the mirror image into wavelets. Their spacing grows with distance
  // from the horizon. Keep the boat's silhouette clear.
  const depth = (0.5 + 0.5 * Math.sin(s.phase * 3)) ** 1.45;
  const ripple = Math.sin(65 * depth - 4 * t + s.phase);
  const rx = x + h * (u * (0.21 + depth * 0.54) + ripple * depth * 0.047);
  const ry = h * (horizon + depth * 0.247);
  if (rx > h * 1.78 && rx < h * 1.97 && depth < 0.38) return;
  g.fillStyle = hue;
  g.globalAlpha = clamp(light * (0.39 + 0.27 * ripple) * (1 - depth * 0.54));
  g.fillRect(rx, ry, h * (0.009 + 0.04 * depth), Math.max(0.8, h * 0.003));
}

export function drawShell(g, w, h, shot, time, dpr) {
  const t = time - shot.at;
  if (time < shot.start || t >= 2.7) return;
  const x = w * shot.x, y = h * shot.y, r = h * shot.radius;
  if (t < 0.46) rocket(g, shot, x, y, h, t);
  if (t < 0) return;
  const energy = Math.exp(-t * (shot.kind === "willow" ? 1.4 : 2.3));
  glow(g, x, y, r * 2.1, shot.tint, energy * 0.47);
  glow(g, x, y, r * 0.91, ivory, Math.exp(-t * 13));
  glow(g, x, h * 0.795, r * 0.68, shot.tint, energy * 0.42, h * 0.14);
  for (const b of shot.breaks) if (t >= b.time) {
    glow(g, x + b.x * h, y + b.y * h, r * 0.37, ivory, 0.89 * Math.exp((b.time - t) * 16));
  }
  for (const s of shot.stars) starLight(g, s, t, x, y, h, shot.kind === "willow", 1 / dpr);
}
