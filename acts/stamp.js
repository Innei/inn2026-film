// The orange date an old film camera prints in the corner of a photo, on the real photos only:
// the film opens on '26 12 26 (the boat), and the ending runs the date on from the plane window (12-24)
// to the last night of the year; when the imagined futures are wiped away it turns over to '27 1 1.
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const fmt = ([y, m, d]) => "'" + String(y).slice(-2) + " " + String(m).padStart(2, " ") + " " + String(d).padStart(2, " ");
// it flickers on like the LCD waking up
export const stampOn = (t, at) => (t < at ? 0 : t < at + 0.36 ? (Math.floor((t - at) * 22) % 2 ? 0.35 : 1) : 1);
export const OPENING = (t) => ({ text: fmt([2026, 12, 26]), a: stampOn(t, 1.0) * (1 - ramp(t, 3.6, 4.6)) });
// finale-local times: on at `on` showing 12-24, one day later on each of `ticks` (the score's date-ticks), gone at `off`;
// the new year at `ny`, until `end`
export const ENDING = (t, { on, ticks, off, ny, end }) => {
  if (t < ny) {
    const d = Math.min(31, 24 + ticks.filter((x) => t >= x).length);
    return { text: fmt([2026, 12, d]), a: stampOn(t, on) * (1 - ramp(t, off, off + 1.0)) };
  }
  return { text: fmt([2027, 1, 1]), a: stampOn(t, ny) * (1 - ramp(t, end, end + 1.6)) };
};
