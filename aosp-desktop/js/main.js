// ==================== main.js — 入口：初始化 DOM、绑定事件、启动渲染 ====================

import { dom, initDOM } from './dom.js';
import { state } from './state.js';
import { renderDesktopPages, initResponsiveGrid, beginLiveSwipe, moveLiveSwipe, settleLiveSwipe } from './desktop.js';
// v9.94 #102：Launcher3 PagedView 常量单一真源（意图判定 16dp——旧自定 12px 退役）
import { PAGED_VIEW } from './aosp/paged-view.js';
import { updateDynamicIcons, updateClock } from './dynamic-icons.js';
import {
  initWallpaper, triggerWallpaperSelect, triggerFontSelect,
  getWallpaperPushURL, getFontURL, getFontName, getFontWeights, getHue, getPalette,
  restoreWallpaper, restoreFont,
} from './wallpaper.js';
import { onDown, onMove, onUp, initGestures } from './gestures.js';
import { popSubPage, pushSubPage } from './page-stack.js';
import { initFolder } from './folder.js';
import { restoreApp, exitEditMode, removeAppFromDesktop } from './drag-reorder.js';
import { switchDesktopPage } from './desktop.js';
import { initStatusBar } from './status-bar.js';
import { initQuickSettings, renderQuickSettingsGrid } from './quick-settings.js';
import { initTileBounce } from './tile-bounce.js'; // v7.93：磁贴按压 bounce 联动（Bounceable 体系）
import { backPill } from './back-pill.js'; // v8.21 #42：预测性返回 pill（A17 BackPanel 权威移植）
import { initVolumeDialog } from './volume-dialog.js'; // v7.88：音量键对话框（volume_dialog.xml 1:1）
import { initNotifications } from './notifications.js';
import { initBubbles } from './bubbles.js'; // v10.56 #91：气泡角标 + 展开小窗 + 展开期通知抑制（Bubble 一期）
import { initPullDownGesture, isPullPanelsActive, closePullPanels } from './pull-down-gesture.js';
import { initDualShade, registerClassicCloser } from './dual-shade.js';
import { initMediaHost } from './media-host.js';
import { initPerformanceAndShortcuts } from './performance.js';
import { initSearchService, rebuildSearchIndex } from './search-service.js';
import { initAtAGlance } from './at-a-glance.js';
// v8.59 #67：桌面 widget 系统（widgetpicker 对标 —— 选择器/拖放落位/数据源绑定/持久化）
import { initWidgetBoard } from './widget-board.js';
import { initContextMenu } from './context-menu.js';
import { initThemeEngine, getCurrentThemeHue, applyThemeHue } from './theme-engine.js';
import { initOneHanded } from './one-handed.js'; // v9.94 #204：单手模式（AOSP OneHanded 全机制）
import { initRecentApps, openRecentApps } from './recent-apps.js';
import { initSideBubble } from './sidebubble.js'; // v10.56 #253：三段手势侧边栏小窗（弧形液滴→分离小球→松手呼出，WO2026108297A1 思路提取自创实现）
import { initAllApps, openAllApps, closeAllApps } from './all-apps.js'; // v8.58 #66：应用抽屉 allapps（Launcher3 对标）
import { initSplitGroups } from './split-groups.js'; // v7.33：分屏组合托盘（多组持久化 + 桌面组合图标）
import { syncIframeTheme } from './iframe-app.js';
import { getProceduralSnapshotURL } from './procedural-wallpaper.js';
import { initLockScreen, getUnlockAnimStyle, setUnlockAnimStyle, lockNow } from './lock-screen.js';
import { closeApp } from './app-window.js';
import { showSystemToast } from './quick-settings.js';
import { initThemeMode } from './theme-mode.js';
import { applyA11yPersisted } from './a11y-apply.js'; // v10.56 #105：无障碍基线开机应用（属性通道/filter 合成/缩放）
import { initVideoWallpaper } from './video-wallpaper.js';
import { refreshBlurSnapshot } from './desktop-blur.js';
import { initAppBus, flushPendingForIframe, broadcastSystem } from './app-bus.js';
import { initPermissions } from './permissions.js';
import { initialApps } from './apps-data.js';
import { initSoundHaptics } from './sound-haptics.js';
import { initProfiles } from './profiles.js';
import './m3-controls.js';
import './m3e.js'; // v7.72 M3 Expressive 组件内核（LoadingIndicator 引擎 + 沙箱桥）
import { initChargingRipple } from './charging-ripple.js'; // v7.74 issue #9：SystemUI 充电涟漪（1:1 移植）
import { initFocus } from './focus.js';
import { initStorageStats } from './storage-stats.js';
import { initDevOptions } from './dev-options.js';
import { initVfs } from './vfs.js';
import { initClipboard } from './clipboard.js';
import { initClipboardOverlay } from './clipboard-overlay-ui.js'; // v9.94 #95：剪贴板预览浮层（A12+ Clipboard Overlay）
import { initAod } from './aod-ui.js'; // v9.94 #35：AOD 息屏常显（doze 语义，闲置/熄屏入口单源）
// v7.53：桌面偏好单一真源（副作用 import：注册 getGridColumns 取值桥 __effGridCols，
// 必须先于首次 renderDesktopPages 求值）+ Dock + 真小窗
import './desktop-prefs.js';
import { initDock } from './dock.js';
import { initTaskbar } from './taskbar.js'; // v8.60 #72：平板任务栏（与 Dock 互斥）
import { initTransientTaskbar } from './taskbar-transient.js'; // v8.62 #74：Transient Taskbar 悬浮任务栏（#72 二期）
import { initMiniWindow } from './mini-window.js';
// v7.19 应用互联：系统分享面板 + 应用深链路由（SHARE_OPEN / OPEN_APP）
import { initShareSheet } from './share-sheet.js';
import { initNavBar } from './nav-bar.js';
// v7.28 预览式返回：iframe 应用 PB 状态记账入口（投递路由见 iframe-pb.js / gestures.js）
import { handlePBMessage } from './iframe-pb.js';
import { registerModuleBack } from './module-back.js';
// v7.41（Issue #4 采纳）：AOSP 滚动体验（Stretch/Glow + FastScroller）与 M3E 点击涟漪
import { initScrollFx } from './scroll-fx.js';
import { initRippleFx } from './ripple-fx.js';
// v7.57（issue #8）：切后台回前台渲染自愈（rAF 链心跳复活 + 桌面残留复位）
import { initVisibilityHeal } from './visibility-heal.js';
import { installHistoryGuard } from './history-guard-core.js'; // v10.56 #218：浏览器历史导航守卫（触控板横扫/AOSP 侧滑劫持壳页）
// files 模块应用页内返回消费器（目录上行 + 手势卡式；实例桥 __filesPB 由应用实例
// IIFE 暴露 —— 注册放宿主侧 main.js：应用定义文件不 import 依赖 state 的宿主模块）
registerModuleBack('files', {
  canBack: () => !!(window.__filesPB && window.__filesPB.canBack()),
  triggerBack: () => { if (window.__filesPB) window.__filesPB.triggerBack(); },
  // v7.41：转发方向/纵向位移（与 iframe PB 同协议 —— 卡片跟手方向+上下跟随）
  beginGesture: (dir) => { if (window.__filesPB) window.__filesPB.beginGesture(dir); },
  progressGesture: (dx, dy) => { if (window.__filesPB) window.__filesPB.progressGesture(dx, dy); },
  endGesture: (commit, vx) => { if (window.__filesPB) window.__filesPB.endGesture(commit, vx); },
});

// ==================== 全局禁用系统右键菜单与图片系统拖拽 ====================
window.addEventListener('contextmenu', (e) => {
  e.preventDefault();
}, { passive: false });

window.addEventListener('dragstart', (e) => {
  e.preventDefault();
}, { passive: false });

// ==================== 初始化 ====================

