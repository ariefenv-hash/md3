# 2026-12-13 交互与布局全面审计（热区 / 打断 / 涟漪 / 面板 / 户口）

口径：AOSP `android-17.0.0_r1` 与本地反编译资产为 A 层真值；官方 Web 版与 Web 平台适配项显式标注，不冒充源码规则。本轮只修有证据链的项，无真值依据的布局几何不动。

## 1. 点击涟漪错位（设置页最明显）—— 已修

AOSP 真值：`RippleShader.java` L107 `center = mix(in_touch, in_origin, saturate(in_progress * 2.0))`；`RippleDrawable.java` L774 每会话 `setOrigin(mHotspotBounds.centerX/Y)`（热点=View 边界中心）。

缺陷链：`js/ripple-fx.js` 的 `SharedRippleLayer._handleDown` 已把「视图中心」算进 `RippleAnimationSession` 的 `originX/originY`，但 `_renderFrame` **从未逐会话写 `uOrigin` uniform** —— 该 uniform 停留在 `ExpressiveRippleSurface` 初始化时的 canvas 中心 `(w/2, h/2)`。于是所有涟漪的波心都从触点滑向屏幕中心：设置行靠左/靠上时偏移最大，按钮靠屏幕中心时几乎看不出，正是「尤其在设置中」的成因。

修复：每会话 `gl.uniform2f(U.uOrigin, s.originX, s.originY)`（在 `uTouch` 与 `drawArrays` 之间）。450/375/7000、FOSI/LINEAR、sparkle 真值全部未动；`tests/ripple-overlay.test.js` 加三条守护（注入位置、origin/touch 同源坐标域、shader center 真值形态）。**这是漏接线，不是动画参数偏差**。

## 2. 控制中心 / 通知中心「收集态没完全退出屏幕」—— 已修

A17 真值：`overlay_shade_panel_shape_radius=46dp`（sw600dp 36dp）、`isFloating=false` 顶圆角 0、面板 `top=状态栏高`、`shadePanel()` 半透明表面。投影是 md3 扩展项（#324 已收敛 12px 版另有记录）。

根因算式：旧收起态 `translateY(-105%)`，面板 `top=30px`，仅当 `0.05h ≥ 30px`（即 `h ≥ 600px`）才够抵消 top。通知少时 `h≈300~400px` → 面板底边仍留在 `+10~15px`，再叠 `box-shadow: 0 18px 48px` → 状态栏下方一条暗边持续可见。

修复：`translateY(calc(-100% - var(--md-status-bar-height, 30px) - 56px))`（显式覆盖 top 与投影余量）+ `.dual-panel:not(.open){box-shadow:none}`。开合过渡、42s decelerate、frost-on、跟手 `dragging` 通道零改动。

## 3. 热区 / 打断全面审计

| 面 | 现值 | 真值锚 / 性质 | 影响 | 本轮处置 |
|---|---|---|---|---|
| `BOTTOM_TRIGGER` | 120px | Web 适配（A17 导航条区无此常量） | 屏高 13%，吞底部控件微移 | 不改数值（保灵敏度），控件让位 |
| `beginGesture` 底部硬编码 | `y > winH - 75` 优先判 BOTTOM | Web 适配 | 与 120 形成双层底带 | 同上 |
| `EDGE_TRIGGER_WIDTH` | 38px | A17 `navigation_edge_active_edge_corners=24dp` | 左右合计 18.5% 屏宽 | 不改数值，控件让位 |
| `EDGE_CONFIRM_SLOP` | 10px | `scaledTouchSlop≈8dp` 同档 | 合理 | 保持 |
| `QUICK_SWITCH` | ENGAGE 32 / COMMIT 62 / VEL 520 / DOMINANCE 1.45 | Web 适配（方向与速度门控） | 底部横滑与 BOTTOM 叠加，已有 slop 消歧 | 保持 |
| `dual-invocation-zone` | 高=状态栏 30px，左 75%/右 25% | `config_invocationGestureSplitRatio=0.75` | 合理 | 保持 |
| `back-pill` | `EDGE_PANEL_H=268`，`TOUCH_SLOP=8` | `navigation_edge_panel_height` 同族 | 已有 pending 门控与首帧落位 | 保持 |
| `isPullPanelsActive` 打断链 | 命中即整体让位 | Web 适配 | `onMove` 打断时已同步 cancel pill / 背景层 / PB 手势 | 保持 |

**新增修复**：`onDown` 在「命中放大热区 ∩ 命中真实控件」时让位控件（`INTERACTIVE_CONTROL_SELECTOR`：button/input/select/textarea/a/[role=button]/[data-ripple]/.md3-btn/.qs-tile-pill/.noti-card）。空白区依旧按原灵敏度起手势，`forcedType='BOTTOM'` 手势条与既有 `INTERACTIVE_DRAG_SELECTOR`（开关/滑杆）通道零改动。即「不缩热区、不降灵敏，只让被吞的操作拿回 pointer 流」。

## 4. 语音转文字并入录音机 + 旧深链补洞

`apps/stt/` 真身保留为 `recorder` 户口第二页；`apps-data.js` 撤 `stt` 独立户口（44→43）；`js/stt-core.js`、听写历史双落盘、`stt/start` 深链零删减。

顺带查出**前几批合并遗留的深链洞**：`open zip / python / pdf` 在撤户口后既无 `openAppById` 目标、也无 `emitToApp` 投递对象。新增单一真源 `js/app-host-alias.js`（pdf→books:1、zip/archive→terminal:1、python→code-editor:1、stt→recorder:1），`emitToApp` 归一投递/排队、`openAppById` 归一宿主并 `pushSubPage` 切到真身页。终端 `stt` 命令与 `scripts/e2e-v853-stt.mjs` 的 `openAppById('stt')` 因此继续可用。

## 5. UI 布局审计结论

- 桌面 `.page-grid`：4 列 × 6 行等分、padding 顶 `max(112px, status+68)` / 底 `max(92px, bottom+68)`、gap 4×2，与 Pixel 工作台 4 列栅格 + 状态栏/搜索栏让位一致；第二页 20 图标自然排 5 行，底部空白属正常留白。**本轮不动**：仓库内无 workspace 栅格 dimen 真值卷，改间距即自造样式。
- 面板几何：46/36dp 圆角、600dp 宽、48dp 工具栏、16dp 水平 padding、8dp 底 padding 已在 A17 真值上（§7 纪律），只修上 §2 的收起态几何。
- 应用内「顶部大图标 + 大标题 + 点图标进内容」启动壳：P0/P1/P2 已按 D6 直接内容面收敛，本轮无新增。
- 内容层入口与 dock / 顶部栏的层叠：左下 14px、`z-index:2100` 已在上批量化核过，本轮未改。

## 6. 核查面（本轮）

`uOrigin` 守护 3 条；别名真源与深链路由归一；面板收起态 CSS 几何；热区∩控件豁免；生成件 `--check` 零漂移；定向 vitest；浏览器综合实跑；`verify-dist` / `e2e-dist-smoke`；CI 与 Pages 产物回读。
