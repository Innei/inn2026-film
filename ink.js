// Lines traced from each photo or painting, drawn as vectors so they stay sharp at any size.
const N = 24;
const clamp = (x) => Math.max(0, Math.min(1, x));
export class Ink {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext("2d"); this.d = {}; this.cache = {}; }
  async load(name, url) { this.d[name] = await (await fetch(url)).json(); }
  release(name) { delete this.d[name]; for (const k of Object.keys(this.cache)) if (k.startsWith(name + "|")) delete this.cache[k]; }
  buckets(name, f) {
    const id = name + "|" + f.join();
    if (this.cache[id]) return this.cache[id];
    const { w, h, rings } = this.d[name], asp = w / h;
    const out = Array.from({ length: N }, () => new Path2D());
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const maxd = Math.hypot(Math.max(f[0], 1 - f[0]) * asp, Math.max(f[1], 1 - f[1]));
    for (const r of rings) {
      let cx = 0, cy = 0;
      for (let i = 0; i < r.length; i += 2) { cx += r[i]; cy += r[i + 1]; }
      cx /= r.length / 2; cy /= r.length / 2;
      const k = (Math.hypot((cx / w - f[0]) * asp, cy / h - f[1]) / maxd) * 0.78 + rnd() * 0.22;
      const p = out[Math.min(N - 1, Math.floor(k * N))];
      p.moveTo(r[0], r[1]);
      for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]);
      p.closePath();
    }
    return (this.cache[id] = out);
  }
  begin(w, h, dpr) { const g = this.g; this.dpr = dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); }
  draw(name, rect, p, o = {}) {
    const alpha = o.alpha ?? 1;
    if (p <= 0 || alpha <= 0 || !this.d[name]) return;
    const g = this.g, d = this.dpr, j = this.d[name], sx = rect[2] / j.w, sy = rect[3] / j.h;
    g.setTransform(d * sx, 0, 0, d * sy, d * rect[0], d * rect[1]);
    g.lineWidth = (o.lw || 1) / sx; g.lineJoin = "round"; g.strokeStyle = o.color || "#2b2520";
    this.buckets(name, o.f || [0.5, 0.5]).forEach((path, i) => {
      const a = clamp((p * 1.3 - (i + 0.5) / N) / 0.3) * alpha;
      if (a <= 0.004) return;
      g.globalAlpha = a; g.stroke(path);
    });
    g.globalAlpha = 1;
  }
  seg(a, b, o = {}) {
    if (!(o.alpha > 0)) return;
    const g = this.g, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = o.alpha; g.strokeStyle = o.color || "#2b2520";
    g.lineWidth = o.lw || 2; g.lineCap = "round";
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.globalAlpha = 1;
  }
  spark(x, y, r, a) {
    if (!(a > 0)) return;
    const g = this.g, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = "lighter";
    const grd = g.createRadialGradient(x, y, 0, x, y, r * 2.2);
    grd.addColorStop(0, `rgba(255,250,235,${a})`); grd.addColorStop(1, "rgba(255,250,235,0)");
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r * 2.2, 0, 7); g.fill();
    g.strokeStyle = `rgba(255,252,240,${a * 0.9})`; g.lineWidth = 0.8; g.beginPath();
    g.moveTo(x - r * 4, y); g.lineTo(x + r * 4, y); g.moveTo(x, y - r * 2.4); g.lineTo(x, y + r * 2.4); g.stroke();
    g.globalCompositeOperation = "source-over";
  }
  text(s, x, y, o = {}) {
    if (!(o.alpha > 0)) return;
    const g = this.g, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = o.alpha; g.fillStyle = o.color || "#2b2520";
    g.font = `${o.weight || 400} ${o.size || 14}px ${o.font || '"PingFang SC", -apple-system, sans-serif'}`;
    g.textAlign = o.align || "left"; g.textBaseline = o.base || "middle";
    if (o.draw != null) {
      // written in pencil: the outline drawn on, stroke by stroke
      const L = (o.size || 14) * 14;
      g.setLineDash([L]); g.lineDashOffset = L * (1 - Math.max(0, Math.min(1, o.draw))); g.strokeStyle = o.color || "#2b2520"; g.lineWidth = o.lw || 1.4; g.lineJoin = "round";
      g.strokeText(s, x, y); g.setLineDash([]);
    } else if (o.rotate) { g.translate(x, y); g.rotate(o.rotate); g.fillText(s, 0, 0); } else g.fillText(s, x, y);
    g.globalAlpha = 1;
  }
  rect(x, y, w, h, o = {}) {
    if (!(o.alpha > 0)) return;
    const g = this.g, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = o.alpha; g.fillStyle = o.color || "#000"; g.fillRect(x, y, w, h); g.globalAlpha = 1;
  }
  poly(pts, o = {}) {
    if (!(o.alpha > 0) || pts.length < 2) return;
    const g = this.g, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = o.alpha; g.strokeStyle = o.color || "#2b2520";
    g.lineWidth = o.lw || 1.5; g.lineJoin = "round"; g.lineCap = "round"; g.setLineDash(o.dash || []);
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
  // an agent window drawn as lines: frame, title bar, title, status dot, lines of output
  win(x, y, w, h, o) {
    if (!(o.alpha > 0) || w < 4 || h < 4) return;
    const g = this.g, d = this.dpr, c = o.color || "#f1e8d6", bar = Math.min(24, Math.max(9, h * 0.15));
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = o.alpha;
    g.fillStyle = "rgba(9,13,24,0.62)"; g.strokeStyle = c; g.lineWidth = 1;
    g.beginPath(); g.roundRect(x, y, w, h, Math.min(7, h * 0.06)); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x, y + bar); g.lineTo(x + w, y + bar); g.globalAlpha = o.alpha * 0.5; g.stroke();
    g.globalAlpha = o.alpha; g.fillStyle = c;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + bar * 0.5 + i * bar * 0.42, y + bar / 2, bar * 0.1, 0, 7); g.globalAlpha = o.alpha * 0.55; g.fill(); }
    g.globalAlpha = o.alpha * 0.92; g.font = `500 ${bar * 0.5}px "PingFang SC", -apple-system, sans-serif`; g.textBaseline = "middle"; g.textAlign = "left";
    g.save(); g.beginPath(); g.rect(x, y, w - bar * 1.2, bar); g.clip(); g.fillText(o.title, x + bar * 1.75, y + bar * 0.53); g.restore();
    g.globalAlpha = o.alpha * (0.45 + 0.55 * Math.pow(Math.max(0, Math.sin(o.tm * 3 + x)), 4));
    g.fillStyle = o.dot || "#9fd8a8"; g.beginPath(); g.arc(x + w - bar * 0.6, y + bar / 2, bar * 0.13, 0, 7); g.fill();
    const lh = Math.max(5, bar * 0.62), n = Math.min(o.lines, Math.floor((h - bar - lh * 0.5) / lh));
    g.strokeStyle = c; g.lineWidth = Math.max(1, lh * 0.22); g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const r = (Math.sin(i * 12.9898 + x * 0.17) * 43758.5453) % 1, len = (0.25 + Math.abs(r) * 0.62) * (w - bar * 1.6);
      g.globalAlpha = o.alpha * (i === n - 1 ? 0.75 : 0.32);
      g.beginPath(); g.moveTo(x + bar * 0.8, y + bar + lh * (i + 0.9)); g.lineTo(x + bar * 0.8 + len, y + bar + lh * (i + 0.9)); g.stroke();
    }
    g.globalAlpha = 1;
  }
  wisp(x, y, hgt, tm, alpha, color) {
    if (!(alpha > 0)) return;
    const g = this.g, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0); g.strokeStyle = color; g.lineWidth = 1.1; g.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      const ph = tm * 0.55 + k * 2.1, life = (ph % 3) / 3;
      g.globalAlpha = alpha * Math.sin(life * Math.PI) * 0.8;
      g.beginPath();
      for (let s = 0; s <= 16; s++) {
        const v = s / 16, yy = y - v * hgt - life * hgt * 0.35;
        const xx = x + (k - 1) * hgt * 0.12 + Math.sin(v * 5 + ph * 1.7) * hgt * 0.08 * v;
        s ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
}
