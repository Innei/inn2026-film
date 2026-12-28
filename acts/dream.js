// Act 3 → 4 (meals → dream → dinner → letter) and the chat used again in 记忆的残片.
// This is the approved 56-second sample, unchanged; film.js plays it through a time warp to fit the music.
export const DURATION = 56;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const out3 = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
const mix2 = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const mixR = (p, q, k) => p.map((v, i) => lerp(v, q[i], k));

export const PRINTS = ["215-27", "220-41", "215-08", "215-17", "220-37", "215-24", "220-21", "215-32", "215-00"];
const SPOTS = [[.25,.46,-5],[.73,.52,4],[.43,.38,-2],[.61,.6,6],[.3,.64,3],[.79,.36,-4],[.52,.56,-6],[.37,.43,5],[.66,.44,-3]];
const DEAL = [9.9, 10.75, 11.45, 12.05, 12.6, 13.1, 13.55, 13.95, 14.3];

// Shared elements, in image coordinates (0..1)
const GYU = [[[.50,.735],[1.0,.535]], [[.525,.765],[1.0,.585]]];
const PENCIL = [[.619,.663],[.709,.722]];
const HIS = [[[.225,.849],[.419,.789]], [[.228,.889],[.42,.815]]];
const HERS = [[[.622,.593],[.766,.55]], [[.625,.605],[.77,.565]]];
const SW_CLASS = [.28, 0, .46, .57], SW_DINNER = [.335, 0, .48, .48];

export const SUBS = [
  [7.6, 10.4, "结果轮到我自己，连我写过这么一段话都完全不记得了。"],
  [11.2, 15.4, "如果我也生活在这里，每天会做些什么。"],
  [27.0, 31.2, "春天的时候做了一个梦，梦到了初中时候的场景。"],
  [31.6, 35.6, "醒来之后，想起了初中和我同班两年、做过一阵同桌的女生。"],
  [41.0, 45.4, "和她聊天、吃饭都很轻松，不用去想下一句该说些什么。"],
  [45.8, 49.4, "基本上每次都是我主动去找她聊天，约她出来吃饭。"],
  [49.6, 52.0, "后来也就放弃了。"],
];
export const CAPS = [
  [0.4, 9.8, "2026.12　三亚"],
  [10.2, 19.0, "2026.06 — 09　东京 · 关西"],
  [25.6, 35.4, "春天　梦"],
  [39.8, 51.0, "那几个月"],
];
export const LETTER = [[52.8, "谢谢你那几个月陪我吃的那些饭。"], [53.7, "认识你挺好的。"], [54.6, "祝你一直开心快乐。"]];
export const ASK = "我今年有观影或者玩了什么游戏吗？";
export const REPLY = [
  [4.7, "我翻了一下你个人空间里的动态。"],
  [5.5, "二月　《年少有为》"],
  [6.1, "三月　《今夜，就算这份爱恋从世界上消失》"],
  [6.8, "　　　看完你还说，女主需要优化一下上下文压缩的 Prompt。", true],
  [7.9, "五月　重温《命运石之门 0》"],
];

