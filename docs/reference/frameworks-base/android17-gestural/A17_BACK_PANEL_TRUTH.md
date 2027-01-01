# AOSP Android 17 预测性返回 pill 官方原文与执行路径真值表

> 取证日期 2027-01-01。本目录四份 `.kt` 是 **A17 官方原文逐字副本**（`aosp17_truth_snapshot.zip` → `gestural/`），
> 不是移植件、不是二手转述、不是 Web 版对照；`dimens-excerpt.md` 为同包 `shade/dimens.xml` 的
> `navigation_edge_*` 实值摘录。
>
> **本文件用途**：把 §7.39 之前的「注释自证」升级为可复核的**官方原文锚 + 执行路径锚**。
> 复核时先按 §三 的路径清单逐分支对账实现，再看注释，禁止反过来以注释为准。

## 一、取证链

`android.googlesource.com` / `cs.android.com` 本侧 403 `policy_default_denied`（同 `android17-ripple/A17_RIPPLE_TRUTH.md` 记录）；
GitHub `aosp-mirror` 停更在 A16（2025-11 无 17 tag）。真源取 BFSU / TUNA 镜像
`android-17.0.0_r1` 的 `platform/frameworks/base` 浅 clone 抽取，四份逐字导出零改写。

| 文件 | 源路径（相对 `frameworks/base`） | 字节 |
|---|---|---|
| `EdgePanelParams.kt` | `packages/SystemUI/src/com/android/systemui/navigationbar/gestural/` | 16,389 |
| `BackPanel.kt` | 同上 | 19,349 |
| `BackPanelController.kt` | 同上 | 48,701 |
| `FlingOnBackAnimationCallback.kt` | `packages/SystemUI/src/com/android/systemui/animation/back/`（快照归 `gestural/`） | 5,788 |
| `dimens-excerpt.md` | `packages/SystemUI/res/values/dimens.xml` 的 `navigation_edge_*` 段 | — |

## 二、官方原文逐值表

### `EdgePanelParams.kt`

| 面 | 官方值 | 行 |
|---|---|---|
| 插值器 | `entryWidth(.19,1.27,.71,.86)` / `entryWidthTowardsEdge(1,-3,1,1.2)` / `activeWidth(.7,-.24,.48,1.21)` / `arrowAngle = entryWidth` / `horizontal(.2,1,1,1)` / `vertical(.5,1.15,.41,.94)` / `farCorner(.03,.19,.14,1.09)` / `edgeCorner(0,1.11,.85,.84)` / `height(1,.05,.9,-.29)` | L157-165 |
| 共用 Step | `commonArrowDimensAlphaThreshold=.165` / `factor=1.05` / post `180/.9` / pre `2000/.6` / interpolator post `1` pre `0` | L169-181 |
| entry | `450/.65` w、`1500/.45` h、`150/.5` ec、`300/.5` fc、`800/.76` m、`120/.8` s、`600/.4` arrow、`30000/1` y | L183-215 |
| active | `850/.75` w、`10000/1` h、`2600/.855` ec、`1200/.30` fc、`1000/.8` m、`325/.55` s、`1500/.29` arrow | L217-241 |
| preThreshold | `650/1` w、`1500/.45` h、`250/.5` ec、`300/1` fc、`6000/1` m、`120/.8` s、`100/.6` arrow | L243-270 |
| committed | `activeIndicator.copy(scale = 0.86f)`、`1400/1` alpha、`5700/1` scale、`10000/1` w/h/ec/fc、`1500/.29` arrow | L272-294 |
| flung | `850/.46` arrow、`10000/1` w/h/ec/fc | L296-310 |
| cancelled | `entryIndicator.copy(bg.width=0, alpha=0, alphaSpring=450/1)` | L312-320 |
| fullyStretched | 九维 spring 全 `null`（= 沿用上一态） | L322-352 |
| `createSpring` | `SpringForce().setStiffness(k).setDampingRatio(ζ)` | L355-357 |

**资源层与态机层的分歧（§7.39 关键裁决依据）**：
`dimens.xml:103 navigation_edge_committed_scale = 0.85` 在整份 A17 快照里**只有定义、无 Kotlin 消费点**
（`getDimenFloat` 只用于 entry/preThreshold/active/stretch 的 scale）；`committedIndicator` 显式写 `0.86f`。
运行时态机走 **0.86f**，XML 0.85 属资源层保留值。`getDimenFloat` 消费点逐一可查 `EdgePanelParams.kt` L183-352。

