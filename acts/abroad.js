// 三 · 他乡的日常 — June in Tokyo, September from 热海 to 京都 to 名古屋. All his own photos.
// Photos hand over to each other through their own line drawings; nothing hard-cuts.
const IDS = ["215-30", "215-18", "215-07", "215-19", "220-04", "220-05", "220-06", "220-08", "220-30", "220-28", "220-32", "220-38"];
export const ABROAD = {
  images: Object.fromEntries(IDS.map((n) => [n, `assets/japan/${n}.jpg`])),
  lines: Object.fromEntries(IDS.map((n) => ["jp" + n, `lines/japan/${n}.json`])),
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const CREAM = "#f6efe2", INK = "#2b2520";
// [start, images (with optional delay), focus]
const SLOTS = [
  { at: 0, imgs: [{ id: "215-30", v: 0.48 }] },
  { at: 3.6, imgs: [{ id: "215-18", v: 0.5 }] },
  { at: 7.0, imgs: [{ id: "215-07" }, { id: "215-19" }] },
  { at: 9.2, imgs: [{ id: "220-04", v: 0.55 }] },
  { at: 12.2, imgs: [{ id: "220-05" }, { id: "220-06" }] },
  { at: 16.0, imgs: [{ id: "220-08", label: "猫博物馆　凶" }, { id: "220-30", delay: 0.75, label: "清水寺　大吉" }] }, // Gm at 2:12, B♮ at 2:12.75
  { at: 21.0, imgs: [{ id: "220-28" }, { id: "220-32" }] },
  { at: 26.0, imgs: [{ id: "220-38", v: 0.5 }] },
];
const END = 34;
const SUBS = [
  [0.5, 3.4, "六月份第一次去日本，也是人生第二次出国。"],
  [3.8, 9.3, "每天从车站出来，周边都是很繁华的商业区，稍微走远一点，到了住宅区又非常安静。"],
  [9.8, 12.5, "九月份又去了一次日本，这次待了十天，从关东一路玩到关西。"],
  [12.9, 15.7, "在大室山遇到了大雨和雾，"],
  [16.6, 20.6, "到了京都终于放晴了。"],
  [21.3, 25.8, "京都给我印象比较深的一点是，明明路上还有这么多游客，很多店家早早地就关门了。"],
  [26.4, 29.8, "这次在名古屋还见到了已经定居在日本的老朋友。"],
  [30.0, 33.8, "对我来说，十天的行程结束了也就回国了，朋友却已经在这边生活了下来，感觉还是挺奇妙的。"],
];
const CAPS = [[0.4, 9.4, "2026.06　东京"], [9.8, 25.8, "2026.09　热海 · 大室山 · 京都"], [26.2, 33.6, "2026.09　名古屋"]];

export function abroad(t, tm, F, size) {
  const W = F.w, H = F.h, plates = [], inks = [], texts = [];
  const paper = 1 - ramp(t, 0.8, 1.8);
  if (paper > 0) plates.push({ kind: 3, rect: [0, 0, W, H], a: paper });
  SLOTS.forEach((s, i) => {
    const b0 = s.at, b1 = i + 1 < SLOTS.length ? SLOTS[i + 1].at : END;
    if (t < b0 - 1.2 || t > b1 + 1.4) return;
    const pair = s.imgs.length > 1;
    s.imgs.forEach((im, j) => {
      const [iw, ih] = size[im.id], start = b0 + (im.delay || 0), life = ramp(t, start, b1 + 1);
      let rect;
      if (!pair) {
        const sc = Math.max(W / iw, H / ih) * (1.02 + 0.05 * life), w = iw * sc, h = ih * sc, v = im.v ?? 0.5;
        rect = [W / 2 - w / 2, Math.min(0, Math.max(H - h, H / 2 - v * h)), w, h];
      } else {
        const bw = W * 0.42, bh = H * (s.imgs.some((x) => x.label) ? 0.74 : 0.84), sc = Math.min(bw / iw, bh / ih) * (1 + 0.025 * life), w = iw * sc, h = ih * sc;
        const cx = W * (j ? 0.73 : 0.27);
        rect = [cx - w / 2, H / 2 - h / 2 - (s.imgs.some((x) => x.label) ? H * 0.04 : 0), w, h];
      }
      const first = i === 0, last = i === SLOTS.length - 1;
      const inA = first ? ramp(t, 0.6, 1.6) : ramp(t, start - 0.3, start + 0.7);
      const outA = last ? 1 - ramp(t, END - 1.0, END) : 1 - ramp(t, b1 - 0.5, b1 + 0.5);
      const a = inA * outA;
      if (a > 0) {
        if (pair) plates.push({ kind: 1, rect: [rect[0] + 0.01 * H - 8, rect[1] + 0.02 * H - 8, rect[2] + 16, rect[3] + 16], a: a * 0.7 });
        plates.push({ name: im.id, rect, a, border: pair ? 0.012 : 0, exp: 1 - (last ? 0 : 0.45 * ramp(t, b1 - 1.1, b1 - 0.4)) });
        if (im.label) texts.push({ s: im.label, x: rect[0] + rect[2] / 2, y: rect[1] + rect[3] + H * 0.045, size: H * 0.034, font: '"Songti SC", "STSong", serif', align: "center", color: CREAM, alpha: a * ramp(t, start + 0.4, start + 1.0) });
      }
      // its own drawing carries it in and out
      const pin = first ? ramp(t, 0, 1.1) : ramp(t, start - 0.5, start + 0.2);
      const pout = last ? 0 : ramp(t, b1 - 1.1, b1 - 0.4);
      const la = (first && t < 1.4 ? 1 : 1 - ramp(t, start + 0.5, start + 1.3)) * (1 - ramp(t, b1 + 0.1, b1 + 0.7));
      const lineP = Math.max(t < start + 1.3 ? pin : 0, pout);
      const lineA = t < start + 1.3 ? la : pout * (1 - ramp(t, b1 + 0.1, b1 + 0.7));
      if (lineP > 0 && lineA > 0) inks.push({ name: "jp" + im.id, rect, p: lineP, f: [0.5, 0.5], alpha: lineA, lw: 1, color: first && t < 1.4 ? INK : CREAM });
    });
  });
  const sub = SUBS.find(([a, b]) => t >= a && t < b), cap = CAPS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.45) * (1 - ramp(t, b - 0.45, b));
  return { bg: [0.03, 0.028, 0.026], plates, inks, texts, grain: 0.08,
    sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null,
    cap: cap ? { text: cap[2], a: fade(cap[0], cap[1]) } : null };
}
