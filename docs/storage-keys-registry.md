# localStorage 键名注册表（#283 处置建议① 落地件）

> **数据真源**：`docs/audits/storage-keys-registry.json`（生成件单真源）← `node scripts/gen-storage-keys-registry.mjs`（再生）/ `--check`（逐字节校验）。本文为人读版，随树再生。
> 扫描口径：Pass1 直接调用点字面键 + Pass2 键常量定义（同文件须有 localStorage 访问）；排除 `apps/_shared/vendor/`（第三方库内部键：highlight/epub 等，非项目命名空间）、`dist/`、`*.test.*`。
> 卡面证据（v10.72，18 种）→ 本表（v11.37 #322 现值 **138 键**；#283 处置②六批收编 37+F 档豁免 2 + #322 新增命名空间键 1；v11.55 随树再生存档 #330 五轴 `aosp-desktop:clock-axes-v1` +1 = 139）：键名面随 41 应用+11 native 扩张增长 5.8 倍，四套并存问题面同步收窄——本表即处置②收编与③硬门禁的基线。

## 总账（v11.37 #322 现值：139 键；v11.55 登记 #330 clock-axes-v1）

| 分组 | 键数 | 说明 |
| --- | --- | --- |
| `aosp-desktop:` | 94 | 主力命名空间（卡面 14 键 → 现 94 键；#283 六批收编 37 键 + #322 新增 icon-wave 功能键） |
| `settings:` | 6 | 设置域二级命名空间（`*-v1` 结构版本先例集中地） |
| `android17:` | 1 | 孤儿前缀（卡面在录，收编候选） |
| 非命名空间键 | 39 | **批次1+2+3+4a+4b+5 后 35 键仅存迁移回落引用**（见下注记），回落期收口后移出；裸键 + 卡面未载的新孤儿前缀（`media-output:` ×2 / `typing.` 点分 ×2 / `vd.` ×1 / `md3.` 点分 ×1）——**四套并存实为八套形态** |

## `aosp-desktop:` 命名空间（94 键）

