import { NewYear, newYearAt } from "./acts/new-year.js";
import { Plates } from "./gl.js";
import { Ink } from "./ink.js";
import { compose, DURATION, CUES, IMAGES, LINES } from "./film.js";
import { Glyphs } from "./glyphs.js";
import { CHAPTERS, PLAYER, drawType, subtitleY, noticeY, replayY } from "./typography.js";
import { LETTER } from "./acts/dream.js";
import { Cues } from "./audio.js";
import { FireworkSound } from "./acts/firework-sound.js";
import { SIZES, USAGE } from "./assets.js";
const $ = (s) => document.querySelector(s);
const frame = $("#frame"), glc = $("#gl"), inkc = $("#ink"), cues = new Cues(CUES);
const notice = $("#notice"), status = $("#status"), replay = $("#replay");
const plates = new Plates(glc), ink = new Ink(inkc), glyphs = new Glyphs($("#type"));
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
const held = {}, loading = new Map(), failures = new Map(), pending = [];
const MAX_ATTEMPTS = 3;
// An illustration and its tracing often have the same name. Stream their lifetimes independently.
const isImage = (n) => n in IMAGES;
const inkName = (key) => key.slice("ink:".length);
const usedIn = (n, a, b) => (USAGE[n] || []).some(([x, y]) => y >= a && x <= b);
async function decode(url, cap, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const blob = await response.blob();
  let img = null;
  if (self.createImageBitmap) try { img = await createImageBitmap(blob); } catch {}
  if (!img) img = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error("Image decode failed")); }; i.src = u; });
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, s = Math.min(1, cap / Math.max(w, h));
  if (s >= 1) return img;
  const c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  if (img.close) img.close(); else img.src = "";
  return c;
}
async function fetchAsset(n, signal) {
  if (isImage(n)) {
    // size[] keeps the manifest's full size: the acts lay out by it, whatever the texture resolution
    const img = await decode(IMAGES[n], FULL.has(n) ? 1e9 : texCap(), signal);
    if (!signal.aborted && !plates.gl.isContextLost()) tex[n] = plates.texture(img);
    if (img.close) img.close(); else if (img.getContext) img.width = img.height = 0; else img.src = "";
    if (!tex[n]) return;
  } else await ink.load(inkName(n), LINES[inkName(n)], signal);
  held[n] = true;
  failures.delete(n);
}
function release(n) {
  if (!held[n]) return;
  if (isImage(n)) { plates.gl.deleteTexture(tex[n]); delete tex[n]; } else ink.release(inkName(n));
  delete held[n];
}
function pump() {
  while (loading.size < MAX_LOADS && pending.length) {
    const n = pending.shift();
    if (held[n] || loading.has(n)) continue;
    const failure = failures.get(n);
    if (failure && (failure.count >= MAX_ATTEMPTS || performance.now() < failure.next)) continue;
    const request = new AbortController();
    loading.set(n, request);
    let expired = false;
    // Slow connections can need more than 15 s for a full tracing. Offer
    // manual retry first, before discarding an in-flight download.
    const timer = setTimeout(() => { expired = true; request.abort(); }, 45000);
    fetchAsset(n, request.signal).catch(error => {
      if (request.signal.aborted && !expired) return;
      const count = (failure?.count || 0) + 1;
      failures.set(n, { count, next: performance.now() + 500 * count });
      console.warn("asset", n, error);
    }).finally(() => { clearTimeout(timer); loading.delete(n); pump(); });
  }
}
// what the film needs in [a, b], nearest first
function want(a, b) {
  const out = [];
  for (const n of Object.keys(USAGE)) { const iv = USAGE[n].find(([x, y]) => y >= a && x <= b); if (iv) out.push([Math.max(iv[0], a), n]); }
  return out.sort((x, y) => x[0] - y[0]).map(([, n]) => n);
}
const fireworks = new FireworkSound();
let bonus = null;
function stream(t0) {
  for (const n of Object.keys(held)) if (!usedIn(n, t0 - KEEP_BEHIND, t0 + KEEP_AHEAD)) release(n);
  // A large jump must not queue behind downloads for the abandoned scene.
  const wanted = want(t0 - 0.25, t0 + AHEAD)
    .filter(n => n !== "bay" || bonus || newYearAt(new Date()));
  for (const [n, request] of loading) if (!wanted.includes(n)) request.abort();
  pending.length = 0;
  for (const n of wanted) if (!held[n] && !loading.has(n)) pending.push(n);
  pump();
}
function layout() {
  const vw = innerWidth, vh = innerHeight;
  let w = vw, h = vw / 2.39;
  if (h > vh * 0.8) { h = vh * 0.8; w = h * 2.39; }
  F.w = w; F.h = h; F.top = (vh - h) / 2; F.left = (vw - w) / 2;
  F.dpr = Math.min(devicePixelRatio || 1, 2, 3840 / w);
  Object.assign(frame.style, { left: F.left + "px", top: F.top + "px", width: w + "px", height: h + "px" });
  const d = Math.min(F.dpr, 4096 / Math.max(vw, vh));
  glyphs.canvas.width = Math.round(vw * d); glyphs.canvas.height = Math.round(vh * d);
  for (const c of [glc, inkc]) { c.width = Math.round(w * F.dpr); c.height = Math.round(h * F.dpr); }
  notice.style.top = (F.top + noticeY(F)) + "px";
  replay.style.top = (F.top + replayY(F)) + "px";
  $("#hint").style.top = (F.top + subtitleY(F)) + "px";
}

