// Offline only. Bake the actual outlines into a single atlas, including stroke timing and the sea in 真实.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { corpus } from "./corpus.mjs";

const root = new URL("../", import.meta.url);
const paths = JSON.parse(execFileSync(process.env.FONT_PYTHON || "python3", ["tools/outlines.py"], {
  cwd: root, input: JSON.stringify(corpus()), maxBuffer: 8 << 20,
}));
const sea = readFileSync(new URL("assets/photos/sanya-sea.jpg", root)).toString("base64");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const { atlas, png, height } = await page.evaluate(async ({ paths, sea }) => {
    const photo = new Image();
    photo.src = "data:image/jpeg;base64," + sea;
    await photo.decode();
    const em = { serif: 58, ui: 48, bold: 64, chapter: 128, title: 200, outline: 200, pencil: 264, mono: 88 };
    const atlas = {}, cells = [], pad = 5;
    for (const [face, glyphs] of Object.entries(paths)) {
      atlas[face] = { em: em[face], glyphs: {} };
      for (const [c, [units, advance, bounds, d]] of Object.entries(glyphs)) {
        const scale = em[face] / units;
        const metrics = atlas[face].glyphs[c] = [+(advance / units).toFixed(5)];
        if (!bounds) continue;
        const left = Math.floor(bounds[0] * scale) - pad, top = Math.floor(-bounds[3] * scale) - pad;
        const w = Math.ceil(bounds[2] * scale) + pad - left, h = Math.ceil(-bounds[1] * scale) + pad - top;
        cells.push({ face, c, scale, d, metrics, left, top, w, h });
      }
    }
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    let x = 0, y = 0, row = 0;
    for (const cell of cells.sort((a, b) => b.h - a.h)) {
      if (x + cell.w > canvas.width) { x = 0; y += row; row = 0; }
      cell.metrics.push(x, y, cell.w, cell.h, cell.left, cell.top);
      x += cell.w; row = Math.max(row, cell.h);
    }
    canvas.height = y + row;
    const g = canvas.getContext("2d");
    for (const { face, c, scale, d, metrics: [, x, y], left, top } of cells) {
      const originX = x - left, originY = y - top;
      g.save();
      g.setTransform(scale, 0, 0, -scale, originX, originY);
      const path = new Path2D(d);
      if (face === "pencil" || face === "outline") {
        // Red encodes distance along each contour. Alpha is the antialiased ink mask.
        g.lineWidth = em[face] * (face === "pencil" ? 0.014 : 0.016) / scale;
        g.lineJoin = "round";
        const measure = document.createElementNS("http://www.w3.org/2000/svg", "path");
        for (const part of d.split(/(?=M)/)) {
          measure.setAttribute("d", part);
          const length = measure.getTotalLength(), contour = new Path2D(part);
          if (!length) continue;
          g.strokeStyle = "#f00"; g.setLineDash([]); g.stroke(contour);
          g.globalCompositeOperation = "source-atop";
          for (let i = 47; i > 0; i--) {
            g.setLineDash([length * i / 48, length * 2]);
            g.strokeStyle = "rgb(" + Math.round(i * 255 / 48) + ",0,0)";
            g.stroke(contour);
          }
          g.globalCompositeOperation = "source-over";
        }
      } else if (face === "title" && "真实".includes(c)) {
        g.clip(path);
        g.resetTransform();
        g.filter = "saturate(1.45) contrast(1.25)";
        const k = em.title / 104;
        g.drawImage(photo, originX - (c === "真" ? 733 : 863) * k, originY - 490 * k, 1000 * k, 750 * k);
      } else {
        g.fillStyle = "white"; g.fill(path);
      }
      g.restore();
    }
    return { atlas, png: canvas.toDataURL().split(",")[1], height: canvas.height };
  }, { paths, sea });
  if (height > 4096) throw new Error("Atlas too tall");
  mkdirSync(new URL("assets/type/", root), { recursive: true });
  writeFileSync(new URL("assets/type/film.png", root), Buffer.from(png, "base64"));
  writeFileSync(new URL("assets/type/film.json", root), JSON.stringify(atlas) + "\n");
  console.log("Baked 2048 ×", height, "pixels");
} finally { await browser.close(); }
