// 一 · 被偷走的闲暇 — the horizon lands as the desk edge; agent windows multiply until they fill the room;
// they are pulled back into the screen, the 大睡理论 chart is redrawn, the red line keeps grinding past the chart,
// and flattens back into the desk edge at dawn.
import { HITS, SECTIONS } from "../music/hits.js";
import { horizonAt } from "./prologue.js";
export const IDLE = {
  images: { room: "assets/room-night.jpg", roomDawn: "assets/room-dawn.jpg", sleep: "assets/photos/sleep.jpg" },
  lines: { room: "lines/room.json", roomDawn: "lines/room-dawn.json" },
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const out3 = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
const DESK = 0.673, SCREEN = [0.875, 0.31], WINDOW = [0.44, 0.2];
const INK = "#2b2520", CREAM = "#f1e8d6", RED = "#b8452e", BLUE = "#35589a";
const SUBS = [
  [1.6, 6.8, "那原来要工作八个小时的那个人，有因此早点下班吗？"],
  [8.6, 13.6, "一个 Agent 还在跑，等着也是等着，干脆再开一个去做其他的事情。"],
  [14.2, 19.8, "经常切回来还要先看一下刚才在做什么，发错对话也是常有的事。"],
  [27.2, 32.6, "现在花上几个月时间反复迭代的东西，可能睡上半年，等下一个模型出来，一句话就能做得更好。"],
  [33.2, 37.6, "我其实挺认同的，只是自己依然做不到。"],
  [40.4, 44.0, "有时候准备睡觉的时候天已经亮了。"],
  [44.4, 48.0, "到底谁才是谁的奴隶呢？"],
];
const TITLES = ["LobeHub · AI Provider 接入", "Yohaku · Footer / 风格探索", "余白的声音 · Yohaku BGM", "Mix Space · MongoDB → Postgres",
  "Lody iOS · 列表 · Plain", "喵旅 · 记账与分摊", "Ryugi Cloud 费用保护方案", "観測 · 半导体", "Kagura · Slack", "长文档 TOC 修复验收",
  "云端发布状态 · 分享前知道是否可用", "LobeHub UI · 组件库迁移", "Claude Ultra　$200 / 月", "简历 Lab · 来路", "Artifact 地址与 Artboard 页面状态",
  "Yohaku · 富文本编辑器重写", "Lody iOS · E2E 验证", "流儀 · 画板", "Mix Space · 后台", "喵旅 · App Store 提审", "観測 · 行情", "Yohaku Companion",
  "Kagura · 部署", "LobeHub · 模型计价与用量统计"];
// windows: the first three open inside the monitor, the rest spill over the room, faster and faster
const WINS = (() => {
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // each window opens on its own note of the score (agents-keys / agents-pizz), in idle time
  const ON = [...HITS["agents-keys"], ...HITS["agents-pizz"]].sort((a, b) => a - b).map((x) => x - SECTIONS.find((s) => s.mark === "Idle").t);
  const out = [[0.79, 0.11, 0.16, 0.17], [0.8, 0.3, 0.15, 0.18], [0.84, 0.2, 0.13, 0.16]].map((b, i) => ({ img: b, t0: ON[i], title: TITLES[i] }));
  let t0 = ON[3];
  for (let i = 3; i < TITLES.length; i++) {
    const col = (i * 7) % 6, row = (i * 5) % 4;
    const w = 0.13 + r() * 0.08, h = 0.2 + r() * 0.12;
    out.push({ frame: [0.02 + col * 0.162 + (r() - 0.5) * 0.04, 0.05 + row * 0.22 + (r() - 0.5) * 0.06, w, h], t0, title: TITLES[i] });
    t0 = ON[i + 1];
  }
  return out;
})();
// the red line of 大睡理论, in chart-image coordinates
const RED_PTS = (() => {
  let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts = []; const n = 64;
  for (let i = 0; i <= n; i++) { const u = lerp(0.094, 0.835, i / n); pts.push([u, lerp(0.784, 0.445, i / n) + (i % 2 ? -1 : 1) * (0.012 + r() * 0.026) * (i ? 1 : 0)]); }
  return pts;
})();
const BLUE_PTS = [[0.094, 0.769], [0.83, 0.769], [0.839, 0.27], [0.966, 0.27]];

export function idle(t, tm, F, size) {
  const W = F.w, H = F.h;
  const cover = (name, s, u, v) => {
    const [iw, ih] = size[name], sc = Math.max(W / iw, H / ih) * s, w = iw * sc, h = ih * sc;
    return [Math.min(0, Math.max(W - w, W / 2 - u * w)), Math.min(0, Math.max(H - h, H / 2 - v * h)), w, h];
  };
  const plates = [{ kind: 3, rect: [0, 0, W, H], a: 1 }], inks = [], segs = [], polys = [], texts = [], wins = [];
  const push = io(ramp(t, 6, 21));
  const night = cover("room", 1 + 0.07 * push, lerp(0.5, 0.62, push), lerp(0.5, 0.42, push));
  const at = (r, p) => [r[0] + p[0] * r[2], r[1] + p[1] * r[3]];

  // 0–8: the horizon lands on the desk edge, the room is drawn and lit from the screen
  const deskY = night[1] + DESK * night[3];
  if (t < 4) { const k = io(ramp(t, 0, 2.6)); const y = lerp(horizonAt(38, F, size), deskY, k); segs.push({ a: [0, y], b: [W, y], lw: 1.3, alpha: 1 - ramp(t, 3, 4) }); }
  if (t < 24.5) {
    const P = ramp(t, 2.4, 8.2) * (1 - ramp(t, 21.0, 23.4));
    if (P > 0) plates.push({ name: "room", rect: night, a: 1, p: P, f: SCREEN, exp: 1 - 0.28 * ramp(t, 11, 20) });
    const lp = ramp(t, 0.6, 3.6) * (1 - ramp(t, 22.4, 24.4));
    inks.push({ name: "room", rect: night, p: lp, f: [0.5, DESK], alpha: 1 - 0.9 * ramp(t, 6, 8.5) + 0.9 * ramp(t, 21, 22), lw: 1.05 });
  }

  // 7–23.5: agent windows
  const pull = io(ramp(t, 20.8, 23.2)), screen = at(night, SCREEN);
  for (const w of WINS) {
    if (t < w.t0 || pull >= 1) continue;
    const e = out3(ramp(t, w.t0, w.t0 + 0.45));
    let [x, y, ww, hh] = w.img ? [night[0] + w.img[0] * night[2], night[1] + w.img[1] * night[3], w.img[2] * night[2], w.img[3] * night[3]] : [w.frame[0] * W, w.frame[1] * H, w.frame[2] * W, w.frame[3] * H];
    const sc = lerp(0.6, 1, e) * (1 - pull);
    const cx = lerp(lerp(screen[0], x + ww / 2, e), screen[0], pull), cy = lerp(lerp(screen[1], y + hh / 2, e), screen[1], pull);
    wins.push({ x: cx - (ww * sc) / 2, y: cy - (hh * sc) / 2, w: ww * sc, h: hh * sc, title: w.title, alpha: ramp(t, w.t0, w.t0 + 0.2) * (1 - pull * 0.6),
      lines: Math.floor((t - w.t0) * 4.5), dot: w.title.startsWith("Claude") ? "#e8b26a" : "#9fd8a8" });
  }

  // 23.5–38: 大睡理论 — the real chart lands like a print, then is redrawn and keeps going
  const ch = H * 0.84, cw = ch * (size.sleep[0] / size.sleep[1]);
  const drop = out3(ramp(t, 23.4, 24.3));
  const chart = [W / 2 - cw / 2, H / 2 - ch / 2 + (1 - drop) * H * 0.9, cw, ch];
  const cAt = (p) => at(chart, p);
  const leave = ramp(t, 37.6, 39.6);
  if (t >= 23.4 && t < 40) {
    const photo = ramp(t, 23.4, 23.5) * (1 - ramp(t, 25.6, 27.4));
    plates.push({ kind: 1, rect: [chart[0] + 0.012 * H - 8, chart[1] + 0.024 * H - 8, cw + 16, ch + 16], a: photo });
    plates.push({ name: "sleep", rect: chart, a: photo, border: 0.018, sat: 1 - 0.6 * ramp(t, 24.8, 26.4) });
    const draw = io(ramp(t, 25.0, 30.4)), a = 1 - leave;
    const fs = ch * 0.032;
    polys.push({ pts: [cAt([0.0894, 0.217]), cAt([0.0894, 0.791]), cAt([0.984, 0.791])], lw: 1.4, alpha: ramp(t, 25, 25.8) * a, color: INK });
    polys.push({ pts: [cAt([0.839, 0.22]), cAt([0.839, 0.791])], lw: 1, alpha: ramp(t, 29, 30) * a * 0.6, color: INK, dash: [4, 5] });
    const bk = ramp(t, 30.6, 31.1); // the jump of the blue line
    const blue = BLUE_PTS.slice(0, 2).map(cAt);
    blue[1] = cAt([lerp(0.094, 0.83, draw), 0.769]);
    if (bk > 0) blue.push(cAt([0.839, lerp(0.769, 0.27, out3(bk))])), bk > 0.99 && blue.push(cAt([lerp(0.839, 0.966, ramp(t, 31.1, 31.8)), 0.27]));
    polys.push({ pts: blue, lw: 3.2, alpha: ramp(t, 25, 25.6) * a, color: BLUE });
    // red: drawn with the chart, then keeps grinding past it to the edge of the frame
    const n = Math.max(2, Math.floor(draw * (RED_PTS.length - 1)) + 1);
    const red = RED_PTS.slice(0, n).map(cAt);
    const more = ramp(t, 31.8, 37.6);
    if (more > 0) {
      const last = red[red.length - 1], steps = Math.floor(more * 34);
      for (let i = 1; i <= steps; i++) red.push([last[0] + (i / 34) * (W + 20 - last[0]), last[1] - i * ch * 0.004 + (i % 2 ? -1 : 1) * ch * 0.022]);
    }
    const flat = io(ramp(t, 38.2, 40));
    const dawn = cover("room", 1.02, 0.5, 0.5), dawnDesk = dawn[1] + DESK * dawn[3];
    const redF = red.map(([x, y], i) => [lerp(x, (i / (red.length - 1)) * W, flat), lerp(y, dawnDesk, flat)]);
    polys.push({ pts: redF, lw: lerp(2.6, 1.3, flat), alpha: ramp(t, 25, 25.6) * (1 - ramp(t, 40.4, 41.6)), color: flat > 0.5 ? INK : RED });
    for (const [s, p, o] of [["大睡理论", [0.5, 0.075], { size: ch * 0.085, weight: 700, align: "center" }], ["努力半年 vs. 睡半年", [0.5, 0.168], { size: ch * 0.05, weight: 600, align: "center" }],
      ["实验组：每天熬夜爆肝", [0.178, 0.29], { size: fs, weight: 600 }], ["对照组：直接躺平", [0.178, 0.348], { size: fs, weight: 600 }],
      ["GPT-5.6", [0.105, 0.872], { size: fs, weight: 600, align: "center" }], ["GPT-6.3 Astra 发布", [0.86, 0.872], { size: fs, weight: 600, align: "center" }],
      ["唯一需要优化的指标：寿命。", [0.5, 0.962], { size: fs * 0.9, weight: 600, align: "center" }]]) {
      const q = cAt(p); texts.push({ s, x: q[0], y: q[1], ...o, color: INK, alpha: ramp(t, 25.4, 26.6) * a });
    }
    polys.push({ pts: [cAt([0.122, 0.29]), cAt([0.165, 0.29])], lw: 3, alpha: ramp(t, 25.4, 26.6) * a, color: RED });
    polys.push({ pts: [cAt([0.122, 0.348]), cAt([0.165, 0.348])], lw: 3, alpha: ramp(t, 25.4, 26.6) * a, color: BLUE });
  }

  // 39–48: dawn
  if (t >= 38.6) {
    const name = size.roomDawn ? "roomDawn" : "room";
    const dawn = cover("room", 1.02 - 0.02 * ramp(t, 39, 48), 0.5, 0.5);
    inks.push({ name: "roomDawn", rect: dawn, p: ramp(t, 39.4, 42.2), f: [0.5, DESK], alpha: 1 - ramp(t, 44.0, 46.4), lw: 1.05 });
    plates.push({ name, rect: dawn, a: 1, p: ramp(t, 41.2, 46.0), f: WINDOW });
  }

  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const fade = (a, b) => ramp(t, a, a + 0.5) * (1 - ramp(t, b - 0.5, b));
  const caps = [[0.8, 8.0, "凌晨　房间"], [40.0, 47.6, "清晨"]].find(([a, b]) => t >= a && t < b);
  return {
    bg: [0.02, 0.02, 0.02], plates, inks, segs, polys, texts, wins, grain: 0.08,
    sub: sub ? { text: sub[2], a: fade(sub[0], sub[1]) } : null,
    cap: caps ? { text: caps[2], a: fade(caps[0], caps[1]) } : null,
  };
}
