import { Plates } from "./gl.js";
import { Ink } from "./ink.js";
import { compose, DURATION, PRINTS, ASK, REPLY, LETTER } from "./sample-score.js";
const $ = (s) => document.querySelector(s);
const frame = $("#frame"), glc = $("#gl"), inkc = $("#ink"), music = $("#music");
const plates = new Plates(glc), ink = new Ink(inkc);
const tex = {}, size = {}, F = { w: 0, h: 0, top: 0, dpr: 1 };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function loadImage(name, url) {
  return new Promise((ok, no) => { const i = new Image(); i.decoding = "async";
    i.onload = () => { tex[name] = plates.texture(i); size[name] = [i.naturalWidth, i.naturalHeight]; ok(); };
    i.onerror = no; i.src = url; });
}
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
let lastComposer = "";
function drawChat(t, tm, c) {
  chat.style.opacity = c.a; chat.style.transform = `scale(${c.scale})`; chat.style.visibility = c.a > 0 ? "visible" : "hidden";
  if (c.a <= 0) return;
  const sent = t >= 3.9, n = Math.floor(clamp((t - 0.6) / 3.0) * ASK.length);
  const caret = !sent && (t < 0.6 || t > 3.6) ? Math.sin(tm * 6.5) > 0 : !sent;
  const html = sent ? '<span class="ph">有问题，尽管问</span>' : n ? ASK.slice(0, n) + (caret ? '<span class="caret"></span>' : "") : (caret ? '<span class="caret"></span>' : "") + '<span class="ph">有问题，尽管问</span>';
  if (html !== lastComposer) { composer.innerHTML = html; lastComposer = html; }
  bubble.textContent = ASK; bubble.style.opacity = clamp((t - 3.9) / 0.25);
  REPLY.forEach(([t0, s], i) => { const k = Math.floor(clamp((t - t0) * 30, 0, s.length)); const v = s.slice(0, k);
    if (replyP[i].textContent !== v) replyP[i].textContent = v; });
}

let t = 0, playing = false, started = false, audioOK = true, last = performance.now(), lastFix = 0;
const prog = $("#prog b"), time = $("#time"), sub = $("#sub"), cap = $("#cap");
const fmt = (s) => "00:" + String(Math.floor(s)).padStart(2, "0");
function draw(tm) {
  const s = compose(t, tm, F, size);
  plates.begin(F.w, F.h, F.dpr, s.bg);
  for (const p of s.plates) plates.draw({ ...p, tex: tex[p.name], tm });
  plates.draw({ kind: 2, rect: [0, 0, F.w, F.h], a: s.grain, sat: 0.55, tm });
  ink.begin(F.w, F.h, F.dpr);
  for (const i of s.inks) ink.draw(i.name, i.rect, i.p, i);
  for (const w of s.wisps) ink.wisp(w[0], w[1], w[2], tm, w[3], "rgba(255,250,240,1)");
  for (const g of s.segs) ink.seg(g.a, g.b, g);
  drawChat(t, tm, s.chat);
  if (sub.textContent !== (s.sub?.text || "")) sub.textContent = s.sub?.text || "";
  sub.style.opacity = s.sub?.a || 0;
  $("#hint").style.opacity = started || t > 0.2 ? 0 : 1;
  if (cap.textContent !== (s.cap?.text || "")) cap.textContent = s.cap?.text || "";
  cap.style.opacity = s.cap?.a || 0;
  s.letter.forEach((a, i) => (letterS[i].style.opacity = a));
  prog.style.width = (t / DURATION) * 100 + "%";
  time.textContent = fmt(t) + " / " + fmt(DURATION);
}
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (playing) {
    t += dt;
    if (audioOK && !music.paused && !music.ended && music.readyState > 2) {
      const drift = music.currentTime - t;
      if (Math.abs(drift) < 0.25) t += drift * 0.1; // follow the music gently
      else if (now - lastFix > 1000 && t < music.duration - 0.3) { music.currentTime = t; lastFix = now; }
    }
    if (t >= DURATION) { t = DURATION; pause(); }
  }
  draw(now / 1000);
  requestAnimationFrame(loop);
}
function play() {
  if (t >= DURATION) t = 0;
  playing = true; started = true; document.body.classList.add("started"); document.body.classList.remove("paused");
  $("#hint").style.opacity = 0;
  music.currentTime = t; music.volume = 1;
  music.play().then(() => (audioOK = true), () => (audioOK = false));
}
function pause() { playing = false; music.pause(); document.body.classList.add("paused"); }
function seek(v) { if (playing) pause(); t = clamp(v, 0, DURATION); }

frame.addEventListener("click", () => (playing ? pause() : play()));
$("#hint").addEventListener("click", play);
addEventListener("keydown", (e) => {
  if (e.code === "Space") { e.preventDefault(); playing ? pause() : play(); }
  if (e.key === "ArrowRight") seek(t + 2);
  if (e.key === "ArrowLeft") seek(t - 2);
  if (e.key === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
});
addEventListener("wheel", (e) => { e.preventDefault(); seek(t + (e.deltaY + e.deltaX) * 0.012); }, { passive: false });
let touchY = null;
addEventListener("touchstart", (e) => (touchY = e.touches[0].clientY), { passive: true });
addEventListener("touchmove", (e) => { if (touchY == null) return; const y = e.touches[0].clientY; seek(t + (touchY - y) * 0.03); touchY = y; }, { passive: true });
const scrubTo = (e) => seek((e.clientX / innerWidth) * DURATION);
let dragging = false;
$("#prog").addEventListener("pointerdown", (e) => { dragging = true; scrubTo(e); e.stopPropagation(); });
addEventListener("pointermove", (e) => { if (dragging) scrubTo(e); idle(); });
addEventListener("pointerup", () => (dragging = false));
let idleT; function idle() { document.body.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => playing && document.body.classList.add("idle"), 1800); }
addEventListener("resize", layout);

layout();
await Promise.all([
  ...[...PRINTS, "215-31"].map((n) => loadImage(n, `assets/photos/${n}.jpg`)),
  loadImage("classroom", "assets/classroom.jpg"), loadImage("dinner", "assets/dinner.jpg"),
  ink.load("gyudon", "lines/gyudon.json"), ink.load("classroom", "lines/classroom.json"), ink.load("dinner", "lines/dinner.json"),
]);
document.body.classList.add("ready", "paused");
window.__cut = { seek, play, pause, get t() { return t; }, get playing() { return playing; }, get audioOK() { return audioOK; } };
requestAnimationFrame(loop);
