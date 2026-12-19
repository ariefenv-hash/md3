# 设置结构收敛验收（P1′）

> 生成件，禁手改。再生：`node scripts/gen-settings-structure.mjs`；验收：`--check`。
> 真源边界：`docs/reference/packages-apps-settings/BOUNDARY.md`（无完整真源时只做等价搬迁）。

| 键 | 维度 | 方向 | 目标 | 当前 | 基线 | 状态 |
|---|---|---|---|---|---|---|
| S1 | 主文件行数 | 越小越好 | 3000 | 4137 | 4137 | 收敛中 |
| S2 | 内联 style= 数 | 越小越好 | 0 | 1157 | 1157 | 收敛中 |
| S3 | 内联 <script 数 | 越小越好 | 0 | 33 | 33 | 收敛中 |
| S4 | 单源 PAGE_SCRIPT 常量数 | 越大越好 | 单调守护 | 14 | 14 | 单调守护 |
| S5 | 设置簇独立文件数 | 越大越好 | 单调守护 | 20 | 20 | 单调守护 |
| S6 | 自造样式残留数 | 越小越好 | 0 | 17 | 17 | 收敛中 |

达标 0 / 6；其余由基线回退闸守护，只许朝目标收敛。

## 自造样式残留拆解（S6）

- 渐变 3 / 阴影 12 / 非真值贝塞尔 2
- `var(--md-*)` 的十六进制 fallback 不算自造色值；`cubic-bezier(0.05,0.7,0.1,1)` 为 AOSP17 emphasized decelerate 真值，不计残留。

## 已单源化 PAGE_SCRIPT 常量（S4）

- `A11Y_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/a11y.js`
- `ABOUT_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/about.js`
- `ACCOUNTS_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/accounts.js`
- `APPS_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/apps.js`
- `COLOR_MOTION_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/color-motion.js`
- `DALTONIZER_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/daltonizer.js`
- `DISPLAY_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/display.js`
- `LOCATION_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/location.js`
- `MODES_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/modes.js`
- `NOTIF_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/notif.js`
- `SAFETY_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/safety.js`
- `SOUND_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/sound.js`
- `STATUSBAR_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/statusbar.js`
- `TEXT_READING_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/text-reading.js`

## 设置簇文件清单（S5）

- `aosp-desktop/js/apps/settings-appnotif.js`
- `aosp-desktop/js/apps/settings-battery.js`
- `aosp-desktop/js/apps/settings-pages/a11y.js`
- `aosp-desktop/js/apps/settings-pages/about.js`
- `aosp-desktop/js/apps/settings-pages/accounts.js`
- `aosp-desktop/js/apps/settings-pages/apps.js`
- `aosp-desktop/js/apps/settings-pages/color-motion.js`
- `aosp-desktop/js/apps/settings-pages/daltonizer.js`
- `aosp-desktop/js/apps/settings-pages/display.js`
- `aosp-desktop/js/apps/settings-pages/location.js`
- `aosp-desktop/js/apps/settings-pages/modes.js`
- `aosp-desktop/js/apps/settings-pages/notif.js`
- `aosp-desktop/js/apps/settings-pages/safety.js`
- `aosp-desktop/js/apps/settings-pages/sound.js`
- `aosp-desktop/js/apps/settings-pages/statusbar.js`
- `aosp-desktop/js/apps/settings-pages/text-reading.js`
- `aosp-desktop/js/apps/settings-ripple.js`
- `aosp-desktop/js/apps/settings-two-pane.js`
- `aosp-desktop/js/apps/settings-wellbeing.js`
- `aosp-desktop/js/apps/settings.js`

## 不列入判据的登记项

- 控件实现线：宿主 `md3-theme.css` 的 `.md3-switch`（AOSP17 官方 Check/X 勾叉款，由 `m3-controls.js` 绑定）与统一层 `_shared/m3e-controls.css` 的 `.m3e-switch` 并存。按「勾叉保持」与 BOUNDARY §4 等价搬迁约束，P1′ 不把类名替换立成目标，留待 P3′ 裁决。
- 页面结构、文案、顺序、id/data-* 契约：无完整 AOSP17 真源可依，本标尺不量。
