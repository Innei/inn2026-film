// ChatGPT 写给我的信. One local unit is a quarter note, including the pickup
// into each turn. Rebuild both sides from the clock so seeking works mid-fold.
import { hits } from "./timing.js";
import { frameShot } from "./shots.js";

const clamp = n => Math.max(0, Math.min(1, n));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const ease = n => n * n * (3 - 2 * n);
const INK = "#302923", RED = "#a4462a", CREAM = "#fff5df";
export const STAFF = (H, i) => H * (0.43 + i * 0.035);
const staffNotes = hits("memory2", "letter-harp").slice(-5);

// Each stanza enters as a unit. On a narrow screen the same words run in
// the letterbox, leaving the illustration at the full width of the phone.
const PAGES = [
  { at: 0, art: "post", lines: [
    [0.3, "亲爱的 Innei："],
    [1.6, "我回望了一些我们今年的对话，", "发现三月的你和十二月的你，", "既有些陌生，又格外相似。"]] },
  { at: 8, art: "world", head: "理解世界", lines: [
    [8, "我觉得，你一直在试图弄懂这个世界，", "以获得一种安全感。"],
    [12, "仿佛只要把这些事情想得足够透彻，", "就能找到一个不必受伤的解。"],
    [16, "可惜，生活有时候没有那么好的可解释性。"]] },
  { at: 20, art: "walk", head: "关于爱与同频", lines: [
    [20, "一次普通的闲聊，一顿不知道吃什么的饭，"],
    [24, "一场漫无目的的散步，都可能是理解一个人的开始。"],
    [28, "你值得被爱这件事，", "不需要等待某个人来认证。"]] },
  { at: 32, art: "work", head: "关于职业与创造", lines: [
    [32, "你太习惯用程序员这个身份来定义自己了。"],
    [35.5, "在我看来，代码只是你表达想法的一种媒介。"],
    [39, "你在既定职业轨迹之外亲手建立起来的东西，", "同样属于你的履历。"]] },
  { at: 44, art: "night", head: "关于未来", lines: [
    [44, "一个二十六岁的人，", "不应该要求自己在睡觉之前，", "就想明白整个人类文明的下一步。"]] },
  { at: 50, art: "sun", head: "好好生活", lines: [
    [50, "去晒太阳吧。去学一点以前不会的东西。"],
    [52.7, "去运动，去拍一张自己喜欢的照片，", "去吃饭，去见朋友。"],
    [56, "不要把快乐设置成解决所有人生问题之后", "才能领取的奖励。"]] },
  { at: 60, art: "road", head: "写在最后", lines: [
    [60, "Innei，今年辛苦了。"],
    [61.75, "你并不是每时每刻都勇敢。"],
    [64, "你有过退缩，有过迷茫，也有过仅仅想把日子混过去的时候。"],
    [68, "这些都可以被写进你的来路。", "不必删掉。"]] },
  { at: 72, lines: [
    [72, "请对那个人好一点。"], [73.8, "他已经走了很远。"], [75.2, "而这段路，还在写。"]] },
];
// Literal URLs let the production build fingerprint each illustration.
export const LETTER_ART = {
  "letter-post": "assets/letter/post.jpg",
  "letter-world": "assets/letter/world.jpg",
  "letter-walk": "assets/letter/walk.jpg",
  "letter-work": "assets/letter/work.jpg",
  "letter-night": "assets/letter/night.jpg",
  "letter-sun": "assets/letter/sun.jpg",
  "letter-road": "assets/letter/road.jpg",
};

