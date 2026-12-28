// Make the share URLs absolute once the film has a home: node tools/seo.mjs https://<host>/<path>/
import { readFileSync, writeFileSync } from "node:fs";
const site = process.argv[2]; if (!site || !/^https:\/\/.+\/$/.test(site)) { console.error("usage: node tools/seo.mjs https://host/path/"); process.exit(1); }
const f = new URL("../index.html", import.meta.url).pathname;
let h = readFileSync(f, "utf8");
h = h.replace(/(property="og:image" content=")[^"]*"/, `$1${site}og.jpg"`).replace(/(name="twitter:image" content=")[^"]*"/, `$1${site}og.jpg"`)
  .replace(/<meta property="og:url"[^>]*>\n?/, "").replace(/<link rel="canonical"[^>]*>\n?/, "")
  .replace('<meta property="og:type"', `<link rel="canonical" href="${site}">\n<meta property="og:url" content="${site}">\n<meta property="og:type"`)
  .replace(/"image":"[^"]*"/, `"image":"${site}og.jpg","url":"${site}"`);
writeFileSync(f, h);
writeFileSync(new URL("../sitemap.xml", import.meta.url).pathname, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}</loc><lastmod>2026-12-29</lastmod></url></urlset>\n`);
console.log("index.html and sitemap.xml now point at", site);