### `BackPanel.kt`

| 面 | 官方值 | 行 |
|---|---|---|
| `AnimatedFloat` | 十二维：`horizontalTranslation` / `verticalTranslation` / `scale` / `scalePivotX` / `arrowLength` / `arrowHeight` / `arrowAlpha` / `backgroundAlpha` / `backgroundWidth` / `backgroundHeight` / `backgroundEdgeCornerRadius` / `backgroundFarCornerRadius` | L40-140 |
| `stretchTo` | `springForce?.let { spring = it }`；`startingVelocity?.let { cancel(); setStartVelocity(it) }`；`animateToFinalPosition(restingPosition + stretchAmount)` | L235-250 |
| `stretchBy` | `amount × ((finalPosition ?: 0f) − restingPosition)` 加到 `restingPosition` | L260-263 |
| `updateRestingPosition` | `pos == null` 直接 return（保持上一值）；else 改 resting 并 animate / snap | L265-274 |
| `setSpring` | 11 维 `?.let { spring = it }`（无 `scalePivotX` 维） | L428-447 |
| `setStretch` | 9 维 `stretchBy`，fullyStretchedDimens 作 finalPosition | L315-367 |
| `popOffEdge` | `scale.stretchTo(0, v*-.8)` + `horizontalTranslation.stretchTo(0, v*200)` | L370-372 |
| `popScale` | `scalePivotX.snapTo(backgroundWidth.pos / 2)` + `scale.stretchTo(0, v)` | L374-377 |
| `popArrowAlpha` | `arrowAlpha.stretchTo(0, v, springForce)` | L379-385 |
| `calculateArrowPath` | `moveTo(dx,-dy)` → `lineTo(0,0)` → `lineTo(dx,dy)`；`dx=arrowLength.pos`、`dy=arrowHeight.pos`（**半高**） | L292-297 |
| `onDraw` | `canvas.scale(scale,scale,scalePivotX,0f)`；`arrowOffset=(backgroundWidth−dx)/2`；`arrowPaint.alpha=255·min(arrowAlpha,backgroundAlpha)`；`arrowPointsAwayFromEdge = !arrowsPointLeft.xor(isLeftPanel)` | L461-515 |

### `BackPanelController.kt`

