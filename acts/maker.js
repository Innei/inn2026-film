import { hits } from "./timing.js";
// 二 · 造物者 — the same night: each thing he made this year comes out of the monitor as a print and lands on the desk;
// 観測 turns into a price line that peaks where he bought, halves, and lands on the music's dip;
// the flat line that's left carries one small number; morning comes and the prints are still on the desk.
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
  ["ryugi-artboard", "流儀", "当时很喜欢用 Claude Artifacts，自己也做了一个"],
  ["kansoku", "観測", "研究市场行情"],
];
const cards = hits("maker", "card-pizz");
const [buy, crash, milestone] = hits("maker", "market-hits");
// where each print lands on the desk (frame fractions, centre)
const DESK_SPOTS = [[0.13, 0.62], [0.29, 0.69], [0.45, 0.62], [0.61, 0.7], [0.75, 0.63], [0.36, 0.5]]; // five eighths at q = 80: each card lands on its pluck in the score // when card k arrives in the middle
const SUBS = [
  [1.9, 7.8, "今年自己做的项目和 App 实在是太多了，一下子也列不全，确实是托了 AI 的福。"],
  [8.2, 13.4, "很多时候明明已经很晚了，还是想等它做完，看看最后做出来的效果。"],
  [14.6, 18.8, "今年入场买了半导体，没想到一下子就买在了山顶。"],
  [19.2, 22.6, "本来是想赚点钱的，结果又写了个软件。"],
  [22.9, 26.2, "写了个软件，也没赚到钱。"],
  [26.4, 30.4, "对于现阶段的我来说，也算是一个不错的里程碑了。"],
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
  // 0–14: the same night as act one. Each thing he made comes out of the monitor as a print and lands on the desk
  // on its pluck; 観測 then grows into the price chart. 30–36: morning, the prints are still on the desk.
  const roomName = "room3am" in size ? "room3am" : "room", room = cover(roomName, 1.02, 0.5, 0.5);
  const roomA = 1 - ramp(t, 13.6, 14.6), dawnA = ramp(t, 30, 31.2);
  if (roomA > 0) plates.push({ name: roomName, rect: room, a: roomA });
  if (dawnA > 0) plates.push({ name: "roomDawn" in size ? "roomDawn" : "room", rect: cover("roomDawn" in size ? "roomDawn" : "room", 1.02, 0.5, 0.5), a: dawnA });
  const scr = [room[0] + 0.79 * room[2], room[1] + 0.1 * room[3], 0.17 * room[2], 0.36 * room[3]];
  const box = [W * 0.14, H * 0.08, W * 0.72, H * 0.74];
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
    if (last && t < 30) { const g = io(ramp(t, 13.0, 14.4)); r = r.map((v, i) => lerp(v, box[i], g)); }
    const a = (t < 15 ? 1 - ramp(t, last ? 14.0 : 13.6, last ? 14.8 : 14.4) : dawnA) * ramp(t, out, out + 0.15);
    if (a <= 0) return;
    plates.push({ kind: 1, rect: [r[0] + 0.008 * H - 6, r[1] + 0.016 * H - 6, r[2] + 12, r[3] + 12], a: a * 0.7 });
    plates.push({ name, rect: r, a, border: 0.02 });
    if (t < land + 1.05) texts.push({ s: title, x: r[0] + r[2] / 2, y: r[1] + r[3] + H * 0.035, size: H * 0.034, font: SERIF, align: "center", color: "#f1e8d6", alpha: a * ramp(t, land - 0.12, land + 0.1) * (1 - ramp(t, land + 0.68, land + 0.95)) });
  });

  // The software he built while waiting for a return sits in the empty space below the peak.
  const app = ramp(t, 19, 19.5) * (1 - ramp(t, 22.7, 23.3));
  if (app > 0) {
    const h = H * 0.34, w = h * size.kansoku[0] / size.kansoku[1];
    plates.push({ name: "kansoku", rect: [W * 0.54, H * 0.34 + (1 - app) * H * 0.06, w, h], border: 0.015, a: app });
  }

  // 14–26: the price line; bought at the top; halved by the dip in the music
  if (t >= 13.6) {
    const box = [W * 0.14, H * 0.08, W * 0.72, H * 0.74];
    const at = ([x, y]) => [box[0] + x * box[2], box[1] + y * box[3]];
    const upTo = lerp(0, 0.62, io(ramp(t, 14.0, buy))) + 0.38 * out3(ramp(t, crash, crash + 1.6));
    const pts = PRICE.filter(([x]) => x <= upTo).map(at);
    const settle = io(ramp(t, 26.2, 28.0)), endY = H * 0.72;
    const shown = pts.map(([x, y], i) => [x, lerp(y, endY, settle)]);
    polys.push({ pts: shown, lw: 2.2, alpha: ramp(t, 13.8, 14.4) * (1 - ramp(t, 30.0, 31.0)), color: INK });
    polys.push({ pts: [at([0, 0.86]), at([1, 0.86])], lw: 1, alpha: ramp(t, 13.8, 14.6) * (1 - settle), color: INK });
    const peak = at(PRICE.reduce((m, p) => (p[1] < m[1] ? p : m)));
    const mark = ramp(t, buy, buy + 0.25) * (1 - settle);
    if (mark > 0) {
      segs.push({ a: [peak[0], peak[1] - H * 0.06], b: [peak[0], peak[1] - H * 0.015], lw: 1.2, alpha: mark, color: RED });
      texts.push({ s: "入场", x: peak[0], y: peak[1] - H * 0.085, size: H * 0.032, align: "center", color: RED, alpha: mark, weight: 600 });
    }
    const half = ramp(t, 25.4, 26.2) * (1 - settle);
    if (half > 0) { const e = pts[pts.length - 1]; texts.push({ s: "-50%", x: e[0] + H * 0.02, y: e[1], size: H * 0.03, color: RED, alpha: half, weight: 600 }); }
    texts.push({ s: "観測 · 半导体", x: box[0], y: box[1] - H * 0.01, size: H * 0.026, color: INK, alpha: ramp(t, 14, 14.8) * (1 - settle) * 0.7 });
    // 26–30: what's left is flat; one small number sits on it
    const m = ramp(t, milestone, milestone + 0.6) * (1 - ramp(t, 30.0, 31.0));
    if (m > 0) {
      const x = W * 0.5;
      texts.push({ s: "Artideck", x, y: endY - H * 0.16, size: H * 0.05, font: SERIF, align: "center", color: INK, alpha: m });
      texts.push({ s: "MRR $100　·　19 个订阅", x, y: endY - H * 0.08, size: H * 0.03, align: "center", color: INK, alpha: m * 0.75 });
      segs.push({ a: [x, endY - H * 0.03], b: [x, endY], lw: 1.2, alpha: m, color: INK });
    }
  }

  // Let the workday disappear into the same sheet as the travel intertitle.
  const leave = io(ramp(t, 35, 36));
  if (leave > 0) {
    plates.push({ kind: 3, rect: [0, 0, W, H], a: leave });
    inks.push({ name: "roomDawn", rect: cover("roomDawn", 1.02, 0.5, 0.5), p: 1, alpha: 0.27 * leave });
  }
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.45) * (1 - ramp(t, b - 0.45, b));
  return { bg: [0.02, 0.02, 0.02], plates, inks, segs, polys, texts, grain: 0.08,
    sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null,
    cap: t > 2.8 && t < 13.2 ? { text: "2026　做过的东西", a: fade(2.8, 13.2) } : null,
    stamp: { text: clock(t, t < 20 ? [[0, 615], [13.4, 652]] : [[30.2, 690], [36, 722]]), a: (1 - ramp(t, 13.4, 14.0)) + ramp(t, 30.8, 31.6) * (1 - leave) } };
}
