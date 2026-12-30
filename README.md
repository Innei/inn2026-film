# 在真实与虚构之间 · 2026

Innei 的 2026 年终短片，改编自博客文章[《2026 · 在真实与虚构之间》](https://innei.in/notes/2026/12/27/2026-between-reality-and-fiction)。6 分 56 秒，在浏览器里实时渲染。

线上：https://2026.innei.in/

## 三层画面

- **现实**：真实照片（三亚、日本、产品截图），右下角是老相机的日期戳
- **记忆**：手绘绘景（2.39:1 宽幅）
- **虚构 / 梦**：每张图自己的线稿（`tools/lines.mjs`：canny → potrace，矢量绘制）

一根线贯穿全片：海平线 → 书桌边缘 → 五线谱 → 纸上一根线。

## 分章

开场从三亚海面直接转入线稿和绘景，第 3.6 秒进入 AI 话题，第 7.3 秒出片名。

五张章节卡沿用画面里的纸和线，依次是「寒冬未尽」「他乡的日常」「梦里又见故人」「字里行间的我」和终章「明日未明」。工作到旅行、旅行到梦境、通话到写作各有一小节过门。章节卡、进度条和数字键共用 `acts/card.js` 的时间点。

「寒冬未尽」从抽屉里的工牌切到下班人流和电梯，再从键盘拉远到暮色里的书桌。[两张绘景的提示词](tools/winter-art.md)随项目保存。

信的段落从 4:23 到 5:23。七幅专用插画在 `assets/letter/`，[画面提示词](tools/letter-art.md)随项目保存。翻页按谱面节拍计算，拖动进度条也能看到纸张正反面和下一页。竖屏将正文移入下方黑边。

片尾从 6:45 回到博客，扫过十节原文，停在三亚的落款。6:51 配乐结束，最后五秒显示 Innei、GPT-6.3-Astra 和 Claude Opus 5.5 的署名。

按观众当地时间，2026 年 12 月 31 日至 2027 年 1 月 15 日看完署名，会接一段 7.6 秒的三亚海上烟花。祝福定格后可点击夜空放烟花。菊花、牡丹、十字星、金柳和千轮各自有不同的轨迹。声音随距离、方位和二次开花的时间变化。播放结束时判断日期，其他时间停在署名页。

原文采用读者版排印，外链卡片只印标题。普通构建使用仓库里的图片，播放时无需访问博客。更新原文时先运行 `node tools/article.mjs`（也可以传入存档 HTML 路径），再运行 `node tools/manifest.mjs`，如小节标题有变动，按下文重新生成字形。

## 配乐

《来路》电影版，写在 `music/film.score`（plainscore），由 `music/render.mjs` 用 Salamander 钢琴与 VSCO 2 弦乐、竖琴采样渲染。[分段速度和画面卡点](music/README.md)读 `music/hits.js`（谱面的实际起音时间）。各轮讨论在 `music/*.md`。

## 运行

```
npm ci                      # 安装构建播放器使用的 esbuild
node serve.mjs              # 开发：http://127.0.0.1:41730/
node tools/build.mjs        # 只把片子用到的文件复制到 dist/（Cloudflare Pages 的输出目录）
node serve.mjs dist         # 检查构建产物
```

空格暂停，←→ 跳 2 秒，0–9 跳章节，滚轮、上下滑动或拖动底部进度条定位，F 全屏。播放中定位会自动续播，暂停时定位保持暂停。缓冲时上方显示画面或配乐的加载状态，失败后可原地重试。播完后点击署名下方的「重播」回到片头。

文件：`acts/timing.js` 和 `film.js` 分幕与时间（纯函数，可倒放）；`acts/*.js` 各幕；`gl.js` 照片、绘景、纸张、颗粒；`ink.js` 线稿；`typography.js` 排版与 `glyphs.js` 字形绘制；`main.js` 播放器。
运行 `node tools/new-year.mjs http://127.0.0.1:41730/` 检查彩蛋的日期边界、交互、立体声音效与重播。

检查：`node tools/frames.mjs <url> <秒,...>` 出关键帧；`node tools/play.mjs` 实测整片播放、音画同步、帧时间；`node tools/clickcheck.mjs` 点击开始与自动播放。用 `node tools/transport.mjs http://127.0.0.1:41740/` 检查进度条、弱网恢复和重播，端口换成当前的本地服务端口。

## 片内文字

片名、字幕、信、界面、数字和播放提示由 WebGL 读取 `assets/type/film.png` 与 `film.json` 绘制。图集保留「真实」里的海水和铅笔轮廓的描画顺序。普通构建和播放都不需要安装字体。构建会检查横竖屏用字，缺字时报告字形及字符。

改文案或字形后，在本地用 Chrome、Playwright、Python 和 fontTools 重新生成图集，将两个产物一起更新。默认从 `~/Library/Fonts` 读取 `NotoSerifCJKsc-Medium.otf`、`SourceHanSerifCN-Bold.ttf`、`HarmonyOS_Sans_SC_Regular.ttf`、`RobotoMono[wght].ttf`。可用 `FONT_DIR` 和 `FONT_PYTHON` 指定目录和 Python。

```
node tools/glyphs.mjs
npm run build
node tools/typecheck.mjs http://127.0.0.1:41730/
```

最后一项在 Chromium 和 WebKit 中禁用浏览器文字绘制与字体请求，比较片内文字的截图。