// v10.56 #218：历史导航守卫最早安装（先于一切 boot——触控板横扫在启动窗内也可能发生）。
// 桌面文档自身 + iframe 内运行时同源 parent（部署档 root shell 是手势实际作用的顶层文档）双装。
installHistoryGuard(window, window.history);
if (window.self !== window.top) {
  try {
    if (window.parent && window.parent.history) installHistoryGuard(window.parent, window.parent.history);
  } catch (e) { /* 跨域 parent：静默跳过（部署档恒同源） */ }
}
initDOM();
initStatusBar();
initSoundHaptics(); // 系统音效 + 触感门控：尽早安装 navigator.vibrate 包装，后续模块的振动调用全部受开关管辖
initThemeMode();   // 外观模式：先于面板渲染，避免首帧闪色
applyA11yPersisted(); // v10.56 #105：无障碍设置开机应用（v8.02 RBC 仅开页应用的缺口修复；滤镜 defs 幂等注入先于一切 filter 消费）
initWallpaper();
initFolder();
initGestures();
initQuickSettings();
initTileBounce(); // v7.93：QS 磁贴按压联动（同行邻居挤压/让位，Bounceable.kt 同构）
backPill.init(); // v8.21 #42：预测性返回 pill（DOM 挂载，gestures.js 手势链驱动）
initVolumeDialog(); // v7.88：音量键触发竖置音量面板（Shade/QS 无音量滑块，QuickSettingsShadeOverlay 同构）
initOneHanded(); // v9.94 #204：单手模式窗口钩子（__oneHanded——quick-settings 磁贴 / nav-bar 手势零 import 消费；事件驱动无序依赖，initVolumeDialog 后保持 v7.88 启动序列契约）
initVideoWallpaper();
initChargingRipple(); // v7.74：充电沿 → SystemUI 充电涟漪（WebGL2，reduced-motion/无 WebGL2 静默跳过）
initNotifications();
initBubbles(); // v10.56 #91：须在 initNotifications 后（首次对账读通知 Feed；DOM 板自挂载）
initAod(); // v9.94 #35：AOD 控制器 + 全局活动监听 + 设置变更跟随（零 rAF）
initPullDownGesture();
initPerformanceAndShortcuts();
initSearchService();
initAtAGlance();
initContextMenu();
initThemeEngine();
initRecentApps();
initSideBubble(); // v10.56 #253：三段手势侧边栏小窗（须在 initRecentApps 后——侧边栏最近应用列读其单源；手势仲裁经 isSideBubbleActive() 让位 gestures.js，事件驱动零环依赖）
initAllApps(); // v8.58 #66：应用抽屉钩子（__allApps.open/close/isActive）
initSplitGroups(); // v7.33：分屏组合托盘自举（localStorage 恢复 + 桌面渲染）
// 三键导航传统模式（融合手势：开启后手势引擎依旧全速运作）
initNavBar();
// 应用间通信总线 + 统一权限系统（跨应用联动的基座，详见 js/app-bus.js / js/permissions.js）
initAppBus();
// v10.56 #209：DND 生效态翻转 → app-bus 系统广播 dnd/changed（iframe 侧可观测；
// quick-settings applyDndEffective 发 dnd-changed DOM 事件，此处桥接零环依赖）
document.addEventListener('dnd-changed', (e) => {
  try { broadcastSystem('dnd/changed', { active: !!(e.detail && e.detail.active) }); } catch (err) { /* 非浏览器环境静默 */ }
});
initPermissions();
initShareSheet();
initVisibilityHeal(); // v7.57：切后台回前台自愈（无副作用，尽早接线覆盖全部后续动画路径）
// 批次三：虚拟文件系统 + 全局剪贴板（数据层基座；vfs 桥接依赖总线的实例容器标记，置于其后）
initVfs();
initClipboard();
initClipboardOverlay(); // v9.94 #95：剪贴板预览浮层（消费 clipboard subscribe 广播，数据层零触碰）
// v7.52：安装包系统 —— 启动期把已安装包挂回桌面（图标注册 + initialApps + 分页），
// 并注册 window.__pkgInstallerAPI；异步不阻塞首帧，挂载完成后重渲染 + 重建搜索索引
import('./pkg/pkg-registry.js').then(async ({ initInstaller, providePermissionMeta }) => {
  providePermissionMeta(window.__permissions ? window.__permissions.PERMISSION_META : null);
  const { added } = await initInstaller();
  if (added > 0) {
    renderDesktopPages();
    rebuildSearchIndex();
  }
  window.dispatchEvent(new Event('pkg-installer-ready'));
}).catch(() => {});
// 批次二：多模式（快照依赖主题引擎/壁纸模块就绪）、存储统计、开发者选项
initProfiles();
initFocus(); // 番茄钟专注模式（批次四）：Focus 磁贴 + 自动勿扰 + 阶段通知
initStorageStats(initialApps);
initDevOptions();
// v7.41（Issue #4 采纳）：AOSP 滚动体验（Stretch/Glow + FastScroller 滑动条）
// 与 M3E 点击涟漪 —— 均为文档级委托/观察器自举，无顺序依赖；
// 涟漪层依赖 document.body（入口脚本执行时已在 DOM 内）
initScrollFx();
initRippleFx();
// v7.53：Dock（渲染 + macOS 效果接线；占位空间同步经 CSS 变量级联）与真小窗引擎
initDock();
initTaskbar(); // v8.60 #72：平板任务栏（断点 ≥768 与 Dock 互斥切换；须在 initDock 后）
initTransientTaskbar(); // v8.62 #74：Transient Taskbar（须在 initTaskbar 后——常驻栏在场互让判定依赖 #72 DOM）
initMiniWindow();

// A17：ShadeMode.Dual 分家模式（config_dualShadeEnabledByDefault=true 出厂默认；长按 QS 齿轮或 URL ?shadeMode= 切换）。
// 置于初始化链末端：内部 applyMode 已 try/catch 防护，绝不能中断前面的启动序列
initDualShade();
registerClassicCloser(() => { if (isPullPanelsActive()) closePullPanels(); closeAllApps(); }); // v8.58：shade 开启同步收抽屉（状态机单态语义）

// v8.15 #37：媒体卡单源投影协调器（AOSP MediaCarouselController 单实例 reparent 语义）。
// 依赖 initDualShade 已写入 body[data-shade-mode]；dual 下通知侧媒体卡被
// CSS 结构性压制，classic（v11.50 起全断点手风琴）场景轨两场景各一卡由场景互斥天然不双显
initMediaHost();

// 外观模式变化时同步刷新快捷设置磁贴（深色模式磁贴跟随实际外观）；
// v7.26「MD3 贯穿始终」：同时重跑 applyThemeHue —— 宿主 inline 令牌与全部
// iframe 的注入样式 / data-theme-mode / postMessage 按新外观模式刷新，
// 子应用（共享令牌层 _shared/md3-tokens.css）随之切换浅/深方案。
window.__onThemeModeChanged = () => {
  try { renderQuickSettingsGrid(); } catch (e) {}
  try { applyThemeHue(getCurrentThemeHue(), false); } catch (e) {}
};

// v7.27：图标体系调试探针（E2E 源码版/dist 版通用 —— dist 为哈希捆绑无源码模块路径，
// 与 __themeHueTest 同惯例；app-icons 为零依赖纯数据模块，静态导入无环；
// 仅只读，不参与任何运行时逻辑）
import { APP_ICONS, getAppIconSVG } from './app-icons.js';
window.__appIconProbe = {
  ids: Object.keys(APP_ICONS),
  svg: (id) => APP_ICONS[id] || getAppIconSVG(id),
};

// 从 localStorage 恢复壁纸和字体
restoreWallpaper().then(() => refreshBlurSnapshot(true)); // 壁纸就绪后预烘焙毛玻璃快照
restoreFont();

// 响应式网格：旋转/跨档位缩放时重排图标
initResponsiveGrid();

// 初始化锁屏界面（默认展示；?nolock=1 跳过）
initLockScreen();
window.__getUnlockAnimStyle = getUnlockAnimStyle;
window.__setUnlockAnimStyle = setUnlockAnimStyle;
// v7.13：供设置页「立即体验」按钮直达锁屏（与快捷设置锁定磁贴同一入口）
window.__lockNow = lockNow;
// v7.13：设置页「立即锁屏体验」—— 若有前台应用先回桌面（关闭动画遮盖下完成），
// 稍候再上锁，确保解锁后用户看到的是桌面入场动效而非残留的应用窗口
window.__tryUnlockAnim = function () {
  if (state.isOpen && !state.isClosing) {
    closeApp(0, -600, -2);
    setTimeout(() => {
      // #232 同族守卫：500ms 上锁回调不越测试环境拆除窗口（与壁纸刷新位点同律，生产恒真零行为变化）
      if (typeof window === 'undefined' || typeof document === 'undefined') return;
      lockNow();
    }, 500);
  } else {
    lockNow();
  }
};
// 壁纸恢复是异步的：延迟再刷新一次锁屏壁纸层，确保首次锁屏也拿到正确壁纸
setTimeout(() => {
  // #232 第三位点（CI run 491/502 实锤，v10.57）：测试环境拆除后本回调仍在 Node 层触发
  // —— window is not defined → ReferenceError → vitest Unhandled Error → 门禁红连坐部署。
  // typeof 守卫对齐 v232/v235 teardown 同族范式（v7.70 dynamic-icons 同款）：生产环境恒真零行为变化。
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__lockTest && window.__lockTest.isLocked()) {
    const lockEl = document.getElementById('lockScreen');
    if (lockEl) {
      const proc = getProceduralSnapshotURL();
      const layer = lockEl.querySelector('.lock-wallpaper');
      if (layer) {
        if (proc) {
          layer.style.backgroundImage = `url("${proc}")`;
        } else {
          const desktop = document.getElementById('desktop');
          const bg = desktop ? getComputedStyle(desktop).backgroundImage : 'none';
          if (bg && bg !== 'none') layer.style.backgroundImage = bg;
        }
      }
    }
  }
}, 1200);

