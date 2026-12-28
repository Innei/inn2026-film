// Usage: node tools/lines.mjs <input> <out.json> <width> [blur] [lo%] [hi%] [turd] [dilate]
// Turns a photo or painting into its own line drawing: edges -> potrace polygons.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [input, out, width = "1600", blur = "2", lo = "8", hi = "22", turd = "12", dilate = "0"] = process.argv.slice(2);
const dir = mkdtempSync(join(tmpdir(), "lines-"));
const pbm = join(dir, "e.pbm"), gj = join(dir, "e.json");
execFileSync("magick", [input, "-auto-orient", "-resize", width + "x", "-colorspace", "gray",
  "-blur", "0x" + blur, "-canny", "0x1+" + lo + "%+" + hi + "%", ...(+dilate ? ["-morphology", "Dilate", "Disk:" + dilate] : []),
  "-negate", "-threshold", "50%", pbm]);
const [w, h] = execFileSync("magick", ["identify", "-format", "%w %h", pbm]).toString().split(" ").map(Number);
execFileSync("potrace", ["-b", "geojson", "-t", turd, "-a", "1.1", "-O", "0.6", "-o", gj, pbm]);
const g = JSON.parse(readFileSync(gj, "utf8"));
const rings = [];
for (const f of g.features) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) for (const ring of p) {
    const flat = [];
    for (const [x, y] of ring) flat.push(Math.round(x * 10) / 10, Math.round((h - y) * 10) / 10);
    if (flat.length >= 6) rings.push(flat);
  }
}
writeFileSync(out, JSON.stringify({ w, h, rings }));
console.log(out, w + "x" + h, rings.length, "rings", (JSON.stringify(rings).length / 1024).toFixed(0) + "KB");
