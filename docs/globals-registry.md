# window.__ 全局命名空间登记表（v10.48 #242）

> **本文档由 `node scripts/scan-globals.mjs` 生成**（单一真源 = `docs/globals-registry.json`，本 md 供人读）
> 手工编辑无效——修改分类请改脚本内 `CURATED_KINDS` 后重新生成；源树出现未登记全局时构建与 CI 双闸 fail（vite.config.js 断言 + tests/v242 一致性锚）。

## 背景（#242）

#226 修复了 stopwatch 顶层直读 `window.__clockCore` 崩溃的单点，但其土壤——无登记的全局命名空间——此前是全库常态。本表把「谁定义、谁消费、属于什么类别」固化为可机检清单：

- **sdk-facade**：刻意契约的 SDK 门面/共享组件挂载点（__system / __m3eMini / __m3ePull / __pkgInstallerAPI / __chatbotCore / __messagesRichCore 等），消费方以守卫式访问（`window.__X &&`）为契约；
- **test-hook**：测试钩子（*Test 命名或人工确认），仅供自动化锚定；
- **implicit-coupling**：模块间隐式耦合——classic script 暴露、他处消费（#226 型加载顺序脆弱点所在），**整改方向 = 惰性访问器**（alarm instCore / v10.36 ensureSw 范式已在库，推广即可不新造轮子）。

## 清单（共 253 个全局）