| 面 | 官方值 | 行 |
|---|---|---|
| 态机 | `GONE / ENTRY / ACTIVE / INACTIVE / FLUNG / COMMITTED / CANCELLED` **七态** | L162-182 |
| 时序常数 | `300` ACTIVE→INACTIVE 最短停留 / `130` INACTIVE→ACTIVE 后延时 / `200` CANCELLED 最小时长 / `80` COMMITTED 最小时长 / `120` COMMITTED-after-FLUNG / `50` INACTIVE→FLUNG / `160` INACTIVE→ACTIVE / `10`–`100` ENTRY→ACTIVE 动态延时 / `160` FLING 动画 / `100` ENTRY→ACTIVE 视为 fling / `400` INACTIVE→ACTIVE 视为 fling / `60` FLING pop 延时 / `350` failsafe | L60-79 |
| popping 速度 | `2` FLING / `3` COMMITTED / `4.5` ENTRY→ACTIVE / `4.7` INACTIVE→ACTIVE / `-1.5` INACTIVE | L75-79 |
| `handleMoveEvent` | `xTranslation=max(0, ...)`；`xDelta=xTranslation−previousXTranslation`；`totalTouchDeltaActive` 同向累加 / 变向重置；`totalTouchDeltaInactive.coerceAtLeast(−scaledTouchSlop)`；`updateArrowStateOnMove` → 进度分派 → `setArrowStrokeAlpha` → `setVerticalTranslation` | L434-492 |
| `updateArrowStateOnMove` | `xTranslation*2 >= yTranslation` 主导判定；`ENTRY`: `isPastThresholdToActive(isPastStaticThreshold)`；`INACTIVE`: 加 `totalTouchDeltaInactive >= 32` 与 `delay=160`；`ACTIVE`: `totalTouchDeltaActive <= -32` 或 y 主导 + `>300ms` → INACTIVE | L389-432 |
| 进度 | `staticThresholdProgress = saturate(x/16dp)`；`fullScreenProgress = saturate((x − previousXTranslationOnActiveOffset) / fullyStretchedThreshold)`；`fullyStretchedThreshold = min(displaySize.x, 412dp)`（**分母不减 16**）；`reactivationThresholdProgress = saturate(totalTouchDeltaInactive/32dp)` | L540-562, L702-705 |
| `setArrowStrokeAlpha` | `Step<SpringForce>.get(progress)`，`isNewState` 才 `popArrowAlpha(0, springForce)` | L494-521 |
| `setVerticalTranslation` | `maxYOffset=(268−48)/2=110`；`yProgress=saturate(|y|/(110·15))`；`verticalInterpolator(yProgress)·110·sign(y)` | L523-535 |
| `updateRestingArrowDimens` | 逐态 `setSpring` 11 维 + 构造 restingParams + `setRestingDimens(animate = !(FLUNG||COMMITTED))` | L707-847 |
| `updateArrowState` | `backCallback` 三语义（CANCELLED→cancelBack / FLUNG·COMMITTED→triggerBack / ENTRY·INACTIVE→setTriggerBack(false) / ACTIVE→true）+ 各态 pop / 延时 / `updateRestingArrowDimens` | L850-980 |
| `ACTION_UP` | `ENTRY`: `isFlungAwayFromEdge(endX) || previousXTranslation > 16` → FLUNG，else CANCELLED；`INACTIVE`: flung → `setTriggerBack(true)` + `postDelayed(50)` FLUNG，else CANCELLED；`ACTIVE`: `previousState==ENTRY && <100ms` → FLUNG / `previousState==INACTIVE && <400ms` → `postDelayed(130)` COMMITTED / else COMMITTED；其它态 → CANCELLED | L291-350 |
| `ACTION_CANCEL` | `updateArrowState(GONE)`（最小动静，不播取消形变） | L350-356 |
| `isFlungAwayFromEdge` | `flingDistance = isLeftPanel ? endX−touchDeltaStartX : touchDeltaStartX−endX`；`computeCurrentVelocity(1000)`；`minFlingDistance = scaledTouchSlop*3 = 24dp`；`flingVelocity > scaledMinimumFlingVelocity` | L646-657, L236-240 |
| `Step<T>` | `lowerFactor=2−factor`；跨上界发 `postThreshold,isNewState=true`；`hasCrossedLowerBound` 维持前值；跨下界回 `preThreshold` 并清 flag | L1102-1154 |

## 三、执行路径锚（复核清单，防「注释自证」回潮）

> §7.24 曾把 `tests/back-pill.test.js` 的 ⑥⑲ 正向锚误当权威，实际锚错真源层（分母 −16、
> `0.85` 资源层、2/11 维 spring 分派、五态态机）。以下按**执行路径**列锚，
> 每次动 pill 必须逐条实读源码分支后核对实现，而非读实现注释。

| # | 执行路径 | 实现对应 | 易错点 |
|---|---|---|---|
| P1 | `ACTION_DOWN` → `dragSlopExceeded` → `updateArrowState(ENTRY)` → `updateRestingArrowDimens` | `backPill.begin()` | ENTRY 用 `entryIndicator`，不是 preThreshold |
| P2 | `ACTION_MOVE` → `handleMoveEvent` 增量累加 → `updateArrowStateOnMove` → 进度分派 | `backPill.progress()` | `totalTouchDeltaActive/Inactive` 两套独立累加 |
| P3 | 态切换 `ENTRY/INACTIVE → ACTIVE` → `previousXTranslationOnActiveOffset = previousXTranslation` | `updateArrowState('ACTIVE')` | 记录真实 x，不是常量 16 |
| P4 | `ACTIVE → INACTIVE` 门控（300ms + `−32dp` 或 y 主导） | `updateArrowStateOnMove` ACTIVE 分支 | `deactivationTriggerThreshold` getter 取负 |
| P5 | `setStretch` 九维 → `stretchBy` 目标 = `resting + amount×(final−resting)` | `setStretch()` | `finalPosition=null → 0`，非「沿用」 |
| P6 | `updateRestingArrowDimens` 逐态 `setSpring` 11 维 | `updateRestingArrowDimens()` | null = 沿用上一态弹簧 |
| P7 | `setArrowStrokeAlpha` → `Step.get()` → `popArrowAlpha` | `setArrowStrokeAlpha()` | `isNewState` 门控，非连续 ramp |
| P8 | `onDraw` 的 `min(arrowAlpha, backgroundAlpha)` 与 `scalePivotX` | `render()` | 父层 opacity 与子层 opacity 相乘需归一 |
| P9 | `ACTION_UP` 四分支（见 §二表） | `commit()` / `onActionUp()` | `isFlungAwayFromEdge` 依赖 `minFlingDistance=24dp` |
| P10 | `ACTION_CANCEL → GONE` | `interrupt()` | 不播 CANCELLED 形变 |
| P11 | FLUNG → `postDelayed(160)` → COMMITTED → `postDelayed(120)` → GONE | `updateArrowState('FLUNG')` | 定时链不可瞬跳 |
| P12 | RTL：`arrowsPointLeft = isLayoutRtl` + `arrowPointsAwayFromEdge` | `render()` 镜像 | LTR 下与「按面板侧别镜像」等价 |

