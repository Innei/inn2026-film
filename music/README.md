# 配乐：来路 · 电影版

全片配乐是 `film.score` 这一首曲子（plainscore 0.3），一次渲染、从片中 0:02 连续放到结尾。
采样用的是简历《来路》那一套（Salamander 钢琴，VSCO 2 弦乐、竖琴）。

## 全片时间表

片长 7 分 20 秒，配乐从 0:02 播到 7:15，片尾署名静默五秒。下表按播放器时间标注，取到十分之一秒。音频文件和 `film.sections.json` 从第一声开始计时，比播放器早 2 秒。

| 段落 | 片中起点 | 音乐与画面 |
|---|---|---|
| Sea / Paint / Title | 0:02 / 0:12.7 / 0:23.3 | 主速 90 BPM。竖琴扫过海面时开始上色，三格船上照片按小节进入，片名用主题的前三个音写完，0:31.3 在海平线下出现第一章。 |
| Winter | 0:34 | 钢琴依次切到船尾、键盘上的手、AI 窗口、产品设计和抽屉里的工牌。竖琴在 0:51.4 写 35，0:56.8 划掉，0:57.3 写 26。下一声钢琴把「26」和「工作四年」推到中央。 |
| Idle / Sleep / Dawn | 1:07.8 / 1:29.1 / 1:45.1 | 钢琴与拨弦交替切换窗口。弦乐上行时出现大睡理论，竖琴扫过后回到全景，最后的问题留给和弦尾音。 |
| Cards / Market / Opc | 1:50.4 / 2:03.8 / 2:17.1 | 六张卡片依次停在拨弦上。行情见顶、下跌、订阅里程碑各跟一次重音，回到清晨后减速。 |
| Departure / Tokyo / Train / Fog / Kyoto | 2:22.4 / 2:25.4 / 2:34.4 / 2:37.4 / 2:41.4 | 竖琴留一小节给第二章，书桌褪成纸，再画出东京。东京 80 BPM，雾里暂降到 60。凶签和大吉相隔一拍。 |
| Meals / Pencil / Spring / Door | 2:59.3 / 3:09.9 / 3:13.3 / 3:26.6 | 九次拨弦发出九张照片。钢琴留一小节给第三章，筷子在章名下合成铅笔。教室放到 72 BPM，铅笔分成两双筷子时转入梦里的调性。 |
| Dinner / After | 3:31.9 / 3:53.3 | 全奏时由两人的手切回餐桌。给她的信由七小节收为五小节，三句分别在 3:56.6、3:59.9、4:03.3 起笔。 |
| Step / Page / Written / Hush | 4:09.9 / 4:20.6 / 4:23.3 / 4:33.9 | 声波平息，钢琴留一小节给第四章。随后三次起音带出三组标题。聊天留五小节，只听打字声。 |
| Letter / World / Turn / Last | 4:47.3 / 4:53.3 / 5:02.3 / 5:32.3 | 80 BPM。钢琴起音时翻到城市、散步、手稿、夜窗、海边和归途，回到主和弦时强调「不要把快乐……」。最后五声竖琴引出五线谱。 |
| Reveal / Line | 5:47.3 / 6:08.6 | 回到 90 BPM。音符随主题逐组显影，弦乐和竖琴进入时切回乐谱细节。6:11.3 收成一根线，带出终章。 |
| Finale / End | 6:13.9 / 7:07.3 | 八次触键勾出海面，竖琴上色。七声翻日期，钢琴、大提琴、竖琴依次展开三种未来。答句第二声引出原文，最后一声启动扫页，尾音落在三亚的日期上。 |

## 改谱以后

```bash
node /Users/innei/git/innei-repo/plainscore/dist/cli.js check music/film.score
node music/render.mjs music/film.score music/film.wav --stems    # 报告：分段 LUFS、限幅、接缝
node music/hits.mjs                                              # 重写 hits.js：画面跟着走的起音时间
ffmpeg -y -i music/film.wav -c:a libmp3lame -b:a 224k assets/score-film.mp3
```

重新生成时间和素材清单后构建，并检查声画同步。

```bash
node tools/manifest.mjs
node tools/sync.mjs
npm run build
```

`acts/timing.js` 把乐段入口和起音换算成每幕的动画时间。各幕源码里的局部数字用于绘图，不等同于播放器秒数。调整曲式后要检查字幕可读时间、章节点、片长元数据和分享图。

## 过程

- `brief.md`：交给 codex 的简报；`spotting.txt`：自动扫出的画面节点（tools/spot.mjs）
- `claude-plan.md` / `codex-plan.md`：各自独立写的方案；`round2.md` / `codex-round2.md`：分歧点；`codex-round3.md`：codex 审谱