// 动态图标：事件驱动 1Hz 自续约（v7.34 起不再永续 rAF，空闲零开销）
updateDynamicIcons();

// 首次渲染桌面
renderDesktopPages();
// v8.59 #67：widget 板初始化（首渲染后挂载 —— MutationObserver 接管后续网格重建跟随）
initWidgetBoard();

// ==================== 暴露全局函数（供 HTML inline onclick 使用） ====================

window.pushSubPage = pushSubPage;
window.popSubPage = popSubPage;
window.triggerWallpaperSelect = triggerWallpaperSelect;
window.triggerFontSelect = triggerFontSelect;
window.showSystemToast = showSystemToast;

// fix(P3)：演示型死按钮统一反馈 —— appstore/map/mail/facetime 等演示应用内
// 多处按钮无任何监听器，点击零反馈（用户无法区分「坏了」还是「没做」）。
// 模板里以 onclick="__demoAction('xxx')" 接入，统一走系统 toast。
window.__demoAction = function (label) {
  try {
    window.showSystemToast(label ? `「${label}」为演示功能，暂未开放` : '演示功能，暂未开放');
  } catch (e) { /* toast 不可用时静默 */ }
};

// 全局手势穿透桥接（支持沙箱应用直接调用父级手势引擎）
function dispatchGesture(type, x, y, extra) {
  if (type === 'down') {
    onDown(x, y, extra || 'BOTTOM');
  } else if (type === 'move') {
    onMove(x, y);
  } else if (type === 'up') {
    onUp();
  }
}

window.__handleIframeGesture = function(type, x, y, extra) {
  dispatchGesture(type, x, y, extra);
};

/**
 * iframe 加载完成后，将当前壁纸和字体同步到 iframe 应用。
 * 同时注入 message 监听器与手势穿透监听器，使底部小白条手势在沙箱应用中同样拥有 100% 灵敏度。
 */