let lastTyped = 0, actx = null, lastKeys = 0;
function click(level) {
  try {
    actx = actx || new AudioContext();
    const len = 0.03, buf = actx.createBuffer(1, actx.sampleRate * len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    f.type = "bandpass"; f.frequency.value = 1800 + Math.random() * 900; f.Q.value = 1.2; g.gain.value = level;
    src.buffer = buf; src.connect(f).connect(g).connect(actx.destination); src.start();
  } catch {}
}
const q = new URLSearchParams(location.search);
let t = clamp(Number(q.get("t")) || 0, 0, DURATION), playing = false, started = false, last = performance.now();
// chapters, marked on the progress line; hover shows the name, click jumps there
$("#prog").insertAdjacentHTML("beforeend", CHAPTERS.slice(1).map(([at, name]) => `<s style="left:${(at / DURATION) * 100}%" data-at="${at}"><em>${name}</em></s>`).join(""));
const progress = $("#prog"), prog = $("#prog b"), time = $("#time"), sub = $("#sub"), cap = $("#cap");
const fmt = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const transcript = $("#transcript");
let hovering = false, hover = null;
progress.addEventListener("pointerenter", () => hovering = true);
progress.addEventListener("pointerleave", () => { hovering = false; hover = null; });
for (const marker of progress.querySelectorAll("s")) {
  marker.addEventListener("pointerenter", () => hover = { name: marker.textContent, x: innerWidth * marker.dataset.at / DURATION });
  marker.addEventListener("pointerleave", () => hover = null);
}
function update(el, value) { if (el.textContent !== value) el.textContent = value; }
function draw(tm) {
  const s = compose(t, tm, F, size);
  bonus?.overlay(s, F);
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
  bonus?.draw(ink, F);
  const name = CHAPTERS.findLast(([at]) => t >= at)?.[1] || "";
  const clock = fmt(t) + " / " + fmt(DURATION);
  const chat = drawType(glyphs, ink, s, F, tm, { name, hover,
    notice: status.textContent, retry: !notice.disabled, replay: !replay.hidden,
    time: hovering || scrubbing || (started && !playing && t < DURATION) ? clock : "", hint: !started && t <= 0.2 });
  if (playing && !stalled) {
    // Leave the soft piano audible under the headings. The chat has no score.
    if (s.keys > lastKeys) click(0.13);
    else if (chat?.keys > lastTyped) click(0.22);
  }
  lastKeys = s.keys ?? 0; lastTyped = chat?.keys ?? 0;

  // Keep a nonvisual transcript. Layout never reads DOM text or browser font metrics.
  update(transcript, chat?.text || LETTER.filter((_, i) => s.letter[i] > 0).map(l => l[1]).join("\n") ||
    s.texts.filter(o => o.alpha > 0 && o.draw !== 0).map(o => o.s).join("\n"));
  update(sub, s.sub?.text || "");
  update(cap, s.cap?.text || "");
  update(time, name + "　" + clock);
  prog.style.width = (t / DURATION) * 100 + "%";
}
let lastStream = 0, stalled = false, stallSince = 0, lastErr = "";
let waitingFor = "", scrubbing = false;
function feedback(reason, now, failed) {
  if (reason !== waitingFor) { waitingFor = reason; stallSince = now; }
  stalled = !!reason;
  const retry = stalled && (failed || now - stallSince > 12000);
  let label = "";
  if (stalled && failed) label = PLAYER[reason + "Retry"];
  else if (stalled && now - stallSince > 250) label = PLAYER[reason] + (retry ? " · 重试" : "");
  if (status.textContent !== label) {
    update(status, label);
    notice.hidden = !label;
    notice.disabled = !retry;
    notice.setAttribute("aria-label", label);
    if (retry) document.body.classList.remove("idle");
  }
  const ended = t >= DURATION && (!bonus || bonus.done) && !scrubbing;
  if (replay.hidden === ended) replay.hidden = !ended;
}
notice.addEventListener("click", e => {
  e.stopPropagation();
  if (waitingFor === "audio") cues.retry(t);
  else {
    failures.clear();
    for (const [n, request] of loading) if (usedIn(n, t - 0.25, t + 0.5)) request.abort();
    stream(t);
  }
  feedback("", performance.now(), false);
});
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
  // The optional painting must never block credits or replay on a slow connection.
  const missing = want(t - 0.25, t + (playing ? 0.5 : 0)).filter(n => n !== "bay" && !held[n]);
  const blocked = missing.length > 0 || plates.gl.isContextLost() || glyphs.gl.isContextLost();
  // The audio keeps loading during an audio wait, but stops on a visual wait.
  const drift = cues.sync(t, playing && !blocked, now);
  const reason = blocked ? "image" : cues.waiting ? "audio" : "";
  feedback(reason, now, blocked ? missing.some(n => failures.get(n)?.count >= MAX_ATTEMPTS) : !cues.ok);
  if (bonus && !stalled && (playing || bonus.done)) {
    bonus.advance(dt);
    if (playing && bonus.done) { pause(); replay.hidden = false; }
  } else if (playing && !stalled) {
    t += dt;
    if (drift != null && Math.abs(drift) < 0.3) t += drift * 0.1;
    if (t >= DURATION) {
      t = DURATION;
      if (newYearAt(new Date())) bonus = new NewYear();
      else { pause(); replay.hidden = false; }
    }
  }
  if (bonus || fireworks.playing.size) fireworks.sync(actx, !stalled && (playing || bonus?.done) ? bonus : null);
  draw(now / 1000);
}
function play() {
  if (t >= DURATION && (!bonus || bonus.done)) { bonus = null; t = 0; stream(t); }
  replay.hidden = true;
  playing = true; started = true; document.body.classList.add("started"); document.body.classList.remove("paused");
}
function pause() { playing = false; cues.stop(); document.body.classList.add("paused"); }
function seek(v) {
  if (playing) pause();
  bonus = null;
  t = clamp(v, 0, DURATION);
  stream(t);
}
function unlockEffects() {
  try {
    actx ??= new AudioContext();
    if (actx.state === "suspended") actx.resume().catch(() => {});
  } catch {}
}
function startFromGesture() {
  if (newYearAt(new Date())) unlockEffects();
  play();
  if (!bonus) cues.prime(t);
}
replay.addEventListener("click", e => { e.stopPropagation(); startFromGesture(); });