| 键名 | 形态 | 文件 |
| --- | --- | --- |
| `aosp-desktop:active-profile` | constant | `aosp-desktop/js/profiles.js` |
| `aosp-desktop:anim-preset` | constant | `aosp-desktop/js/animation-presets.js` |
| `aosp-desktop:anim-speed` | constant | `aosp-desktop/js/animation-presets.js` |
| `aosp-desktop:audio-resource-mode` | constant | `aosp-desktop/js/apps/settings.js` |
| `aosp-desktop:backup-rollback` | constant | `aosp-desktop/js/data-backup.js` |
| `aosp-desktop:battery-rates` | constant | `aosp-desktop/js/battery-service.js` |
| `aosp-desktop:battery-saver` | constant | `aosp-desktop/js/apps/settings-battery.js` 等 2 文件 |
| `aosp-desktop:battery-sim-level` | constant | `aosp-desktop/js/battery-service.js` |
| `aosp-desktop:bg-mode` | constant | `aosp-desktop/js/bg-freeze.js` |
| `aosp-desktop:calc-btn-font-v1` | constant | `aosp-desktop/apps/calculator/index.html` |
| `aosp-desktop:calc-state-v1` | constant | `aosp-desktop/apps/calculator/index.html` |
| `aosp-desktop:camera-gallery` | direct | `aosp-desktop/apps/camera/index.html` + `aosp-desktop/js/vfs.js` |
| `aosp-desktop:clock-font-v1` | constant | `aosp-desktop/apps/clock-app/app.mjs` |
| `aosp-desktop:clock-state-v1` | direct | `aosp-desktop/apps/clock-app/app.mjs`（v11.35 #283 批4b 收编旧裸键 android_clock_state；e2e 九脚本同键面） |
| `aosp-desktop:contacts-density-v1` | constant | `aosp-desktop/apps/contacts/index.html` |
| `aosp-desktop:contacts-v1` | constant/direct | `aosp-desktop/apps/contacts/index.html` 写端 + `aosp-desktop/apps/phone/index.html` 读端回落（v11.35 #283 批4b 收编旧裸键 md3_contacts，双端同批） |
| `aosp-desktop:data-version` | direct | `aosp-desktop/js/data-backup.js` 等 2 文件 |
| `aosp-desktop:desktop-prefs` | constant | `aosp-desktop/js/desktop-prefs.js` |
| `aosp-desktop:dev-fps` | constant | `aosp-desktop/js/dev-options.js` |
| `aosp-desktop:dev-no-anim` | constant | `aosp-desktop/js/dev-options.js` |
| `aosp-desktop:files-clean-freed-total` | direct | `aosp-desktop/js/apps/files.js` |
| `aosp-desktop:development-settings-enabled` | constant | `aosp-desktop/js/apps/settings.js` |
| `aosp-desktop:device-name` | constant | `aosp-desktop/js/apps/settings.js` |
| `aosp-desktop:dock-items` | constant | `aosp-desktop/js/dock.js` |
| `aosp-desktop:folders` | direct | `aosp-desktop/js/dev-options.js` |
| `aosp-desktop:fx-rates` | constant | `aosp-desktop/apps/calculator/index.html` |
| `aosp-desktop:haptics-enabled` | constant | `aosp-desktop/js/sound-haptics.js` |
| `aosp-desktop:keypress-enabled` | constant | `aosp-desktop/js/sound-haptics.js` |
| `aosp-desktop:lock-quote-cache` | constant | `aosp-desktop/js/lock-quotes.js` |
| `aosp-desktop:lock-quote-online` | constant/direct | `aosp-desktop/js/apps/settings.js` 等 2 文件 |
| `aosp-desktop:midi-history-v1` | constant | `aosp-desktop/apps/midi-player/app.mjs` |
| `aosp-desktop:midi-last-v1` | constant | `aosp-desktop/js/midi-player-core.js` |
| `aosp-desktop:monet-enabled` | constant | `aosp-desktop/js/theme-engine.js` |
| `aosp-desktop:monet-seed` | constant | `aosp-desktop/js/theme-engine.js` |
| `aosp-desktop:navbar-enabled` | constant | `aosp-desktop/js/nav-bar.js` |
| `aosp-desktop:navbar-pos` | constant | `aosp-desktop/js/nav-bar.js` |
| `aosp-desktop:notes-memos` | direct | `aosp-desktop/apps/notes/index.html`（v11.36 #283 批5 收编旧裸键 memos，直读形态常数化 MEMOS_KEY） |
| `aosp-desktop:icon-wave` | constant | `aosp-desktop/js/dev-options.js`（#322 图标波浪场开关：默认开/'0'关；消费面 app-window-parallel.js prepareRadialField 入口闸） |
| `aosp-desktop:notifications` | constant/direct | `aosp-desktop/js/apps/settings.js` 等 2 文件 |
| `aosp-desktop:ocr-state-v1` | constant | `aosp-desktop/js/ocr-core.js` |
| `aosp-desktop:pages-apps` | direct | `aosp-desktop/js/dev-options.js` 等 2 文件 |
| `aosp-desktop:palette` | direct | `aosp-desktop/js/video-wallpaper.js` |
| `aosp-desktop:permissions` | constant | `aosp-desktop/js/permissions.js` |
| `aosp-desktop:pinned-cities` | constant | `aosp-desktop/js/at-a-glance.js` |
| `aosp-desktop:procedural-wallpaper` | constant/direct | `aosp-desktop/js/procedural-wallpaper.js` 等 2 文件 |
| `aosp-desktop:profiles` | constant | `aosp-desktop/js/profiles.js` |
| `aosp-desktop:removed-apps` | constant/direct | `aosp-desktop/js/apps/settings.js` 等 6 文件 |
| `aosp-desktop:reminders-groups` | direct | `aosp-desktop/apps/reminders/index.html`（v11.36 #283 批5 收编旧裸键 md3_groups，直读形态常数化 GROUPS_KEY） |
| `aosp-desktop:reminders-tasks` | direct | `aosp-desktop/apps/reminders/index.html`（v11.36 #283 批5 收编旧裸键 md3_tasks，直读形态常数化 TASKS_KEY） |
| `aosp-desktop:ringer-mode` | constant | `aosp-desktop/js/sound-haptics.js` |
| `aosp-desktop:sfx-volume` | constant | `aosp-desktop/js/sound-haptics.js` |
| `aosp-desktop:sound-enabled` | constant | `aosp-desktop/js/sound-haptics.js` |
| `aosp-desktop:split-groups` | constant/direct | `aosp-desktop/js/recent-apps.js` 等 3 文件 |
| `aosp-desktop:statusbar-battery-percent` | constant/direct | `aosp-desktop/js/apps/settings-battery.js` 等 2 文件 |
| `aosp-desktop:statusbar-icon-blocklist` | constant | `aosp-desktop/js/apps/settings-pages/statusbar.js` 等 2 文件 |
| `aosp-desktop:terminal-history` | constant | `aosp-desktop/apps/terminal/index.html` |
| `aosp-desktop:translate-history` | direct | `aosp-desktop/apps/translate/index.html`（v11.36 #283 批5 收编旧裸键 translationHistory，直读形态常数化 HISTORY_KEY） |
| `aosp-desktop:translate-visited` | direct | `aosp-desktop/apps/translate/index.html`（v11.36 #283 批5 收编旧裸键 visited，直读形态常数化 VISITED_KEY） |
| `aosp-desktop:theme-color-custom` | constant | `aosp-desktop/js/theme-engine.js` |
| `aosp-desktop:theme-hue` | direct | `aosp-desktop/js/theme-engine.js` 等 2 文件 |
| `aosp-desktop:theme-mode` | constant | `aosp-desktop/js/theme-mode.js` |
| `aosp-desktop:unlock-anim-style` | constant/direct | `aosp-desktop/js/apps/settings.js` 等 2 文件 |
| `aosp-desktop:video-wallpaper` | direct | `aosp-desktop/js/procedural-wallpaper.js` |
| `aosp-desktop:volume-side` | direct | `aosp-desktop/js/apps/settings.js` |
| `aosp-desktop:wallpaper` | direct | `aosp-desktop/js/profiles.js` 等 3 文件 |
| `aosp-desktop:wallpaper-blur` | constant | `aosp-desktop/js/desktop-blur.js` |
| `aosp-desktop:dice-lab-stats` | constant | `aosp-desktop/apps/dice/index.html` |
| `aosp-desktop:flow11-best` | constant | `aosp-desktop/apps/flow11/index.html` |
| `aosp-desktop:flow11-powerups` | constant | `aosp-desktop/apps/flow11/index.html` |
| `aosp-desktop:flow11-vol-v1` | constant | `aosp-desktop/apps/flow11/index.html` |
| `aosp-desktop:launch-seed-hue` | constant | `launch.html` |
| `aosp-desktop:threes-hi` | constant | `aosp-desktop/apps/threes/index.html` |
| `aosp-desktop:threes-records` | constant | `aosp-desktop/apps/threes/index.html` |
| `aosp-desktop:typing-best-v1` | constant | `aosp-desktop/apps/typing/index.html` |
| `aosp-desktop:media-output:active` | constant | `aosp-desktop/js/volume-dialog.js` |
| `aosp-desktop:media-output:spatial` | constant | `aosp-desktop/js/volume-dialog.js` |
| `aosp-desktop:ocr-res-font-v1` | constant | `aosp-desktop/apps/ocr/app.mjs` |
| `aosp-desktop:one-handed-timeout-v1` | constant | `aosp-desktop/js/one-handed.js` |
| `aosp-desktop:stt-history` | constant | `aosp-desktop/apps/stt/index.html` |
| `aosp-desktop:tb-transient-edu` | constant | `aosp-desktop/js/taskbar-transient.js` |
| `aosp-desktop:weather-loc-v1` | constant | `aosp-desktop/apps/weather/index.html` |
| `aosp-desktop:weather-relocate-min-v1` | constant | `aosp-desktop/apps/weather/index.html` |
| `aosp-desktop:calevents-v1` | constant/direct | `aosp-desktop/apps/calendar/index.html` 写端 + `aosp-desktop/apps/clock-app/app.mjs` 读端回落 |
| `aosp-desktop:calnotes-v2` | constant | `aosp-desktop/apps/calendar/index.html` 写端 + `aosp-desktop/js/cal-sync.js` 读端回落 |
| `aosp-desktop:clock93-v1` | constant | `aosp-desktop/apps/clock-app/app.mjs`（v11.52 #330 引入，v11.55 登记补账） |
| `aosp-desktop:clock-axes-v1` | constant | `aosp-desktop/js/aosp/clock-axes.js`（v11.54 #330 五轴自由调节持久化键） |

