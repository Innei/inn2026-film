// Stand-in for an act not made yet: a quiet title card, so the whole film can be watched with its music.
const clamp = (x) => Math.max(0, Math.min(1, x));
export const card = (num, title, note) => (t, tm, F, size, len) => ({
  bg: [0.035, 0.032, 0.03], grain: 0.07,
  card: { num, title, note, a: clamp(t / 1.2) * clamp((len - t) / 1.2) },
});