window.__syncIframeApp = function(iframe) {
  syncIframeTheme(iframe);

  // 推送当前壁纸（视频壁纸时为当前帧快照，否则为静态壁纸 URL）
  const wpURL = getWallpaperPushURL();
  if (wpURL) {
    try { iframe.contentWindow.postMessage({ type: 'set-wallpaper', url: wpURL }, '*'); } catch (e) {}
  }
  // 程序化动态壁纸：iframe 内以静态快照呈现（应用内无需实时动画）
  const procSnap = getProceduralSnapshotURL();
  if (procSnap) {
    try { iframe.contentWindow.postMessage({ type: 'set-wallpaper', url: procSnap }, '*'); } catch (e) {}
  }
  // 推送当前字体（v9.94 #187：携带多字重清单，iframe 侧逐档 @font-face）
  const fontURL = getFontURL();
  const fontName = getFontName();
  if (fontURL && fontName) {
    const fw = getFontWeights();
    try { iframe.contentWindow.postMessage({ type: 'set-font', url: fontURL, name: fontName, weights: fw && fw.length ? fw : undefined }, '*'); } catch (e) {}
  }
  // 推送当前主题色
  // fix(v7.25)：改用 theme-engine 单一真源 —— wallpaper.js 的 currentHue 只在初始化时
  // 从 localStorage 读取，运行期切壁纸（applyThemeHue）不会回写它，会造成双源不同步：
  // 应用重载后本函数按旧值补发 set-theme-hue，覆盖掉用户刚切的新主题色
  const hue = getCurrentThemeHue();
  try { iframe.contentWindow.postMessage({ type: 'set-theme-hue', hue }, '*'); } catch (e) {}
  // 推送完整配色方案
  const palette = getPalette();
  if (palette) {
    try { iframe.contentWindow.postMessage({ type: 'set-palette', palette }, '*'); } catch (e) {}
  }

  // 应用总线：实例挂载完成，补投递排队中的跨应用消息（便签→信息、相机→相册等）
  try { flushPendingForIframe(iframe); } catch (e) {}

  // 注入监听脚本与手势穿透脚本 —— 按文档幂等注入（fix(v7.19)：SDK 注入竞态）。
  // 旧版用 per-iframe 的 dataset.injected 守卫：创建期调用若打进 about:blank（导航
  // 未提交），标记已置位而注入随 about:blank 一起丢弃；真实文档 onload 再调时早退，
  // __system SDK 永久丢失 —— 重开后的应用失去 emit/notify/fs/clipboard/openApp 全部
  // 系统能力（E2E 实证：重开快捷指令后深链静默失效）。改为 per-document 标记后，
  // about:blank 与真实文档各注入一次，两种时序（先 about:blank / 先真实文档）都正确。
  // v10.56 #183 二期：整体 try 护栏 —— 外部应用（#172 ext- 轻量壳）iframe 直载跨域
  // Pages 站点，contentDocument / contentWindow.document 对跨域帧抛 SecurityError；
  // 内置与包应用同源不受影响（守卫零成本），跨域帧跳过注入即正确语义（SDK 本就不可注入）。
  let iDoc = null;
  try {
    iDoc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
  } catch (e) { return; /* 跨域帧：SDK 不可注入，静默跳过（外部应用轻量壳边界 #172） */ }
  if (!iDoc || iDoc.__md3SdkInjected) return;
  iDoc.__md3SdkInjected = true;
  try {
    const script = iDoc.createElement('script');
    script.textContent = `
      (function() {
        // v7.52：安装包应用由 sw.js 头注 pkg-sdk.js（先于包内脚本）—— 检测到即幂等跳过
        // 本次注入，避免 __system 重复定义与手势转发双监听（内置应用无此标记，照常注入）
        if (window.__pkgSdkInstalled) return;
        window.addEventListener('contextmenu', function(e) { e.preventDefault(); }, { passive: false });
        window.addEventListener('dragstart', function(e) { e.preventDefault(); }, { passive: false });

        // ---------- 应用间通信总线 / 系统服务 SDK（由桌面注入，详见 js/app-bus.js） ----------
        // 子应用通过 window.__system 以最小成本接入：跨应用事件、统一通知、统一权限
        if (!window.__system) {
          window.__system = {
            // 定向投递：target 传应用 id（如 'msg'）；不传则广播给全部活跃应用
            emit: function(event, payload, target) {
              try { window.parent.postMessage({ type: 'BUS_EMIT', event: event, payload: payload, target: target }, '*'); } catch (e) {}
            },
            broadcast: function(event, payload) { window.__system.emit(event, payload); },
            // v7.19 系统分享面板：拉起桌面级分享 UI（目标按内容自动过滤，见 share-sheet.js）
            share: function(p) {
              try { window.parent.postMessage({ type: 'SHARE_OPEN', payload: p || {} }, '*'); } catch (e) {}
            },
            // v7.19 应用深链：打开应用并可选携带动作（先排队投递、挂载后补投 → 打开即动作）
            openApp: function(appId, opts) {
              try {
                window.parent.postMessage({
                  type: 'OPEN_APP', appId: appId,
                  event: opts && opts.event, payload: opts && opts.payload
                }, '*');
              } catch (e) {}
            },
            // 统一通知：桌面 notifications.js 渲染 Heads-up 横幅 + 进通知中心
            notify: function(p) {
              try { window.parent.postMessage({ type: 'NOTIFY', payload: p }, '*'); } catch (e) {}
            },
            // v10.56 #209 DND 桥：子应用程序化请求勿扰（bedtime 睡眠模式同款）——
            // 宿主 quick-settings setDndExternalSource 单一真源零迁移；get 回包 {active, sources}
            dnd: {
              set: function(active, source, effects) {
                try { window.parent.postMessage({ type: 'DND_SET', active: !!active, source: String(source || 'app'), effects: effects || null }, '*'); } catch (e) {}
              },
              get: function() {
                return new Promise(function(resolve) {
                  var rid = 'dnd' + Date.now() + Math.random().toString(36).slice(2, 7);
                  var done = false;
                  function onMsg(e) {
                    var d = e.data;
                    if (d && d.type === 'DND_RESULT' && d.requestId === rid && !done) {
                      done = true;
                      window.removeEventListener('message', onMsg);
                      resolve({ active: !!d.active, sources: d.sources || [] });
                    }
                  }
                  window.addEventListener('message', onMsg);
                  try { window.parent.postMessage({ type: 'DND_GET', requestId: rid }, '*'); } catch (err) { done = true; resolve({ active: false, sources: [] }); return; }
                  // 兑底：桌面无响应（旧版本/独立打开）→ 返回关态，不悬挂 Promise
                  setTimeout(function() { if (!done) { done = true; window.removeEventListener('message', onMsg); resolve({ active: false, sources: [] }); } }, 1200);
                });
              }
            },
            // 统一权限：桌面 permissions.js 弹出 MD3 对话框，resolve(true/false)
            requestPermission: function(name) {
              return new Promise(function(resolve) {
                var settled = false;
                var acknowledged = false;
                function done(v) {
                  if (settled) return;
                  settled = true;
                  window.removeEventListener('message', onMsg);
                  resolve(!!v);
                }
                var rid = 'perm' + Date.now() + Math.random().toString(36).slice(2, 7);
                function onMsg(e) {
                  var d = e.data;
                  if (!d || d.requestId !== rid) return;
                  if (d.type === 'PERMISSION_ACK') { acknowledged = true; }
                  else if (d.type === 'PERMISSION_RESULT') { done(d.granted); }
                }
                window.addEventListener('message', onMsg);
                try {
                  window.parent.postMessage({ type: 'REQUEST_PERMISSION', requestId: rid, permission: name }, '*');
                } catch (err) { done(true); return; }
                // 兜底：桌面无权限服务（旧版本/独立打开）→ ACK 未至则放行，不阻塞子应用
                setTimeout(function() { if (!acknowledged) done(true); }, 1200);
              });
            },
            // #217：权限态只读查询（getPermissionState 五态透传）—— 授权后联动数据源刷新的前置
            // 探针。零对话框弹出（只读语义，与 requestPermission 询问严格分离）；
            // 旧桌面 / 独立打开 → resolve(null)，消费端按「不可判定」零打扰跳过。
            getPermissionState: function(name) {
              return new Promise(function(resolve) {
                var settled = false;
                function done(v) {
                  if (settled) return;
                  settled = true;
                  window.removeEventListener('message', onMsg);
                  resolve(v);
                }
                var rid = 'permst' + Date.now() + Math.random().toString(36).slice(2, 7);
                function onMsg(e) {
                  var d = e.data;
                  if (!d || d.requestId !== rid || d.type !== 'PERMISSION_STATE_RESULT') return;
                  done(typeof d.state === 'string' ? d.state : null);
                }
                window.addEventListener('message', onMsg);
                try {
                  window.parent.postMessage({ type: 'REQUEST_PERMISSION_STATE', requestId: rid, permission: name }, '*');
                } catch (err) { done(null); return; }
                setTimeout(function() { done(null); }, 1200);
              });
            },
            // #195 二期：照片组访问态查询（部分授权 ACL）—— 桌面回包
            // { type:'PHOTO_ACCESS', requestId, mode:'all'|'selected'|'none', selected:[...] }
            getPhotoAccess: function() {
              return new Promise(function(resolve) {
                var settled = false;
                function done(v) {
                  if (settled) return;
                  settled = true;
                  window.removeEventListener('message', onMsg);
                  resolve(v);
                }
                var rid = 'acl' + Date.now() + Math.random().toString(36).slice(2, 7);
                function onMsg(e) {
                  var d = e.data;
                  if (!d || d.requestId !== rid || d.type !== 'PHOTO_ACCESS') return;
                  done({ mode: d.mode || 'none', selected: Array.isArray(d.selected) ? d.selected : [] });
                }
                window.addEventListener('message', onMsg);
                try {
                  window.parent.postMessage({ type: 'GET_PHOTO_ACCESS', requestId: rid }, '*');
                } catch (err) { done({ mode: 'all', selected: [] }); return; }
                // 兜底：桌面无权限服务（旧版本/独立打开）→ 全量放行，不阻塞相册
                setTimeout(function() { done({ mode: 'all', selected: [] }); }, 1200);
              });
            },
            // #195 二期：own contribution 上报 —— 应用写入 VFS /photos/ 的文件自动追加进 ACL
            //（AOSP「应用自产媒体对自身恒可见」同构；仅部分授权态桌面侧会追加；requestId
            // 为桌面监听器统一守卫必需，ACK（PHOTO_CONTRIBUTED_ACK）回执可选消费）
            notifyPhotoContributed: function(names) {
              try {
                var rid = 'contrib' + Date.now() + Math.random().toString(36).slice(2, 7);
                window.parent.postMessage({ type: 'PHOTO_CONTRIBUTED', requestId: rid, names: Array.isArray(names) ? names : [names] }, '*');
              } catch (err) {}
            }
          };
        }

        // ---------- 批次三：虚拟文件系统 / 全局剪贴板（桌面 vfs.js / clipboard.js 承接） ----------
        // promise 化的请求应答助手：桌面回包 { type:'*_RESULT', requestId, ... }
        function bridgeRequest(msgType, resultType, body, timeoutMs) {
          return new Promise(function(resolve) {
            var settled = false;
            var rid = 'fs' + Date.now() + Math.random().toString(36).slice(2, 8);
            function onMsg(e) {
              var d = e.data;
              if (!d || d.requestId !== rid || d.type !== resultType) return;
              settled = true;
              window.removeEventListener('message', onMsg);
              resolve(d);
            }
            window.addEventListener('message', onMsg);
            try {
              window.parent.postMessage(Object.assign({ type: msgType, requestId: rid }, body), '*');
            } catch (err) { settled = true; window.removeEventListener('message', onMsg); resolve({ ok: false, error: 'postMessage 失败' }); return; }
            setTimeout(function() {
              if (!settled) { settled = true; window.removeEventListener('message', onMsg); resolve({ ok: false, error: '桌面无响应' }); }
            }, timeoutMs || 6000);
          });
        }
        if (window.__system && !window.__system.fs) {
          // 虚拟文件系统：write(path, data) 的 data 支持字符串/dataURL/Blob；read 返回 { meta, blob, text }
          window.__system.fs = {
            write: function(path, data, opts) {
              return bridgeRequest('FS_REQUEST', 'FS_RESULT', { op: 'write', args: { path: path, data: data, mime: opts && opts.mime } }).then(function(r) { return r.ok ? r.data : Promise.reject(new Error(r.error || '写入失败')); });
            },
            read: function(path) {
              return bridgeRequest('FS_REQUEST', 'FS_RESULT', { op: 'read', args: { path: path } }).then(function(r) { return r.ok ? r.data : null; });
            },
            list: function(path) {
              return bridgeRequest('FS_REQUEST', 'FS_RESULT', { op: 'list', args: { path: path } }).then(function(r) { return (r.ok && r.data && r.data.entries) ? r.data.entries : []; });
            },
            del: function(path) {
              return bridgeRequest('FS_REQUEST', 'FS_RESULT', { op: 'del', args: { path: path } }).then(function(r) { return r.ok; });
            },
            mkdir: function(path) {
              return bridgeRequest('FS_REQUEST', 'FS_RESULT', { op: 'mkdir', args: { path: path } }).then(function(r) { return r.ok; });
            },
            move: function(from, to) {
              return bridgeRequest('FS_REQUEST', 'FS_RESULT', { op: 'move', args: { from: from, to: to } }).then(function(r) { return r.ok ? r.data : null; });
            },
            exists: function(path) {
              return bridgeRequest('FS_REQUEST', 'FS_RESULT', { op: 'exists', args: { path: path } }).then(function(r) { return !!(r.ok && r.data && r.data.exists); });
            },
            url: function(path) {
              return bridgeRequest('FS_REQUEST', 'FS_RESULT', { op: 'url', args: { path: path } }).then(function(r) { return (r.ok && r.data) ? r.data.url : null; });
            }
          };
          // 全局剪贴板：write({ text }) 写入并镜像系统剪贴板；read() 返回内部载荷
          window.__system.clipboard = {
            write: function(payload) {
              return bridgeRequest('CLIPBOARD_WRITE', 'CLIPBOARD_RESULT', { payload: payload }, 3000).then(function(r) { return !!r.ok; });
            },
            read: function() {
              return bridgeRequest('CLIPBOARD_READ', 'CLIPBOARD_RESULT', {}, 3000).then(function(r) { return r.payload || null; });
            }
          };
          // 通知宿主子应用：SDK 就绪（此前启动的应用可监听该事件延迟初始化）
          try { window.dispatchEvent(new Event('__system-ready')); } catch (err) {}
        }

        // ---------- #169 生命周期事件面：统一订阅 API（v9.94） ----------
        // Android Activity 生命周期概念移植：桌面广播 system/lifecycle
        // （phase: resumed/paused/closed，payload { phase, appId }，from='system'，
        // 经 app-bus broadcastSystem 静默投递——不代发通知横幅）。子应用
        // __system.on(event, fn) 统一订阅 BUS_DELIVER 事件流（替代各应用手挂
        // window message 监听过滤 BUS_DELIVER 的样板）；on() 返回退订函数，
        // off(event, fn) 显式退订。SDK 丢失修复记录见上方 fix(v7.19) per-document 注入标记。
        if (window.__system && !window.__system.on) {
          window.__system.__listeners = {};
          window.__system.on = function(event, handler) {
            if (typeof event !== 'string' || typeof handler !== 'function') return function() {};
            if (!window.__system.__listeners[event]) window.__system.__listeners[event] = [];
            window.__system.__listeners[event].push(handler);
            if (!window.__system.__busHooked) {
              window.__system.__busHooked = true;
              window.addEventListener('message', function(e) {
                var d = e.data;
                if (!d || d.type !== 'BUS_DELIVER' || !d.event) return;
                var list = (window.__system.__listeners[d.event] || []).slice();
                for (var i = 0; i < list.length; i++) { try { list[i](d.payload, d.from); } catch (err) {} }
              });
            }
            return function() { window.__system.off(event, handler); };
          };
          window.__system.off = function(event, handler) {
            var list = window.__system.__listeners && window.__system.__listeners[event];
            if (!list) return;
            var i = list.indexOf(handler);
            if (i !== -1) list.splice(i, 1);
          };
        }

        // ---------- 底部手势敏捷转发 (针对沙箱应用的零延迟穿透) ----------
        var isTrackingBottom = false;
        var startX = 0, startY = 0;

        function forwardGesture(type, x, y, extra) {
          try {
            if (window.parent && window.parent.__handleIframeGesture) {
              window.parent.__handleIframeGesture(type, x, y, extra);
            } else {
              window.parent.postMessage({ type: 'iframe-gesture', gestureType: type, x: x, y: y, extra: extra }, '*');
            }
          } catch (e) {
            try {
              window.parent.postMessage({ type: 'iframe-gesture', gestureType: type, x: x, y: y, extra: extra }, '*');
            } catch (err) {}
          }
        }

        window.addEventListener('touchstart', function(e) {
          if (!e.touches || !e.touches[0]) return;
          var t = e.touches[0];
          var screenH = window.innerHeight;
          var screenW = window.innerWidth;
          // 判定是否触碰到底部 68px 区域或左右边缘 36px 区域
          if (t.clientY > screenH - 68) {
            isTrackingBottom = true;
            startX = t.clientX;
            startY = t.clientY;
            forwardGesture('down', t.clientX, t.clientY, 'BOTTOM');
          } else if (t.clientX < 36) {
            forwardGesture('down', t.clientX, t.clientY, 'EDGE_LEFT');
          } else if (t.clientX > screenW - 36) {
            forwardGesture('down', t.clientX, t.clientY, 'EDGE_RIGHT');
          } else {
            isTrackingBottom = false;
          }
        }, { passive: true });

        window.addEventListener('touchmove', function(e) {
          if (!isTrackingBottom || !e.touches || !e.touches[0]) return;
          var t = e.touches[0];
          var dy = startY - t.clientY;
          if (dy > 6 && e.cancelable) {
            e.preventDefault();
          }
          forwardGesture('move', t.clientX, t.clientY);
        }, { passive: false });

        window.addEventListener('touchend', function(e) {
          if (isTrackingBottom) {
            isTrackingBottom = false;
            forwardGesture('up');
          }
        }, { passive: true });

        window.addEventListener('touchcancel', function(e) {
          if (isTrackingBottom) {
            isTrackingBottom = false;
            forwardGesture('up');
          }
        }, { passive: true });

        // 鼠标在桌面端模拟手势
        window.addEventListener('mousedown', function(e) {
          if (e.clientY > window.innerHeight - 68) {
            isTrackingBottom = true;
            forwardGesture('down', e.clientX, e.clientY, 'BOTTOM');
          }
        });
        window.addEventListener('mousemove', function(e) {
          if (isTrackingBottom) {
            forwardGesture('move', e.clientX, e.clientY);
          }
        });
        window.addEventListener('mouseup', function(e) {
          if (isTrackingBottom) {
            isTrackingBottom = false;
            forwardGesture('up');
          }
        });

        window.addEventListener('message', function(e) {
          var d = e.data;
          if (!d) return;
          // 守卫：iframe 文档销毁间隙（换页/卸载）documentElement 可能短暂为 null
          if (!document.documentElement || !document.body) return;
          // 壁纸同步
          // v11.50 #326：无显式壁纸面应用不再直映壁纸进 body ——「应用内直接映射
          // 壁纸伤害可读性」的根因面（换壁纸广播会把壁纸图刷进全部无 opt-in 应用
          // 的 body）。退役后：透明体应用透出窗口底板 var(--md-surface)（Monet
          // 开启时 = 壁纸取色派生主题色，即 #326「取壁纸主题色作底板」语义）；
          // 自带底色应用（weather #f8fafc 等）保留自身设计。显式 opt-in 壁纸面
          // （#P / data-wallpaper-target；时钟应用退役后现树为空）保持壁纸图映射不动。
          if (d.type === 'set-wallpaper' && d.url) {
            var P = document.getElementById('P');
            if (P) {
              P.style.backgroundImage = 'url(' + d.url + ')';
              P.classList.add('has-wallpaper');
            }
            var targets = document.querySelectorAll('[data-wallpaper-target]');
            for (var i = 0; i < targets.length; i++) {
              targets[i].style.backgroundImage = 'url(' + d.url + ')';
              if (targets[i].classList) targets[i].classList.add('has-wallpaper');
            }
            // 旧 blanket 兜底（v11.50 及以前）：if (!P && targets.length===0) 把壁纸图
            // 直刷 body.style.backgroundImage —— #326 已退役（负向锚 tests/v320-326）
          }
          // 字体同步 (智能字体回退链，保护符号、Emoji 与矢量图标不被破坏)
          // v9.94 #187：weights 多字重清单 → 逐档 @font-face（font-weight/font-style 描述符）
          if (d.type === 'set-font' && d.url && d.name) {
            var sid = 'aosp-desktop-injected-font';
            var existing = document.getElementById(sid);
            if (existing) existing.remove();
            var s = document.createElement('style');
            s.id = sid;
            var faceCss = '';
            if (Array.isArray(d.weights) && d.weights.length) {
              faceCss = d.weights.map(function (w) {
                return "@font-face{font-family:'" + d.name + "';src:url('" + w.url + "') format('woff2'),url('" + w.url + "') format('woff'),url('" + w.url + "') format('truetype');font-weight:" + w.weight + ";font-style:" + (w.style || 'normal') + ";font-display:swap;}";
              }).join('');
            } else {
              faceCss = "@font-face{font-family:'" + d.name + "';src:url('" + d.url + "') format('woff2'),url('" + d.url + "') format('woff'),url('" + d.url + "') format('truetype');font-weight:100 900;font-display:swap;}";
            }
            s.textContent = faceCss + " body,input,textarea,select,button,p,h1,h2,h3,h4,h5,h6{font-family:'" + d.name + "', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans SC', 'PingFang SC', sans-serif !important;} svg, svg *, [class*='icon'], [class*='symbol'], [class*='emoji'], [data-icon], [data-symbol], .material-symbols{font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif !important;} .material-symbols-rounded{font-family:'Material Symbols Rounded' !important;} .material-symbols-outlined{font-family:'Material Symbols Outlined' !important;} .material-icons,.material-icons-rounded,.material-icons-outlined{font-family:'Material Icons' !important;}";
            document.head.appendChild(s);
          }
          // 字体清除（v9.94 #187：设置页清除按钮 → iframe 同步摘样式）
          if (d.type === 'clear-font') {
            var exFont = document.getElementById('aosp-desktop-injected-font');
            if (exFont) exFont.remove();
          }
          // 主题色同步
          if (d.type === 'set-theme-hue' && typeof d.hue === 'number') {
            document.documentElement.style.setProperty('--md-h', d.hue);
            document.documentElement.style.setProperty('--h', d.hue);
          }
          // 完整配色方案同步
          if (d.type === 'set-palette' && d.palette) {
            var p = d.palette;
            if (p.hue) {
              document.documentElement.style.setProperty('--md-h', p.hue);
              document.documentElement.style.setProperty('--h', p.hue);
            }
            if (p.secondaryHue) {
              document.documentElement.style.setProperty('--md-secondary-hue', p.secondaryHue);
            }
          }
          // 应用内字体覆盖
          if (d.type === 'set-app-font' && d.url && d.name) {
            var sid2 = 'app-local-font';
            var ex2 = document.getElementById(sid2);
            if (ex2) ex2.remove();
            var s2 = document.createElement('style');
            s2.id = sid2;
            s2.textContent = "@font-face{font-family:'" + d.name + "';src:url('" + d.url + "') format('woff2'),url('" + d.url + "') format('woff'),url('" + d.url + "') format('truetype');font-display:swap;} body,input,textarea,select,button,p,h1,h2,h3,h4,h5,h6{font-family:'" + d.name + "', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;} svg, svg *, [class*='icon'], [class*='symbol'], [class*='emoji'], [data-icon], [data-symbol]{font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif !important;} .material-symbols-rounded{font-family:'Material Symbols Rounded' !important;} .material-symbols-outlined{font-family:'Material Symbols Outlined' !important;} .material-icons,.material-icons-rounded,.material-icons-outlined{font-family:'Material Icons' !important;}";
            document.head.appendChild(s2);
          }
        });

        // ---------- #281 错误转发：子应用运行时错误 → 桌面 error-hub 汇聚 ----------
        // 三源之一（根壳层在 js/error-hub.js，先于本模块 ESM 图谱求值挂载）。
        // 幂等守卫双保险：per-document 注入已幂等（iDoc.__md3SdkInjected），本守卫
        // 防同文档重入；pkg-sdk 注入路径（__pkgSdkInstalled 早退）时本段随整段早退
        // 不重复挂。仅 addEventListener 多播零覆盖：不赋值 window.onerror，
        // 不动应用自挂捕获（#281 铁律边界）。根侧按 e.source 反查 iframe src
        // 推断 app 名，转发侧零需知 app id（不碰 __syncIframeApp 签名）。
        if (!window.__md3ErrForwardHooked) {
          window.__md3ErrForwardHooked = true;
          var __fwdErr = function (kind, msg, src, line, col) {
            try {
              window.parent.postMessage({ type: 'APP_ERROR', payload: {
                kind: kind, message: String(msg || '').slice(0, 500),
                source: String(src || ''), line: line || 0, col: col || 0
              } }, '*');
            } catch (e) { /* 上下文已销毁静默 */ }
          };
          window.addEventListener('error', function (e) {
            if (e && e.target && e.target !== window && (e.target.src || e.target.href)) {
              __fwdErr('resource', (e.target.src || e.target.href), '', 0, 0);
            } else {
              __fwdErr('error', e && e.message, e && e.filename, e && e.lineno, e && e.colno);
            }
          }, true);
          window.addEventListener('unhandledrejection', function (e) {
            var r = e && e.reason;
            __fwdErr('promise', r && (r.message || (typeof r === 'string' ? r : '')), '', 0, 0);
          });
        }

        // ---------- §7.31：iframe 应用面长按 1s 转发（右上悬浮小窗入口唤出） ----------
        // 与宿主热区同源 1000ms 计时；零可见面、零遮挡、不改应用自有手势链。
        if (!window.__md3MiniLongPressHooked) {
          window.__md3MiniLongPressHooked = true;
          var __miniLpTimer = null;
          var __miniLpCancel = function () {
            if (__miniLpTimer) { clearTimeout(__miniLpTimer); __miniLpTimer = null; }
          };
          window.addEventListener('pointerdown', function () {
            __miniLpCancel();
            __miniLpTimer = setTimeout(function () {
              __miniLpTimer = null;
              try { window.parent.postMessage({ type: 'md3-mini-longpress' }, '*'); } catch (e) {}
            }, 1000);
          }, { passive: true });
          ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
            window.addEventListener(t, __miniLpCancel, { passive: true });
          });
        }
      })();
    `;
    iDoc.body ? iDoc.body.appendChild(script) : (iDoc.head || iDoc.documentElement).appendChild(script);

    // ---------- §7.31 全屏：iframe 内应用名/品牌名统一撤除（注入层，零源码改动） ----------
    // per-document 幂等；只隐「应用名/品牌名」精确元素，不撤顶栏容器（操作按钮仍在），
    // 不碰内容标题（如天气城市名）、不碰 9.3 真值几何、不碰 P2′ 拼接契约。
    if (!iDoc.__md3TitleStripInjected) {
      iDoc.__md3TitleStripInjected = true;
      const strip = iDoc.createElement('style');
      strip.setAttribute('data-md3-title-strip', '1');
      strip.textContent = `
        #g93Title, .g93-set-topbar h1, .top-bar .title, #header-title,
        .app-bar__title, .top-bar h1, .top-bar-title, .py-title, .py-head h1,
        .app-title, .app-title .title-text, .title-box, .title-box h1, .title-box .subtitle,
        .brand, .brand span, .app-brand span, .header .brand, .py-head .py-title,
        .sidebar .p-5 h1.font-display, .top-app-bar h1, header > h1,
        .split-pane-title { display: none !important; }
      `;
      (iDoc.head || iDoc.documentElement).appendChild(strip);
    }
  } catch (e) {
    // 跨域限制时 fallback
  }
};