frame.addEventListener("click", e => {
  if (!started) return;
  e.stopPropagation();
  if (bonus?.done) {
    unlockEffects();
    bonus.launch((e.clientX - F.left) / F.w, (e.clientY - F.top) / F.h);
  } else if (playing) pause();
  else startFromGesture();
});
$("#hint").addEventListener("click", (e) => { e.stopPropagation(); startFromGesture(); });
// before the film has started, a click anywhere outside the controls starts it
addEventListener("click", (e) => { if (!started && !e.target.closest("#prog,button")) startFromGesture(); });
// Remember intent once per gesture. Preview seeks pause the clock and audio;
// only the final release commits the new playback position.
let resumeAfterScrub = false, wheelTimer, dragId = null, touchY = null;
function beginScrub() {
  clearTimeout(wheelTimer);
  wheelTimer = null;
  if (scrubbing) return;
  resumeAfterScrub = playing;
  scrubbing = true;
  pause();
}
function finishScrub() {
  if (!scrubbing) return;
  scrubbing = false;
  if (resumeAfterScrub && t < DURATION) {
    cues.prepare(t);
    play();
  }
}
function jump(at) {
  beginScrub();
  seek(at);
  finishScrub();
}
addEventListener("keydown", (e) => {
  if (e.target.closest("button") || dragId != null) return;
  if (e.code === "Space") { e.preventDefault(); playing ? pause() : startFromGesture(); }
  if (e.key === "ArrowRight") jump(t + 2);
  if (e.key === "ArrowLeft") jump(t - 2);
  if (/^[0-9]$/.test(e.key)) jump(CHAPTERS[+e.key][0]);
  if (e.key === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
});
addEventListener("wheel", (e) => {
  if (e.ctrlKey || dragId != null || !e.deltaY && !e.deltaX) return;
  e.preventDefault();
  beginScrub();
  seek(t + (e.deltaY + e.deltaX) * 0.012);
  wheelTimer = setTimeout(() => { wheelTimer = null; finishScrub(); }, 150);
}, { passive: false });
// Keep vertical swipes off the horizontal progress bar and ignore finger jitter on taps.
addEventListener("touchstart", e => {
  touchY = e.target.closest("#prog,button") || e.touches.length !== 1 ? null : e.touches[0].clientY;
}, { passive: true });
addEventListener("touchmove", e => {
  if (touchY == null || dragId != null) return;
  const y = e.touches[0].clientY;
  if (!scrubbing && Math.abs(touchY - y) < 6) return;
  e.preventDefault();
  beginScrub();
  seek(t + (touchY - y) * 0.03);
  touchY = y;
}, { passive: false });
function endTouch() {
  if (dragId == null && scrubbing && !wheelTimer) finishScrub();
  touchY = null;
}
addEventListener("touchend", endTouch);
addEventListener("touchcancel", endTouch);
const scrubTo = e => seek(e.clientX / innerWidth * DURATION);
progress.addEventListener("pointerdown", e => {
  if (!e.isPrimary || e.button !== 0) return;
  dragId = e.pointerId;
  progress.setPointerCapture(dragId);
  beginScrub();
  const marker = e.target.closest("s");
  if (marker) seek(+marker.dataset.at); else scrubTo(e);
});
progress.addEventListener("pointermove", e => { if (dragId === e.pointerId) scrubTo(e); });
function endDrag(e) {
  if (dragId !== e.pointerId) return;
  dragId = null;
  finishScrub();
}
for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) progress.addEventListener(event, endDrag);
addEventListener("pointermove", idle);
let idleT; function idle() { document.body.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => playing && !stalled && document.body.classList.add("idle"), 1800); }
addEventListener("resize", layout);
glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); for (const n of Object.keys(held)) if (isImage(n)) { delete tex[n]; delete held[n]; } });
glc.addEventListener("webglcontextrestored", () => { plates.setup(); stream(t); });

layout();
stream(t);
await glyphs.load();
document.body.classList.add("ready");
document.body.classList.toggle("paused", !playing);
// try to start with sound; browsers that need a gesture first keep the 「点击开始」 prompt
if (!q.has("t") && !q.has("noplay")) cues.unlock().then((ok) => { if (ok && !started && !scrubbing) play(); });
window.__cut = { duration: DURATION, held: () => Object.keys(held), gpuMB: () => (glyphs.image.width * glyphs.image.height * 5.25) / 1048576 + Object.keys(held).filter(isImage).reduce((s, n) => { const k = FULL.has(n) ? 1 : Math.min(1, texCap() / Math.max(...size[n])); return s + size[n][0] * size[n][1] * k * k * 5.33; }, 0) / 1048576, seek, play, pause, unlock: () => cues.unlock(), get t() { return t; }, get playing() { return playing; }, get audioOK() { return cues.ok; },
  get audioFilm() { const i = cues.els.findIndex((a) => !a.paused); return i < 0 ? null : CUES[i].at + cues.els[i].currentTime - CUES[i].from; } };
requestAnimationFrame(loop);
