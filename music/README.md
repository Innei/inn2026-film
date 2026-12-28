# 配乐：来路 · 电影版

全片配乐是 `film.score` 这一首曲子（plainscore 0.3），一次渲染、从片中 0:02 连续放到结尾。
采样用的是简历《来路》那一套（Salamander 钢琴，VSCO 2 弦乐、竖琴）。

D 大调 = 现实，E 大调 = 梦（晚饭 3:04 → 给她的信）。主题完整出现在晚饭、揭晓（5:34，原调，乐器跟着字幕加入）和终幕；
片名下只有第一小节（F#–E–D），它的答句（E–A → D）留到 6:28 的结尾。
ChatGPT 的信（4:14–5:34）是钢琴独奏：G# 落回 G，再慢速走一遍 turn 的旋律，「不要把快乐……」落在回到 D 的那一小节，
「而这段路，还在写」之后竖琴五个音画出五线谱。

## 改谱以后

```bash
node /Users/innei/git/innei-repo/plainscore/dist/cli.js check music/film.score
node music/render.mjs music/film.score music/film.wav --stems    # 报告：分段 LUFS、限幅、接缝
node music/hits.mjs                                              # 重写 hits.js：画面跟着走的起音时间
ffmpeg -y -i music/film.wav -c:a libmp3lame -b:a 224k assets/score-film.mp3
```

画面从 `hits.js` 读：24 个 Agent 窗口（idle.js）。卡片（maker.js 的 STOP）、饭和给她的信（film.js 的 storyWarp）、
五线谱（memory.js）是按同一组时间写死的，谱改了节奏要一起改。

## 过程

- `brief.md`：交给 codex 的简报；`spotting.txt`：自动扫出的画面节点（tools/spot.mjs）
- `claude-plan.md` / `codex-plan.md`：各自独立写的方案；`round2.md` / `codex-round2.md`：分歧点；`codex-round3.md`：codex 审谱