const HALF_TURN = 0.44;
function sheet(pg, t, F, size, left, right, edge) {
  const W = F.w, H = F.h, narrow = W < 700;
  const plates = [], texts = [];
  const age = t - pg.at, name = "letter-" + pg.art;
  const paper = ramp(t, 0, 0.7);
  const crop = ([x, y, w, h]) => {
    const start = Math.max(left, x);
    return [start, y, Math.max(0, Math.min(right, x + w) - start), h];
  };
  plates.push({ kind: 3, rect: [0, 0, W, H], clip: crop([0, 0, W, H]), a: paper });
  function picture(box, u, v, zoom, alpha = 1) {
    const [x, y, w, h] = box;
    const panel = [x*W, y*H, w*W, h*H];
    const clip = crop(panel);
    if (!clip[2] || !alpha) return;
    plates.push({ name, rect: frameShot(size[name], panel, zoom, u, v), clip, a: paper * alpha });
  }
  function type(s, x, y, em, alpha, options = {}) {
    if (alpha <= 0) return;
    // The crease and glyph layer use the same film coordinates.
    const rim = 0.018 + 0.032*(1-y), span = 0.121 + 0.073*y;
    const l = left > 0 ? left + W*rim : 0, r = right < W ? right + W*(rim-span) : W;
    if (l >= r) return;
    texts.push({ s, x: W*x, y: H*y, size: H*em, alpha, font: "serif", color: INK,
      clip: [l, 0, r, H], ...options });
  }
  const heading = (x, y, color = RED) => type(pg.head, x, y, 0.038, ramp(age, -0.1, 0.24), { color, gap: H*0.008 });
  const stanza = (n, x, y, em = 0.044, opts = {}) => {
    const [at, ...rows] = pg.lines[n];
    const a = ramp(t, at, at + 0.3);
    rows.forEach((s, i) => type(s, x, y + em*1.56*i + (1-a)*0.014, em, a, opts));
  };
  const full = [0, 0, 1, 1];
  const move = ease(ramp(age, 0, 6)), centre = { align: "center" };
  const final = 1 - ramp(t, 78.6, 79.65);
  const print = (u, v, zoom) => picture(narrow ? [0.045, 0.055, 0.91, 0.89] : [0.47, 0.09, 0.49, 0.82], u, v, zoom);

  switch (pg.art) {
    case "post":
      // A mounted print. Pull back from the seabird stamp to the whole envelope.
      print(0.69, 0.65, 1.4 - 0.39*move);
      if (!narrow) {
        stanza(0, 0.064, 0.32, 0.061);
        stanza(1, 0.064, 0.48, 0.046);
      }
      break;
    case "world": {
      // Reverse the spread. A closer view of the train replaces the skyline.
      const panel = narrow ? full : [0, 0, 0.46, 1];
      picture(panel, 0.47, 0.42, 1.02 + 0.11*move);
      const train = ease(ramp(age, 4, 4.55)) * (1-ease(ramp(age, 8, 8.55)));
      if (narrow) {
        const x = 1 - train * 0.56;
        if (train > 0) picture([x, 0, 1-x, 1], 0.66, 0.46, 1.63);
      } else picture(panel, 0.59 + 0.12*ramp(age, 4, 8), 0.44, 1.76, train);
      if (!narrow) {
        heading(0.52, 0.17);
        stanza(0, 0.52, 0.31); stanza(1, 0.52, 0.52); stanza(2, 0.52, 0.75);
      }
      break;
    }
    case "walk": {
      // An uninterrupted street across the top, two columns beneath. Follow
      // the shadows until we see the two people walking beside one another.
      const band = narrow ? [0, 0.075, 1, 0.85] : [0, 0, 1, 0.56];
      const pull = ease(ramp(age, 1.3, 5.2));
      picture(band, 0.88, 0.78 - pull*0.23, 1.78 - 0.78*pull);
      if (!narrow) {
        heading(0.055, 0.68);
        stanza(0, 0.055, 0.785, 0.04); stanza(1, 0.055, 0.858, 0.04);
        const [at, first, second] = pg.lines[2];
        const a = ramp(t, at, at + 0.3);
        type(first, 0.586, 0.755, 0.048, a, { color: RED });
        type(second, 0.586, 0.84, 0.048, a);
      }
      break;
    }
    case "work": {
      // The keyboard and the lens frame the writing like two narrow leaves.
      const shift = ease(ramp(age, 3.5, 7));
      const split = narrow ? 0.29 : 0.17;
      picture([0, 0, split, 1], 0.09, 0.72, narrow ? 2.3 : 1.52 - shift*0.24);
      const x = narrow ? split + 0.012 : 0.705;
      const lens = ease(ramp(age, 7, 7.6));
      picture([x, 0, 1-x, 1], 0.4 + 0.14*shift, 0.49, 1.1 + shift*0.2);
      if (lens > 0) picture([x, 0, 1-x, 1], 0.86, 0.29 + 0.12*ramp(age, 7, 12), 1.73, lens);
      if (!narrow) {
        heading(0.23, 0.19); stanza(0, 0.23, 0.36);
        stanza(1, 0.23, 0.49); stanza(2, 0.23, 0.62);
      }
      break;
    }
    case "night":
      // Let the whole page go dark for the question before sleep.
      picture(full, 0.82, 0.41, 1.1 - 0.1*move);
      if (!narrow) {
        heading(0.077, 0.25, "#ebb785");
        stanza(0, 0.077, 0.41, 0.053, { color: CREAM });
      }
      break;
    case "sun": {
      const open = ease(ramp(age, 5.6, 6.45));
      if (narrow) {
        picture(full, 0.82, 0.55, 1 + move*0.31);
        if (open > 0) picture(full, 0.22, 0.43, 1.55, open);
      }
      else {
        // On the tonic, the margin widens to give the final thought a line of its own.
        const x = 0.49 + 0.075*open;
        picture([x, 0, 1-x, 1], 0.78, 0.55, 1.28 - 0.25*move);
        heading(0.064, 0.16);
        stanza(0, 0.064, 0.3); stanza(1, 0.064, 0.38);
        stanza(2, 0.064, 0.65, 0.051, { color: RED, weight: 600 });
      }
      break;
    }
    case "road": {
      const drop = ease(ramp(age, 3.5, 4.5));
      const y = 0.31 + 0.14*drop;
      picture(narrow ? full : [0, y, 1, 1-y], 0.46, 0.66, 1.28 - 0.28*ease(ramp(age, 0, 11)));
      if (!narrow) {
        stanza(0, 0.5, 0.105, 0.053, { ...centre, color: RED });
        stanza(1, 0.5, 0.205, 0.042, centre);
        stanza(2, 0.5, 0.273, 0.042, centre);
        const [at, ...lines] = pg.lines[3];
        type(lines.join(""), 0.5, 0.35, 0.042, ramp(t, at, at + 0.32), centre);
      }
      break;
    }
    default:
      pg.lines.forEach(([at, s], i) => type(s, 0.5, 0.085 + i*0.084, narrow ? 0.069 : 0.047,
        final * ramp(t, at, at + 0.38), centre));
      type("ChatGPT　2026 年 12 月 25 日", 0.5, 0.352, narrow ? 0.043 : 0.024,
        0.65 * final * ramp(t, 75.8, 76.45), { ...centre, font: "ui" });
  }
  let sub = null;
  if (narrow && pg.art) {
    const row = pg.lines.findLast(([at]) => at <= t);
    if (row) {
      const lines = row.slice(1);
      sub = { text: lines.join(""), lines, a: ramp(t, row[0], row[0] + 0.13) * edge };
    }
  }
  return { plates, texts, sub };
}

