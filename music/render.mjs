// Renders a .score with the resume's own samples (Salamander piano, VSCO 2 strings and harp), the way 来路 was made.
// usage: node render.mjs <file.score> <out.wav> [--stems]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, basename } from "node:path";
const PS = "/Users/innei/git/innei-repo/plainscore";
const { renderOffline, encodeWav, formatReport, sectionSpans } = await import(PS + "/dist/render/index.js");
const [file = "film.score", out = "film.wav", ...flags] = process.argv.slice(2);
const SOUNDS = PS + "/sounds/";
const meta = JSON.parse(readFileSync(SOUNDS + "sounds.json", "utf8"));
const sprites = JSON.parse(readFileSync(SOUNDS + "sprites.json", "utf8"));
const RATE = 44100;
const sounds = {};
for (const [key, s] of Object.entries(meta)) {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", join(SOUNDS, s.samples), "-f", "f32le", "-ac", "2", "-ar", String(RATE), "-"], { maxBuffer: 1 << 30 });
  const all = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  const n = all.length / 2, l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { l[i] = all[2 * i]; r[i] = all[2 * i + 1]; }
  sounds[key] = { samples: [l, r], rate: RATE, sprite: sprites[s.sprite.split("#")[1]], attack: s.attack, release: s.release, sustain: s.sustain, credit: s.credit };
}
const text = readFileSync(file, "utf8");
const { audio, report, rendering, stems } = await renderOffline(text, sounds, { stems: flags.includes("--stems") });
const rate = 48000;
writeFileSync(out, encodeWav(audio, rate, 16));
const spans = sectionSpans(rendering, audio[0].length / rate);
writeFileSync(out.replace(/\.wav$/, ".sections.json"), JSON.stringify(rendering.sections.map((s, i) => ({ mark: s.mark, label: s.label, ...spans[i] })), null, 1));
writeFileSync(out.replace(/\.wav$/, ".report.json"), JSON.stringify(report, null, 1));
if (stems) { const d = out.replace(/\.wav$/, ".stems"); mkdirSync(d, { recursive: true }); for (const s of stems) writeFileSync(join(d, s.target + ".wav"), encodeWav(s.channels, rate, 16)); }
console.log(formatReport(report));
