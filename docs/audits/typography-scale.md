# 排版四轴 + 断点收敛验收（T0）

> 生成件，禁手改。再生：`node scripts/gen-typography-scale.mjs`；验收：`--check`。
> 报告级并行段：与 A–I / V / J / K / D / S / 分栏准入口径独立，不进 ITEM_KEYS / hardFailures。

| 键 | 维度 | 方向 | 目标 | 当前 | 状态 |
|---|---|---|---|---|---|
| T1 | 唯一 font-size 值数 | 越小越好 | 15 | 158 | 收敛中 |
| T2 | 越界数值字重声明数（非 400/500/700） | 越小越好 | 0 | 1 | 收敛中 |
| T3 | typescale 令牌唯一定义数（15 档 × 5 轴） | 越大越好 | 75 | 75 | 达标 |
| T4 | 等效断点组数（4 权威阈值 + 760 真值豁免） | 越小越好 | 5 | 21 | 收敛中 |
| T5 | px 字面量数（存量长程收敛，单调守护） | 越小越好 | 单调守护 | 11537 | 单调守护 |
| T6 | 四轴令牌化率（百分点整数） | 越大越好 | 80 | 45 | 收敛中 |

达标 1 / 6；其余由基线回退闸守护，只许朝目标收敛。
基线单独存于 `scripts/typography-scale-baseline.json`，**不参与生成件内容**——避免改基线即触发逐字节漂移，让回退闸可被独立负向验证。

## 开卡裁决（本批只立口径，不改视觉）

- **fontFamily**：Google Sans Text 管拉丁/数字，中文回退系统无衬线；衬线外链已退役
- **emphasized**：15 emphasized 样式本批不启用，先收敛到 400/500/700
- **variableAxes**：多字重走数值 font-weight；全量六轴原件已补齐但不接入（无 AOSP 真源依据扩 SPAC）
- **breakpoints**：权威 600/840/1200/1600dp；760px 为 9.3 真值分栏适配面，显式豁免不改 #300 准入
- **closure**：排版层收口（§7.45）：T1/T4/T6 剩余项全在契约保护面、结构写法与存量组件级微调里；冻结存量登记，新增面只认 600/840/1200/1600 + 760 豁免，不硬推数值目标

扫描面：`aosp-desktop/` 全量 readdir，422 个 `.js/.mjs/.css/.html` 文件；注释已剥离，不读运行时 DOM。

## 字号分布（T1 前十）

- `var(--md-typescale-body-small-size)` × 362
- `12px` × 311
- `var(--md-typescale-label-small-size)` × 247
- `var(--md-typescale-body-medium-size)` × 157
- `15px` × 150
- `14px` × 126
- `13px` × 87
- `var(--md-typescale-body-large-size)` × 81
- `11px` × 74
- `18px` × 49

## 字重分布（T2 前十）

- `var(--md-typescale-title-medium-weight)` × 391
- `500` × 229
- `700` × 142
- `var(--md-typescale-title-large-weight)` × 47
- `var(--md-typescale-body-large-weight)` × 17
- `normal` × 11
- `bold` × 4
- `100 900` × 3
- `inherit` × 2
- `100 1000` × 2
- 越界只计纯数值写法；`var()` / `bold` / `inherit` 等非数值不计，不误伤。

## 等效断点组（T4）

当前 21 组：340 / 360 / 370 / 400 / 420 / 480 / 500 / 520 / 560 / 580 / 600 / 640 / 720 / 760 / 768 / 800 / 900 / 1000 / 1024 / 1280 / 1536
- 权威阈值 600 / 840 / 1200 / 1600；真值豁免 760（9.3 分栏适配面，不改 #300 准入）。
- 归并口径：`min-width:N` 与 `max-width:N-1` / `N-0.02` 视作同一断点两面，容差 1.02px。

## 令牌层（T3 / T6）

