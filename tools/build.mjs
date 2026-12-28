// Copy exactly what the film loads into dist/ (what Cloudflare Pages serves). Raw photos, chat captures,
// renders and working files stay out. Run: node tools/build.mjs
import { cpSync, mkdirSync, rmSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
const root = new URL("..", import.meta.url).pathname, out = join(root, "dist");
const { IMAGES, LINES, CUES } = await import(join(root, "film.js"));
// the player streams by assets.js (tools/manifest.mjs); it must know every image
const { SIZES } = await import(join(root, "assets.js"));
const stale = Object.keys(IMAGES).filter((n) => !SIZES[n]);
if (stale.length) { console.error("assets.js is stale, run node tools/manifest.mjs:", stale.join(", ")); process.exit(1); }
const STATIC = ["index.html", "main.js", "film.js", "audio.js", "gl.js", "ink.js", "assets.js", "music/hits.js", "favicon.svg", "favicon-32.png",
  "apple-touch-icon.png", "icon-512.png", "og.jpg", "site.webmanifest", "robots.txt", "sitemap.xml", "_headers",
  "assets/photos/sanya-sea.jpg", // the photo inside 真实 in the title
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
console.log(`dist: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MiB`);