// ==================== 全局事件绑定 ====================

// 点击桌面空白处退出编辑模式
dom.desktop.addEventListener('click', (e) => {
  if (state.isEditMode && !e.target.closest('.app-icon') && !e.target.closest('.app-folder')) {
    exitEditMode();
  }
});

// 返回按钮
dom.backBtn.addEventListener('click', () => {
  if (!state.isDragging) popSubPage();
});

// §7.31：真小窗入口 —— 右上悬浮，平常隐藏；首次打开应用显示一下，长按 1s 唤出并延长。
//   · 零 DOM 删除：id="miniWindowBtn" / dom.miniWindowBtn 四处测试锚保持不动
//   · 长按在热区与 iframe 内 SDK 转发两条通道上同源计时（1000ms），唤出后 5s 自动收起
//   · 首次打开显示 2.6s（引导「显示一下」），长按唤出延长到 5s（「然后再延长」）
const MINI_LONGPRESS_MS = 1000;
const MINI_FIRST_SHOW_MS = 2600;
const MINI_LONG_SHOW_MS = 5000;
const miniFirstShown = new Set();
let miniHideTimer = null;
function showMiniEntrance(ms) {
  const btn = dom.miniWindowBtn;
  if (!btn || !state.currentApp) return;
  if (miniHideTimer) { clearTimeout(miniHideTimer); miniHideTimer = null; }
  btn.classList.add('is-visible');
  miniHideTimer = setTimeout(() => {
    btn.classList.remove('is-visible');
    miniHideTimer = null;
  }, ms);
}
function hideMiniEntrance() {
  const btn = dom.miniWindowBtn;
  if (!btn) return;
  if (miniHideTimer) { clearTimeout(miniHideTimer); miniHideTimer = null; }
  btn.classList.remove('is-visible');
}
window.__showMiniEntrance = showMiniEntrance;  // iframe SDK 通道与测试探针共用
window.__hideMiniEntrance = hideMiniEntrance;
if (dom.miniWindowBtn) {
  dom.miniWindowBtn.addEventListener('click', () => {
    if (state.currentApp && window.__miniWindowOpen) {
      hideMiniEntrance();
      window.__miniWindowOpen(state.currentApp.id, null);
    }
  });
}
// 首次打开应用：引导显示一下
document.addEventListener('app-page-active', (e) => {
  const id = e && e.detail && e.detail.appId;
  if (!id || miniFirstShown.has(id)) return;
  miniFirstShown.add(id);
  showMiniEntrance(MINI_FIRST_SHOW_MS);
});
// 关闭/切走应用：入口即刻隐藏，避免悬浮到桌面或其他应用上
document.addEventListener('app-window-closed', hideMiniEntrance);
// 热区长按 1s（宿主 native 应用面）
const miniZone = document.getElementById('miniLongPressZone');
let miniZoneTimer = null;
function armMiniLongPress() {
  if (miniZoneTimer) clearTimeout(miniZoneTimer);
  miniZoneTimer = setTimeout(() => {
    miniZoneTimer = null;
    showMiniEntrance(MINI_LONG_SHOW_MS);
  }, MINI_LONGPRESS_MS);
}
function cancelMiniLongPress() {
  if (miniZoneTimer) { clearTimeout(miniZoneTimer); miniZoneTimer = null; }
}
if (miniZone) {
  miniZone.addEventListener('pointerdown', armMiniLongPress);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => miniZone.addEventListener(t, cancelMiniLongPress));
}
// iframe 应用面：由 __syncIframeApp 注入的 SDK 转发长按，宿主侧统一结算
window.addEventListener('message', (e) => {
  if (e && e.data && e.data.type === 'md3-mini-longpress') showMiniEntrance(MINI_LONG_SHOW_MS);
});
// native 应用面（无 iframe 转发）：appBody 内长按同源计时
if (dom.appBody) {
  dom.appBody.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest && e.target.closest('iframe')) return;
    armMiniLongPress();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => dom.appBody.addEventListener(t, cancelMiniLongPress));
}

