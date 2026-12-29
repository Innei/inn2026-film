// Copy exactly what the film loads into dist/ (what Cloudflare Pages serves). Raw photos, chat captures,
// renders and working files stay out. Run: node tools/build.mjs
import { cpSync, mkdirSync, rmSync, readdirSync, existsSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { corpus } from "./corpus.mjs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
const root = new URL("..", import.meta.url).pathname, out = join(root, "dist");
const { IMAGES, LINES, CUES } = await import(join(root, "film.js"));
// the player streams by assets.js (tools/manifest.mjs); it must know every image
const { SIZES } = await import(join(root, "assets.js"));
const stale = Object.keys(IMAGES).filter((n) => !SIZES[n]);
if (stale.length) { console.error("assets.js is stale, run node tools/manifest.mjs:", stale.join(", ")); process.exit(1); }
const atlas = JSON.parse(readFileSync(join(root, "assets/type/film.json")));
for (const [face, chars] of Object.entries(corpus())) {
  const missing = [...chars].filter(c => !atlas[face]?.glyphs[c]);
  if (missing.length) throw new Error("Run node tools/glyphs.mjs for missing " + face + " glyphs " + missing.join(""));
}
const STATIC = ["index.html", "main.js", "film.js", "audio.js", "gl.js", "ink.js", "assets.js", "music/hits.js", "favicon.svg", "favicon-32.png",
  "apple-touch-icon.png", "icon-512.png", "og.jpg", "site.webmanifest", "robots.txt", "sitemap.xml", "_headers",
  "typography.js", "glyphs.js", "assets/type/film.json", "assets/type/film.png",
  ...readdirSync(join(root, "acts")).filter((f) => f.endsWith(".js")).map((f) => "acts/" + f)];
const files = [...new Set([...STATIC, ...Object.values(IMAGES), ...Object.values(LINES), ...CUES.map((c) => c.src)])];
rmSync(out, { recursive: true, force: true });
let bytes = 0;
for (const f of files) {
  const src = join(root, f);
  if (!existsSync(src)) { console.error("missing:", f); process.exitCode = 1; continue; }
  mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(src, join(out, f)); bytes += statSync(src).size;
  if (statSync(src).size > 25 * 1024 * 1024) { console.error("over the 25 MiB Pages limit:", f); process.exitCode = 1; }
}
// Cloudflare tells browsers to keep every file for a year, so a file that changes under the same URL never reaches
// returning visitors. Every URL the page loads gets ?v=<hash of that file>; the code's hash covers all code, so one
// changed module renews the whole module graph (a module loaded under two URLs would run twice).
const hash = (s) => createHash("sha1").update(s).digest("hex").slice(0, 10);
const code = files.filter((f) => f.endsWith(".js") || f === "index.html");
const codeV = hash(code.map((f) => readFileSync(join(root, f))).join("\0"));
const assetV = {};
for (const f of files) if (/^(assets|lines)\//.test(f)) assetV[f] = hash(readFileSync(join(root, f)));
let rewrites = 0;
for (const f of code) {
  const p = join(out, f);
  let s = readFileSync(p, "utf8");
  s = s.replace(/((?:from|import)\s*\(?\s*")(\.{1,2}\/[^"?]+\.js)(")/g, (_, a, u, b) => (rewrites++, a + u + "?v=" + codeV + b))
    .replace(/(<script type="module" src=")([^"?]+\.js)(")/g, (_, a, u, b) => (rewrites++, a + u + "?v=" + codeV + b))
    .replace(/(["'])((?:assets|lines)\/[^"'?]+)\1/g, (m, q, u) => (assetV[u] ? (rewrites++, q + u + "?v=" + assetV[u] + q) : m));
  writeFileSync(p, s);
}
console.log(`dist: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MiB, code v=${codeV}, ${rewrites} URLs versioned`);
