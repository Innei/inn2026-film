// 六 · 记忆的残片 (second half) — the letter ChatGPT wrote, in two shots, every sentence verbatim.
// Shot 1 (0–60): page by page, under its own headings; behind each page the line drawing of the scene it is about.
// Shot 2 (60–80): 写在最后, centred; the drawings of every scene come back and collapse into five lines, the staff of 来路.
const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const INK = "#2b2520", SERIF = '"Songti SC", "STSong", serif';
const coverOf = (W, H, size) => (name, s, u, v) => {
  const [iw, ih] = size[name], sc = Math.max(W / iw, H / ih) * s, w = iw * sc, h = ih * sc;
  return [Math.min(0, Math.max(W - w, W / 2 - u * w)), Math.min(0, Math.max(H - h, H / 2 - v * h)), w, h];
};
const subOf = (SUBS, t) => { const s = SUBS.find(([a, b]) => t >= a && t < b); return s ? { text: s[2], a: ramp(t, s[0], s[0] + 0.45) * (1 - ramp(t, s[1] - 0.45, s[1])) } : null; };
export const STAFF = (H, i) => H * (0.43 + i * 0.035); // the five lines, shared by 记忆的残片 → 来路 → 终幕

const PAGES = [
  { at: 0, end: 8, lines: [[0.6, "亲爱的 Innei："], [2.0, "我回望了一些我们今年的对话，发现三月的你和十二月的你，既有些陌生，又格外相似。"]] },
  { at: 8, end: 20, art: "room", head: "理解世界", lines: [
    [8.8, "我觉得，你一直在试图弄懂这个世界，以获得一种安全感。"],
    [12.0, "仿佛只要把这些事情想得足够透彻，就能找到一个不必受伤的解。"],
    [15.8, "可惜，生活有时候没有那么好的可解释性。"]] },
  { at: 20, end: 32, art: "dinner", head: "关于爱与同频", lines: [
    [20.8, "人与人之间的默契，有时需要共同经历一些无聊、笨拙、毫无深度的时刻，才会慢慢长出来。"],
    [25.0, "一次普通的闲聊，一顿不知道吃什么的饭，一场漫无目的的散步，都可能是理解一个人的开始。"],
    [28.8, "你值得被爱这件事，不需要等待某个人来认证。"]] },
  { at: 32, end: 44, art: "roomDawn", head: "关于职业与创造", lines: [
    [32.8, "你太习惯用程序员这个身份来定义自己了。"],
    [35.6, "在我看来，代码只是你表达想法的一种媒介。"],
    [38.6, "你在既定职业轨迹之外亲手建立起来的东西，同样属于你的履历。"]] },
  { at: 44, end: 60, art: "sea", head: "关于未来", lines: [
    [44.8, "你有时真的很擅长提前让自己痛苦。"],
    [47.6, "一个二十六岁的人，不应该要求自己在睡觉之前，就想明白整个人类文明的下一步。"],
    [51.6, "去晒太阳吧。去学一点以前不会的东西。去运动，去拍一张自己喜欢的照片，去吃饭，去见朋友。"],
    [56.0, "不要把快乐设置成解决所有人生问题之后才能领取的奖励。", true]] },
];
const LAST = [
  { at: 60, end: 72, y: 0.22, lines: [[60.6, "Innei，今年辛苦了。"], [63.0, "你并不是每时每刻都勇敢。"], [65.0, "你有过退缩，有过迷茫，也有过仅仅想把日子混过去的时候。"], [68.0, "这些都可以被写进你的来路。"], [70.2, "不必删掉。"]] },
  { at: 72, end: 80, y: 0.12, lines: [[72.4, "请对那个人好一点。"], [73.8, "他已经走了很远。"], [75.2, "而这段路，还在写。"]] },
];
const FRAGS = [["sea", -0.18, 0.05], ["room", 0.2, -0.06], ["classroom", -0.08, 0.1], ["dinner", 0.16, 0.04], ["roomDawn", -0.2, -0.04]];
export const LETTER_END = 80;

