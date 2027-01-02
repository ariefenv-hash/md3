# 剩余开放项台账（§7.46）

> 生成件，禁手改。再生：`node scripts/gen-open-items.mjs`；验收：`--check`。
> 复盘各轮「不动项 / 未动 / 登记」共 23 行，性质是**各批次范围声明**，不是待办清单；本台账只收敛真正剩余项。

| 状态 | 条数 |
|---|---|
| closed | 5 |
| needs-decision | 3 |
| frozen | 3 |
| waiting-upstream | 1 |

## cross-origin · 外链 contentDocument 跨域边界

- **状态**：`closed` · **裁决类**：`closed`
- **证据**：aosp-desktop/js 全域 290 个 .js 中 10 处 contentDocument 读取，裸读 0 处（无）；main.js v10.56 整体护栏、iframe-app.js / theme-engine.js / bg-freeze.js / recent-preview.js 均 try 包裹
- **说明**：复盘登记词为「外链跨域边界」/「外链跨域」；本批由「登记」升为有常态闸可验：tests/open-items.test.js 逐文件机械扫描，新增裸读即失败。

## tone-bridge-noise · tone-bridge --check 依赖 /tmp/tone-keys.json 的既有环境噪声

- **状态**：`closed` · **裁决类**：`closed`
- **证据**：scripts/gen-tone-bridge.mjs 的一次性迁移工具依赖 /tmp/tone-keys.json；全仓 grep 显示无 package.json 闸、无测试、无 .github/workflows 调用方（仅复盘与 ops-boundary 文档提及）
- **说明**：属历史登记噪声而非待办：不参与任何日常 --check 全集，无门禁可红；按「不改良、不动一次性迁移工具」保留原样。

## shade-phase · shade 退出相位动态复拍

- **状态**：`closed` · **裁决类**：`closed`
- **证据**：§7.26 真实手势链 + 5 档时延逐帧快照：展开 top=42 / 收起 top=-569 完全出屏，scrim、blur 全程跟手，零 pageerror；复盘明写「结论为干净」
- **说明**：曾反复列为「未动/登记」，实为已在 §7.26 关闭。

## pane-review · 待复核 5 家人工复核 / 内容密度剩余 18 家

- **状态**：`closed` · **裁决类**：`closed`
- **证据**：pane-admission：{"成立":19,"待复核":0,"单列声明":10,"无断点":7}；content-density：{"达标":36,"偏薄":0,"严重":0}（appsCount 36）
- **说明**：§7.45 已判定「A 档 5 家真重排」清单过时；本台账把两条历史登记一并关闭。

## structure-title · 谁承担标题 / 104px 叠加带 / 状态栏双栏同坐标

- **状态**：`needs-decision` · **裁决类**：`needs-decision`
- **证据**：§7.36 已把 .app-header 52→0、body/iframe 起点 y=42（宿主侧 48px 叠加带归零）；复盘连续多轮明写「仍属结构裁决，不替用户拍板、未动 z 序与几何」
- **说明**：真需要主观拍板的第 1 项：顶栏归属与全局几何，牵动 iframe 高度 9.3 真值链。

## page-stack-jank · page-stack 架构级卡顿主因

- **状态**：`needs-decision` · **裁决类**：`needs-decision`
- **证据**：/deferAppInstanceBuild/ 在 page-stack.js 已在场（v11.61 P1 首开实例延后两跳 rAF，实测消解设置 100~300ms 首帧阻塞）；但全量 innerHTML 重建 + 内联脚本求值的架构级收敛牵动 P2′ 拼接面契约
- **说明**：首开阻塞已缓解；是否重构实例构建链属需划边界的第 2 项，不擅自混批。

## classic-blur · classic 合体态模糊语义（20px / saturate(1.8)）