// ---------- Touch 事件 ----------
window.addEventListener('touchstart', (e) => {
  if (isPullPanelsActive()) return;
  // v7.49：透传 target —— 落在开关/滑杆等可拖拽控件上的按下不进入手势系统
  onDown(e.touches[0].clientX, e.touches[0].clientY, null, e.target);
}, { passive: true });

window.addEventListener('touchmove', (e) => {
  if (isPullPanelsActive()) return;
  onMove(e.touches[0].clientX, e.touches[0].clientY);
  if (state.isDragging && e.cancelable) e.preventDefault();
}, { passive: false });

window.addEventListener('touchend', (e) => {
  if (isPullPanelsActive()) return;
  onUp();
}, { passive: true });

window.addEventListener('touchcancel', (e) => {
  if (isPullPanelsActive()) return;
  onUp();
}, { passive: true });

// ---------- Mouse 事件 ----------
window.addEventListener('mousedown', (e) => {
  if (isPullPanelsActive()) return;
  state.mouseDown = true;
  // v7.49：透传 target —— 落在开关/滑杆等可拖拽控件上的按下不进入手势系统
  onDown(e.clientX, e.clientY, null, e.target);
});

window.addEventListener('mousemove', (e) => {
  if (isPullPanelsActive()) return;
  // state.isDragging：从 iframe 桥接开始的手势（iframe 内 mousedown 被转发，
  // 父页面 state.mouseDown 为 false），拖拽期间 iframe 指针事件已被禁用，
  // 后续 mousemove 必须由父页面接管，否则拖拽卡死
  if (state.mouseDown || state.isDragging) onMove(e.clientX, e.clientY);
});

