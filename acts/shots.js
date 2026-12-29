// Fill a panel without stretching the photograph. The focus is in source coordinates.
export function frameShot([iw, ih], [x, y, w, h], zoom = 1, u = 0.5, v = 0.5) {
  const scale = Math.max(w / iw, h / ih) * zoom, sw = iw * scale, sh = ih * scale;
  return [x + Math.min(0, Math.max(w - sw, w / 2 - u * sw)),
    y + Math.min(0, Math.max(h - sh, h / 2 - v * sh)), sw, sh];
}

// Reveal each view through its own aperture. The photograph stays put as the edge passes.
export function triptych(plates, F, size, t, shots, end, edges = [0, 1 / 3, 2 / 3, 1]) {
  const { w, h } = F, gap = h * 0.007;
  shots.forEach(([name, start, u, v], i) => {
    const x = edges[i] * w + (i ? gap : 0), width = edges[i + 1] * w - x;
    const k = Math.min(1, Math.max(0, (t - start) / 0.58));
    if (!k) return;
    const rect = frameShot(size[name], [x, 0, width, h], 1 + 0.07 * (t - start) / (end - start), u, v);
    plates.push({ name, rect, a: 1, clip: [x, 0, width * k * (2 - k), h] });
  });
}