| `aosp-desktop:books-progress-v1` | constant | `aosp-desktop/apps/books/index.html` |
| `aosp-desktop:books-settings-v1` | constant | `aosp-desktop/apps/books/index.html` |
| `aosp-desktop:messages-bots-v1` | constant | `aosp-desktop/apps/messages/index.html`（v11.35 #283 批4b 收编旧裸键 md3_messages_bots_v1；e2e 三脚本同键面） |
| `aosp-desktop:messages-rooms-v1` | constant | `aosp-desktop/apps/messages/index.html` |
| `aosp-desktop:messages-state-v1` | constant | `aosp-desktop/apps/messages/index.html` |
| `aosp-desktop:music-prefs-v1` | constant | `aosp-desktop/apps/music/index.html` |
| `aosp-desktop:safari-session-v1` | constant | `aosp-desktop/apps/safari/index.html` |
| `aosp-desktop:stocks-prefs-v1` | constant | `aosp-desktop/apps/stocks/index.html` |
| `aosp-desktop:typing-fontsize-v1` | constant | `aosp-desktop/apps/typing/index.html` |
| `aosp-desktop:ripple-config-v1` | constant | `aosp-desktop/js/apps/settings-ripple.js` |

## `settings:` 域（6 键）

| 键名 | 形态 | 文件 |
| --- | --- | --- |
| `settings:accessibility-v1` | constant | `aosp-desktop/js/apps/settings.js` |
| `settings:accounts-v1` | constant | `aosp-desktop/js/apps/settings-pages/accounts.js` |
| `settings:display-v1` | constant/direct | `aosp-desktop/js/aod-ui.js` 等 2 文件 |
| `settings:location-v1` | constant | `aosp-desktop/js/apps/settings.js` |
| `settings:notifications-v1` | constant | `aosp-desktop/js/apps/settings.js` |
| `settings:sound-v1` | constant | `aosp-desktop/js/apps/settings.js` 等 2 文件 |

