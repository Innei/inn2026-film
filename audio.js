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
    if (this.probing) return null; // unlock() is testing the real element: leave it alone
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
  // start the cue that covers film time t right now. Called inside a tap, so iOS lets this element play from then on.
  prime(t) {
    this.cues.forEach((c, i) => {
      const a = this.els[i], lt = t - c.at;
      if (!a.paused) return;
      if (lt >= 0 && lt < c.dur) { try { a.currentTime = c.from + lt; } catch {} a.play().then(() => (this.ok = true), () => (this.ok = false)); return; }
      // not its turn yet: play it silently for a moment so the element counts as started by the user
      a.muted = true; a.play().then(() => { a.pause(); a.muted = false; this.ok = true; }, () => { a.muted = false; });
    });
  }
  // true when the browser lets this page start sound without a tap. It tries the real first cue (silent until the film
  // reaches it: iOS ignores volume, so no muted probe; a muted test would pass where sound is still blocked).
  async unlock() {
    if (!this.cues.length) return true;
    const a = this.els[0];
    this.probing = true;
    try { await a.play(); a.pause(); try { a.currentTime = 0; } catch {} return true; } catch { return false; } finally { this.probing = false; }
  }
}