function compose(t, tm, F, size) {
  const W = F.w, H = F.h;
  const cover = (name, s, u, v) => {
    const [iw, ih] = size[name], sc = Math.max(W / iw, H / ih) * s, w = iw * sc, h = ih * sc;
    const x = Math.min(0, Math.max(W - w, W / 2 - u * w)), y = Math.min(0, Math.max(H - h, H / 2 - v * h));
    return [x, y, w, h];
  };
  const at = (r, p) => [r[0] + p[0] * r[2], r[1] + p[1] * r[3]];
  const plates = [], inks = [], segs = [], wisps = [];
  let bg = [0.02, 0.02, 0.02];

  // 1 · 问 — the chat (DOM), on black
  const chat = { a: 1 - ramp(t, 9.5, 10.7), scale: 1 - 0.03 * ramp(t, 9.5, 10.7) };

  // 2 · 饭 — prints dealt onto a dark table, the last one becomes the frame
  const table = ramp(t, 9.7, 10.9) * (1 - ramp(t, 20.2, 22.2));
  const surface = table;
  if (surface > 0) bg = [lerp(0.02, 0.085, surface), lerp(0.02, 0.072, surface), lerp(0.02, 0.06, surface)];
  const fadeOthers = 1 - ramp(t, 15.8, 17.4);
  PRINTS.forEach((name, i) => {
    const t0 = DEAL[i]; if (t < t0 || fadeOthers <= 0) return;
    const e = out3(ramp(t, t0, t0 + 0.65)), [iw, ih] = size[name];
    const ph = H * (ih > iw ? 0.66 : 0.56), pw = ph * (iw / ih), sc = lerp(1.07, 1, e);
    const [cx, cy, deg] = SPOTS[i];
    const rot = ((deg + (1 - e) * (i % 2 ? 9 : -9)) * Math.PI) / 180;
    const x = cx * W - (pw * sc) / 2, y = cy * H - (ph * sc) / 2 + (1 - e) * 0.9 * H;
    const a = ramp(t, t0, t0 + 0.06) * fadeOthers;
    plates.push({ kind: 1, rect: [x + 0.01 * H - 8, y + 0.022 * H - 8, pw * sc + 16, ph * sc + 16], rot, a });
    plates.push({ name, rect: [x, y, pw * sc, ph * sc], rot, a, border: 0.022 });
  });

  // the gyudon print: dealt, straightened, grown into the frame
  const gt0 = 14.75;
  const gcam = (tt) => cover("215-31", 1 + 0.1 * io(ramp(tt, 18.4, 25.5)), lerp(0.5, 0.62, io(ramp(tt, 18.4, 25.5))), lerp(0.5, 0.6, io(ramp(tt, 18.4, 25.5))));
  let gRect = null;
  if (t >= gt0 && t < 26.2) {
    const e = out3(ramp(t, gt0, gt0 + 0.7)), [iw, ih] = size["215-31"];
    const ph = H * 0.64, pw = ph * (iw / ih);
    const print = [0.53 * W - pw / 2, 0.5 * H - ph / 2 + (1 - e) * 0.9 * H, pw, ph];
    const k = io(ramp(t, 15.8, 18.4));
    gRect = mixR(print, gcam(t), k);
    const rot = (lerp(2 + (1 - e) * 10, 0, k) * Math.PI) / 180;
    const photoA = ramp(t, gt0, gt0 + 0.08) * (1 - ramp(t, 20.4, 22.4));
    const sat = 1 - 0.92 * ramp(t, 19.6, 21.6), exp = 1 + 0.12 * ramp(t, 20.2, 22.8);
    plates.push({ kind: 1, rect: [gRect[0] + 0.012 * H - 8, gRect[1] + 0.024 * H - 8, gRect[2] + 16, gRect[3] + 16], rot, a: (1 - k) * photoA });
    plates.push({ name: "215-31", rect: gRect, rot, a: photoA, sat, exp, border: 0.022 * (1 - k) });
  }

  // 3 · paper — everything after the photo is drawn on paper
  const paper = ramp(t, 19.8, 22.0);
  if (paper > 0) plates.push({ kind: 3, rect: [0, 0, W, H], a: paper });
  if (gRect && t >= 19.6) {
    const p = ramp(t, 19.8, 22.4) * (1 - ramp(t, 22.9, 24.7));
    inks.push({ name: "gyudon", rect: gRect, p, f: [0.75, 0.65], lw: 1.05 });
  }

  // classroom
  const cRect = cover("classroom", 1.07 - 0.07 * io(ramp(t, 24, 36)), 0.5, lerp(0.53, 0.5, ramp(t, 24, 36)));
  const pencilF = [0.664, 0.69];
  if (t >= 23.2 && t < 39) {
    const P = ramp(t, 26.4, 31.4) * (1 - ramp(t, 35.6, 37.6));
    if (P > 0) plates.push({ name: "classroom", rect: cRect, a: 1, p: P, f: pencilF, swa: 1, sw: SW_CLASS });
    const lp = ramp(t, 24.0, 27.0) * (1 - ramp(t, 37.0, 38.8));
    const la = 1 - 0.88 * ramp(t, 29.4, 31.6) * (1 - ramp(t, 35.4, 36.4));
    inks.push({ name: "classroom", rect: cRect, p: lp, f: pencilF, alpha: la, lw: 1.05 });
  }

  // dinner
  const dRect = cover("dinner", 1 + 0.045 * ramp(t, 38, 56), 0.5, 0.55);
  if (t >= 37.6) {
    const P1 = ramp(t, 39.6, 43.6);
    const fHis = t >= 47.2;
    const P = fHis ? 1 - 0.44 * io(ramp(t, 47.4, 50.8)) - 0.56 * ramp(t, 51.0, 53.0) : P1;
    if (P > 0) plates.push({ name: "dinner", rect: dRect, a: 1, p: P, f: fHis ? [0.1, 0.76] : [0.5, 0.72], swa: 1, sw: SW_DINNER });
    const lp = ramp(t, 37.8, 40.2) * (1 - ramp(t, 51.4, 53.4));
    const la = 1 - 0.86 * ramp(t, 42, 44) * (1 - 0.9 * ramp(t, 47.2, 48.6));
    inks.push({ name: "dinner", rect: dRect, p: lp, f: fHis ? [0.1, 0.76] : [0.5, 0.72], alpha: la, lw: 1.05 });
    const steam = ramp(t, 42.5, 44.5) * (1 - ramp(t, 47.6, 49.5));
    for (const p of [[0.29, 0.6], [0.53, 0.62], [0.76, 0.59]]) { const q = at(dRect, p); wisps.push([q[0], q[1], H * 0.16, steam * 0.55]); }
  }

  // the one object that crosses every scene: chopsticks → pencil → two pairs of chopsticks
  const g = gRect ? GYU.map((s) => s.map((p) => at(gRect, p))) : null;
  const pen = PENCIL.map((p) => at(cRect, p));
  if (g && t >= 21.4 && t < 26.2) {
    const k = io(ramp(t, 23.6, 26.0)), a = ramp(t, 21.4, 22.3);
    g.forEach((s) => segs.push({ a: mix2(s[0], pen[0], k), b: mix2(s[1], pen[1], k), lw: lerp(2.1, 2.6, k), alpha: a }));
  }
  if (t >= 26.0 && t < 37.2) {
    const a = 1 - ramp(t, 28.6, 29.8) + ramp(t, 35.8, 36.6);
    segs.push({ a: pen[0], b: pen[1], lw: 2.6, alpha: clamp(a) });
  }
  if (t >= 37.2) {
    const k = io(ramp(t, 37.2, 39.4));
    for (const [pair, fade] of [[HIS, 1 - ramp(t, 42.0, 43.6)], [HERS, 1 - ramp(t, 41.6, 43.0)]])
      pair.forEach((s) => { const e = s.map((p) => at(dRect, p));
        segs.push({ a: mix2(pen[0], e[0], k), b: mix2(pen[1], e[1], k), lw: lerp(2.6, 2.0, k), alpha: fade }); });
  }

  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const cap = CAPS.find(([a, b]) => t >= a && t < b);
  const fadeIn = (a, b) => ramp(t, a, a + 0.5) * (1 - ramp(t, b - 0.5, b));
  return {
    bg, plates, inks, segs, wisps, chat,
    sub: sub ? { text: sub[2], a: fadeIn(sub[0], sub[1]) } : null,
    cap: cap ? { text: cap[2], a: fadeIn(cap[0], cap[1]) } : null,
    letter: LETTER.map(([a]) => ramp(t, a, a + 1.1)),
    grain: t < 10 ? 0.05 : 0.09,
  };
}

// part "story": prints → dream → dinner → letter.  part "chat": the chat on black.
export function dream(t, tm, F, size, part) {
  const s = compose(t, tm, F, size);
  if (part === "chat") {
    const keepSub = s.sub && s.sub.text === SUBS[0][2], keepCap = s.cap && s.cap.text === CAPS[0][2];
    return { bg: [0.02, 0.02, 0.02], plates: [], inks: [], segs: [], wisps: [], chat: s.chat,
      sub: keepSub ? s.sub : null, cap: keepCap ? s.cap : null, grain: 0.05 };
  }
  s.chat = { a: 0, scale: 1 };
  if (s.sub && s.sub.text === SUBS[0][2]) s.sub = null;
  if (s.cap && s.cap.text === CAPS[0][2]) s.cap = null;
  return s;
}
