# core 提取范式覆盖矩阵（#286）

> 本文件为**生成件**（单真源 = `scripts/test-coverage-matrix.mjs`，禁手改；check:docs-index / check:version 同律）。
> 再生：`node scripts/test-coverage-matrix.mjs`；校验：`node scripts/test-coverage-matrix.mjs --check`。
> 口径详见脚本头注；全量 window.__ 出口注册表属 #278 车道，本矩阵只取 `window.__xxxCore` 范式。

## 汇总

- 应用定义：**52**（iframe 41 / native 11）
- core 出口（`window.__*Core` 范式）：**45** 个，被 vitest 消费 **45** 个（覆盖率 100%）
- 应用档位：core-full **43** / core-gap **0** / ref-only **9** / zero-touch **0**（其中高频 P0 **0**）
- 测试文件：343 个（tests/*.test.js）

## 应用 × core × 测试触达矩阵

| 应用 | name | 形态 | iframe 目录 | core 出口 | 被消费 | tests 目录引用 | tests id 引用 | 档位 |
|---|---|---|---|---|---|---|---|---|
| messages | 信息 | iframe | messages | `chatbotCore`、`messagesRichCore` | 2/2 | 12 | 32 | core-full |
| mail | 邮件 | native | — | — | — | 0 | 4 | ref-only |
| photos | 相册 | iframe | photos | `photoCore` | 1/1 | 5 | 27 | core-full |
| settings | 设置 | native | — | `settingsCore` | 1/1 | 0 | 129 | core-full |
| calendar | 日历 | iframe | calendar | `calendarCore` | 1/1 | 7 | 4 | core-full |
| weather | 天气 | iframe | weather | `weatherCore` | 1/1 | 8 | 25 | core-full |
| music | 音乐 | iframe | music | `lyricCore` | 1/1 | 10 | 40 | core-full |
| calculator | 计算器 | iframe | calculator | `fxCore` | 1/1 | 5 | 19 | core-full |
| camera | 相机 | iframe | camera | `cameraCore` | 1/1 | 9 | 35 | core-full |
| map | 地图 | native | — | — | — | 0 | 132 | ref-only |
| notes | 备忘录 | iframe | notes | `notesCore` | 1/1 | 8 | 33 | core-full |
| reminders | 提醒 | iframe | reminders | — | — | 6 | 16 | ref-only |
| health | Fit | native | — | — | — | 0 | 7 | ref-only |
| wallet | Google 钱包 | native | — | — | — | 0 | 2 | ref-only |
| appstore | 应用商店 | native | — | `asCatalogCore` | 1/1 | 0 | 5 | core-full |
| stocks | 股票 | iframe | stocks | `stocksCore` | 1/1 | 4 | 11 | core-full |
| shortcuts | 快捷指令 | iframe | shortcuts | `shortcutsCore` | 1/1 | 2 | 16 | core-full |
| threes | 小三传奇 | iframe | threes | `threesCore` | 1/1 | 5 | 15 | core-full |
| dice | 掷骰子 | iframe | dice | `diceCore` | 1/1 | 7 | 18 | core-full |
| flow11 | Flow 11 | iframe | flow11 | `flow11Core` | 1/1 | 4 | 15 | core-full |
| safari | 浏览器 | iframe | safari | `safariCore` | 1/1 | 4 | 22 | core-full |
| phone | 电话 | iframe | phone | `phoneCore` | 1/1 | 4 | 32 | core-full |
| facetime | Meet | native | — | — | — | 0 | 2 | ref-only |
| contacts | 通讯录 | iframe | contacts | `contactsCore` | 1/1 | 6 | 17 | core-full |
| findmy | 查找我的设备 | native | — | — | — | 0 | 2 | ref-only |
| translate | 翻译 | iframe | translate | `translateCore` | 1/1 | 11 | 66 | core-full |
| game2048 | 2048 接龙 | iframe | game2048 | `game2048Core` | 1/1 | 4 | 17 | core-full |
| books | 图书 | iframe | books | — | — | 2 | 14 | ref-only |
| files | 文件 | native | — | `filesCore` | 1/1 | 0 | 51 | core-full |
| recorder | 录音机 | native | — | `recorderCore` | 1/1 | 0 | 5 | core-full |
| installer | 安装包 | native | — | `installerCore` | 1/1 | 0 | 11 | core-full |
| reaction | 反应力测试 | iframe | reaction | `rxCore` | 1/1 | 2 | 18 | core-full |
| word | 每日单词 | iframe | word | `wordCore` | 1/1 | 3 | 27 | core-full |
| terminal | 终端 | iframe | terminal | `terminalCore` | 1/1 | 9 | 36 | core-full |
| piano | 电子琴 | iframe | piano | `pianoCore` | 1/1 | 3 | 20 | core-full |
| bytebeat | ByteBeat | iframe | bytebeat | `bytebeatCore` | 1/1 | 4 | 18 | core-full |
| python | Python | iframe | python | `pythonCore` | 1/1 | 2 | 14 | core-full |
| ping | PING | iframe | ping | `pingCore` | 1/1 | 4 | 48 | core-full |
| codeEditor | 代码编辑器 | iframe | code-editor | `codeEditorCore` | 1/1 | 4 | 11 | core-full |
| midiPlayer | MIDI 播放器 | iframe | midi-player | `midiPlayerCore` | 1/1 | 6 | 13 | core-full |
| ocr | OCR 文字识别 | iframe | ocr | `ocrCore` | 1/1 | 5 | 24 | core-full |
| stt | 语音转文字 | iframe | stt | `sttCore` | 1/1 | 3 | 23 | core-full |
| radio | 收音机 | iframe | radio | `radioCore` | 1/1 | 4 | 28 | core-full |
| driving | 驾考题库 | iframe | driving | `drivingCore` | 1/1 | 4 | 24 | core-full |
| gravity | 重力沙盒 | iframe | gravity | `gravityCore` | 1/1 | 3 | 24 | core-full |
| drawcircle | 画圆挑战 | iframe | drawcircle | `drawCircleCore` | 1/1 | 2 | 15 | core-full |
| typing | 打字练习 | iframe | typing | `pingCore`、`typingCore`、`wordCore` | 3/3 | 6 | 31 | core-full |
| markdown | Markdown | iframe | markdown | `markdownCore` | 1/1 | 4 | 24 | core-full |
| archive | 压缩解压 | iframe | archive | `archiveCore` | 1/1 | 2 | 21 | core-full |
| pdf | PDF 阅读 | iframe | pdf | `pdfCore` | 1/1 | 2 | 18 | core-full |
| chess | Chess | iframe | chess | `chessCore` | 1/1 | 7 | 35 | core-full |
| clock93 | 时钟 9.3 | iframe | clock-app | — | — | 8 | 7 | ref-only |

## 共享层 core（零单应用归属，如实登记）

| core | 宿主文件 | 被 vitest 消费 |
|---|---|---|
| `clockCore` | `aosp-desktop/js/clock-core.js`、`aosp-desktop/js/clock-core.mjs` | ✓ |

## 零触达应用风险序（zero-touch · 补 core 提取候补）

（无——全部应用至少有 tests 引用或 core 提取）

## core ↔ 测试消费映射

| core | 宿主 | vitest 消费 |
|---|---|---|
| `archiveCore` | `aosp-desktop/apps/archive/core.js`、`aosp-desktop/apps/archive/index.html` | ✓（tests 提及） |
| `asCatalogCore` | `aosp-desktop/js/apps/appstore.js` | ✓（tests 提及） |
| `bytebeatCore` | `aosp-desktop/apps/bytebeat/index.html`、`aosp-desktop/js/bytebeat-core.js` | ✓（tests 提及） |
| `calendarCore` | `aosp-desktop/apps/calendar/core.js`、`aosp-desktop/apps/calendar/index.html` | ✓（tests 提及） |
| `cameraCore` | `aosp-desktop/apps/camera/core.js`、`aosp-desktop/apps/camera/index.html` | ✓（tests 提及） |
| `chatbotCore` | `aosp-desktop/apps/messages/index.html`、`aosp-desktop/js/chatbot-core.js` | ✓（tests 提及） |
| `chessCore` | `aosp-desktop/apps/chess/index.html`、`aosp-desktop/js/chess-core.js` | ✓（tests 提及） |
| `clockCore` | `aosp-desktop/js/clock-core.js`、`aosp-desktop/js/clock-core.mjs` | ✓（tests 提及） |
| `codeEditorCore` | `aosp-desktop/apps/code-editor/app.mjs`、`aosp-desktop/js/code-editor-core.js` | ✓（tests 提及） |
| `contactsCore` | `aosp-desktop/apps/contacts/core.js`、`aosp-desktop/apps/contacts/index.html` | ✓（tests 提及） |
| `diceCore` | `aosp-desktop/apps/dice/core.js`、`aosp-desktop/apps/dice/index.html` | ✓（tests 提及） |
| `drawCircleCore` | `aosp-desktop/apps/drawcircle/core.js`、`aosp-desktop/apps/drawcircle/index.html` | ✓（tests 提及） |
| `drivingCore` | `aosp-desktop/apps/driving/index.html`、`aosp-desktop/js/driving-core.js` | ✓（tests 提及） |
| `filesCore` | `aosp-desktop/js/apps/files.js`、`aosp-desktop/js/files-core.js`、`aosp-desktop/js/installer-core.js`、`aosp-desktop/js/recorder-core.js` | ✓（tests 提及） |
| `flow11Core` | `aosp-desktop/apps/flow11/core.js`、`aosp-desktop/apps/flow11/index.html` | ✓（tests 提及） |
| `fxCore` | `aosp-desktop/apps/calculator/index.html`、`aosp-desktop/js/fx-core.js` | ✓（tests 提及） |
| `game2048Core` | `aosp-desktop/apps/game2048/core.js`、`aosp-desktop/apps/game2048/index.html` | ✓（tests 提及） |
| `gravityCore` | `aosp-desktop/apps/gravity/core.js`、`aosp-desktop/apps/gravity/index.html` | ✓（tests 提及） |
| `installerCore` | `aosp-desktop/js/apps/installer.js`、`aosp-desktop/js/installer-core.js` | ✓（tests 提及） |
| `lyricCore` | `aosp-desktop/apps/music/index.html`、`aosp-desktop/apps/music/lyric-core.js`、`aosp-desktop/apps/music/lyric-views.js` | ✓（tests 提及） |
| `markdownCore` | `aosp-desktop/apps/markdown/core.js`、`aosp-desktop/apps/markdown/index.html` | ✓（tests 提及） |
| `messagesRichCore` | `aosp-desktop/apps/messages/index.html`、`aosp-desktop/js/messages-rich-core.js` | ✓（tests 提及） |
| `midiPlayerCore` | `aosp-desktop/apps/midi-player/app.mjs`、`aosp-desktop/js/midi-player-core.js` | ✓（tests 提及） |
| `notesCore` | `aosp-desktop/apps/notes/core.js`、`aosp-desktop/apps/notes/index.html` | ✓（tests 提及） |
| `ocrCore` | `aosp-desktop/apps/ocr/app.mjs`、`aosp-desktop/js/ocr-core.js` | ✓（tests 提及） |
| `pdfCore` | `aosp-desktop/apps/pdf/core.js`、`aosp-desktop/apps/pdf/index.html` | ✓（tests 提及） |
| `phoneCore` | `aosp-desktop/apps/phone/core.js`、`aosp-desktop/apps/phone/index.html` | ✓（tests 提及） |
| `photoCore` | `aosp-desktop/apps/photos/core.js`、`aosp-desktop/apps/photos/index.html` | ✓（tests 提及） |
| `pianoCore` | `aosp-desktop/apps/piano/index.html`、`aosp-desktop/js/piano-core.js` | ✓（tests 提及） |
| `pingCore` | `aosp-desktop/apps/ping/index.html`、`aosp-desktop/js/ping-core.js` | ✓（tests 提及） |
| `pythonCore` | `aosp-desktop/apps/python/index.html`、`aosp-desktop/js/python-core.js` | ✓（tests 提及） |
| `radioCore` | `aosp-desktop/apps/radio/index.html`、`aosp-desktop/js/radio-core.js` | ✓（tests 提及） |
| `recorderCore` | `aosp-desktop/js/apps/recorder.js`、`aosp-desktop/js/installer-core.js`、`aosp-desktop/js/recorder-core.js` | ✓（tests 提及） |
| `rxCore` | `aosp-desktop/apps/reaction/index.html` | ✓（tests 提及） |
| `safariCore` | `aosp-desktop/apps/safari/core.js`、`aosp-desktop/apps/safari/index.html` | ✓（tests 提及） |
| `settingsCore` | `aosp-desktop/js/apps/settings-pages/a11y.js`、`aosp-desktop/js/apps/settings-pages/about.js`、`aosp-desktop/js/apps/settings-pages/color-motion.js`、`aosp-desktop/js/apps/settings-pages/daltonizer.js`、`aosp-desktop/js/apps/settings-pages/display.js`、`aosp-desktop/js/apps/settings-pages/location.js`、`aosp-desktop/js/apps/settings-pages/notif.js`、`aosp-desktop/js/apps/settings-pages/sound.js`、`aosp-desktop/js/apps/settings-pages/text-reading.js`、`aosp-desktop/js/apps/settings.js`、`aosp-desktop/js/settings-core.js` | ✓（tests 提及） |
| `shortcutsCore` | `aosp-desktop/apps/shortcuts/core.js`、`aosp-desktop/apps/shortcuts/index.html` | ✓（tests 提及） |
| `stocksCore` | `aosp-desktop/apps/stocks/core.js`、`aosp-desktop/apps/stocks/index.html` | ✓（tests 提及） |
| `sttCore` | `aosp-desktop/apps/stt/index.html`、`aosp-desktop/js/stt-core.js` | ✓（tests 提及） |
| `terminalCore` | `aosp-desktop/apps/terminal/index.html`、`aosp-desktop/js/terminal-core.js` | ✓（tests 提及） |
| `threesCore` | `aosp-desktop/apps/threes/core.js`、`aosp-desktop/apps/threes/index.html` | ✓（tests 提及） |
| `translateCore` | `aosp-desktop/apps/translate/core.js`、`aosp-desktop/apps/translate/index.html` | ✓（tests 提及） |
| `typingCore` | `aosp-desktop/apps/typing/core.js`、`aosp-desktop/apps/typing/index.html` | ✓（tests 提及） |
| `weatherCore` | `aosp-desktop/apps/weather/core.js`、`aosp-desktop/apps/weather/index.html` | ✓（tests 提及） |
| `wordCore` | `aosp-desktop/apps/typing/index.html`、`aosp-desktop/apps/word/index.html`、`aosp-desktop/js/word-core.js` | ✓（tests 提及） |

## 档位口径

- `core-full`：应用域持有 core 出口且全部被 tests 提及（沙箱提取范式触达）；
- `core-gap`：持有 core 但存在零提及 core（触达有缺口）；
- `ref-only`：零 core 出口，但 tests 有 `apps/<dir>/` 或 app id 引用（audit H 项同口径）；
- `zero-touch`：零 core 零引用（audit H 项亦不达）；P0 = 高频集合（music/files/settings/messages，#286 原文口径），P1 = 其余。

