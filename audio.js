// Audio cues on the film clock. The film clock leads; cues follow it and are corrected when they drift.
const clamp = (x) => Math.max(0, Math.min(1, x));
export class Cues {
  constructor(cues) {
    this.cues = cues;
    this.els = cues.map((c) => { const a = new Audio(c.src); a.preload = "auto"; return a; });
    this.ok = true;
  }
  volume(c, lt) {
    let v = 1;
    if (c.fadeIn) v = Math.min(v, lt / c.fadeIn);
    if (c.fadeOut) v = Math.min(v, (c.dur - lt) / c.fadeOut);
    return clamp(v);
  }
  // returns the drift of the first playing cue (audio minus film), or null
  sync(t, playing, now) {
    let drift = null;
    this.cues.forEach((c, i) => {
      const a = this.els[i], lt = t - c.at, inside = lt >= 0 && lt < c.dur;
      if (!playing || !inside) { if (!a.paused) a.pause(); return; }
      const want = c.from + lt;
      a.volume = this.volume(c, lt);
      if (a.paused) { a.currentTime = want; a.play().then(() => (this.ok = true), () => (this.ok = false)); c.fix = now; return; }
      const d = a.currentTime - want;
      if (Math.abs(d) > 0.3 && now - (c.fix || 0) > 1000) { a.currentTime = want; c.fix = now; }
      else if (drift == null && a.readyState > 2) drift = d;
    });
    return drift;
  }
  stop() { for (const a of this.els) a.pause(); }
  // true when the browser lets this page start sound without a gesture
  async unlock() {
    if (!this.cues.length) return true;
    // a probe of its own: the film loop pauses the real elements while the film is stopped
    const a = new Audio(this.cues[0].src); a.volume = 0;
    try { await a.play(); a.pause(); return true; } catch { return false; } finally { a.removeAttribute("src"); a.load(); }
  }
}