- 定义 75 项 / 目标 75（15 档 × 5 轴）；四轴声明 3049 处，令牌消费 1376 处。
  - `--md-typescale-body-large-font`
  - `--md-typescale-body-large-line-height`
  - `--md-typescale-body-large-size`
  - `--md-typescale-body-large-tracking`
  - `--md-typescale-body-large-weight`
  - `--md-typescale-body-medium-font`
  - `--md-typescale-body-medium-line-height`
  - `--md-typescale-body-medium-size`
  - `--md-typescale-body-medium-tracking`
  - `--md-typescale-body-medium-weight`
  - `--md-typescale-body-small-font`
  - `--md-typescale-body-small-line-height`
  - `--md-typescale-body-small-size`
  - `--md-typescale-body-small-tracking`
  - `--md-typescale-body-small-weight`
  - `--md-typescale-display-large-font`
  - `--md-typescale-display-large-line-height`
  - `--md-typescale-display-large-size`
  - `--md-typescale-display-large-tracking`
  - `--md-typescale-display-large-weight`
  - `--md-typescale-display-medium-font`
  - `--md-typescale-display-medium-line-height`
  - `--md-typescale-display-medium-size`
  - `--md-typescale-display-medium-tracking`
  - `--md-typescale-display-medium-weight`
  - `--md-typescale-display-small-font`
  - `--md-typescale-display-small-line-height`
  - `--md-typescale-display-small-size`
  - `--md-typescale-display-small-tracking`
  - `--md-typescale-display-small-weight`
  - `--md-typescale-headline-large-font`
  - `--md-typescale-headline-large-line-height`
  - `--md-typescale-headline-large-size`
  - `--md-typescale-headline-large-tracking`
  - `--md-typescale-headline-large-weight`
  - `--md-typescale-headline-medium-font`
  - `--md-typescale-headline-medium-line-height`
  - `--md-typescale-headline-medium-size`
  - `--md-typescale-headline-medium-tracking`
  - `--md-typescale-headline-medium-weight`
  - `--md-typescale-headline-small-font`
  - `--md-typescale-headline-small-line-height`
  - `--md-typescale-headline-small-size`
  - `--md-typescale-headline-small-tracking`
  - `--md-typescale-headline-small-weight`
  - `--md-typescale-label-large-font`
  - `--md-typescale-label-large-line-height`
  - `--md-typescale-label-large-size`
  - `--md-typescale-label-large-tracking`
  - `--md-typescale-label-large-weight`
  - `--md-typescale-label-medium-font`
  - `--md-typescale-label-medium-line-height`
  - `--md-typescale-label-medium-size`
  - `--md-typescale-label-medium-tracking`
  - `--md-typescale-label-medium-weight`
  - `--md-typescale-label-small-font`
  - `--md-typescale-label-small-line-height`
  - `--md-typescale-label-small-size`
  - `--md-typescale-label-small-tracking`
  - `--md-typescale-label-small-weight`
  - `--md-typescale-title-large-font`
  - `--md-typescale-title-large-line-height`
  - `--md-typescale-title-large-size`
  - `--md-typescale-title-large-tracking`
  - `--md-typescale-title-large-weight`
  - `--md-typescale-title-medium-font`
  - `--md-typescale-title-medium-line-height`
  - `--md-typescale-title-medium-size`
  - `--md-typescale-title-medium-tracking`
  - `--md-typescale-title-medium-weight`
  - `--md-typescale-title-small-font`
  - `--md-typescale-title-small-line-height`
  - `--md-typescale-title-small-size`
  - `--md-typescale-title-small-tracking`
  - `--md-typescale-title-small-weight`

## 不列入判据的登记项

- 8dp/4dp 网格：px 字面量含 `1px` 描边、字号等非布局量，不与布局度量混算；由 T5 单调守护防增，长程按簇收敛。
- emphasized 15 样式、全量六轴字体接入、状态栏 viewBox/字号单源、A 档 5 家真重排：均属后续批次，本标尺不量。
- 既有 @media 760 分栏准入（#300）：只作真值豁免登记，不改变其判据与基线。

## 排版层收口（§7.45）

存量等效断点登记 21 组（封存快照）：340 / 360 / 370 / 400 / 420 / 480 / 500 / 520 / 560 / 580 / 600 / 640 / 720 / 760 / 768 / 800 / 900 / 1000 / 1024 / 1280 / 1536
新增断点只允许 600 / 760 / 840 / 1200 / 1600；超出登记由守护测试 test 拦截，须显式更新登记并写明 AOSP17 真源依据。
- T1/T4/T6 不再硬推数值目标：剩余量级分别为唯一字号 158、等效断点 21 组、令牌化率 45%；
  继续收敛须先解 `settings.js` 选择器契约、`e2e-v826` 取数方式，或逐处做真值豁免登记，收益低于改判据风险。
- 契约保护面（全量继承）：共享 `data-cd` 注入块、测试/探针字符串锚、clock-app 9.3 真值面、
  令牌定义层、`assets/fonts/`、V1 非缺口登记 camera/flow11/game2048、`settings.js` 的 148 处 `font-size:15px`。