## 四、如实登记的接线层形态差异

- 真源 `ACTION_UP` 由 `BackPanelController` 自己决定 FLUNG / COMMITTED / CANCELLED，并经
  `backCallback.triggerBack()` 驱动真实返回；Web 侧关窗/弹页由 `gestures.js` 承担，
  pill 只维护 `triggerBack` 状态位与视觉态。二者统一点见 `backPill.onActionUp()`。
- `mainHandler.postDelayed` → `setTimeout`；物理动画 → rAF + 解析积分（≤1/240s 子步稳定化）；
  `VelocityTracker` → `ProgressVelocityTracker` 100ms 滑窗（#191 归一化进度速度契约，不编造 `computeCurrentVelocity` 的 native 采样窗）。
- **触觉**：`VibratorHelper.performHapticFeedback(GESTURE_THRESHOLD_ACTIVATE/_DEACTIVATE)`
  在 Web 侧用 `navigator.vibrate(10ms / 5ms)` 短脉冲近似（`haptic()`）；Android Chrome 在用户手势期可用，
  桌面 / 无振动硬件静默忽略。**常量语义无等价物**，属明示适配，不视为常量同构。
- **`InteractionJankMonitor` / `CUJ_BACK_PANEL_ARROW` / `startTrackingShowBackArrowLatency`**
  Web 无 CUJ 追踪与 FrameMetrics 等价物，**无对应实现**（不用 PerformanceObserver 伪造 begin/end 语义）。
- **`viewConfiguration.scaledMinimumFlingVelocity` 属 framework res**（`frameworks/base` 仓库外），
  本快照不含其数值；由宿主注入，不编造。

## 五、§7.39 末区落地（2027-01-01 续二）

| 真源路径 | 实现 | 实证 |
|---|---|---|
| `performActivatedHapticFeedback` / `performDeactivatedHapticFeedback`（L968-980）+ FLUNG 非 ACTIVE 补触觉（L933-938） | `haptic('activate' / 'deactivate')` → Vibration API 近似；debug 钩子 `haptics` 计数 | e2e T17：`7→8→9` |
| `addAnimationEndListener(backgroundWidth, onEndSetGoneStateListener)` + `scheduleFailsafe`（L681-693 / L1008-1023） | `animEndListeners` 在 tick 落定分派；`playWithBackgroundWidthAnimation` 落定优先、仅加不上才 failsafe；`cancelPending()` 同构 `cancelAllPendingAnimations` | e2e T18：CANCELLED 全程 `listeners=1`，443ms 落定 → GONE |
| `onAlphaEndSetGoneStateListener.runnable`（L224-230，COMMITTED 非 FLUNG 分支） | 80ms 后 `updateRestingArrowDimens()` + 等 `backgroundAlpha` 弹簧落定 → GONE | e2e T19：40ms 登记监听，180ms → GONE |

**仍为明示合规偏离**（复核时按此口径，勿再判"完全同构"）：`entrySeeded` 首帧宽度 snap、
`setTimeout` 代 `postDelayed`、rAF 自积分代 SpringAnimation、100ms 滑窗代 VelocityTracker、
贝塞尔牛顿迭代、dt 上限 1/30、`predictiveBackTimestampApi` 恒 true、接线层 `committed:false` 门控、
以及上列触觉常量近似与 jank 监控缺失。其中 jank 监控缺失与触觉常量语义属**浏览器硬限制**。
