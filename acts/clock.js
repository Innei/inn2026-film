// the orange time code in the corner during the long night (被偷走的闲暇 → 造物者), same look as the camera date stamp
const clamp = (x) => Math.max(0, Math.min(1, x));
// keys: [[localT, minutesSince18:00], ...]; minutes run on past midnight
export function clock(t, keys) {
  let m = keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t >= keys[i - 1][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; m = x + clamp((t - a) / (b - a)) * (y - x); }
  const total = (18 * 60 + Math.floor(m)) % (24 * 60);
  return String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
}
