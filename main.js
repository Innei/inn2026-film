import { Plates } from "./gl.js";
import { Ink } from "./ink.js";
import { compose, DURATION, CUES, IMAGES, LINES, AT } from "./film.js";
import { ASK, REPLY, LETTER } from "./acts/dream.js";
import { Cues } from "./audio.js";
import { SIZES, USAGE } from "./assets.js";
const $ = (s) => document.querySelector(s);
const frame = $("#frame"), glc = $("#gl"), inkc = $("#ink"), cues = new Cues(CUES);
const plates = new Plates(glc), ink = new Ink(inkc);
const tex = {}, size = {}, F = { w: 0, h: 0, top: 0, dpr: 1 };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// Streaming: only what is on screen now or in the next AHEAD seconds is decoded and on the GPU; anything not needed
// between KEEP_BEHIND seconds ago and KEEP_AHEAD seconds from now is released. iOS Safari kills a tab that holds the
// whole film (≈ 0.8 GB of textures), so the working set has to follow the clock.
Object.assign(size, SIZES);
const AHEAD = 12, KEEP_BEHIND = 3, KEEP_AHEAD = 16, MAX_LOADS = 3;
// textures no bigger than the screen needs (phones: at most 1600 px); the score page keeps its size, the film zooms into one staff
const TOUCH = matchMedia("(pointer: coarse)").matches, FULL = new Set(["score"]);
const texCap = () => Math.min(TOUCH ? 1600 : 2048, Math.max(1024, Math.ceil(Math.max(F.w, F.h * 2.39) * F.dpr * 1.3)));
const held = {}, loading = new Map(), pending = [];
const isImage = (n) => n in IMAGES;
const usedIn = (n, a, b) => (USAGE[n] || []).some(([x, y]) => y >= a && x <= b);
async function decode(url, cap) {
  const blob = await (await fetch(url)).blob();
  let img = null;
  if (self.createImageBitmap) try { img = await createImageBitmap(blob); } catch {}
  if (!img) img = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, s = Math.min(1, cap / Math.max(w, h));
  if (s >= 1) return img;
  const c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  if (img.close) img.close(); else img.src = "";
  return c;
}
async function fetchAsset(n) {
  if (isImage(n)) {
    // size[] keeps the manifest's full size: the acts lay out by it, whatever the texture resolution
    const img = await decode(IMAGES[n], FULL.has(n) ? 1e9 : texCap());
    tex[n] = plates.texture(img);
    if (img.close) img.close(); else if (img.getContext) img.width = img.height = 0; else img.src = "";
  } else await ink.load(n, LINES[n]);
  held[n] = true;
}
function release(n) {
  if (!held[n]) return;
  if (isImage(n)) { plates.gl.deleteTexture(tex[n]); delete tex[n]; } else ink.release(n);
  delete held[n];
}
function pump() {
  while (loading.size < MAX_LOADS && pending.length) {
    const n = pending.shift();
    if (held[n] || loading.has(n)) continue;
    const p = fetchAsset(n).catch((e) => console.warn("asset", n, e)).finally(() => { loading.delete(n); pump(); });
    loading.set(n, p);
  }
}
// what the film needs in [a, b], nearest first
function want(a, b) {
  const out = [];
  for (const n of Object.keys(USAGE)) { const iv = USAGE[n].find(([x, y]) => y >= a && x <= b); if (iv) out.push([Math.max(iv[0], a), n]); }
  return out.sort((x, y) => x[0] - y[0]).map(([, n]) => n);
}
function stream(t0) {
  for (const n of Object.keys(held)) if (!usedIn(n, t0 - KEEP_BEHIND, t0 + KEEP_AHEAD)) release(n);
  pending.length = 0;
  for (const n of want(t0 - 1, t0 + AHEAD)) if (!held[n] && !loading.has(n)) pending.push(n);
  pump();
}
// resolves when everything on screen in the next `secs` seconds is in memory
function ready(t0, secs) { stream(t0); return Promise.all(want(t0, t0 + secs).map((n) => loading.get(n)).filter(Boolean)); }
function layout() {
  const vw = innerWidth, vh = innerHeight;
  let w = vw, h = vw / 2.39;
  if (h > vh * 0.8) { h = vh * 0.8; w = h * 2.39; }
  F.w = w; F.h = h; F.top = (vh - h) / 2; F.left = (vw - w) / 2;
  F.dpr = Math.min(devicePixelRatio || 1, 2, 3840 / w);
  Object.assign(frame.style, { left: F.left + "px", top: F.top + "px", width: w + "px", height: h + "px" });
  frame.style.setProperty("--fw", w + "px"); frame.style.setProperty("--fh", h + "px");
  document.body.style.setProperty("--fh", h + "px");
  for (const c of [glc, inkc]) { c.width = Math.round(w * F.dpr); c.height = Math.round(h * F.dpr); }
  const bar = F.top, sub = $("#sub"), cap = $("#cap"), hint = $("#hint");
  const inside = bar < 64;
  sub.classList.toggle("inside", inside);
  sub.style.top = (inside ? F.top + h * 0.9 : F.top + h + bar * 0.44) + "px";
  cap.style.left = F.left + Math.max(18, w * 0.03) + "px";
  cap.style.top = (bar > 34 ? bar / 2 : F.top + 22) + "px";
  hint.style.top = (inside ? F.top + h * 0.9 : F.top + h + bar * 0.44) + "px";
}