window.addEventListener('mouseup', () => {
  if (state.mouseDown || state.isDragging) {
    state.mouseDown = false;
    onUp();
  }
});

// v7.47：指针被系统取消（pointercancel）—— 浏览器把手势判给滚动/系统接管时
// mouseup 不会到达，拖拽会卡死在中间态、快速切换提示浮层残留（issue #6 img5 同族）。
// 语义与 mouseup 一致：收尾在途手势（含快速切换/分屏桥接的取消路径）。
window.addEventListener('pointercancel', () => {
  if (state.mouseDown || state.isDragging) {
    state.mouseDown = false;
    onUp();
  }
});

// ---------- 跨上下文消息监听（恢复应用、沙箱手势通信等） ----------
// fix(P3)：消息来源校验（与 notifications.js 同族问题）—— restore-app / uninstall-app /
// iframe-gesture 直接驱动桌面级变更（卸载应用、伪造手势），无校验时任意可 postMessage
// 的上下文均可触发。仅接受桌面自身与当前文档内已挂载的 iframe 来源。
function isTrustedMessageSource(source) {
  if (!source) return false;
  if (source === window) return true; // 桌面自身 postMessage（同窗）
  const frames = document.querySelectorAll('iframe');
  for (let i = 0; i < frames.length; i++) {
    try {
      if (frames[i].contentWindow === source) return true;
    } catch (e) { /* 跨域/已销毁上下文时忽略 */ }
  }
  return false;
}

window.addEventListener('message', (e) => {
  if (!e.data) return;
  if (e.data.type === 'restore-app' && e.data.appId) {
    if (!isTrustedMessageSource(e.source)) return;
    restoreApp(e.data.appId);
    // 恢复应用后重建搜索索引（应用重新可搜）
    rebuildSearchIndex();
  } else if (e.data.type === 'uninstall-app' && e.data.appId) {
    if (!isTrustedMessageSource(e.source)) return;
    // 设置 › 应用管理：卸载 = 从所在页移除并入 removedApps（与编辑模式移除同一条链路）
    const pageIdx = state.pagesApps.findIndex((page) => Array.isArray(page) && page.some((a) => a && a.id === e.data.appId));
    if (pageIdx !== -1) removeAppFromDesktop(pageIdx, e.data.appId);
    // 卸载后重建搜索索引（已卸载应用不再可搜）
    rebuildSearchIndex();
  } else if (e.data.type === 'iframe-gesture') {
    if (!isTrustedMessageSource(e.source)) return;
    const { gestureType, x, y, extra } = e.data;
    dispatchGesture(gestureType, x, y, extra);
  } else {
    // v7.28 预览式返回：子应用 PBNav 的状态上报（canBack 记账）
    handlePBMessage(e);
  }
});

// ---------- 桌面水平滑动切页 与 底部上滑呼出后台 ----------
// 升级：触摸/鼠标统一走 Live Pager（js/desktop.js）—— 1:1 跟手 + 速度吸附 +
// 越界橡皮筋；吸附飞行中再次按下从 CSS 插值矩阵无缝接管，消除反复重绘闪屏。
let desktopSwipeStartX = 0;
let desktopSwipeStartY = 0;
let desktopSwipeStartTime = 0;
let desktopSwipeActive = false;
let desktopLiveMode = false;      // 跟手模式已激活（水平意图已判定）
let desktopDrawerIntent = false;  // v8.58 #66：纵向意图已判定（上滑→应用抽屉；与水平跟手互斥单次锁）
let desktopSwipeTouchId = null;   // 多点触控：只跟踪起始那根手指

// 滑动收尾后短暂拦截桌面 click：部分浏览器大幅移动后仍会派发 click，
// 落点若是另一页图标会误开应用（老隐患顺带修复）
let desktopClickBlockUntil = 0;
dom.desktop.addEventListener('click', (e) => {
  if (performance.now() < desktopClickBlockUntil) {
    e.stopPropagation();
    e.preventDefault();
  }
}, true);

function suppressDesktopClick() {
  desktopClickBlockUntil = performance.now() + 350;
}

dom.desktop.addEventListener('touchstart', (e) => {
  if (isPullPanelsActive() || state.isOpen || state.isDragging || state.iconDragState || state.isEditMode) return;
  const t = e.touches[0];
  desktopSwipeStartX = t.clientX;
  desktopSwipeStartY = t.clientY;
  desktopSwipeStartTime = performance.now();
  desktopSwipeActive = true;
  desktopLiveMode = false;
  desktopDrawerIntent = false;
  desktopSwipeTouchId = t.identifier;
}, { passive: true });

dom.desktop.addEventListener('touchmove', (e) => {
  // v8.19（#41）：图标拖拽与桌面页面跟手滑动解耦——触摸流 touchstart 时
  // state.iconDragState 尚未创建（长按 380ms 后才 lift），桌面翻页手势此时武装；
  // lift 后若不在此解除武装，后续横移会误入 Live Pager（页面跟随图标移动）。
  // 生命周期让位而非 touchstart 目标排除：保留「从图标起手横滑翻页」的
  // AOSP 行为（图标 lift 前的横向位移仍归工作区翻页所有）。
  if (state.iconDragState || state.isEditMode) {
    if (desktopSwipeActive || desktopLiveMode) {
      if (desktopLiveMode) settleLiveSwipe(); // 防御：lift 前已跟手的极端时序下吸附回页
      desktopSwipeActive = false;
      desktopLiveMode = false;
    }
    return;
  }
  if (!desktopSwipeActive || isPullPanelsActive()) return;
  // 只跟踪起始手指，多指触摸不干扰
  const t = e.touches.length === 1 ? e.touches[0]
    : Array.from(e.touches).find((tt) => tt.identifier === desktopSwipeTouchId);
  if (!t) return;

  const dx = t.clientX - desktopSwipeStartX;
  const dy = t.clientY - desktopSwipeStartY;

  if (!desktopLiveMode) {
    // v8.58 #66：纵向意图判定（先到先得，与水平跟手互斥）——上滑 12px 且 |dy| 主导
    // 且起点不在底部 60px（该区保留多任务语义）。纵向阈值保留自定（#102 盘点：AOSP 无抽屉
    // 意图对应常量，12px 实测价值在录）；方向区分即 #66「上滑手势与翻页不冲突」验收。
    if (!desktopDrawerIntent && dy < -12 && Math.abs(dy) > Math.abs(dx) * 1.15
        && desktopSwipeStartY <= window.innerHeight - 60) {
      desktopDrawerIntent = true;
    }
    // 水平意图判定：v9.94 #102 对齐 PAGING_TOUCH_SLOP=16dp（旧自定 12px 退役）且明显横向
    // → 进入跟手模式（纵向意图已锁定则让位）
    if (!desktopDrawerIntent && Math.abs(dx) > PAGED_VIEW.PAGING_TOUCH_SLOP && Math.abs(dx) > Math.abs(dy) * 1.15) {
      desktopLiveMode = true;
      // 传入手势起点：起始已位移的 16px 立即体现，全程 1:1
      beginLiveSwipe(desktopSwipeStartX);
      moveLiveSwipe(t.clientX);
    }
  } else {
    moveLiveSwipe(t.clientX);
  }

  // 跟手期间阻止浏览器滚动 / 下拉刷新 / 橡皮筋
  if (desktopLiveMode && e.cancelable) e.preventDefault();
}, { passive: false });