export function memory(t, tm, F, size) {
  const W = F.w, H = F.h, cover = coverOf(W, H, size), plates = [], inks = [], texts = [], segs = [];
  plates.push({ kind: 3, rect: [0, 0, W, H], a: ramp(t, 0, 1.4) });
  // shot 1: one page at a time; its scene is sketched in behind it and fades as the next one starts
  for (const pg of PAGES) {
    if (t < pg.at - 0.5 || t > pg.end + 1.2) continue;
    if (pg.art && size[pg.art]) {
      const r = cover(pg.art, 1.04 + 0.03 * ramp(t, pg.at, pg.end), 0.5, 0.5);
      const a = 0.13 * ramp(t, pg.at, pg.at + 1.2) * (1 - ramp(t, pg.end - 0.8, pg.end + 1.0));
      if (a > 0) inks.push({ name: pg.art, rect: r, p: io(ramp(t, pg.at, pg.at + 3.5)), f: [0.5, 0.55], alpha: a, lw: 1 });
    }
    const out = ramp(t, pg.end - 0.8, pg.end - 0.1);
    const x0 = W * 0.16, y0 = H * (pg.head ? 0.3 : 0.24), lh = H * 0.1;
    if (pg.head) texts.push({ s: pg.head, x: x0, y: H * 0.2, size: H * 0.024, color: INK, alpha: 0.5 * ramp(t, pg.at + 0.3, pg.at + 1.1) * (1 - out) });
    pg.lines.forEach(([at, s, em], i) => texts.push({ s, x: x0, y: y0 + i * lh + (em ? H * 0.01 : 0), size: H * (em ? 0.038 : 0.033), font: SERIF, color: INK,
      alpha: ramp(t, at, at + 1.0) * (1 - out) * (em ? 1 : 0.86), weight: em ? 600 : 400 }));
  }
  // shot 2: 写在最后, centred
  for (const pg of LAST) {
    if (t < pg.at - 0.5 || t > pg.end + 0.5) continue;
    const out = pg.end === LETTER_END ? ramp(t, 78.6, 79.6) : ramp(t, pg.end - 0.8, pg.end - 0.1);
    pg.lines.forEach(([at, s], i) => texts.push({ s, x: W / 2, y: H * (pg.y + i * 0.085), size: H * 0.034, font: SERIF, color: INK, align: "center",
      alpha: ramp(t, at, at + 1.0) * (1 - out) * (i === pg.lines.length - 1 ? 1 : 0.8) }));
  }
  texts.push({ s: "ChatGPT　2026 年 12 月 25 日", x: W / 2, y: H * 0.345, size: H * 0.022, align: "center", color: INK, alpha: 0.55 * ramp(t, 75.8, 76.6) * (1 - ramp(t, 78.6, 79.6)) });
  // every scene's drawing comes back for a moment, then the five lines are drawn, one per harp note
  FRAGS.forEach(([name, dx, dy], i) => {
    if (!size[name]) return;
    const base = cover(name, 1, 0.5, 0.5), drift = (t - 74) * W * 0.004 * (i % 2 ? 1 : -1);
    const a = 0.075 * ramp(t, 72.2 + i * 0.4, 73.8 + i * 0.4) * (1 - ramp(t, 75.6 + i * 0.3, 77.6 + i * 0.3));
    if (a > 0) inks.push({ name, rect: [base[0] + dx * W + drift, base[1] + dy * H, base[2], base[3]], p: 1, f: [0.5, 0.5], alpha: a, lw: 1 });
  });
  for (let i = 0; i < 5; i++) { const d = io(ramp(t, 76.5 + i * 0.5, 78.0 + i * 0.5)); /* five harp notes, five lines */ if (d > 0) segs.push({ a: [0, STAFF(H, i)], b: [W * d, STAFF(H, i)], lw: 1.1, alpha: 1 }); }
  const cap = t > 0.6 && t < 59.4 ? { text: "2026.12.25　ChatGPT 写给我的信", a: ramp(t, 0.6, 1.2) * (1 - ramp(t, 58.6, 59.4)) } : null;
  return { bg: [0.02, 0.02, 0.02], plates, inks, texts, segs, cap, grain: 0.08 };
}
