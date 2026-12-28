// The notes of one staff of the score screenshot as outlines, without the staff lines (the film draws those itself).
// Usage: node tools/notes.mjs <image> <out.json> <x> <y> <w> <h>
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [input, out, x, y, w, h] = process.argv.slice(2);
const dir = mkdtempSync(join(tmpdir(), "notes-")), pbm = join(dir, "n.pbm"), gj = join(dir, "n.json");
// ink white on black; the long horizontal runs are the staff lines: take them out, then close the gaps they leave in note heads
execFileSync("magick", [input, "-crop", `${w}x${h}+${x}+${y}`, "+repage", "-colorspace", "gray", "-threshold", "62%", "-negate",
  "(", "+clone", "-morphology", "Open", "rectangle:70x1", ")", "-compose", "minus_src", "-composite",
  "-morphology", "Close", "rectangle:1x5", "-morphology", "Open", "disk:0.6", "-negate", pbm]);
const [W, H] = execFileSync("magick", ["identify", "-format", "%w %h", pbm]).toString().split(" ").map(Number);
execFileSync("potrace", ["-b", "geojson", "-t", "3", "-a", "1.0", "-O", "0.4", "-o", gj, pbm]);
const rings = [];
for (const f of JSON.parse(readFileSync(gj, "utf8")).features) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) for (const ring of p) { const flat = []; for (const [a, b] of ring) flat.push(Math.round(a * 10) / 10, Math.round((H - b) * 10) / 10); if (flat.length >= 6) rings.push(flat); }
}
writeFileSync(out, JSON.stringify({ w: W, h: H, rings }));
console.log(out, W + "x" + H, rings.length, "rings");
