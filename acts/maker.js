import { hits } from "./timing.js";
// 二 · 造物者 — the same night: each thing he made this year comes out of the monitor as a print and lands on the desk;
// 観測 turns into a price line that peaks where he bought, halves, and lands on the music's dip;
// The fifth print returns with its new name, Artideck, before settling back on the desk at dawn.
import { clock } from "./clock.js";
export const MAKER = {
  images: Object.fromEntries(["lobehub-app", "yohaku", "lody-ios", "nyatabi", "ryugi-artboard", "kansoku"].map((n) => [n, `assets/lab/${n}.jpg`])),
  lines: {},
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const out3 = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
const INK = "#2b2520", RED = "#b8452e", SERIF = "serif";
const CARDS = [
  ["lobehub-app", "LobeHub", "组件库迁移，将近十个月"],
  ["yohaku", "Yohaku", "重写了富文本编辑器和后台"],
  ["lody-ios", "Lody iOS", "想在手机上操作电脑上跑着的 Agent"],
  ["nyatabi", "喵旅", "出去旅游有记账和分摊费用的需求"],
  ["ryugi-artboard", "流儀 → Artideck", "当时很喜欢用 Claude Artifacts，自己也做了一个"],
  ["kansoku", "観測", "研究市场行情"],
];
const cards = hits("maker", "card-pizz");
const [buy, crash, milestone] = hits("maker", "market-hits");
const business = crash - 1.35;
// where each print lands on the desk (frame fractions, centre)
const DESK_SPOTS = [[0.13, 0.62], [0.29, 0.69], [0.45, 0.62], [0.61, 0.7], [0.75, 0.63], [0.36, 0.5]]; // five eighths at q = 80: each card lands on its pluck in the score // when card k arrives in the middle
const SUBS = [
  [0.4, 4.05, "其实这些项目也都是我自己想做的。"],
  [4.2, 11.35, "很多时候明明已经很晚了，还是想等它做完，看看最后做出来的效果。"],
  [cards.at(-1) - 0.7, 16, "我写「観測」，是想看看它能不能帮我炒股赚点钱。"],
  [16.15, 18.3, "结果一买就买在了山顶。"],
  [18.45, business - 0.3, "我到现在还在树上挂着，软件根本没派上用场。"],
  [business, 26.2, "我也在想，自己后面的出路", "是不是也是去做一家 OPC 呢？"],
  [26.3, 30.1, "仔细想想，我现在一个人做 Artideck，和大家说的 OPC 好像也没有太大的区别。"],
  [30.2, 33.45, "只是目前的收入离能靠它养活自己还有很长一段距离。"],
  [33.55, 35.95, "但是 OPC 的出路又在哪里呢？"],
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
  // 0–14: the same night as act one. Each thing he made comes out of the monitor as a print and lands on the desk
  // on its pluck; 観測 then grows into the price chart. 30–36: morning, the prints are still on the desk.
  const roomName = "room3am" in size ? "room3am" : "room", room = cover(roomName, 1.02, 0.5, 0.5);
  const roomA = 1 - ramp(t, 13.6, 14.6), dawnA = io(ramp(t, 30, 31.6));
  if (roomA > 0) plates.push({ name: roomName, rect: room, a: roomA });
  if (dawnA > 0) plates.push({ name: "roomDawn" in size ? "roomDawn" : "room", rect: cover("roomDawn" in size ? "roomDawn" : "room", 1.02, 0.5, 0.5), a: dawnA });
  const scr = [room[0] + 0.79 * room[2], room[1] + 0.1 * room[3], 0.17 * room[2], 0.36 * room[3]];
  const box = [W * 0.14, H * 0.08, W * 0.72, H * 0.74];
  // Keep the purchase pinned at the peak through the punchline. The low note
  // finishes flattening the chart before Artideck's revenue comes into view.
  const settle = io(ramp(t, business - 0.4, crash));
  const rise = io(ramp(t, milestone - 1.44, milestone - 0.45));
  const foreground = [];
  CARDS.forEach(([name, title], k) => {
    const land = cards[k], out = land - 0.7;
    if (t < out) return;
    const e = out3(ramp(t, out, land)), [iw, ih] = size[name], ph = H * 0.21, pw = ph * (iw / ih);
    const [cu, cv] = DESK_SPOTS[k], tx = W * cu - pw / 2, ty = H * cv - ph / 2;
    let r = [lerp(scr[0], tx, e), lerp(scr[1], ty, e), lerp(scr[2], pw, e), lerp(scr[3], ph, e)];
    // A beat at reading size before each print settles onto the desk.
    const last = k === CARDS.length - 1;
    if (t < land + 1.16 || (last && t < 15)) {
      const height = H * 0.68, width = height * iw / ih;
      const hero = [(W - width) / 2, H * 0.105, width, height];
      const show = last ? e : e * (1 - io(ramp(t, land + 0.68, land + 1.16)));
      r = r.map((v, i) => lerp(v, hero[i], show));
    }
    if (last && t < 15) { const g = io(ramp(t, 13.0, 14.4)); r = r.map((v, i) => lerp(v, box[i], g)); }
    let a = (t < 15 ? 1 - ramp(t, last ? 14.0 : 13.6, last ? 14.8 : 14.4) : dawnA) * ramp(t, out, out + 0.15);
    // Keep the returning print in front of 観測 as it travels across the desk.
    const returning = name === "ryugi-artboard" && rise > 0;
    if (returning) {
      const h = H * 0.43, w = h * iw / ih;
      const print = [W * 0.32 - w / 2, H * (0.27 - 0.05 * rise), w, h];
      r = print.map((v, i) => lerp(v, r[i], dawnA));
      a = rise;
    }
    if (a <= 0) return;
    const layer = returning ? foreground : plates;
    layer.push({ kind: 1, rect: [r[0] + 0.008 * H - 6, r[1] + 0.016 * H - 6, r[2] + 12, r[3] + 12], a: a * 0.7 });
    layer.push({ name, rect: r, a, border: 0.02 });
    if (t < land + 1.05) texts.push({ s: title, x: r[0] + r[2] / 2, y: r[1] + r[3] + H * 0.05, size: H * (W < 700 ? 0.057 : 0.04), font: SERIF, align: "center", color: "#f1e8d6", alpha: a * ramp(t, land - 0.12, land + 0.1) * (1 - ramp(t, land + 0.68, land + 0.95)) });
  });
  plates.push(...foreground);

  // Keep the print above the rising slope so the fall can play out on the right.
  const app = ramp(t, 15, 15.5) * (1 - ramp(t, 20.7, 21.5));
  if (app > 0) {
    const h = H * 0.29, w = h * size.kansoku[0] / size.kansoku[1];
    plates.push({ name: "kansoku", rect: [box[0], H * (0.15 + (1 - app) * 0.04), w, h], border: 0.015, a: app });
  }

  // 14–26: the price line; bought at the top; halved by the dip in the music
  if (t >= 13.6 && t < 31) {
    const at = ([x, y]) => [box[0] + x * box[2], box[1] + y * box[3]];
    const bottom = business - 1.8;
    const upTo = 0.62 * io(ramp(t, 14, buy)) + 0.38 * io(ramp(t, buy + 0.25, bottom));
    // Interpolate the tip between samples during the slow slide after the purchase.
    const cursor = upTo * (PRICE.length - 1), index = Math.floor(cursor);
    const pts = PRICE.slice(0, index + 1).map(at);
    if (cursor > index) pts.push(at([upTo, lerp(PRICE[index][1], PRICE[index + 1][1], cursor - index)]));
    const endY = H * 0.72;
    const shown = pts.map(([x, y]) => [x, lerp(y, endY, settle)]);
    const paper = 1 - io(ramp(t, 30, 30.6));
    polys.push({ pts: shown, lw: lerp(2.2, 1.2, settle), alpha: ramp(t, 13.8, 14.4) * paper, color: INK });
    polys.push({ pts: [at([0, 0.86]), at([1, 0.86])], lw: 1, alpha: ramp(t, 13.8, 14.6) * (1 - settle), color: INK });
    const peak = at(PRICE.reduce((m, p) => (p[1] < m[1] ? p : m)));
    const mark = ramp(t, buy, buy + 0.25) * (1 - settle);
    if (mark > 0) {
      segs.push({ a: [peak[0], peak[1] - H * 0.06], b: [peak[0], peak[1] - H * 0.015], lw: 1.2, alpha: mark, color: RED });
      texts.push({ s: "买在了山顶", x: peak[0], y: peak[1] - H * 0.085, size: H * (W < 700 ? 0.054 : 0.036), align: "center", color: RED, alpha: mark, weight: 600 });
    }
    const half = ramp(t, bottom - 0.2, bottom + 0.1) * (1 - settle);
    if (half > 0) { const e = shown.at(-1); texts.push({ s: "-50%", x: e[0] + H * 0.02, y: e[1], size: H * (W < 700 ? 0.062 : 0.043), color: RED, alpha: half, weight: 600 }); }
    texts.push({ s: "観測 · 半导体", x: box[0], y: box[1] - H * 0.01, size: H * (W < 700 ? 0.048 : 0.026), color: INK, alpha: ramp(t, 14, 14.8) * (1 - settle) * 0.7 });
    // The old name comes back with the print. The number waits for the chord.
    if (rise > 0) {
      const x = W * 0.68, unit = H * (W < 700 ? 1.36 : 1);
      const label = { x, align: "center", color: INK };
      const m = ramp(t, milestone, milestone + 0.32) * paper;
      texts.push({ ...label, s: "流儀 → Artideck", y: H * 0.29, size: unit * 0.057, font: SERIF, alpha: rise * paper });
      texts.push({ ...label, s: "MRR $100", y: H * 0.46, size: unit * 0.075, font: SERIF, color: RED, alpha: m });
      texts.push({ ...label, s: "19 个订阅用户", y: H * 0.6, size: unit * 0.042, alpha: m });
    }
  }

  // Let the workday disappear into the same sheet as the travel intertitle.
  const leave = io(ramp(t, 35, 36));
  if (leave > 0) {
    plates.push({ kind: 3, rect: [0, 0, W, H], a: leave });
    inks.push({ name: "roomDawn", rect: cover("roomDawn", 1.02, 0.5, 0.5), p: 1, alpha: 0.27 * leave });
  }
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const lines = sub?.slice(2);
  const fade = (a, b) => ramp(t, a, a + 0.22) * (1 - ramp(t, b - 0.22, b));
  return { bg: [0.02, 0.02, 0.02], plates, inks, segs, polys, texts, grain: 0.08,
    sub: sub ? { text: lines.join(""), lines: W < 700 ? lines : undefined, a: fade(sub[0], sub[1]) } : null,
    cap: t < 15 ? { text: "2026　做过的东西", a: fade(2.8, 13.2) }
      : { text: "一个人的生意　·　OPC（一人公司）", a: fade(business, 35.5) },
    stamp: { text: clock(t, t < 20 ? [[0, 615], [13.4, 652]] : [[30.2, 690], [36, 722]]), a: (1 - ramp(t, 13.4, 14.0)) + ramp(t, 30.8, 31.6) * (1 - leave) } };
}