// chat DOM, rebuilt only when text changes
const bubble = $(".bubble"), reply = $(".reply"), composer = $(".composer"), chat = $("#chat");
reply.innerHTML = REPLY.map(([, , aside]) => `<p class="${aside ? "aside" : ""}"></p>`).join("");
const replyP = [...reply.children];
$("#letter").innerHTML = LETTER.map(([, s]) => `<span>${s}</span>`).join("");
const letterS = [...$("#letter").children];
let lastComposer = "", lastTyped = 0, actx = null, lastKeys = 0;
function click() {
  try {
    actx = actx || new AudioContext();
    const len = 0.03, buf = actx.createBuffer(1, actx.sampleRate * len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    f.type = "bandpass"; f.frequency.value = 1800 + Math.random() * 900; f.Q.value = 1.2; g.gain.value = 0.22;
    src.buffer = buf; src.connect(f).connect(g).connect(actx.destination); src.start();
  } catch {}
}
function drawChat(t, tm, c) {
  chat.style.opacity = c.a; chat.style.transform = `scale(${c.scale})`; chat.style.visibility = c.a > 0 ? "visible" : "hidden";
  if (c.a <= 0) return;
  const sent = t >= 3.9, n = Math.floor(clamp((t - 0.6) / 3.0) * ASK.length);
  const caret = !sent && (t < 0.6 || t > 3.6) ? Math.sin(tm * 6.5) > 0 : !sent;
  const html = sent ? '<span class="ph">有问题，尽管问</span>' : n ? ASK.slice(0, n) + (caret ? '<span class="caret"></span>' : "") : (caret ? '<span class="caret"></span>' : "") + '<span class="ph">有问题，尽管问</span>';
  if (html !== lastComposer) { if (playing && n > lastTyped && !sent) click(); lastTyped = n; composer.innerHTML = html; lastComposer = html; }
  bubble.textContent = ASK; bubble.style.opacity = clamp((t - 3.9) / 0.25);
  REPLY.forEach(([t0, s], i) => { const k = Math.floor(clamp((t - t0) * 30, 0, s.length)); const v = s.slice(0, k);
    if (replyP[i].textContent !== v) replyP[i].textContent = v; });
}

const q = new URLSearchParams(location.search);
let t = +(q.get("t") || 0), playing = false, started = false, last = performance.now();
// chapters, marked on the progress line; hover shows the name, click jumps there
const CHAPTERS = [[0, "序"], [AT.winter, "寒冬未尽"], [AT.idle, "被偷走的闲暇"], [AT.maker, "造物者"], [AT.abroad, "他乡的日常"], [AT.dream, "梦里又见故人"],
  [AT.written, "字里行间的我"], [AT.memory, "记忆的残片"], [AT.laiwu, "来路"], [AT.finale, "明日未明"]];
$("#prog").insertAdjacentHTML("beforeend", CHAPTERS.slice(1).map(([at, name]) => `<s style="left:${(at / DURATION) * 100}%" data-at="${at}"><em>${name}</em></s>`).join(""));
const prog = $("#prog b"), time = $("#time"), sub = $("#sub"), cap = $("#cap");
const fmt = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const cardEl = $("#card"), titleEl = $("#title");
function drawCard(c) {
  cardEl.style.opacity = c ? c.a : 0;
  if (c && cardEl.dataset.k !== c.title) { cardEl.dataset.k = c.title; cardEl.innerHTML = `<small>第${c.num}幕${c.num === "终" ? "" : ""}</small><b>${c.title}</b><i>${c.note}</i><em>制作中</em>`; }
}
const titleSvg = titleEl.querySelector("svg");
function drawTitle(s) { titleEl.style.opacity = s ? s.a : 0; if (s) { titleEl.style.transform = `translate(-50%,-50%) translateY(${s.y || 0}px)`; titleSvg.style.setProperty("--k", s.k ?? 1); } }
function draw(tm) {
  const s = compose(t, tm, F, size);
  plates.begin(F.w, F.h, F.dpr, s.bg);
  for (const p of s.plates) if (!p.name || tex[p.name]) plates.draw({ ...p, tex: tex[p.name], tm });
  plates.draw({ kind: 2, rect: [0, 0, F.w, F.h], a: s.grain, sat: 0.55, tm });
  ink.begin(F.w, F.h, F.dpr);
  for (const r of s.rects) ink.rect(r.x, r.y, r.w, r.h, r);
  for (const i of s.inks) ink.draw(i.name, i.rect, i.p, i);
  for (const w of s.wisps) ink.wisp(w[0], w[1], w[2], tm, w[3], "rgba(255,250,240,1)");
  for (const g of s.segs) ink.seg(g.a, g.b, g);
  for (const k of s.sparks) ink.spark(k[0], k[1], k[2], k[3]);
  for (const w of s.wins) ink.win(w.x, w.y, w.w, w.h, { ...w, tm });
  for (const p of s.polys) ink.poly(p.pts, p);
  for (const x of s.texts) ink.text(x.s, x.x, x.y, x);
  drawCard(s.card); drawTitle(s.title);
  if (s.keys != null && s.keys > lastKeys && playing) click(); lastKeys = s.keys ?? 0;
  const st = $("#stamp"); if (st.textContent !== (s.stamp?.text || "")) st.textContent = s.stamp?.text || ""; st.style.opacity = s.stamp?.a || 0;
  drawChat(t, tm, s.chat);
  if (sub.textContent !== (s.sub?.text || "")) sub.textContent = s.sub?.text || "";
  sub.style.opacity = s.sub?.a || 0;
  $("#hint").style.opacity = started || t > 0.2 ? 0 : 1;
  if (cap.textContent !== (s.cap?.text || "")) cap.textContent = s.cap?.text || "";
  cap.style.opacity = s.cap?.a || 0;
  s.letter.forEach((a, i) => (letterS[i].style.opacity = a));
  prog.style.width = (t / DURATION) * 100 + "%";
  const ch = CHAPTERS.filter(([at]) => t >= at).pop();
  time.textContent = (ch ? ch[1] + "　" : "") + fmt(t) + " / " + fmt(DURATION);
}
let lastStream = 0, stalled = false, stallSince = 0, lastErr = "";
const DEBUG = q.has("debug"), dbg = DEBUG ? document.body.appendChild(Object.assign(document.createElement("pre"), { style: "position:fixed;left:8px;top:8px;z-index:9;margin:0;font:11px/1.4 ui-monospace,Menlo,monospace;color:#9f9;background:rgba(0,0,0,.7);padding:6px 8px;pointer-events:none;white-space:pre" })) : null;
addEventListener("error", (e) => (lastErr = String(e.message || e)));
addEventListener("unhandledrejection", (e) => (lastErr = "promise: " + String(e.reason && (e.reason.message || e.reason))));
function loop(now) {
  // the next frame is booked first: whatever goes wrong in this one, the film keeps running
  requestAnimationFrame(loop);
  try { frameStep(now); } catch (e) { lastErr = String(e && e.stack || e).slice(0, 300); console.error(e); }
  if (dbg) { const a = cues.els[0]; dbg.textContent = `t ${t.toFixed(2)}  ${playing ? "playing" : "paused"}${stalled ? "  STALLED" : ""}\naudio ${a.paused ? "paused" : "playing"} @${a.currentTime.toFixed(2)}  rs ${a.readyState}  ok ${cues.ok}\nheld ${Object.keys(held).length}  loading ${loading.size}  gl ${plates.gl.isContextLost() ? "LOST" : "ok"}\n${lastErr}`; }
}
function frameStep(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (now - lastStream > 250) { stream(t); lastStream = now; }
  // like a video buffering: if what is on screen in the next half second hasn't arrived, the clock waits for it, at most 3 s
  const missing = playing && want(t, t + 0.5).some((n) => !held[n]);
  if (missing && !stalled) stallSince = now;
  stalled = missing && now - stallSince < 3000;
  if (playing && !stalled) {
    t += dt;
    if (t >= DURATION) { t = DURATION; pause(); }
  }
  const drift = cues.sync(t, playing && !stalled, now);
  if (drift != null && Math.abs(drift) < 0.3) t += drift * 0.1;
  draw(now / 1000);
}
function play() {
  if (t >= DURATION) t = 0;
  playing = true; started = true; document.body.classList.add("started"); document.body.classList.remove("paused");
  $("#hint").style.opacity = 0;
}
function pause() { playing = false; cues.stop(); document.body.classList.add("paused"); }
function seek(v) { if (playing) pause(); t = clamp(v, 0, DURATION); stream(t); }

frame.addEventListener("click", (e) => { if (!started) return; e.stopPropagation(); if (playing) pause(); else { play(); cues.prime(t); } });
$("#hint").addEventListener("click", (e) => { e.stopPropagation(); play(); cues.prime(t); });
// before the film has started, a click anywhere outside the controls starts it
addEventListener("click", (e) => { if (!started && !e.target.closest("#prog")) { play(); cues.prime(t); } });
addEventListener("keydown", (e) => {
  if (e.code === "Space") { e.preventDefault(); playing ? pause() : play(); }
  if (e.key === "ArrowRight") seek(t + 2);
  if (e.key === "ArrowLeft") seek(t - 2);
  if (e.key === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
});
addEventListener("wheel", (e) => { e.preventDefault(); seek(t + (e.deltaY + e.deltaX) * 0.012); }, { passive: false });
addEventListener("keydown", (e) => { if (/^[0-9]$/.test(e.key)) seek([0, AT.winter, AT.idle, AT.maker, AT.abroad, AT.dream, AT.step, AT.memory2, AT.laiwu, AT.finale][+e.key]); });
let touchY = null;
addEventListener("touchstart", (e) => (touchY = e.touches[0].clientY), { passive: true });
addEventListener("touchmove", (e) => { if (touchY == null) return; const y = e.touches[0].clientY; seek(t + (touchY - y) * 0.03); touchY = y; }, { passive: true });
const scrubTo = (e) => seek((e.clientX / innerWidth) * DURATION);
let dragging = false;
$("#prog").addEventListener("pointerdown", (e) => { const s = e.target.closest("s"); if (s) { seek(+s.dataset.at); e.stopPropagation(); return; } dragging = true; scrubTo(e); e.stopPropagation(); });
addEventListener("pointermove", (e) => { if (dragging) scrubTo(e); idle(); });
addEventListener("pointerup", () => (dragging = false));
let idleT; function idle() { document.body.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => playing && document.body.classList.add("idle"), 1800); }
addEventListener("resize", layout);
glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); for (const n of Object.keys(held)) if (isImage(n)) { delete tex[n]; delete held[n]; } });
glc.addEventListener("webglcontextrestored", () => { plates.setup(); stream(t); });

layout();
await ready(t, 8);
document.body.classList.add("ready", "paused");
// try to start with sound; browsers that need a gesture first keep the 「点击开始」 prompt
if (!q.has("t") && !q.has("noplay")) cues.unlock().then((ok) => { if (ok && !started) play(); });
window.__cut = { held: () => Object.keys(held), gpuMB: () => Object.keys(held).filter(isImage).reduce((s, n) => { const k = FULL.has(n) ? 1 : Math.min(1, texCap() / Math.max(...size[n])); return s + size[n][0] * size[n][1] * k * k * 5.33; }, 0) / 1048576, seek, play, pause, unlock: () => cues.unlock(), get t() { return t; }, get playing() { return playing; }, get audioOK() { return cues.ok; },
  get audioFilm() { const i = cues.els.findIndex((a) => !a.paused); return i < 0 ? null : CUES[i].at + cues.els[i].currentTime - CUES[i].from; } };
requestAnimationFrame(loop);