dom.desktop.addEventListener('touchend', (e) => {
  if (isPullPanelsActive() || !desktopSwipeActive || state.isOpen || state.isDragging) {
    desktopSwipeActive = false;
    desktopLiveMode = false;
    return;
  }
  const wasLive = desktopLiveMode;
  desktopSwipeActive = false;
  desktopLiveMode = false;

  const t = e.changedTouches[0];
  const dx = t.clientX - desktopSwipeStartX;
  const dy = t.clientY - desktopSwipeStartY;

  // 底部上滑唤出后台（垂直手势：live 模式不会被水平意图判定激活）
  if (desktopSwipeStartY > window.innerHeight - 60 && dy < -45) {
    openRecentApps();
    return;
  }

  // v8.58 #66：桌面上滑（底部 60px 之外）→ 应用抽屉。AOSP 语义：workspace 上滑=ALL_APPS
  if (desktopDrawerIntent && !wasLive && dy < -45) {
    suppressDesktopClick();
    openAllApps('gesture');
    return;
  }

  // 跟手模式收尾：按位移 + 释放速度吸附目标页
  if (wasLive) {
    suppressDesktopClick();
    settleLiveSwipe();
    return;
  }

  // 兑底：极短促轻扫未触发跟手判定时保留原有阈值切页
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    suppressDesktopClick();
    if (dx < 0) {
      switchDesktopPage(state.currentPage + 1);
    } else {
      switchDesktopPage(state.currentPage - 1);
    }
  }
}, { passive: true });

dom.desktop.addEventListener('touchcancel', () => {
  // 手势被系统中断：跟手模式直接吸附回最近页面，避免卡在中间态
  if (desktopLiveMode) {
    desktopLiveMode = false;
    settleLiveSwipe();
  }
  desktopSwipeActive = false;
  desktopDrawerIntent = false;
}, { passive: true });

// Mouse 版桌面滑动（桌面浏览器测试；同样走 Live Pager）
let mouseSwipeStartX = 0;
let mouseSwipeStartY = 0;
let mouseSwipeActive = false;
let mouseLiveMode = false;
let mouseDrawerIntent = false; // v8.58 #66：纵向意图（鼠标版，与 touch 同阈值）

dom.desktop.addEventListener('mousedown', (e) => {
  if (isPullPanelsActive() || state.isOpen || state.isDragging || state.iconDragState || state.isEditMode) return;
  // v8.59 #67：widget 卡与图标同权 —— 起手于卡上的鼠标手势归 widget 拖拽所有
  //（长按 380ms lift；否则视为空白区翻页/抽屉手势的普通起点）
  if (e.target.closest('.app-icon') || e.target.closest('.app-folder') || e.target.closest('.widget-card')) return;
  mouseSwipeStartX = e.clientX;
  mouseSwipeStartY = e.clientY;
  mouseSwipeActive = true;
  mouseLiveMode = false;
  mouseDrawerIntent = false;
});

window.addEventListener('mousemove', (e) => {
  if (!mouseSwipeActive || isPullPanelsActive()) return;
  const dx = e.clientX - mouseSwipeStartX;
  const dy = e.clientY - mouseSwipeStartY;

  if (!mouseLiveMode) {
    // v8.58 #66：纵向意图（鼠标版）
    if (!mouseDrawerIntent && dy < -12 && Math.abs(dy) > Math.abs(dx) * 1.15
        && mouseSwipeStartY <= window.innerHeight - 60) {
      mouseDrawerIntent = true;
    }
    if (!mouseDrawerIntent && Math.abs(dx) > PAGED_VIEW.PAGING_TOUCH_SLOP && Math.abs(dx) > Math.abs(dy) * 1.15) {
      mouseLiveMode = true;
      beginLiveSwipe(mouseSwipeStartX);
      moveLiveSwipe(e.clientX);
    }
  } else {
    moveLiveSwipe(e.clientX);
  }
});

window.addEventListener('mouseup', (e) => {
  if (!mouseSwipeActive || isPullPanelsActive()) {
    mouseSwipeActive = false;
    mouseLiveMode = false;
    return;
  }
  const wasLive = mouseLiveMode;
  mouseSwipeActive = false;
  mouseLiveMode = false;
  const dx = e.clientX - mouseSwipeStartX;
  const dy = e.clientY - mouseSwipeStartY;

  // 底部上滑唤出后台
  if (mouseSwipeStartY > window.innerHeight - 60 && dy < -50) {
    openRecentApps();
    return;
  }

  // v8.58 #66：桌面上滑 → 应用抽屉（鼠标版）
  if (mouseDrawerIntent && !wasLive && dy < -50) {
    suppressDesktopClick();
    openAllApps('gesture-mouse');
    return;
  }

  if (wasLive) {
    suppressDesktopClick();
    settleLiveSwipe();
    return;
  }

  if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    suppressDesktopClick();
    if (dx < 0) {
      switchDesktopPage(state.currentPage + 1);
    } else {
      switchDesktopPage(state.currentPage - 1);
    }
  }
});

// ==================== 屏幕尺寸与方向变化自动重平衡 ====================
let resizeDebounceTimer = null;
let orientationDebounceTimer = null;

// fix(#232)：resize / orientationchange 的防抖定时器可能在 vitest 环境 teardown 之后才 fire
// （happy-dom 已拆 → document / requestAnimationFrame / import() 皆不可用），CI run 438
// 实锤「ReferenceError: requestAnimationFrame is not defined」收尾 Unhandled Error 连坐
// build-and-deploy 跳过。对齐 v9.12 m3-controls.js 100ms 兜底扫描的捕获式 guard：先在回调
// 入口做环境存活探测，环境已拆则静默跳过（真实浏览器 document 恒在，行为逐字节不变）。
function isDomEnvironmentAlive() {
  return typeof document !== 'undefined' &&
    typeof document.getElementById === 'function' &&
    typeof requestAnimationFrame !== 'undefined';
}

function rebalanceViewportLayout() {
  if (!isDomEnvironmentAlive()) return; // 测试环境已拆：静默跳过（#232 / v9.12 同律）
  try {
    // 1. 刷新桌面分页位置
    switchDesktopPage(state.currentPage, false);

    // 2. 如果后台多任务视图打开，重新计算卡片尺寸
    const recentsOverlay = document.getElementById('recentAppsOverlay');
    if (recentsOverlay && recentsOverlay.classList.contains('active')) {
      import('./recent-apps.js').then(m => m.renderRecentCards());
    }
  } catch (e) {
    // 环境拆除竞态兜底：teardown 与回调之间存在不可消除的窗口，静默跳过即可
    // （真实浏览器永不进入；不吞产品错误，仅抑制环境已拆后的收尾噪音）
    if (isDomEnvironmentAlive()) throw e;
  }
}

window.addEventListener('resize', () => {
  if (resizeDebounceTimer) clearTimeout(resizeDebounceTimer);
  resizeDebounceTimer = setTimeout(rebalanceViewportLayout, 100);
}, { passive: true });

window.addEventListener('orientationchange', () => {
  // #232：原先是裸 setTimeout 无句柄（比 resize 更晚 fire、更无法清理），现与 resize 同款
  // 纳入可清理句柄；重复触发时先清旧定时器，收敛为单次回调。
  if (orientationDebounceTimer) clearTimeout(orientationDebounceTimer);
  orientationDebounceTimer = setTimeout(rebalanceViewportLayout, 200);
}, { passive: true });
