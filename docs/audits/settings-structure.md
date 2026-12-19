# 设置结构收敛验收（P1′）

> 生成件，禁手改。再生：`node scripts/gen-settings-structure.mjs`；验收：`--check`。
> 真源边界：`docs/reference/packages-apps-settings/BOUNDARY.md`（无完整真源时只做等价搬迁）。

| 键 | 维度 | 方向 | 目标 | 当前 | 基线 | 状态 |
|---|---|---|---|---|---|---|
| S1 | 主文件行数 | 越小越好 | 3000 | 2904 | 2904 | 达标 |
| S2 | 内联 style= 属性数（页模板固有内容，单调守护） | 越小越好 | 单调守护 | 1004 | 1004 | 单调守护 |
| S3 | 未单源化内联脚本文本块数 | 越小越好 | 0 | 0 | 0 | 达标 |
| S4 | 单源 PAGE_SCRIPT 常量数 | 越大越好 | 单调守护 | 29 | 29 | 单调守护 |
| S5 | 设置簇独立文件数 | 越大越好 | 单调守护 | 35 | 35 | 单调守护 |
| S6 | 自造样式残留数（全簇：裸值阴影/装饰渐变/非真值曲线） | 越小越好 | 0 | 0 | 12 | 达标 |

达标 3 / 6；其余由基线回退闸守护，只许朝目标收敛。

## 自造样式残留拆解（S6）

- 全簇（settings.js + 29 个 settings-pages 真身 + settings-two-pane.css）：渐变 0 / 裸值阴影 0 / 非真值贝塞尔 0
- `var(--md-*)` 的十六进制 fallback 不算自造色值；`cubic-bezier(0.05,0.7,0.1,1)` 为 AOSP17 emphasized decelerate 真值，不计残留。
- `box-shadow: none` 是显式退役声明、`var(--md-shadow-*)` 是统一层令牌消费，均不计裸值阴影。
- S2 的 `style=` 是页模板运行时 DOM 内容，等价搬迁边界下不改 DOM 契约，由基线闸防增不清零。

## 已单源化 PAGE_SCRIPT 常量（S4）

- `A11Y_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/a11y.js`
- `ABOUT_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/about.js`
- `ACCOUNTS_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/accounts.js`
- `ANIMATION_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/animation.js`
- `APPS_INSTALLED_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/apps-installed.js`
- `APPS_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/apps.js`
- `BACKGROUND_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/background.js`
- `COLOR_MOTION_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/color-motion.js`
- `CONNECTED_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/connected.js`
- `DALTONIZER_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/daltonizer.js`
- `DESKTOP_DOCK_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/desktop-dock.js`
- `DEVELOPER_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/developer.js`
- `DISPLAY_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/display.js`
- `HOME_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/home.js`
- `LOCATION_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/location.js`
- `MODES_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/modes.js`
- `NAVBAR_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/navbar.js`
- `NETWORK_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/network.js`
- `NOTIF_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/notif.js`
- `PANELS_MODE_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/panels-mode.js`
- `PERMISSIONS_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/permissions.js`
- `PROFILES_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/profiles.js`
- `REMOVED_APPS_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/removed-apps.js`
- `SAFETY_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/safety.js`
- `SOUND_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/sound.js`
- `STATUSBAR_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/statusbar.js`
- `STORAGE_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/storage.js`
- `TEXT_READING_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/text-reading.js`
- `WALLPAPER_SOURCE_PAGE_SCRIPT` ← `aosp-desktop/js/apps/settings-pages/wallpaper-source.js`

## 设置簇文件清单（S5）

- `aosp-desktop/js/apps/settings-appnotif.js`
- `aosp-desktop/js/apps/settings-battery.js`
- `aosp-desktop/js/apps/settings-pages/a11y.js`
- `aosp-desktop/js/apps/settings-pages/about.js`
- `aosp-desktop/js/apps/settings-pages/accounts.js`
- `aosp-desktop/js/apps/settings-pages/animation.js`
- `aosp-desktop/js/apps/settings-pages/apps-installed.js`
- `aosp-desktop/js/apps/settings-pages/apps.js`
- `aosp-desktop/js/apps/settings-pages/background.js`
- `aosp-desktop/js/apps/settings-pages/color-motion.js`
- `aosp-desktop/js/apps/settings-pages/connected.js`
- `aosp-desktop/js/apps/settings-pages/daltonizer.js`
- `aosp-desktop/js/apps/settings-pages/desktop-dock.js`
- `aosp-desktop/js/apps/settings-pages/developer.js`
- `aosp-desktop/js/apps/settings-pages/display.js`
- `aosp-desktop/js/apps/settings-pages/home.js`
- `aosp-desktop/js/apps/settings-pages/location.js`
- `aosp-desktop/js/apps/settings-pages/modes.js`
- `aosp-desktop/js/apps/settings-pages/navbar.js`
- `aosp-desktop/js/apps/settings-pages/network.js`
- `aosp-desktop/js/apps/settings-pages/notif.js`
- `aosp-desktop/js/apps/settings-pages/panels-mode.js`
- `aosp-desktop/js/apps/settings-pages/permissions.js`
- `aosp-desktop/js/apps/settings-pages/profiles.js`
- `aosp-desktop/js/apps/settings-pages/removed-apps.js`
- `aosp-desktop/js/apps/settings-pages/safety.js`
- `aosp-desktop/js/apps/settings-pages/sound.js`
- `aosp-desktop/js/apps/settings-pages/statusbar.js`
- `aosp-desktop/js/apps/settings-pages/storage.js`
- `aosp-desktop/js/apps/settings-pages/text-reading.js`
- `aosp-desktop/js/apps/settings-pages/wallpaper-source.js`
- `aosp-desktop/js/apps/settings-ripple.js`
- `aosp-desktop/js/apps/settings-two-pane.js`
- `aosp-desktop/js/apps/settings-wellbeing.js`
- `aosp-desktop/js/apps/settings.js`

## 不列入判据的登记项

- 控件实现线（P3′ 已裁决）：宿主 `md3-theme.css` 的 `.md3-switch`（JS 弹簧/星斑通道）与统一层 `_shared/m3e-controls.css` 的 `.m3e-switch`（单元素 CSS 通道）逐值同源，均为 AOSP17 官方 Check/X 勾叉款。保留 DOM 契约与 `m3-controls.js` 绑定，不做类名替换；逐值守恒由 `tests/settings-controls-verdict.test.js` 守护，裁决全文见 BOUNDARY §5。
- 页面结构、文案、顺序、id/data-* 契约：无完整 AOSP17 真源可依，本标尺不量。