## `android17:` 孤儿前缀（1 键）

| 键名 | 形态 | 文件 |
| --- | --- | --- |
| `android17:shadeMode` | constant/direct | `aosp-desktop/js/apps/settings.js` 等 2 文件 |

## 非命名空间键（39 键 · 处置②收编候选池；其中 37 键已收编、字面仅存迁移回落引用）

| 键名 | 形态 | 文件 | 收编注记 |
| --- | --- | --- | --- |
| `android_clock_state` | direct | `aosp-desktop/apps/clock-app/app.mjs` | 裸键 → 建议 `aosp-desktop:*`；**v11.35 #283 批次4b 已收编**（主键 `aosp-desktop:clock-state-v1`，常量 `CLOCK_STATE_KEY`；直读形态常数化：装载读/save 写/onRefresh 重读三落点全走常量，迁移 IIFE 先于装载首读=时序防线；storage-stats 规则改新名并前移通用规则前=批2 顺序陷阱兑现；e2e 九脚本 30 处字面直灌新键）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `calevents_v1` | constant/direct | `aosp-desktop/apps/calendar/index.html` | **v11.34 #283 批次4a 已收编**（主键 `aosp-desktop:calevents-v1`，常量 `EV_DB_KEY`；共享键双端同批：读端主读新键+旧键回落（v11.17 vfs.js 先例），写端迁移 IIFE）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `calnotes_v2` | constant | `aosp-desktop/apps/calendar/index.html` | **v11.34 #283 批次4a 已收编**（主键 `aosp-desktop:calnotes-v2`，常量 `DB_KEY/CAL_DB_KEY`；共享键双端同批：读端主读新键+旧键回落（v11.17 vfs.js 先例），写端迁移 IIFE）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `dice_lab_stats` | direct | `aosp-desktop/apps/dice/index.html` | **v11.32 #283 批次2 已收编**（主键 `aosp-desktop:dice-lab-stats`，常量 `STATS_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `files_clean_freed_total` | direct | `aosp-desktop/js/apps/files.js` | **v11.17 #283 已收编**（主键 `aosp-desktop:files-clean-freed-total`）；本行字面仅存迁移回落引用（回落读+搬移+清除），回落期结束随②批移出候选池 |
| `flow11_best` | direct | `aosp-desktop/apps/flow11/index.html` | **v11.32 #283 批次2 已收编**（主键 `aosp-desktop:flow11-best`，常量 `FLOW_BEST_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `flow11_powerups` | direct | `aosp-desktop/apps/flow11/index.html` | **v11.32 #283 批次2 已收编**（主键 `aosp-desktop:flow11-powerups`，常量 `FLOW_POWERUPS_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `flow11-vol-v1` | direct | `aosp-desktop/apps/flow11/index.html` | **v11.32 #283 批次2 已收编**（主键 `aosp-desktop:flow11-vol-v1`，常量 `FLOW_VOL_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `launch-seed-hue` | direct | `launch.html` | **v11.32 #283 批次2 已收编**（主键 `aosp-desktop:launch-seed-hue`，常量 `SEED_HUE_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_books_progress_v1` | constant | `aosp-desktop/apps/books/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度） | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:books-progress-v1`，常量 `BOOKS_PROGRESS_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_books_settings_v1` | constant | `aosp-desktop/apps/books/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度） | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:books-settings-v1`，常量 `BOOKS_SETTINGS_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_contacts` | constant/direct | `aosp-desktop/apps/contacts/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度）；**v11.35 #283 批次4b 已收编**（主键 `aosp-desktop:contacts-v1`，常量 `KEY`；共享键双端同批：写端 contacts 迁移 IIFE + 读端 phone readContacts 主读新键+旧键回落不清除（批4a loadAgenda 先例同款）；e2e 零字面在案）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `md3_groups` | direct | `aosp-desktop/apps/reminders/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度）；**v11.36 #283 批次5 已收编**（主键 `aosp-desktop:reminders-groups`，常量 `GROUPS_KEY`；直读形态常数化：装载读/save 写/onRefresh 重读三落点全走常量，迁移 IIFE 先于装载首读；与 md3_tasks 同文件双键同批）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `md3_messages_bots_v1` | constant | `aosp-desktop/apps/messages/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度）；**v11.35 #283 批次4b 已收编**（主键 `aosp-desktop:messages-bots-v1`，常量 `BOT_STATE_KEY`；单端写读，批1 MSG/ROOM_STATE_KEY 同款迁移 IIFE；e2e 三脚本 21 处字面直灌新键——probe-v856-dispatch 为 ref-map 漏项全库 rg 复核自纠）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `md3_messages_rooms_v1` | constant | `aosp-desktop/apps/messages/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度） | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:messages-rooms-v1`，常量 `ROOM_STATE_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_messages_state_v1` | constant | `aosp-desktop/apps/messages/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度） | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:messages-state-v1`，常量 `MSG_STATE_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_music_prefs_v1` | constant | `aosp-desktop/apps/music/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度） | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:music-prefs-v1`，常量 `MUSIC_PREFS_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_safari_session_v1` | constant | `aosp-desktop/apps/safari/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度） | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:safari-session-v1`，常量 `SESSION_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_stocks_prefs_v1` | constant | `aosp-desktop/apps/stocks/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度） | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:stocks-prefs-v1`，常量 `PREFS_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_tasks` | direct | `aosp-desktop/apps/reminders/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度）；**v11.36 #283 批次5 已收编**（主键 `aosp-desktop:reminders-tasks`，常量 `TASKS_KEY`；直读形态常数化同 GROUPS_KEY 五落点）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `md3_weather_loc_v1` | constant | `aosp-desktop/apps/weather/index.html` | **v11.33 #283 批次3 已收编**（主键 `aosp-desktop:weather-loc-v1`，常量 `LOC_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3_weather_relocate_min_v1` | constant | `aosp-desktop/apps/weather/index.html` | **v11.33 #283 批次3 已收编**（主键 `aosp-desktop:weather-relocate-min-v1`，常量 `REFRESH_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `md3.tbTransientEdu` | constant | `aosp-desktop/js/taskbar-transient.js` | **v11.33 #283 批次3 已收编**（主键 `aosp-desktop:tb-transient-edu`，常量 `EDU_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `media-output:active` | constant | `aosp-desktop/js/volume-dialog.js` | **v11.33 #283 批次3 已收编**（主键 `aosp-desktop:media-output:active`，常量 `MO_ACTIVE_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `media-output:spatial` | constant | `aosp-desktop/js/volume-dialog.js` | **v11.33 #283 批次3 已收编**（主键 `aosp-desktop:media-output:spatial`，常量 `MO_SPATIAL_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `memos` | direct | `aosp-desktop/apps/notes/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度）；**v11.36 #283 批次5 已收编**（主键 `aosp-desktop:notes-memos`，常量 `MEMOS_KEY`；直读形态常数化：装载读/save 写/onRefresh 重读三落点全走常量，迁移 IIFE 先于装载首读）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `ocr-res-font-v1` | constant | `aosp-desktop/apps/ocr/app.mjs` | **v11.33 #283 批次3 已收编**（主键 `aosp-desktop:ocr-res-font-v1`，常量 `KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `one_handed_timeout_v1` | constant | `aosp-desktop/js/one-handed.js` | **v11.33 #283 批次3 已收编**（主键 `aosp-desktop:one-handed-timeout-v1`，常量 `TIMEOUT_STORAGE_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `pixel_camera_gallery` | direct | `aosp-desktop/apps/camera/index.html` | **v11.17 #283 已收编**（主键 `aosp-desktop:camera-gallery`，消费面 camera/vfs.js）；本行字面仅存迁移回落引用，回落期结束随②批移出候选池 |
| `rippleCfg_v1` | constant | `aosp-desktop/js/apps/settings-ripple.js` | 裸键 → 建议 `aosp-desktop:*` | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:ripple-config-v1`，常量 `RIPPLE_CFG_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `sttHistory` | constant | `aosp-desktop/apps/stt/index.html` | **v11.33 #283 批次3 已收编**（主键 `aosp-desktop:stt-history`，常量 `ST_HIST_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `threes_hi` | direct | `aosp-desktop/apps/threes/index.html` | **v11.32 #283 批次2 已收编**（主键 `aosp-desktop:threes-hi`，常量 `HI_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `threes_records` | direct | `aosp-desktop/apps/threes/index.html` | **v11.32 #283 批次2 已收编**（主键 `aosp-desktop:threes-records`，常量 `RECORDS_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `translationHistory` | direct | `aosp-desktop/apps/translate/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度）；**v11.36 #283 批次5 已收编**（主键 `aosp-desktop:translate-history`，常量 `HISTORY_KEY`；直读形态常数化：装载读/save/清空 removeItem/onRefresh/VFS 镜像回写五落点全走常量，迁移 IIFE 先于装载首读；e2e-v177 读取面同批直灌）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `typing.best.v1` | constant | `aosp-desktop/apps/typing/index.html` | **v11.32 #283 批次2 已收编**（主键 `aosp-desktop:typing-best-v1`，常量 `BEST_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `typing.fontsize.v1` | constant | `aosp-desktop/apps/typing/index.html` | 点分命名（typing 应用）→ 建议 `aosp-desktop:typing-*` | **v11.26 #283 批次1 已收编**（主键 `aosp-desktop:typing-fontsize-v1`，常量 `FONT_KEY`）；本行字面仅存迁移回落引用（回落读 + 搬移 + 清除），回落期结束随收口批次移出候选池 |
| `vd.safety.confirmed` | constant | `aosp-desktop/js/volume-dialog.js` | 点分命名（volume-dialog）→ 建议 `aosp-desktop:vd-*` 或并入 media-output 组；**v11.36 #283 批次5 语义裁决：豁免登记不收编**——实读实证 volume-dialog.js :240/:266 全走 **sessionStorage**（非 localStorage 键，e2e-v117/v193 同口径），`_localforage_support_test` 注记豁免先例同款；键名维持零改动，bare 计数如实维持至生成器支持键级豁免 |
| `visited` | direct | `aosp-desktop/apps/translate/index.html` | 应用域裸键 → 建议 `aosp-desktop:<app>-*`（#178 数据孤岛维度）；**v11.36 #283 批次5 已收编**（主键 `aosp-desktop:translate-visited`，常量 `VISITED_KEY`；直读形态常数化：首访判定+双写三落点全走常量，迁移 IIFE 先于首访判定；零测试锚零 e2e 依赖）；本行字面仅存迁移回落引用，回落期结束随收口批次移出候选池 |
| `wallpaper-video-blob` | constant | `aosp-desktop/js/video-wallpaper.js` | 裸键 → 建议 `aosp-desktop:*`；**v11.36 #283 批次6a 语义裁决：豁免登记不收编**——实读确证纯 **IndexedDB 键**（video-wallpaper.js :32 `VIDEO_IDB_KEY`；:398/:440/:468 全走 idbSet/idbDel/idbGet；procedural-wallpaper.js:385 idbDel 同键；storage-stats.js:56 已在 IDB_OWNER_RULES 归 `__system`），生成器 Pass2 因同文件 localStorage 访问误捕进 bare；vd.safety.confirmed 批 5 注记豁免先例同款，键名维持零代码改动 |