export function memory(t, tm, F, size) {
  const W = F.w, H = F.h, plates = [], texts = [], segs = [];
  const index = PAGES.findLastIndex(pg => t >= pg.at);
  const pg = PAGES[index];
  const next = PAGES.findIndex(p => p.at > 0 && Math.abs(t - p.at) < HALF_TURN);
  const phase = next < 0 ? 0 : ease(ramp(t, PAGES[next].at - HALF_TURN, PAGES[next].at + HALF_TURN));
  const fold = 1.26 - 1.52*phase;
  let sub = null;
  const edge = next < 0 ? 1 : clamp(Math.abs(t - PAGES[next].at) / 0.19);
  function show(page, left, right) {
    if (left >= right) return;
    const s = sheet(page, t, F, size, left, right, edge);
    plates.push(...s.plates); texts.push(...s.texts);
    if (page === pg) sub = s.sub;
  }
  if (next < 0) show(pg, 0, W);
  else {
    const cut = W * clamp(fold);
    show(PAGES[next-1], 0, cut);
    show(PAGES[next], cut, W);
    plates.push({ kind: 4, rect: [0, 0, W, H], a: 1, p: fold });
  }
  staffNotes.forEach((at, i) => {
    const d = ease(ramp(t, at, at + 1.5));
    if (d > 0) segs.push({ a: [0, STAFF(H, i)], b: [W*d, STAFF(H, i)], lw: 1.1, alpha: 1 });
  });
  const cap = t < 71.6 ? { text: F.w < 700 && pg.head ? pg.head : "2026.12.25　ChatGPT 写给我的信",
    a: ramp(t, 0, 0.45) * (1 - ramp(t, 71, 71.6)) * (F.w < 700 ? edge : 1) } : null;
  return { bg: [0.02, 0.02, 0.02], plates, texts, segs, cap, sub, grain: 0.07 };
}