- **状态**：`closed` · **裁决类**：`closed`
- **证据**：§7.47 真源凭据探针 14/14 命中（无缺）：实验田 R68 增补包 20 份 A17 r1/r2 原字节 ShadeColors.kt / BlurUtils.kt / shade_panel_* / sysui_dimens.xml + 3 份 diff，SHA256SUMS 28/28、四锚点逐位匹配；报告 §2.4 终裁 blurSupported 分支只做 ColorUtils.compositeColors、blur(20px) 无 A17 直接常量（最近 23px / 34dp）、saturate(1.8) 在 r1/r2 均 0 处 saturat*；DwellRippleShader.kt 早已在真源仓 frameworks_libs_systemui，BlurPanelColors.kt 仅 r2。本仓 docs/reference 递归 466 文件、ShadeColors/BlurUtils 文件名命中 0（整包按单真源纪律留在实验田）
- **说明**：R68 后由「真源阻塞」转「已核查关闭」：真源到位、终裁明确，按「无真源不改真值」维持 20px 与 saturate(1.8) 现状，不冒充同构、不改 A 层取值；探针删节即回退 blocked-by-source。

## docs-slim · docs 递归瘦身 / v897 42 张 png 归档

- **状态**：`needs-decision` · **裁决类**：`needs-decision`
- **证据**：scripts/audit-docs-index.mjs 明写「零搬迁铁律：绝不移动/删除/重命名任何文件，LFS/压缩归档两案缓议」；docs/index.md 递归文件总数=832、其中 png=280；20 / 700 为提示级不拦发布
- **说明**：需拍板的第 3 项：缓议案涉及 worklog/议题评论相对链接断链风险与本侧不可达的远端 git-lfs。

## font-frozen · 字体接入 / SPAC 第六轴

- **状态**：`frozen` · **裁决类**：`frozen`
- **证据**：aosp-desktop/js/aosp/clock-axes.js 五轴状态域在录；v6 六轴原件已在交付包但 --md-font 未接；md3-tokens.css 75 个 typescale 令牌 font 轴统一 var(--md-font)
- **说明**：§7.45 裁决：数值 font-weight、不接全量六轴（无 AOSP17 真源依据扩 SPAC）。

## ripple-1n · 涟漪 1/n 超越项

- **状态**：`frozen` · **裁决类**：`frozen`
- **证据**：RippleShader WebGL2 真移植为唯一实现线；超越项属封存，不改变 450/375/7000ms 等 A 层逐值
- **说明**：与「450/375 涟漪真值不动」同律。

## backup-branches · 28 条 backup-* 分支

- **状态**：`frozen` · **裁决类**：`frozen`
- **证据**：复盘各轮「不动项」一致登记为封存；删除属远端破坏性操作，不擅自执行
- **说明**：需用户明确指令才动。

## dropin-upstream · 试验田 26 组件 / drop-in 接入

- **状态**：`waiting-upstream` · **裁决类**：`waiting-upstream`
- **证据**：md3e-try 第 60 轮《主分支后续升级计划》§六跨仓联动明写「等 R62 的 drop-in 稳定后再同步母版，避免多实例并行再次造成声明与实物漂移」；R62 目前仅完成第 1、2 项（M3FabMenu / DockedToolbar 行为补全），第 3~5 项未做；本仓 postMessage 台账 86 监听器与宿主零 CDN 契约未动
- **说明**：上游明确要求等待，不抢跑；符合本仓「一条权威实现线、不搬第二份」纪律。

## 口径

- `closed`：已核查落地且有常态闸/终裁守护；`frozen`：明确封存；`blocked-by-source`：真源不可达、做不到（§7.47 后 0 项）；
- `waiting-upstream`：上游要求等待；`needs-decision`：需用户主观拍板，本批一律不动。
- `classic-blur` 的评价状态由 `shadeSupplementVerdict()` 读复盘 §7.47 真源凭据段推导；真源到位但按纪律不改值属 `closed`，不挂 `blocked-by-source`。
- 本台账不含视觉/取值改动，不进 ITEM_KEYS / hardFailures，不改任何既有生成件判据。
