// 一 · 被偷走的闲暇 — one window, one night. A night in the room of act one from dusk to three in the morning:
// across the street the lights go out one by one as other people finish work, eat, sleep; only his lamp stays on.
// The agent windows stay inside his monitor and multiply on the score's agent notes. The orange time code in the
// corner is the camera date stamp's sibling. 大睡理论 lands on the desk as a print, and the night goes on.
import { hits } from "./timing.js";
import { horizonAt } from "./prologue.js";
import { LIGHTS } from "./lights.js";
import { clock } from "./clock.js";
export const IDLE = {
  images: { room: "assets/room-night.jpg", roomDusk: "assets/room-dusk.jpg", room3am: "assets/room-3am.jpg", roomDawn: "assets/room-dawn.jpg", sleep: "assets/photos/sleep.jpg" },
  lines: { room: "lines/room.json", roomDawn: "lines/room-dawn.json" },
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const out3 = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
export const DESK = 0.673, SCREEN = [0.875, 0.31];
const SUBS = [
  [1.6, 6.8, "那原来要工作八个小时的那个人，有因此早点下班吗？"],
  [7.4, 11.6, "我想了一下，就我自己而言，好像也没有。"],
  [12.4, 17.4, "一个 Agent 还在跑，等着也是等着，干脆再开一个去做其他的事情。"],
  [17.8, 22.8, "经常切回来还要先看一下刚才在做什么，发错对话也是常有的事。"],
  [23.3, 29.6, "AI 可以 24 小时不停地工作，而作为人类的我们，却要不断地去追赶 AI 的工作进度。"],
  [29.8, 36.2, "现在花上几个月时间反复迭代的东西，可能睡上半年，等下一个模型出来，一句话就能做得更好。"],
  [36.4, 40.6, "我其实挺认同的，只是自己依然做不到。"],
  [42.1, 47.4, "到底谁才是谁的奴隶呢？"],
];
// minutes after 18:00 at each moment of the act
export const NIGHT = [[0, 30], [8, 100], [13, 235], [20, 330], [26, 552], [36, 580], [48, 610]];
// the agent windows open on the score's agent notes, all inside the monitor
const ON = [...hits("idle", "agents-keys"), ...hits("idle", "agents-pizz")].sort((a, b) => a - b);
const sleepAt = hits("idle", "red-line")[2], backAt = hits("idle", "dawn-wash")[0];
const TITLES = ["Lody iOS · E2E 验证", "喵旅 · App Store 提审", "Yohaku · 富文本编辑器", "観測 · 行情", "流儀 · 画板"];
// window slots on the monitor, in room-image coordinates
const SLOTS = [[0.792, 0.12], [0.81, 0.17], [0.83, 0.22], [0.8, 0.27], [0.825, 0.31]];
export function idle(t, tm, F, size) {
  const W = F.w, H = F.h;
  const cover = (name, s, u, v) => {
    const [iw, ih] = size[name] || size.room, sc = Math.max(W / iw, H / ih) * s, w = iw * sc, h = ih * sc;
    return [Math.min(0, Math.max(W - w, W / 2 - u * w)), Math.min(0, Math.max(H - h, H / 2 - v * h)), w, h];
  };
  const plates = [{ kind: 3, rect: [0, 0, W, H], a: 1 }], inks = [], segs = [], texts = [], wins = [], rects = [];
  // Cut between the monitor, the hand and the windows across the street. All the overlays
  // use the same image-space transform, including the individual lights switching off.
  const room = t >= ON[8] && t < ON[19] ? cover("room", 2.08 + 0.12 * ramp(t, ON[8], ON[19]), 0.84, 0.265)
    : t >= ON[19] && t < 21 ? cover("room", 2.0, 0.25, 0.58)
    : t >= 21 && t < 27 ? cover("room", 1.75, 0.46, 0.29)
    : t >= 36.4 && t < backAt ? cover("room", 1.8, 0.69, 0.65)
    : cover("room", 1.02, 0.5, 0.5);
  const at = (p) => [room[0] + p[0] * room[2], room[1] + p[1] * room[3]];
  const has = (n) => !!size[n];

  // 0–8: the horizon lands on the desk edge; the room is drawn, then lit from the screen — at dusk
  const deskY = room[1] + DESK * room[3];
  if (t < 4) { const k = io(ramp(t, 0, 2.6)); segs.push({ a: [0, lerp(horizonAt(26, F, size), deskY, k)], b: [W, lerp(horizonAt(26, F, size), deskY, k)], lw: 1.3, alpha: 1 - ramp(t, 3, 4) }); }
  inks.push({ name: "room", rect: room, p: ramp(t, 0.6, 3.6), f: [0.5, DESK], alpha: 1 - 0.95 * ramp(t, 6, 8.5), lw: 1.05 });
  const dusk = has("roomDusk") ? "roomDusk" : "room", P = ramp(t, 2.4, 8.2);
  plates.push({ name: dusk, rect: room, a: 1, p: P, f: SCREEN });
  // 8–13: dusk to night; 13–26: across the street the lights go out one by one; then three in the morning
  const toNight = ramp(t, 8.5, 12.5);
  if (toNight > 0) plates.push({ name: "room", rect: room, a: toNight });
  if (LIGHTS.length && t >= 12.5) {
    LIGHTS.forEach(([u, v, w, h, color, k], i) => {
      const off = 13 + k * 12.5, a = ramp(t, off, off + 0.25) * (1 - ramp(t, 26.4, 27.2));
      if (a > 0) rects.push({ x: room[0] + u * room[2], y: room[1] + v * room[3], w: w * room[2], h: h * room[3], color: color === "#020409" ? "#0c1626" : color, alpha: a * 0.9 });
    });
  }
  const late = has("room3am") ? ramp(t, LIGHTS.length ? 26.2 : 14, LIGHTS.length ? 27.2 : 26) : 0;
  if (late > 0) plates.push({ name: "room3am", rect: room, a: late });

  // the agent windows: they stay on his monitor; after the fifth, each note brings another one to the front
  const nOpen = ON.filter((x) => t >= x).length, front = nOpen <= 5 ? nOpen - 1 : (nOpen - 1) % 5;
  const fade = 1 - ramp(t, 29.6, 30.6) + ramp(t, 36.4, 37.4);
  SLOTS.forEach(([u, v], i) => {
    if (t < ON[i] || fade <= 0) return;
    const e = out3(ramp(t, ON[i], ON[i] + 0.35)), [x, y] = at([u, v]), w = room[2] * 0.1, h = room[3] * 0.13;
    const z = i === front ? 1 : 0.8;
    wins.push({ x: x + (1 - e) * w * 0.2, y: y + (1 - e) * h * 0.2, w: w * lerp(0.6, 1, e), h: h * lerp(0.6, 1, e), title: TITLES[i], alpha: e * z * fade * 0.92,
      lines: Math.floor((t - ON[i]) * 4.5), dot: i === front ? "#e8b26a" : "#9fd8a8" });
  });
  // put the front one last so it draws on top
  const fi = wins.findIndex((w) => w.dot === "#e8b26a"); if (fi >= 0) wins.push(wins.splice(fi, 1)[0]);

  // 30–36.4: 大睡理论 lands on the desk as a print; the room dims behind it
  const pa = ramp(t, sleepAt, sleepAt + 0.1) * (1 - ramp(t, 35.9, 36.4));
  if (pa > 0) {
    const ch = H * (0.73 + 0.07 * ramp(t, 31.3, 36)), cw = ch * (size.sleep[0] / size.sleep[1]), drop = out3(ramp(t, sleepAt, sleepAt + 0.9));
    const r = [W * 0.5 - cw / 2, H * 0.46 - ch / 2 + (1 - drop) * H * 0.9, cw, ch];
    plates.push({ kind: 1, rect: [-H, -H, W + H * 2, H * 3], a: pa });
    plates.push({ kind: 1, rect: [r[0] + 0.012 * H - 8, r[1] + 0.024 * H - 8, cw + 16, ch + 16], a: pa });
    plates.push({ name: "sleep", rect: r, a: pa, border: 0.018 });
  }

  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const sf = (a, b) => ramp(t, a, a + 0.45) * (1 - ramp(t, b - 0.45, b));
  return { bg: [0.02, 0.02, 0.02], plates, inks, segs, texts, wins, rects, grain: 0.08,
    sub: sub ? { text: sub[2], a: sf(sub[0], sub[1]) } : null,
    stamp: { text: clock(t, NIGHT), a: ramp(t, 2.0, 3.0) },
    cap: t > 2.2 && t < 9 ? { text: "被偷走的闲暇", a: sf(2.2, 9) } : null };
}
