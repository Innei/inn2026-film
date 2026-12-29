// Copy exactly what the film loads into dist/ (what Cloudflare Pages serves). Raw photos, chat captures,
// renders and working files stay out. Run: node tools/build.mjs
import { buildSync } from "esbuild";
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
// A CDN hit on main.js?v=new returned the old module graph. Put code and
// its matching glyph atlas under a content-addressed directory instead.
// Relative imports stay in that directory without rewriting JS specifiers.
const hash = s => createHash("sha1").update(s).digest("hex").slice(0, 10);
const code = files.filter(f => f.endsWith(".js") || f === "index.html");
const assetV = {};
for (const f of files) if (/^(assets|lines)\//.test(f)) assetV[f] = hash(readFileSync(join(root, f)));
const version = hash([...code.map(f => readFileSync(join(root, f))), JSON.stringify(assetV)].join("\0"));
const dir = "player/" + version;
for (const f of code) {
  const p = join(out, f);
  const text = readFileSync(p, "utf8")
    .replace('src="main.js"', 'src="' + dir + '/main.js"')
    .replace(/(["'])((?:assets|lines)\/[^"'?]+)\1/g, (m, q, u) => {
      if (u.startsWith("assets/type/")) return q + dir + "/" + u + q;
      return assetV[u] ? q + u + "?v=" + assetV[u] + q : m;
    });
  writeFileSync(p, text);
}
// Retain the old paths for tabs opened during the rollout.
for (const f of files.filter(f => f.endsWith(".js") || f.startsWith("assets/type/"))) {
  const dest = join(out, dir, f);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(join(out, f), dest);
  bytes += statSync(dest).size;
}
// Deploy the player in the same response as the page. During a rolling
// release an edge still on the previous build may serve HTML for a new JS
// path. Inline the module graph so startup never depends on those requests.
const entry = join(out, "index.html");
const bundle = buildSync({
  entryPoints: [join(out, "main.js")], bundle: true, write: false,
  format: "esm", target: "es2022", charset: "utf8", minify: true,
}).outputFiles[0].text;
const html = readFileSync(entry, "utf8");
const script = '<script type="module" src="' + dir + '/main.js" onerror="loadFailed()"></script>';
if (!html.includes(script)) throw new Error("Missing film entry point");
const inline = '<script type="module" data-player="' + version + '">' + bundle + '</script>';
writeFileSync(entry, html.replace(script, () => inline));
bytes += Buffer.byteLength(inline) - Buffer.byteLength(script);
console.log(`dist: ${(bytes / 1048576).toFixed(1)} MiB, ${dir}`);