## 处置建议映射（卡面三条 · 本卷落地边界）

1. **① 注册表**：✅ 本卷落地（生成件 + 本文，`--check` 逐字节防腐闸；owner 列以首见文件路径推定，权威归属随②收编批逐键确认）。
2. **② 裸键收编**：**已开工**（v11.17 #283 首两键落地：`files_clean_freed_total`→`aosp-desktop:files-clean-freed-total`、`pixel_camera_gallery`→`aosp-desktop:camera-gallery`，收编带一次性迁移读：旧键兼容读+搬移+写新键；`_localforage_support_test` 建议注记豁免不收编）。其余 37 键留主任务窗施工，本表「收编注记」列即逐键建议草案，终审权留用户（#284 §3 同律）。
3. **③ audit 评分卡检测**：留②收编后开启硬门禁（现值非命名空间键如实登记不拦截——先收编后门禁，防开工即红）。

## 诚实边界

- Pass2 为键常量启发式（`*KEY* = 'literal'` 且同文件有 localStorage 访问），非键常量的字符串常量误入率由形态过滤（无空格/无插值/命名空间或 snake/hyphen 形态）压低但不为零——`--check` 保证登记面与扫描器确定性一致，语义级误报随②收编批逐键核。
- `aosp-desktop:cdn-health:` 尾冒号拼接形态（运行时拼子键）如实登记为一个条目，展开面留②批。
- vendor 库（highlight/epub）内部 localStorage 使用不在本表（排除口径见头注）。
