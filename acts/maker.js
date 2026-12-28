// 二 · 造物者 — the monitor's frame opens into a line on paper; this year's things are pinned along it;
// 観測 turns into a price line that peaks where he bought, halves, and lands on the music's dip;
// the flat line that's left carries one small number.
export const MAKER = {
  images: Object.fromEntries(["lobehub-app", "yohaku", "lody-ios", "nyatabi", "ryugi-artboard", "kansoku"].map((n) => [n, `assets/lab/${n}.jpg`])),
  lines: {},
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const out3 = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
const INK = "#2b2520", RED = "#b8452e", SERIF = '"Songti SC", "STSong", serif';
const CARDS = [
  ["lobehub-app", "LobeHub", "组件库迁移，将近十个月"],
  ["yohaku", "Yohaku", "重写了富文本编辑器和后台"],
  ["lody-ios", "Lody iOS", "想在手机上操作电脑上跑着的 Agent"],
  ["nyatabi", "喵旅", "出去旅游有记账和分摊费用的需求"],
  ["ryugi-artboard", "流儀", "当时很喜欢用 Claude Artifacts，自己也做了一个"],
  ["kansoku", "観測", "研究市场行情"],
];
const STOP = (k) => 3 + k * 1.875; // five eighths at q = 80: each card lands on its pluck in the score // when card k arrives in the middle
const SUBS = [
  [3.4, 8.4, "今年自己做的项目和 App 实在是太多了，一下子也列不全，确实是托了 AI 的福。"],
  [8.8, 13.4, "写到这里，自己都有点不敢相信，原来这些都是今年做的东西。"],
  [14.6, 18.8, "今年入场买了半导体，没想到一下子就买在了山顶。"],
  [19.2, 22.6, "本来是想赚点钱的，结果又写了个软件。"],
  [22.9, 26.4, "写了个软件，也没赚到钱。"],
  [26.8, 30.0, "对于现阶段的我来说，也算是一个不错的里程碑了。"],
  [30.6, 35.0, "但是 OPC 的出路又在哪里呢？"],
];
// semiconductor: climbs, he buys at the very top, it halves
const PRICE = (() => {
  let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts = [], n = 90;
  for (let i = 0; i <= n; i++) {
    const x = i / n, peak = 0.62;
    let y = x < peak ? 0.78 - 0.56 * Math.pow(x / peak, 1.6) : 0.22 + 0.5 * Math.pow((x - peak) / (1 - peak), 0.7) * 0.56 / 0.5 * 0.5;
    y += (r() - 0.5) * 0.035;
    pts.push([x, y]);
  }
  return pts;
})();

export function maker(t, tm, F, size) {
  const W = F.w, H = F.h;
  const cover = (name, s, u, v) => {
    const [iw, ih] = size[name], sc = Math.max(W / iw, H / ih) * s, w = iw * sc, h = ih * sc;
    return [Math.min(0, Math.max(W - w, W / 2 - u * w)), Math.min(0, Math.max(H - h, H / 2 - v * h)), w, h];
  };
  const plates = [{ kind: 3, rect: [0, 0, W, H], a: 1 }], segs = [], polys = [], texts = [], inks = [];
  const lineY = H * 0.86, gap = W * 0.58;

  // camera along the line: glide between stops, rest on each card
  let cam = 0;
  for (let k = 1; k < CARDS.length; k++) cam += io(ramp(t, STOP(k) - 1.05, STOP(k) - 0.05));
  const cardAt = (k) => {
    const [name] = CARDS[k], [iw, ih] = size[name], h = H * 0.56, w = h * (iw / ih);
    return [W / 2 + (k - cam) * gap - w / 2, H * 0.12, w, h];
  };

  // 0–3: the dawn room goes back to lines, its screen opens into the first card
  if (t < 3.4) {
    const room = cover("roomDawn" in size ? "roomDawn" : "room", 1, 0.5, 0.5);
    plates.push({ name: "roomDawn" in size ? "roomDawn" : "room", rect: room, a: 1, p: 1 - ramp(t, 0.2, 1.8), f: [0.875, 0.31] });
    inks.push({ name: "roomDawn" in size ? "roomDawn" : "room", rect: room, p: 1 - ramp(t, 0.8, 2.4), f: [0.875, 0.31], alpha: ramp(t, 0, 0.6), lw: 1.05 });
    const scr = [room[0] + 0.775 * room[2], room[1] + 0.07 * room[3], 0.2 * room[2], 0.5 * room[3]];
    const k = io(ramp(t, 1.0, 3.0)), c0 = cardAt(0), r = scr.map((v, i) => lerp(v, c0[i], k));
    polys.push({ pts: [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]], [r[0], r[1]]], lw: 1.4, alpha: ramp(t, 0.4, 1.0) * (1 - ramp(t, 3.0, 3.4)), color: INK });
  }
  // the line the year is pinned to
  const lineIn = io(ramp(t, 2.2, 3.6)), lineOut = ramp(t, 13.6, 15.0);
  segs.push({ a: [0, lineY], b: [W * lineIn, lineY], lw: 1.2, alpha: 1 - lineOut });

  const kan = ramp(t, 13.4, 14.8); // 観測 gives way to its price line
  CARDS.forEach(([name, title, note], k) => {
    const r = cardAt(k);
    if (r[0] > W + 40 || r[0] + r[2] < -40) return;
    const a = ramp(t, 2.4 + (k ? 0 : 0.2), 3.2) * (k === CARDS.length - 1 ? 1 - kan : 1 - ramp(t, 13.4, 14.2));
    if (a <= 0) return;
    plates.push({ kind: 1, rect: [r[0] + 0.01 * H - 8, r[1] + 0.02 * H - 8, r[2] + 16, r[3] + 16], a: a * 0.8 });
    plates.push({ name, rect: r, a, border: 0.012 });
    const cx = r[0] + r[2] / 2;
    texts.push({ s: title, x: cx, y: r[1] + r[3] + H * 0.07, size: H * 0.045, font: SERIF, align: "center", color: INK, alpha: a });
    texts.push({ s: note, x: cx, y: r[1] + r[3] + H * 0.125, size: H * 0.026, align: "center", color: INK, alpha: a * 0.7 });
    segs.push({ a: [cx, lineY - 6], b: [cx, lineY + 6], lw: 1.2, alpha: a * (1 - lineOut) });
  });

  // 14–26: the price line; bought at the top; halved by the dip in the music
  if (t >= 13.6) {
    const box = [W * 0.14, H * 0.08, W * 0.72, H * 0.74];
    const at = ([x, y]) => [box[0] + x * box[2], box[1] + y * box[3]];
    const upTo = lerp(0, 0.62, io(ramp(t, 14.0, 17.6))) + 0.38 * out3(ramp(t, 24.2, 25.9));
    const pts = PRICE.filter(([x]) => x <= upTo).map(at);
    const settle = io(ramp(t, 26.2, 28.0)), endY = H * 0.72;
    const shown = pts.map(([x, y], i) => [x, lerp(y, endY, settle)]);
    polys.push({ pts: shown, lw: 2.2, alpha: ramp(t, 13.8, 14.4) * (1 - ramp(t, 34.8, 36)), color: INK });
    polys.push({ pts: [at([0, 0.86]), at([1, 0.86])], lw: 1, alpha: ramp(t, 13.8, 14.6) * (1 - settle), color: INK });
    const peak = at(PRICE.reduce((m, p) => (p[1] < m[1] ? p : m)));
    const mark = ramp(t, 17.25, 17.75) * (1 - settle);
    if (mark > 0) {
      segs.push({ a: [peak[0], peak[1] - H * 0.06], b: [peak[0], peak[1] - H * 0.015], lw: 1.2, alpha: mark, color: RED });
      texts.push({ s: "入场", x: peak[0], y: peak[1] - H * 0.085, size: H * 0.032, align: "center", color: RED, alpha: mark, weight: 600 });
    }
    const half = ramp(t, 25.4, 26.2) * (1 - settle);
    if (half > 0) { const e = pts[pts.length - 1]; texts.push({ s: "-50%", x: e[0] + H * 0.02, y: e[1], size: H * 0.03, color: RED, alpha: half, weight: 600 }); }
    texts.push({ s: "観測 · 半导体", x: box[0], y: box[1] - H * 0.01, size: H * 0.026, color: INK, alpha: ramp(t, 14, 14.8) * (1 - settle) * 0.7 });
    // 26–30: what's left is flat; one small number sits on it
    const m = ramp(t, 27.0, 28.2) * (1 - ramp(t, 31.6, 33.0));
    // 30–36: 一个人的生意 — the flat line goes on to the right, into the dark
    const on = io(ramp(t, 30.2, 34.6)), endX = box[0] + box[2];
    if (on > 0) segs.push({ a: [endX, endY], b: [endX + (W - endX) * on, endY], lw: 2.2, alpha: 1 - ramp(t, 34.8, 36), color: INK });
    if (m > 0) {
      const x = W * 0.5;
      texts.push({ s: "Artideck", x, y: endY - H * 0.16, size: H * 0.05, font: SERIF, align: "center", color: INK, alpha: m });
      texts.push({ s: "MRR $100　·　19 个订阅", x, y: endY - H * 0.08, size: H * 0.03, align: "center", color: INK, alpha: m * 0.75 });
      segs.push({ a: [x, endY - H * 0.03], b: [x, endY], lw: 1.2, alpha: m, color: INK });
    }
  }

  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.45) * (1 - ramp(t, b - 0.45, b));
  return { bg: [0.02, 0.02, 0.02], plates, inks, segs, polys, texts, grain: 0.08,
    sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null,
    cap: t > 2.8 && t < 13.2 ? { text: "2026　做过的东西", a: fade(2.8, 13.2) } : null };
}
