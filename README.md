# 在真实与虚构之间 · 2026

Innei 的 2026 年终短片，改编自博客文章[《2026 · 在真实与虚构之间》](https://innei.in/notes/2026/12/27/2026-between-reality-and-fiction)。8 分 20 秒，在浏览器里实时渲染。

线上：https://2026.innei.in/

## 三层画面

- **现实**：真实照片（三亚、日本、产品截图），右下角是老相机的日期戳
- **记忆**：手绘绘景（2.39:1 宽幅）
- **虚构 / 梦**：每张图自己的线稿（`tools/lines.mjs`：canny → potrace，矢量绘制）

一根线贯穿全片：海平线 → 书桌边缘 → 五线谱 → 纸上一根线。

## 配乐

《来路》电影版，写在 `music/film.score`（plainscore），由 `music/render.mjs` 用 Salamander 钢琴与 VSCO 2 弦乐、竖琴采样渲染。画面卡点读 `music/hits.js`（谱面的实际起音时间）。各轮讨论在 `music/*.md`。

## 运行

```
node serve.mjs              # 开发：http://127.0.0.1:41730/
node tools/build.mjs        # 只把片子用到的文件复制到 dist/（Cloudflare Pages 的输出目录）
node serve.mjs dist         # 检查构建产物
```

空格暂停，←→ 跳 2 秒，0–9 跳章节，滚轮或底部细线回溯，F 全屏。

文件：`film.js` 分幕与时间（纯函数，可倒放）；`acts/*.js` 各幕；`gl.js` 照片、绘景、纸张、颗粒；`ink.js` 线稿与文字；`main.js` 播放器。
检查：`node tools/frames.mjs <url> <秒,...>` 出关键帧；`node tools/play.mjs` 实测整片播放、音画同步、帧时间；`node tools/clickcheck.mjs` 点击开始与自动播放。