| 名字 | 类别 | 定义文件（window.__X =） | 消费文件数 | 消费文件 |
|---|---|---|---|---|
| __APP_SHORTCUTS_EXTRA | implicit-coupling | （无赋值形态·仅读取） | 1 | `aosp-desktop/js/context-menu.js` |
| __THREE__ | implicit-coupling | `aosp-desktop/apps/_shared/vendor/three.module.js` | 1 | `aosp-desktop/apps/_shared/vendor/three.module.js` |
| __a11yApplyRuntime | implicit-coupling | `aosp-desktop/js/a11y-apply.js` | 5 | `aosp-desktop/js/a11y-apply.js` …等 5 处 |
| __a11yLoadStore | implicit-coupling | `aosp-desktop/js/a11y-apply.js` | 1 | `aosp-desktop/js/a11y-apply.js` |
| __a11yRbcChange | implicit-coupling | `aosp-desktop/js/apps/settings-pages/a11y.js` | 1 | `aosp-desktop/js/apps/settings-pages/a11y.js` |
| __a17MediaButton | implicit-coupling | `aosp-desktop/apps/music/index.html` | 1 | `aosp-desktop/apps/music/index.html` |
| __a17MediaWave | implicit-coupling | `aosp-desktop/apps/music/index.html` | 1 | `aosp-desktop/apps/music/index.html` |
| __aboutV826 | implicit-coupling | `aosp-desktop/js/apps/settings-pages/about.js` | 2 | `aosp-desktop/js/apps/settings-pages/about.js`<br>`aosp-desktop/js/apps/settings.js` |
| __addAppCleanup | implicit-coupling | `aosp-desktop/js/page-stack.js` | 4 | `aosp-desktop/js/apps/files.js` …等 4 处 |
| __allApps | implicit-coupling | `aosp-desktop/js/all-apps.js` | 2 | `aosp-desktop/js/all-apps.js`<br>`aosp-desktop/js/quick-settings.js` |
| __allAppsActive | implicit-coupling | `aosp-desktop/js/all-apps.js` | 1 | `aosp-desktop/js/all-apps.js` |
| __allAppsDebug | implicit-coupling | `aosp-desktop/js/all-apps.js` | 1 | `aosp-desktop/js/all-apps.js` |
| __animPresets | implicit-coupling | `aosp-desktop/js/animation-presets.js` | 3 | `aosp-desktop/js/animation-presets.js`<br>`aosp-desktop/js/app-window.js`<br>`aosp-desktop/js/apps/settings.js` |
| __aodTest | test-hook | `aosp-desktop/js/aod-ui.js` | 1 | `aosp-desktop/js/aod-ui.js` |
| __appBus | implicit-coupling | `aosp-desktop/js/app-bus.js` | 1 | `aosp-desktop/js/app-bus.js` |
| __appDataRegistry | implicit-coupling | `aosp-desktop/js/app-data-registry.js` | 3 | `aosp-desktop/js/app-data-registry.js`<br>`aosp-desktop/js/apps/settings-pages/apps.js`<br>`aosp-desktop/js/apps/settings.js` |
| __appFreeze | implicit-coupling | `aosp-desktop/apps/freeze-shim.js` | 1 | `aosp-desktop/apps/freeze-shim.js` |
| __appIconProbe | implicit-coupling | `aosp-desktop/js/main.js` | 2 | `aosp-desktop/js/apps/installer.js`<br>`aosp-desktop/js/main.js` |
| __appResume | implicit-coupling | `aosp-desktop/apps/freeze-shim.js` | 1 | `aosp-desktop/apps/freeze-shim.js` |
| __archiveCore | implicit-coupling | `aosp-desktop/apps/archive/core.js` | 2 | `aosp-desktop/apps/archive/core.js`<br>`aosp-desktop/apps/archive/index.html` |
| __asAcquire | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asAskUninstall | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asBoot | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asCatalogCore | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asConfirmCancel | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asConfirmOk | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asExtAdd | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asExtRemoveAsk | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asExtRemoveCancel | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asExtRemoveOk | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asImport | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asLoadCatalog | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asOpenDetail | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asRefresh | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __asToast | implicit-coupling | `aosp-desktop/js/apps/appstore.js` | 1 | `aosp-desktop/js/apps/appstore.js` |
| __audioGraphTest | test-hook | `aosp-desktop/js/volume-dialog.js` | 1 | `aosp-desktop/js/volume-dialog.js` |
| __backPillDebug | implicit-coupling | `aosp-desktop/js/back-pill.js` | 1 | `aosp-desktop/js/back-pill.js` |
| __batteryGetState | implicit-coupling | `aosp-desktop/js/battery-service.js` | 2 | `aosp-desktop/js/apps/settings-pages/about.js`<br>`aosp-desktop/js/battery-service.js` |
| __batterySim | implicit-coupling | `aosp-desktop/js/battery-service.js` | 1 | `aosp-desktop/js/battery-service.js` |
| __bgFreeze | implicit-coupling | `aosp-desktop/js/bg-freeze.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/bg-freeze.js` |
| __bindAppDocListener | implicit-coupling | `aosp-desktop/js/page-stack.js` | 17 | `aosp-desktop/js/apps/files.js` …等 17 处 |
| __blurBakeTest | test-hook | `aosp-desktop/js/desktop-blur.js` | 2 | `aosp-desktop/js/desktop-blur.js`<br>`aosp-desktop/js/video-wallpaper.js` |
| __bubblesDebug | implicit-coupling | `aosp-desktop/js/bubbles.js` | 1 | `aosp-desktop/js/bubbles.js` |
| __bytebeatCore | implicit-coupling | `aosp-desktop/js/bytebeat-core.js` | 2 | `aosp-desktop/apps/bytebeat/index.html`<br>`aosp-desktop/js/bytebeat-core.js` |
| __calendarCore | implicit-coupling | `aosp-desktop/apps/calendar/core.js` | 2 | `aosp-desktop/apps/calendar/core.js`<br>`aosp-desktop/apps/calendar/index.html` |
| __cameraCore | implicit-coupling | `aosp-desktop/apps/camera/core.js` | 2 | `aosp-desktop/apps/camera/core.js`<br>`aosp-desktop/apps/camera/index.html` |
| __ceDeepLink | implicit-coupling | `aosp-desktop/apps/code-editor/app.mjs`<br>`aosp-desktop/apps/code-editor/index.html` | 2 | `aosp-desktop/apps/code-editor/app.mjs`<br>`aosp-desktop/apps/code-editor/index.html` |
| __channelDebug | implicit-coupling | `aosp-desktop/js/notifications.js` | 1 | `aosp-desktop/js/notifications.js` |
| __chatbotCore | sdk-facade | `aosp-desktop/js/chatbot-core.js` | 2 | `aosp-desktop/apps/messages/index.html`<br>`aosp-desktop/js/chatbot-core.js` |
| __chessCore | implicit-coupling | `aosp-desktop/js/chess-core.js` | 2 | `aosp-desktop/apps/chess/index.html`<br>`aosp-desktop/js/chess-core.js` |
| __chessTest | test-hook | `aosp-desktop/apps/chess/index.html` | 1 | `aosp-desktop/apps/chess/index.html` |
| __clipboard | implicit-coupling | `aosp-desktop/js/clipboard.js` | 3 | `aosp-desktop/js/apps/files.js`<br>`aosp-desktop/js/clipboard.js`<br>`aosp-desktop/js/share-sheet.js` |
| __clipboardOverlayTest | test-hook | `aosp-desktop/js/clipboard-overlay-ui.js` | 1 | `aosp-desktop/js/clipboard-overlay-ui.js` |
| __clock93 | implicit-coupling | `aosp-desktop/apps/clock-app/app.mjs` | 1 | `aosp-desktop/apps/clock-app/app.mjs` |
| __clockCore | implicit-coupling | `aosp-desktop/js/clock-core.js` | 2 | `aosp-desktop/js/clock-core.js`<br>`aosp-desktop/js/clock-core.mjs` |
| __closeRecentApps | implicit-coupling | `aosp-desktop/js/recent-apps.js` | 3 | `aosp-desktop/js/app-window.js`<br>`aosp-desktop/js/performance.js`<br>`aosp-desktop/js/recent-apps.js` |
| __closeThemePicker | implicit-coupling | `aosp-desktop/js/theme-engine.js` | 2 | `aosp-desktop/js/app-window.js`<br>`aosp-desktop/js/theme-engine.js` |
| __closeThemePickerAnimated | implicit-coupling | `aosp-desktop/js/theme-engine.js` | 2 | `aosp-desktop/js/performance.js`<br>`aosp-desktop/js/theme-engine.js` |
| __codeEditorCore | implicit-coupling | `aosp-desktop/js/code-editor-core.js` | 2 | `aosp-desktop/apps/code-editor/app.mjs`<br>`aosp-desktop/js/code-editor-core.js` |
| __connDevAdd | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 1 | `aosp-desktop/js/apps/settings.js` |
| __contactsCore | implicit-coupling | （无赋值形态·仅读取） | 2 | `aosp-desktop/apps/contacts/core.js`<br>`aosp-desktop/apps/contacts/index.html` |
| __cwApp | implicit-coupling | `aosp-desktop/apps/music/index.html` | 1 | `aosp-desktop/apps/music/index.html` |
| __dataBackup | implicit-coupling | `aosp-desktop/js/data-backup.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/data-backup.js` |
| __dbg3 | implicit-coupling | `aosp-desktop/js/pull-down-gesture.js` | 1 | `aosp-desktop/js/pull-down-gesture.js` |
| __dbg4 | implicit-coupling | `aosp-desktop/js/notifications.js` | 1 | `aosp-desktop/js/notifications.js` |
| __demoAction | implicit-coupling | `aosp-desktop/js/main.js` | 2 | `aosp-desktop/js/apps/mail.js`<br>`aosp-desktop/js/main.js` |
| __desktopPrefs | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 1 | `aosp-desktop/js/apps/settings.js` |
| __desktopPrefsInternal | implicit-coupling | `aosp-desktop/js/desktop-prefs.js` | 1 | `aosp-desktop/js/desktop-prefs.js` |
| __devOptions | implicit-coupling | `aosp-desktop/js/dev-options.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/dev-options.js` |
| __dialer | implicit-coupling | `aosp-desktop/apps/phone/index.html` | 1 | `aosp-desktop/apps/phone/index.html` |
| __diceCore | implicit-coupling | （无赋值形态·仅读取） | 2 | `aosp-desktop/apps/dice/core.js`<br>`aosp-desktop/apps/dice/index.html` |
| __dockPrefs | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 1 | `aosp-desktop/js/apps/settings.js` |
| __drawCircleCore | implicit-coupling | `aosp-desktop/apps/drawcircle/core.js` | 2 | `aosp-desktop/apps/drawcircle/core.js`<br>`aosp-desktop/apps/drawcircle/index.html` |
| __drawCircleUI | implicit-coupling | `aosp-desktop/apps/drawcircle/index.html` | 1 | `aosp-desktop/apps/drawcircle/index.html` |
| __drivingCore | implicit-coupling | `aosp-desktop/js/driving-core.js` | 2 | `aosp-desktop/apps/driving/index.html`<br>`aosp-desktop/js/driving-core.js` |
| __drivingDeepLink | implicit-coupling | `aosp-desktop/apps/driving/index.html` | 1 | `aosp-desktop/apps/driving/index.html` |
| __drivingJump | implicit-coupling | `aosp-desktop/apps/driving/index.html` | 1 | `aosp-desktop/apps/driving/index.html` |
| __dualShade | implicit-coupling | `aosp-desktop/js/dual-shade.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/dual-shade.js` |
| __extShellLoad | implicit-coupling | `aosp-desktop/js/external-shell.js` | 2 | `aosp-desktop/js/external-shell.js`<br>`aosp-desktop/js/iframe-app.js` |
| __filesCore | implicit-coupling | `aosp-desktop/js/files-core.js` | 4 | `aosp-desktop/js/apps/files.js` …等 4 处 |
| __filesPB | implicit-coupling | `aosp-desktop/js/apps/files.js` | 2 | `aosp-desktop/js/apps/files.js`<br>`aosp-desktop/js/main.js` |
| __findTarget | implicit-coupling | `aosp-desktop/js/app-window.js` | 1 | `aosp-desktop/js/app-window.js` |
| __fjIc | implicit-coupling | `aosp-desktop/js/apps/files.js` | 1 | `aosp-desktop/js/apps/files.js` |
| __flow11Core | implicit-coupling | `aosp-desktop/apps/flow11/core.js` | 2 | `aosp-desktop/apps/flow11/core.js`<br>`aosp-desktop/apps/flow11/index.html` |
| __focus | implicit-coupling | `aosp-desktop/js/focus.js` | 2 | `aosp-desktop/js/focus.js`<br>`aosp-desktop/js/quick-settings.js` |
| __forceLaunchSettle | implicit-coupling | `aosp-desktop/js/app-window.js` | 1 | `aosp-desktop/js/app-window.js` |
| __freezeShimInstalled | implicit-coupling | `aosp-desktop/apps/freeze-shim.js` | 1 | `aosp-desktop/apps/freeze-shim.js` |
| __fxCore | implicit-coupling | `aosp-desktop/js/fx-core.js` | 2 | `aosp-desktop/apps/calculator/index.html`<br>`aosp-desktop/js/fx-core.js` |
| __g2048 | implicit-coupling | `aosp-desktop/apps/game2048/index.html` | 1 | `aosp-desktop/apps/game2048/index.html` |
| __game2048Core | implicit-coupling | `aosp-desktop/apps/game2048/core.js` | 2 | `aosp-desktop/apps/game2048/core.js`<br>`aosp-desktop/apps/game2048/index.html` |
| __getAppIconSVG | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 2 | `aosp-desktop/js/apps/settings-pages/apps.js`<br>`aosp-desktop/js/apps/settings.js` |
| __getUnlockAnimStyle | implicit-coupling | `aosp-desktop/js/main.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/main.js` |
| __globalActions | implicit-coupling | `aosp-desktop/js/quick-settings.js` | 1 | `aosp-desktop/js/quick-settings.js` |
| __gravityCore | implicit-coupling | `aosp-desktop/apps/gravity/core.js` | 2 | `aosp-desktop/apps/gravity/core.js`<br>`aosp-desktop/apps/gravity/index.html` |
| __gravityUI | implicit-coupling | `aosp-desktop/apps/gravity/index.html` | 1 | `aosp-desktop/apps/gravity/index.html` |
| __handleIframeGesture | implicit-coupling | `aosp-desktop/js/main.js` | 1 | `aosp-desktop/js/main.js` |
| __headsUpDebug | implicit-coupling | `aosp-desktop/js/notifications.js` | 1 | `aosp-desktop/js/notifications.js` |
| __idleSlider | implicit-coupling | `aosp-desktop/apps/_shared/idle-slider.js` | 4 | `aosp-desktop/apps/_shared/idle-slider.js` …等 4 处 |
| __initM3Controls | implicit-coupling | `aosp-desktop/js/m3-controls.js` | 1 | `aosp-desktop/js/m3-controls.js` |
| __initWallpaperPage | implicit-coupling | `aosp-desktop/js/theme-engine.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/theme-engine.js` |
| __initialAppsRef | implicit-coupling | `aosp-desktop/js/storage-stats.js` | 1 | `aosp-desktop/js/storage-stats.js` |
| __installerCore | implicit-coupling | `aosp-desktop/js/installer-core.js` | 2 | `aosp-desktop/js/apps/installer.js`<br>`aosp-desktop/js/installer-core.js` |
| __lastOpenSource | implicit-coupling | `aosp-desktop/js/app-window.js` | 1 | `aosp-desktop/js/app-window.js` |
| __lastOpenStack | implicit-coupling | `aosp-desktop/js/app-window.js` | 1 | `aosp-desktop/js/app-window.js` |
| __lastRecordedApp | implicit-coupling | `aosp-desktop/js/recent-apps.js` | 1 | `aosp-desktop/js/recent-apps.js` |
| __launchWatchdog | implicit-coupling | `aosp-desktop/js/app-window.js` | 1 | `aosp-desktop/js/app-window.js` |
| __lockClockFaces | implicit-coupling | `aosp-desktop/js/lock-screen.js` | 2 | `aosp-desktop/js/lock-screen.js`<br>`aosp-desktop/js/theme-engine.js` |
| __lockNow | implicit-coupling | `aosp-desktop/js/main.js` | 1 | `aosp-desktop/js/main.js` |
| __lockPin | implicit-coupling | （无赋值形态·仅读取） | 1 | `aosp-desktop/js/apps/settings-pages/safety.js` |
| __lockTest | test-hook | `aosp-desktop/js/lock-screen.js` | 2 | `aosp-desktop/js/lock-screen.js`<br>`aosp-desktop/js/main.js` |
| __lyricCore | implicit-coupling | `aosp-desktop/apps/music/lyric-core.js` | 3 | `aosp-desktop/apps/music/index.html`<br>`aosp-desktop/apps/music/lyric-core.js`<br>`aosp-desktop/apps/music/lyric-views.js` |
| __lyricMakerUI | implicit-coupling | `aosp-desktop/apps/music/lyric-views.js` | 1 | `aosp-desktop/apps/music/lyric-views.js` |
| __lyricViews | implicit-coupling | `aosp-desktop/apps/music/index.html` | 2 | `aosp-desktop/apps/music/index.html`<br>`aosp-desktop/apps/music/lyric-views.js` |
| __m3eLoader | implicit-coupling | `aosp-desktop/js/m3e.js` | 5 | `aosp-desktop/js/apps/files.js` …等 5 处 |
| __m3eMini | sdk-facade | `aosp-desktop/apps/_shared/m3e-mini.js` | 5 | `aosp-desktop/apps/_shared/m3e-mini.js` …等 5 处 |
| __m3ePull | sdk-facade | `aosp-desktop/apps/_shared/m3e-pull.js` | 8 | `aosp-desktop/apps/_shared/m3e-pull.js` …等 8 处 |
| __m3eStretch | implicit-coupling | `aosp-desktop/apps/_shared/stretch.js` | 1 | `aosp-desktop/apps/_shared/stretch.js` |
| __mailFabAct | implicit-coupling | `aosp-desktop/js/apps/mail.js` | 1 | `aosp-desktop/js/apps/mail.js` |
| __mailFabClose | implicit-coupling | `aosp-desktop/js/apps/mail.js` | 1 | `aosp-desktop/js/apps/mail.js` |
| __mailFabMenu | implicit-coupling | `aosp-desktop/js/apps/mail.js` | 1 | `aosp-desktop/js/apps/mail.js` |
| __markdownCore | implicit-coupling | `aosp-desktop/apps/markdown/core.js` | 2 | `aosp-desktop/apps/markdown/core.js`<br>`aosp-desktop/apps/markdown/index.html` |
| __markupTest | test-hook | `aosp-desktop/js/screenshot-markup.js` | 1 | `aosp-desktop/js/screenshot-markup.js` |
| __md3ErrForwardHooked | implicit-coupling | `aosp-desktop/js/main.js` | 1 | `aosp-desktop/js/main.js` |
| __md3ErrorHub | sdk-facade | `aosp-desktop/js/error-hub.js` | 1 | `aosp-desktop/js/error-hub.js` |
| __md3SliderSet | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 3 | `aosp-desktop/js/apps/settings-pages/display.js`<br>`aosp-desktop/js/apps/settings-pages/sound.js`<br>`aosp-desktop/js/apps/settings.js` |
| __md3SliderWatch | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 3 | `aosp-desktop/js/apps/settings-pages/display.js`<br>`aosp-desktop/js/apps/settings-pages/sound.js`<br>`aosp-desktop/js/apps/settings.js` |
| __mdA11y | implicit-coupling | `aosp-desktop/apps/_shared/a11y.js` | 1 | `aosp-desktop/apps/_shared/a11y.js` |
| __mdDialogA11y | implicit-coupling | `aosp-desktop/apps/_shared/dialog-a11y.js` | 21 | `aosp-desktop/apps/_shared/dialog-a11y.js` …等 21 处 |
| __mdEscape | implicit-coupling | `aosp-desktop/apps/_shared/sanitize.js` | 37 | `aosp-desktop/apps/_shared/sanitize.js` …等 37 处 |
| __mdSanitize | implicit-coupling | `aosp-desktop/apps/_shared/sanitize.js` | 3 | `aosp-desktop/apps/_shared/sanitize.js`<br>`aosp-desktop/apps/calendar/index.html`<br>`aosp-desktop/apps/markdown/index.html` |
| __mdToast | sdk-facade | `aosp-desktop/apps/_shared/md3-toast.js` | 13 | `aosp-desktop/apps/_shared/md3-toast.js` …等 13 处 |
| __mediaGain | implicit-coupling | `aosp-desktop/js/media-service.js` | 1 | `aosp-desktop/js/media-service.js` |
| __mediaKeys | implicit-coupling | `aosp-desktop/js/media-service.js` | 1 | `aosp-desktop/js/media-service.js` |
| __mediaMeta | implicit-coupling | `aosp-desktop/apps/music/index.html` | 1 | `aosp-desktop/apps/music/index.html` |
| __messagesRichCore | sdk-facade | `aosp-desktop/js/messages-rich-core.js` | 2 | `aosp-desktop/apps/messages/index.html`<br>`aosp-desktop/js/messages-rich-core.js` |
| __midiPlayerCore | implicit-coupling | `aosp-desktop/js/midi-player-core.js` | 2 | `aosp-desktop/apps/midi-player/app.mjs`<br>`aosp-desktop/js/midi-player-core.js` |
| __miniNav | implicit-coupling | `aosp-desktop/js/mini-window.js` | 2 | `aosp-desktop/js/apps/settings-two-pane.js`<br>`aosp-desktop/js/mini-window.js` |
| __miniWindow | implicit-coupling | `aosp-desktop/js/mini-window.js` | 2 | `aosp-desktop/js/app-window.js`<br>`aosp-desktop/js/mini-window.js` |
| __miniWindowAll | implicit-coupling | `aosp-desktop/js/mini-window.js` | 2 | `aosp-desktop/js/mini-window.js`<br>`aosp-desktop/js/sidebubble.js` |
| __miniWindowOpen | implicit-coupling | `aosp-desktop/js/mini-window.js` | 3 | `aosp-desktop/js/context-menu.js`<br>`aosp-desktop/js/main.js`<br>`aosp-desktop/js/mini-window.js` |
| __monetReroll | implicit-coupling | `aosp-desktop/js/theme-engine.js` | 2 | `aosp-desktop/js/theme-engine.js`<br>`aosp-desktop/js/theme-mode.js` |
| __monetTest | test-hook | `aosp-desktop/js/theme-engine.js` | 1 | `aosp-desktop/js/theme-engine.js` |
| __mpDeepLink | implicit-coupling | `aosp-desktop/apps/midi-player/index.html` | 2 | `aosp-desktop/apps/midi-player/app.mjs`<br>`aosp-desktop/apps/midi-player/index.html` |
| __navBar | implicit-coupling | `aosp-desktop/js/nav-bar.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/nav-bar.js` |
| __notesCore | implicit-coupling | `aosp-desktop/apps/notes/core.js` | 2 | `aosp-desktop/apps/notes/core.js`<br>`aosp-desktop/apps/notes/index.html` |
| __notiCalSyncBound | implicit-coupling | `aosp-desktop/js/notifications.js` | 1 | `aosp-desktop/js/notifications.js` |
| __notifHistoryToggle | implicit-coupling | `aosp-desktop/js/apps/settings-pages/notif.js` | 1 | `aosp-desktop/js/apps/settings-pages/notif.js` |
| __notifLockChoose | implicit-coupling | `aosp-desktop/js/apps/settings-pages/notif.js` | 1 | `aosp-desktop/js/apps/settings-pages/notif.js` |
| __notifLockClose | implicit-coupling | `aosp-desktop/js/apps/settings-pages/notif.js` | 1 | `aosp-desktop/js/apps/settings-pages/notif.js` |
| __notifLockPick | implicit-coupling | `aosp-desktop/js/apps/settings-pages/notif.js` | 1 | `aosp-desktop/js/apps/settings-pages/notif.js` |
| __notifPageV801DocBound | implicit-coupling | `aosp-desktop/js/apps/settings-pages/notif.js` | 1 | `aosp-desktop/js/apps/settings-pages/notif.js` |
| __ocrCore | implicit-coupling | `aosp-desktop/js/ocr-core.js` | 2 | `aosp-desktop/apps/ocr/app.mjs`<br>`aosp-desktop/js/ocr-core.js` |
| __ocrDeepLink | implicit-coupling | `aosp-desktop/apps/ocr/index.html` | 2 | `aosp-desktop/apps/ocr/app.mjs`<br>`aosp-desktop/apps/ocr/index.html` |
| __onThemeModeChanged | implicit-coupling | `aosp-desktop/js/main.js` | 2 | `aosp-desktop/js/main.js`<br>`aosp-desktop/js/theme-mode.js` |
| __oneHanded | implicit-coupling | `aosp-desktop/js/one-handed.js` | 3 | `aosp-desktop/js/nav-bar.js`<br>`aosp-desktop/js/one-handed.js`<br>`aosp-desktop/js/quick-settings.js` |
| __openRecentApps | implicit-coupling | `aosp-desktop/js/recent-apps.js` | 1 | `aosp-desktop/js/recent-apps.js` |
| __openWallpaperSubView | implicit-coupling | `aosp-desktop/js/theme-engine.js` | 1 | `aosp-desktop/js/theme-engine.js` |
| __parallelDebug | implicit-coupling | `aosp-desktop/js/app-window.js` | 1 | `aosp-desktop/js/app-window.js` |
| __pdfCore | implicit-coupling | `aosp-desktop/apps/pdf/core.js` | 2 | `aosp-desktop/apps/pdf/core.js`<br>`aosp-desktop/apps/pdf/index.html` |
| __permissions | implicit-coupling | `aosp-desktop/js/permissions.js` | 4 | `aosp-desktop/js/apps/settings.js` …等 4 处 |
| __phoneCore | implicit-coupling | `aosp-desktop/apps/phone/core.js` | 2 | `aosp-desktop/apps/phone/core.js`<br>`aosp-desktop/apps/phone/index.html` |
| __photoCore | implicit-coupling | `aosp-desktop/apps/photos/core.js` | 2 | `aosp-desktop/apps/photos/core.js`<br>`aosp-desktop/apps/photos/index.html` |
| __pianoCore | implicit-coupling | `aosp-desktop/js/piano-core.js` | 2 | `aosp-desktop/apps/piano/index.html`<br>`aosp-desktop/js/piano-core.js` |
| __pingCore | implicit-coupling | `aosp-desktop/js/ping-core.js` | 2 | `aosp-desktop/apps/ping/index.html`<br>`aosp-desktop/js/ping-core.js` |
| __pkgDesktopRoot | implicit-coupling | （无赋值形态·仅读取） | 1 | `aosp-desktop/js/apps/installer.js` |
| __pkgIframeSelfHeal | implicit-coupling | `aosp-desktop/js/pkg/pkg-registry.js` | 1 | `aosp-desktop/js/pkg/pkg-registry.js` |
| __pkgInstallerAPI | sdk-facade | `aosp-desktop/js/pkg/pkg-registry.js` | 5 | `aosp-desktop/js/apps/appstore.js` …等 5 处 |
| __pkgSdkInstalled | implicit-coupling | `aosp-desktop/js/pkg-sdk.js` | 2 | `aosp-desktop/js/main.js`<br>`aosp-desktop/js/pkg-sdk.js` |
| __profiles | implicit-coupling | `aosp-desktop/js/profiles.js` | 3 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/profiles.js`<br>`aosp-desktop/js/quick-settings.js` |
| __pythonCore | implicit-coupling | `aosp-desktop/js/python-core.js` | 2 | `aosp-desktop/apps/python/index.html`<br>`aosp-desktop/js/python-core.js` |
| __qsBrightness | implicit-coupling | `aosp-desktop/js/quick-settings.js` | 3 | `aosp-desktop/js/apps/settings-pages/display.js`<br>`aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/quick-settings.js` |
| __qsDebug | implicit-coupling | `aosp-desktop/js/gestures.js` | 2 | `aosp-desktop/js/back-pill.js`<br>`aosp-desktop/js/gestures.js` |
| __qsNetworkSheet | implicit-coupling | `aosp-desktop/js/quick-settings.js` | 1 | `aosp-desktop/js/quick-settings.js` |
| __qsPageState | implicit-coupling | `aosp-desktop/js/qs-pages.js` | 1 | `aosp-desktop/js/qs-pages.js` |
| __qsTileState | implicit-coupling | `aosp-desktop/js/quick-settings.js` | 5 | `aosp-desktop/js/apps/settings-pages/display.js` …等 5 处 |
| __qsToast | implicit-coupling | `aosp-desktop/js/quick-settings.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/quick-settings.js` |
| __radioCore | implicit-coupling | `aosp-desktop/js/radio-core.js` | 2 | `aosp-desktop/apps/radio/index.html`<br>`aosp-desktop/js/radio-core.js` |
| __radioDeepLink | implicit-coupling | `aosp-desktop/apps/radio/index.html` | 1 | `aosp-desktop/apps/radio/index.html` |
| __recorderCore | implicit-coupling | `aosp-desktop/js/recorder-core.js` | 3 | `aosp-desktop/js/apps/recorder.js`<br>`aosp-desktop/js/installer-core.js`<br>`aosp-desktop/js/recorder-core.js` |
| __recorderMicGate | implicit-coupling | `aosp-desktop/js/apps/recorder.js` | 1 | `aosp-desktop/js/apps/recorder.js` |
| __recorderPerm | implicit-coupling | `aosp-desktop/js/apps/recorder.js` | 1 | `aosp-desktop/js/apps/recorder.js` |
| __redactDebug | implicit-coupling | `aosp-desktop/js/notifications.js` | 1 | `aosp-desktop/js/notifications.js` |
| __rippleDebug | implicit-coupling | `aosp-desktop/js/ripple-fx.js` | 1 | `aosp-desktop/js/ripple-fx.js` |
| __rx | implicit-coupling | `aosp-desktop/apps/reaction/index.html` | 1 | `aosp-desktop/apps/reaction/index.html` |
| __rxCore | implicit-coupling | `aosp-desktop/apps/reaction/index.html` | 1 | `aosp-desktop/apps/reaction/index.html` |
| __safariCore | implicit-coupling | `aosp-desktop/apps/safari/core.js` | 2 | `aosp-desktop/apps/safari/core.js`<br>`aosp-desktop/apps/safari/index.html` |
| __sceneMorphResync | implicit-coupling | `aosp-desktop/js/pull-down-gesture.js` | 2 | `aosp-desktop/js/pull-down-gesture.js`<br>`aosp-desktop/js/quick-settings.js` |
| __screenRecord | implicit-coupling | `aosp-desktop/js/recent-apps.js` | 2 | `aosp-desktop/js/aosp/screen-record-dialog.js`<br>`aosp-desktop/js/recent-apps.js` |
| __screenshot | implicit-coupling | `aosp-desktop/js/recent-apps.js` | 3 | `aosp-desktop/js/quick-settings.js`<br>`aosp-desktop/js/recent-apps.js`<br>`aosp-desktop/js/volume-dialog.js` |
| __setSwitchChecked | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 10 | `aosp-desktop/js/apps/settings-pages/a11y.js` …等 10 处 |
| __setUnlockAnimStyle | implicit-coupling | `aosp-desktop/js/main.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/main.js` |
| __settingsA11yStore | implicit-coupling | `aosp-desktop/js/apps/settings-pages/a11y.js`<br>`aosp-desktop/js/apps/settings-pages/color-motion.js`<br>`aosp-desktop/js/apps/settings-pages/daltonizer.js`<br>`aosp-desktop/js/apps/settings-pages/text-reading.js` | 5 | `aosp-desktop/js/apps/settings-pages/a11y.js` …等 5 处 |
| __settingsAccountsV833 | implicit-coupling | `aosp-desktop/js/apps/settings-pages/accounts.js` | 2 | `aosp-desktop/js/apps/settings-pages/accounts.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsAppsBridge | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 2 | `aosp-desktop/js/apps/settings-pages/apps.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsCore | implicit-coupling | `aosp-desktop/js/settings-core.js` | 11 | `aosp-desktop/js/apps/settings-pages/a11y.js` …等 11 处 |
| __settingsDisplayStore | implicit-coupling | `aosp-desktop/js/apps/settings-pages/display.js` | 1 | `aosp-desktop/js/apps/settings-pages/display.js` |
| __settingsFolderUninstall | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 1 | `aosp-desktop/js/apps/settings.js` |
| __settingsLocationV829 | implicit-coupling | `aosp-desktop/js/apps/settings-pages/location.js` | 1 | `aosp-desktop/js/apps/settings-pages/location.js` |
| __settingsMedia | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 2 | `aosp-desktop/js/apps/settings-pages/sound.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsModesV830 | implicit-coupling | `aosp-desktop/js/apps/settings-pages/modes.js` | 2 | `aosp-desktop/js/apps/settings-pages/modes.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsNotifsStore | implicit-coupling | `aosp-desktop/js/apps/settings-pages/notif.js` | 2 | `aosp-desktop/js/apps/settings-pages/notif.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsSafetyV831 | implicit-coupling | `aosp-desktop/js/apps/settings-pages/safety.js` | 2 | `aosp-desktop/js/apps/settings-pages/safety.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsSoundStore | implicit-coupling | `aosp-desktop/js/apps/settings-pages/sound.js` | 2 | `aosp-desktop/js/apps/settings-pages/sound.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsTheme | implicit-coupling | `aosp-desktop/js/apps/settings.js` | 2 | `aosp-desktop/js/apps/settings-pages/display.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsTwoPaneMount | implicit-coupling | `aosp-desktop/js/apps/settings-two-pane.js` | 2 | `aosp-desktop/js/apps/settings-two-pane.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsTwoPaneReEval | implicit-coupling | `aosp-desktop/js/apps/settings-two-pane.js` | 2 | `aosp-desktop/js/apps/settings-two-pane.js`<br>`aosp-desktop/js/apps/settings.js` |
| __settingsTwoPaneSync | implicit-coupling | `aosp-desktop/js/apps/settings-two-pane.js` | 2 | `aosp-desktop/js/apps/settings-two-pane.js`<br>`aosp-desktop/js/page-stack.js` |
| __sfx | implicit-coupling | `aosp-desktop/js/sound-haptics.js` | 2 | `aosp-desktop/js/apps/settings-pages/sound.js`<br>`aosp-desktop/js/sound-haptics.js` |
| __shareSheet | implicit-coupling | `aosp-desktop/js/share-sheet.js` | 6 | `aosp-desktop/js/all-apps.js` …等 6 处 |
| __shortcutsCore | implicit-coupling | （无赋值形态·仅读取） | 2 | `aosp-desktop/apps/shortcuts/core.js`<br>`aosp-desktop/apps/shortcuts/index.html` |
| __splitDebug | implicit-coupling | `aosp-desktop/js/split-screen.js` | 1 | `aosp-desktop/js/split-screen.js` |
| __splitDestroyParked | implicit-coupling | `aosp-desktop/js/split-screen.js` | 2 | `aosp-desktop/js/recent-apps.js`<br>`aosp-desktop/js/split-screen.js` |
| __splitE2E | implicit-coupling | `aosp-desktop/js/split-screen.js` | 1 | `aosp-desktop/js/split-screen.js` |
| __splitGestures | implicit-coupling | `aosp-desktop/js/split-screen.js` | 5 | `aosp-desktop/js/app-window.js` …等 5 处 |
| __splitGroups | implicit-coupling | `aosp-desktop/js/split-groups.js` | 1 | `aosp-desktop/js/split-groups.js` |
| __splitHasParked | implicit-coupling | `aosp-desktop/js/split-screen.js` | 1 | `aosp-desktop/js/split-screen.js` |
| __splitInfo | implicit-coupling | `aosp-desktop/js/split-screen.js` | 6 | `aosp-desktop/js/app-window.js` …等 6 处 |
| __splitPaneLiveSource | implicit-coupling | `aosp-desktop/js/split-screen.js` | 2 | `aosp-desktop/js/recent-preview.js`<br>`aosp-desktop/js/split-screen.js` |
| __splitRestoreForApp | implicit-coupling | `aosp-desktop/js/split-screen.js` | 2 | `aosp-desktop/js/app-window.js`<br>`aosp-desktop/js/split-screen.js` |
| __splitResume | implicit-coupling | `aosp-desktop/js/split-screen.js` | 2 | `aosp-desktop/js/recent-apps.js`<br>`aosp-desktop/js/split-screen.js` |
| __splitSuspend | implicit-coupling | `aosp-desktop/js/split-screen.js` | 2 | `aosp-desktop/js/recent-apps.js`<br>`aosp-desktop/js/split-screen.js` |
| __state | implicit-coupling | （无赋值形态·仅读取） | 2 | `aosp-desktop/js/apps/settings-pages/apps.js`<br>`aosp-desktop/js/apps/settings.js` |
| __stocksCore | implicit-coupling | `aosp-desktop/apps/stocks/core.js` | 2 | `aosp-desktop/apps/stocks/core.js`<br>`aosp-desktop/apps/stocks/index.html` |
| __storageStats | implicit-coupling | `aosp-desktop/js/storage-stats.js` | 4 | `aosp-desktop/js/apps/settings-two-pane.js` …等 4 处 |
| __sttCore | implicit-coupling | `aosp-desktop/js/stt-core.js` | 2 | `aosp-desktop/apps/stt/index.html`<br>`aosp-desktop/js/stt-core.js` |
| __sttDeepLink | implicit-coupling | `aosp-desktop/apps/stt/index.html` | 1 | `aosp-desktop/apps/stt/index.html` |
| __sttTest | test-hook | `aosp-desktop/apps/stt/index.html` | 1 | `aosp-desktop/apps/stt/index.html` |
| __syncIframeApp | implicit-coupling | `aosp-desktop/js/iframe-app.js`<br>`aosp-desktop/js/main.js` | 4 | `aosp-desktop/js/iframe-app.js` …等 4 处 |
| __system | sdk-facade | `aosp-desktop/js/main.js`<br>`aosp-desktop/js/pkg-sdk.js` | 41 | `aosp-desktop/apps/archive/index.html` …等 41 处 |
| __tbTransientClaim | implicit-coupling | `aosp-desktop/js/gestures.js`<br>`aosp-desktop/js/taskbar-transient.js` | 2 | `aosp-desktop/js/gestures.js`<br>`aosp-desktop/js/taskbar-transient.js` |
| __tbTransientThresholds | implicit-coupling | `aosp-desktop/js/taskbar-transient.js` | 2 | `aosp-desktop/js/gestures.js`<br>`aosp-desktop/js/taskbar-transient.js` |
| __terminalCore | implicit-coupling | `aosp-desktop/js/terminal-core.js` | 2 | `aosp-desktop/apps/terminal/index.html`<br>`aosp-desktop/js/terminal-core.js` |
| __themeColorTest | test-hook | `aosp-desktop/js/theme-engine.js` | 1 | `aosp-desktop/js/theme-engine.js` |
| __themeHueTest | test-hook | `aosp-desktop/js/theme-engine.js` | 1 | `aosp-desktop/js/theme-engine.js` |
| __themeModeTest | test-hook | `aosp-desktop/js/theme-mode.js` | 1 | `aosp-desktop/js/theme-mode.js` |
| __themePickerGesture | implicit-coupling | `aosp-desktop/js/theme-engine.js` | 1 | `aosp-desktop/js/theme-engine.js` |
| __threesCore | implicit-coupling | （无赋值形态·仅读取） | 2 | `aosp-desktop/apps/threes/core.js`<br>`aosp-desktop/apps/threes/index.html` |
| __tpNav | implicit-coupling | `aosp-desktop/js/apps/settings-two-pane.js` | 1 | `aosp-desktop/js/apps/settings-two-pane.js` |
| __tpSwipeBackActive | implicit-coupling | （无赋值形态·仅读取） | 1 | `aosp-desktop/js/apps/settings-two-pane.js` |
| __tpVisualPrevIdx | implicit-coupling | `aosp-desktop/js/apps/settings-two-pane.js` | 2 | `aosp-desktop/js/app-window.js`<br>`aosp-desktop/js/apps/settings-two-pane.js` |
| __translateCore | implicit-coupling | `aosp-desktop/apps/translate/core.js` | 2 | `aosp-desktop/apps/translate/core.js`<br>`aosp-desktop/apps/translate/index.html` |
| __tryUnlockAnim | implicit-coupling | `aosp-desktop/js/main.js` | 2 | `aosp-desktop/js/apps/settings.js`<br>`aosp-desktop/js/main.js` |
| __typingCore | implicit-coupling | `aosp-desktop/apps/typing/core.js` | 2 | `aosp-desktop/apps/typing/core.js`<br>`aosp-desktop/apps/typing/index.html` |
| __typingUI | implicit-coupling | `aosp-desktop/apps/typing/index.html` | 1 | `aosp-desktop/apps/typing/index.html` |
| __usageStore | implicit-coupling | `aosp-desktop/js/app-window.js` | 1 | `aosp-desktop/js/app-window.js` |
| __vfs | implicit-coupling | `aosp-desktop/js/vfs.js` | 10 | `aosp-desktop/apps/music/index.html` …等 10 处 |
| __videoWallpaper | implicit-coupling | `aosp-desktop/js/video-wallpaper.js` | 3 | `aosp-desktop/js/desktop-blur.js`<br>`aosp-desktop/js/theme-engine.js`<br>`aosp-desktop/js/video-wallpaper.js` |
| __videoWallpaperApply | implicit-coupling | `aosp-desktop/js/video-wallpaper.js` | 1 | `aosp-desktop/js/video-wallpaper.js` |
| __weatherCore | implicit-coupling | `aosp-desktop/apps/weather/core.js` | 2 | `aosp-desktop/apps/weather/core.js`<br>`aosp-desktop/apps/weather/index.html` |
| __wellbeingStore | implicit-coupling | `aosp-desktop/js/app-window.js` | 1 | `aosp-desktop/js/app-window.js` |
| __widgetBoard | implicit-coupling | `aosp-desktop/js/widget-board.js` | 1 | `aosp-desktop/js/widget-board.js` |
| __wordCore | implicit-coupling | `aosp-desktop/js/word-core.js` | 3 | `aosp-desktop/apps/typing/index.html`<br>`aosp-desktop/apps/word/index.html`<br>`aosp-desktop/js/word-core.js` |
| __zenDebug | implicit-coupling | `aosp-desktop/js/qs-zen.js` | 1 | `aosp-desktop/js/qs-zen.js` |

## 加载序契约与整改路线（建议③·不新造轮子）

- 定义文件与消费文件**跨文件**的名字即潜在加载序脆弱点：classic 脚本按 `<script>` 文档序同步执行，iframe 应用晚于宿主壳层；跨形态（宿主↔iframe）依赖必须走 `window.addEventListener('message')` / `__system` 总线或守卫式惰性访问器，不得顶层直读。
- 消费方整改范式（在库先例）：`alarm.mjs` instCore 注入 / `v10.36 ensureSw` 懒就绪——推广顺序按「implicit-coupling × 跨文件」子集逐名推进，每名一处惰性化即从脆弱点清单除名（届时更新本表备注）。
- 关联 #169（SDK 面）/ #226（单点实锤与修复范式）/ #230（CI 评分卡同机制）/ #156（兄弟引用断言同机制）。

