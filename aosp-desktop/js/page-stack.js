// ==================== page-stack.js — 多级页面栈导航与多任务常驻内存管理 ====================

import { state } from './state.js';
import { dom } from './dom.js';
import { initialApps } from './apps-data.js'; // v7.53：ensureAppInstance 按 id 查应用定义
import { closeApp, startLoop, renderSubPages } from './app-window.js';
import { registerNativeApp, installNativeClearTracking, setLiveApps, forgetApp } from './bg-freeze.js';
import { makeSpringParams } from './spring.js';
import { scaleAnimSpeed } from './animation-presets.js';
// v11.50 #172 余项：外部应用轻量壳失联占位守卫挂载（ensureAppInstance / renderPageStack 注入点）
import { initExternalShellGuards } from './external-shell.js';

// 应用实例容器字典：保留每个已启动应用的运行状态与 DOM/iframe 内存
const appInstancesMap = new Map();

/**
 * v7.17 实况内容优先：应用实例是否「温热」。
 * 温热 = 实例在场且其全部 iframe 已完成加载（iframe 的 onload 会标记 dataset.loaded='1'，
 * 元素常驻内存故标记持久）；模块应用（无 iframe、内容同步注入 DOM）恒为温热。
 * —— 供 app-window 开/关动画选择交叉淡入曲线：
 *    warm  开窗实况内容早交叉、关窗内容全程可见（根治「静态截图卡」观感）；
 *    cold（首次 iframe 加载中）保持旧慢曲线，启动屏掩护加载、关闭回落静态卡片。
 * @param {string} appId
 * @returns {boolean}
 */
export function isAppInstanceWarm(appId) {
  const wrapper = appInstancesMap.get(appId);
  if (!wrapper) return false;
  const iframes = wrapper.querySelectorAll('iframe');
  for (const f of iframes) {
    if (!f.dataset || f.dataset.loaded !== '1') return false;
  }
  return true;
}

/**
 * v7.53：按 id 确保应用实例存在并返回（创建或复用，不改变当前前台应用）。
 * 供 mini-window（真小窗）在应用非前台时获取实例元素 —— 与 renderPageStack
 * 的创建分支同一套构建/激活/同步逻辑，单一实现。
 * @param {string} appId
 * @returns {HTMLElement | null} 实例包装元素（应用不存在时 null）
 */
export function ensureAppInstance(appId) {
  if (!appId) return null;
  const existing = appInstancesMap.get(appId);
  if (existing) return existing;
  const app = initialApps.find((a) => a && a.id === appId);
  if (!app || !Array.isArray(app.pages) || !app.pages.length) return null;

  const wrapper = document.createElement('div');
  wrapper.className = 'app-instance-wrapper';
  wrapper.id = `app-instance-${appId}`;
  wrapper.style.width = '100%';
  wrapper.style.height = '100%';
  wrapper.style.position = 'absolute';
  wrapper.style.inset = '0';

  app.pages.forEach((page, idx) => {
    const pageEl = document.createElement('div');
    pageEl.className = 'app-page';
    pageEl.id = `app-page-${appId}-${idx}`;
    pageEl.innerHTML = page.content;
    wrapper.appendChild(pageEl);
  });

  // innerHTML 注入的 <script> 不会执行；与 renderPageStack 同路径激活页面脚本
  activatePageScripts(wrapper, appId);
  dom.pageStack.appendChild(wrapper);
  appInstancesMap.set(appId, wrapper);

  // 自动向新挂载的 iframe 注入主题与事件同步
  wrapper.querySelectorAll('iframe').forEach((iframe) => {
    if (window.__syncIframeApp) {
      window.__syncIframeApp(iframe);
    }
  });
  // v11.50 #172 余项：外部壳 iframe（data-ext-guard）失联占位守卫挂载（幂等）
  initExternalShellGuards(wrapper);
  return wrapper;
}

/**
 * v11.61 P1「动画先行」配套：实例是否已在场（零成本 Map 查询）。
 * 供 app-window.openApp 在「同步 renderPageStack」与「defer 构建」间分流，
 * 以及 demote/closeApp 快速路径的同步抢建兜底判断。
 */
export function hasAppInstance(appId) {
  return appInstancesMap.has(appId);
}

/**
 * v11.61 P1「动画先行」：首开实例构建延后两跳 rAF ——
 * native 巨石应用（设置 4137 行模板 + 全部内联脚本激活）的 DOM 解析不再阻塞
 * 开窗动画首帧。旧实现 openApp 在 render(0) 前同步 renderPageStack()，实测点开
 * 设置时主线程被一次性构建占用 100~300ms，用户体感「先卡一下才能进去」，
 * 且这段无响应发生在动画起飞前（弹簧循环尚未启动，连丢帧补偿都没有）。
 * 延后期间 isAppInstanceWarm 为 false → render() 走 cold 曲线，启动屏掩护内容
 * 缺席；构建完成（ensureAppInstance 尾部挂载 + activatePageScripts 结束）后
 * render() 逐帧探针自动翻 warm（native 无 iframe → wrapper 在场即 warm）。
 * 可见性收尾（隐藏其他实例）同步执行：appWindow z540 即刻覆盖旧内容，
 * 延后几帧隐藏无害；冻结/页位姿/app-page-active 等尾部逻辑由构建后的
 * renderPageStack 补齐（defer 步内 currentApp 仍是本应用时）。
 * 快速切换/秒关兜底：demoteCurrentAppToClosingActor 与 closeApp 入口同步
 * ensureAppInstance 抢建（幂等，在场零成本）——保证退场动画内容不缺席。
 */
export function deferAppInstanceBuild(appId) {
  if (appInstancesMap.has(appId)) return;
  // 可见性收尾同步：其他实例即刻隐藏（与 renderPageStack 隐藏段同款豁免纪律）
  appInstancesMap.forEach((el, id) => {
    if (id !== appId && !el.__actorHosted && !el.__miniHosted) el.style.display = 'none';
  });
  let hops = 0;
  const step = () => {
    // 应用被取消（秒关后未重开）也照常构建完成：常驻实例语义与旧路径一致
    if (!appInstancesMap.has(appId)) {
      if (++hops < 2) { requestAnimationFrame(step); return; }
      ensureAppInstance(appId);
    }
    if (state.currentApp && state.currentApp.id === appId) renderPageStack();
  };
  requestAnimationFrame(step);
}

/** 根据 navHistory 渲染并激活当前应用的页面栈（无损保留在后台的应用实例） */
export function renderPageStack() {
  if (!state.currentApp) {
    appInstancesMap.forEach((el) => {
      // v7.17：被 Closing Actor 托管的活实例不随主窗口隐藏（它正在 Actor 里
      // 播放退场动画，display:none 会让 Actor 内容瞬间空白）
      // v7.53：小窗托管的活实例同样保持可见
      if (!el.__actorHosted && !el.__miniHosted) el.style.display = 'none';
    });
    return;
  }

  const currentAppId = state.currentApp.id;

  // 隐藏其他已实例化的应用容器，保护状态与节省重绘
  appInstancesMap.forEach((el, appId) => {
    // v7.17：Actor 托管中的活实例保持可见（正在退场动画里展示实况内容）
    // v7.53：小窗托管的活实例同样跳过（真小窗实时内容的核心保障）
    if (appId !== currentAppId && !el.__actorHosted && !el.__miniHosted) {
      el.style.display = 'none';
    }
  });

  let appWrapper = appInstancesMap.get(currentAppId);

  // 首次打开该应用时创建实例
  if (!appWrapper) {
    appWrapper = document.createElement('div');
    appWrapper.className = 'app-instance-wrapper';
    appWrapper.id = `app-instance-${currentAppId}`;
    appWrapper.style.width = '100%';
    appWrapper.style.height = '100%';
    appWrapper.style.position = 'absolute';
    appWrapper.style.inset = '0';

    state.currentApp.pages.forEach((page, idx) => {
      const pageEl = document.createElement('div');
      pageEl.className = 'app-page';
      pageEl.id = `app-page-${currentAppId}-${idx}`;
      pageEl.innerHTML = page.content;
      appWrapper.appendChild(pageEl);
    });

    // innerHTML 注入的 <script> 标签不会被执行；这里重新激活页面脚本。
    // 激活期间拦截 setInterval/setTimeout/rAF，把本应用的初始心跳登记进
    // bg-freeze 冻结中心（冻结时清空、回前台时重建）—— 智能冻结模式的数据面。
    activatePageScripts(appWrapper, currentAppId);

    dom.pageStack.appendChild(appWrapper);
    appInstancesMap.set(currentAppId, appWrapper);

    // 自动向新挂载的 iframe 注入主题与事件同步
    const newIframes = appWrapper.querySelectorAll('iframe');
    newIframes.forEach((iframe) => {
      if (window.__syncIframeApp) {
        window.__syncIframeApp(iframe);
      }
    });
    // v11.50 #172 余项：外部壳 iframe 失联占位守卫挂载（同 ensureAppInstance 注入点）
    initExternalShellGuards(appWrapper);
  }

  appWrapper.style.display = 'block';

  // 根据当前 navHistory 更新该应用下所有页面的变换与层级
  const pages = appWrapper.querySelectorAll('.app-page');
  const activeNavIdx = state.navHistory[state.navHistory.length - 1];
  const prevNavIdx = state.navHistory.length > 1 ? state.navHistory[state.navHistory.length - 2] : -1;

  pages.forEach((pageEl) => {
    // v7.51 issue#7：被设置应用双栏托管的页（settings-two-pane 把栈页物理移入右栏，
    // 但仍在 wrapper DOM 子树内）不受页栈位姿管理 —— 否则隐藏位姿会写进右栏导致页面不可见
    if (pageEl.dataset.tpHosted === '1') return;
    // 页号从 id 尾段提取（app-page-<appId>-<idx>）：托管移动会改变 NodeList 顺序，
    // 序号 ≠ 页号；按序号比对 navHistory 会错位
    const idx = parseInt(pageEl.id.slice(pageEl.id.lastIndexOf('-') + 1), 10);
    if (Number.isNaN(idx)) return;
    if (idx === activeNavIdx) {
      pageEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
      pageEl.style.opacity = '1';
      pageEl.style.filter = '';
      pageEl.style.borderRadius = '0';
      pageEl.style.boxShadow = '';
      pageEl.style.overflow = ''; // v7.38：页面晋升为活动页即清滚动锁（子页推入/弹出落定双保险）
      pageEl.style.zIndex = '2';
      pageEl.style.pointerEvents = 'auto';
    } else if (idx === prevNavIdx) {
      // 一级菜单：保持在原位全尺寸，仅仅压暗
      pageEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
      pageEl.style.opacity = '1';
      pageEl.style.filter = 'brightness(0.65)';
      pageEl.style.borderRadius = '0';
      pageEl.style.boxShadow = '';
      pageEl.style.zIndex = '1';
      pageEl.style.pointerEvents = 'none';
    } else {
      pageEl.style.transform = 'translate3d(100%, 0, 0)';
      pageEl.style.opacity = '0';
      pageEl.style.filter = '';
      pageEl.style.borderRadius = '0';
      pageEl.style.boxShadow = '';
      pageEl.style.zIndex = '3';
      pageEl.style.pointerEvents = 'none';
    }
  });

  if (state.navHistory.length > 1 && state.currentApp.pages[activeNavIdx]) {
    dom.backBtn.style.display = 'flex';
    dom.appTitle.textContent = state.currentApp.pages[activeNavIdx].title;
  } else {
    dom.backBtn.style.display = 'none';
    dom.appTitle.textContent = state.currentApp.name;
  }

  // 通知页面脚本当前页已激活（应用实例常驻内存，页面内容里的脚本只执行一次，
  // 动态数据型页面——如设置"已移除的应用"列表——靠该事件重建内容）
  if (pages[activeNavIdx]) {
    document.dispatchEvent(new CustomEvent('app-page-active', {
      detail: { appId: currentAppId, pageIdx: activeNavIdx },
    }));
  }

  // v8.28 #53：two-pane 宽栏托管 ⇆ 页栈同步（A17 ActivityEmbedding 嵌入语义）。
  // push 推入 / pop 弹栈收敛 / 应用激活统一挂点：宽栏会话的右栏托管指向与
  // navHistory 栈顶保持一致（栈深>1 托管栈顶三级页、栈根重托管二级直展页），
  // 由 settings-two-pane.js syncAllSessions 实现（未挂载/窄栏时内部自退）。
  try {
    if (typeof window !== 'undefined' && typeof window.__settingsTwoPaneSync === 'function') {
      window.__settingsTwoPaneSync();
    }
  } catch (e) { /* two-pane 未就绪时静默（窄栏/其他应用无此桥） */ }

  // 智能冻结策略：前台应用保持运行，其余后台实例冻结（bg-freeze.js）
  try { setLiveApps([currentAppId]); } catch (e) {}
}

/**
 * 重新激活页面内嵌脚本（实例创建时调用一次）。
 * 激活窗口期临时接管全局定时器 API：应用脚本同步执行期间注册的
 * setTimeout/setInterval/rAF 全部登记进 bg-freeze 冻结中心，
 * 激活结束立即还原原生 API —— 不影响桌面与其余模块。
 */
function activatePageScripts(appWrapper, appId) {
  installNativeClearTracking();
  const reg = registerNativeApp(appId);
  const _setTimeout = window.setTimeout;
  const _setInterval = window.setInterval;
  const _requestAnimationFrame = window.requestAnimationFrame;

  window.setTimeout = function (fn, d, ...rest) {
    if (typeof fn !== 'function') return _setTimeout(fn, d, ...rest);
    const id = _setTimeout(fn, d, ...rest);
    reg.timeouts.set(id, { fn, d, args: rest });
    return id;
  };
  window.setInterval = function (fn, d, ...rest) {
    if (typeof fn !== 'function') return _setInterval(fn, d, ...rest);
    const id = _setInterval(fn, d, ...rest);
    reg.intervals.set(id, { fn, d, args: rest });
    return id;
  };
  // rAF 链首环套上冻结门卫：冻结期回调被吞，循环链自然断流
  window.requestAnimationFrame = function (cb) {
    return _requestAnimationFrame.call(window, (t) => {
      if (reg.frozen) return undefined;
      return cb(t);
    });
  };

  try {
    reactivateScripts(appWrapper);
  } finally {
    window.setTimeout = _setTimeout;
    window.setInterval = _setInterval;
    window.requestAnimationFrame = _requestAnimationFrame;
  }
}

/**
 * innerHTML 注入的 <script> 标签不会执行：逐个重建以激活。
 * 供 page-stack 与 split-screen 共用（同为 content 模板挂载路径）。
 */
export function reactivateScripts(container) {
  container.querySelectorAll('script').forEach((oldScript) => {
    const newScript = document.createElement('script');
    newScript.textContent = oldScript.textContent;
    if (oldScript.type) newScript.type = oldScript.type;
    oldScript.parentNode.replaceChild(newScript, oldScript);
  });
}

/**
 * 按有效导航深度刷新返回键与标题。
 * @param {number} popOffset 预扣的待弹出层数（返回动画开始时标题立即切到上级，栈稍后弹出）
 */
function updateNavHeader(popOffset = 0) {
  const depth = state.navHistory.length - popOffset;
  if (depth > 1 && state.currentApp) {
    const topIdx = state.navHistory[depth - 1];
    dom.backBtn.style.display = 'flex';
    dom.appTitle.textContent = state.currentApp.pages[topIdx] ? state.currentApp.pages[topIdx].title : state.currentApp.name;
  } else {
    dom.backBtn.style.display = 'none';
    if (state.currentApp) dom.appTitle.textContent = state.currentApp.name;
  }
}

// ==================== APP_CLOSE 生命周期广播（内存泄漏治理） ====================
// 应用实例常驻内存的设计下，iframe 子应用（如 threes 的 GM AI 推演定时链、stocks 的 10s 轮询、
// clock-app 的主循环）即使页面隐藏也持续持有定时器/监听器。销毁实例前先向每个 iframe 广播
// { type: 'APP_CLOSE' }，让子应用自行清理定时器与事件监听；随后保留短暂宽限期再摘除 DOM ——
// iframe 一旦从文档移除其浏览上下文立即销毁，排队中的 message 任务将永远无法送达。
const APP_CLOSE_GRACE_MS = 220;

// ==================== 内联脚本 document 监听登记（实例销毁自动退订） ====================
// 模块应用（设置/文件/录音机等）实例常驻内存、内联脚本仅执行一次，但实例销毁后
// 重新打开会重建实例并重跑脚本：若脚本直接 document.addEventListener，每次重建
// 都会净增一批全局监听（实测设置应用每轮累积 17 个）。统一改走登记口，销毁时集中退订。
const appDocListenerRegistry = new Map(); // appId -> Array<{ type, fn, opts }>
const appCleanupRegistry = new Map();     // appId -> Array<Function>（自定义清理，如 vfs 退订）

/**
 * 退订某应用登记的全部 document 监听并执行自定义清理。
 * @param {string} appId
 * @param {{onlyIfNoInstance?: boolean}} [opts] 分屏窗格关闭路径传 true：
 *        若同名应用已重建 page-stack 实例（分屏期间全屏重开同一应用），
 *        则保留其登记，避免误删活跃实例的监听。
 */
export function releaseAppListeners(appId, opts = {}) {
  if (opts.onlyIfNoInstance && appInstancesMap.has(appId)) return;
  const docList = appDocListenerRegistry.get(appId);
  if (docList) {
    appDocListenerRegistry.delete(appId);
    docList.forEach(({ type, fn, opts: listenOpts }) => {
      try { document.removeEventListener(type, fn, listenOpts); } catch (e) {}
    });
  }
  const cleanupList = appCleanupRegistry.get(appId);
  if (cleanupList) {
    appCleanupRegistry.delete(appId);
    cleanupList.forEach((fn) => { try { fn(); } catch (e) {} });
  }
}

if (typeof window !== 'undefined') {
  // 模块应用内联脚本专用：document 级监听统一登记，实例销毁时自动退订
  // v7.1 修复：兼容 wrapper 多包一层 appId 的调用形态 (appId, appId, type, realFn)，
  //   否则内联脚本把字符串当 listener 传入 → addEventListener 抛
  //   "parameter 2 is not of type 'Object'" → 子页脚本中断、render() 永不执行。
  window.__bindAppDocListener = function (appId, type, fn, opts) {
    if (typeof fn !== 'function' && typeof opts === 'function') {
      type = fn; fn = opts; opts = undefined;
    }
    document.addEventListener(type, fn, opts);
    let list = appDocListenerRegistry.get(appId);
    if (!list) { list = []; appDocListenerRegistry.set(appId, list); }
    list.push({ type, fn, opts });
  };
  // 自定义清理登记（如 VFS/剪贴板订阅退订函数）
  window.__addAppCleanup = function (appId, fn) {
    if (typeof fn !== 'function') return;
    let list = appCleanupRegistry.get(appId);
    if (!list) { list = []; appCleanupRegistry.set(appId, list); }
    list.push(fn);
  };
}

/** 向应用实例内全部 iframe 广播 APP_CLOSE 生命周期事件 */
export function broadcastAppClose(wrapperEl) {
  if (!wrapperEl || !wrapperEl.querySelectorAll) return;
  wrapperEl.querySelectorAll('iframe').forEach((iframe) => {
    try {
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage({ type: 'APP_CLOSE' }, '*');
      }
    } catch (e) { /* 跨域或上下文已销毁时忽略 */ }
  });
  // v9.94 #169：closed 相 DOM 事件（app-bus 监听转发 system/lifecycle 总线广播——
  // 事件解耦，page-stack 不新增 import 边）
  const appId = wrapperEl.getAttribute('data-bus-app-id') || (wrapperEl.id || '').replace('app-instance-', '');
  if (appId) {
    try { document.dispatchEvent(new CustomEvent('app-closed', { detail: { appId } })); } catch (e) {}
  }
}

/** 宽限期后摘除实例 DOM（立即隐藏并摘除 id，防止重复 id 与僵尸节点被查询命中） */
function scheduleInstanceRemoval(wrapperEl) {
  wrapperEl.style.display = 'none';
  wrapperEl.removeAttribute('id');
  setTimeout(() => {
    if (wrapperEl && wrapperEl.parentNode) {
      wrapperEl.parentNode.removeChild(wrapperEl);
    }
  }, APP_CLOSE_GRACE_MS);
}

/** 销毁指定应用的内存与 DOM 实例（多任务关闭时调用） */
export function destroyAppInstance(appId) {
  if (appInstancesMap.has(appId)) {
    const el = appInstancesMap.get(appId);
    appInstancesMap.delete(appId);
    try { forgetApp(appId); } catch (e) {} // 冻结中心登记同步清理
    broadcastAppClose(el);
    scheduleInstanceRemoval(el);
  }
  // 内联脚本登记的 document 监听/订阅集中退订（重建实例前必清，防累积泄漏）
  releaseAppListeners(appId);
  // 无论 Map 中是否存在都广播：其他模块可借此做自身清理
  document.dispatchEvent(new CustomEvent('app-instance-destroyed', { detail: { appId } }));
}

/** 清除所有已实例化的应用内存 */
export function clearAllAppInstances() {
  const all = Array.from(appInstancesMap.entries());
  appInstancesMap.clear();
  all.forEach(([appId, el]) => {
    try { forgetApp(appId); } catch (e) {}
    broadcastAppClose(el);
    scheduleInstanceRemoval(el);
    releaseAppListeners(appId);
  });
  // 同上：逐一广播，其他模块可借此做自身清理
  all.forEach(([appId]) => {
    document.dispatchEvent(new CustomEvent('app-instance-destroyed', { detail: { appId } }));
  });
}

/** 推入子页面（正向导航） */
export function pushSubPage(pageIdx) {
  if (!state.currentApp || pageIdx >= state.currentApp.pages.length) return;

  // v7.72：前进通道置位（M3 共享轴滑入）—— 与返回通道（官方预测性返回缩放+淡换）分治
  state.subpageMotion = 'forward';

  // 同页幂等守卫：目标页已是栈顶时不再重复压栈（防双击把同一页压两次、
  // 动画中途被拉回最右重新起滑）。返回途中重推同页 = 取消返回继续前进。
  if (state.navHistory[state.navHistory.length - 1] === pageIdx) {
    state.popInProgress = false;
    if (state.subpageSpring.target !== 1) {
      state.subpageSpring.setTarget(1);
      startLoop();
    }
    return;
  }

  // 多级菜单/子页展开：利落从右侧滑出，单步到位无回弹
  // v7.18：经 scaleAnimSpeed 套用开发者「动画倍率」（与开合/切换动画同一时间轴）
  const snappySubpageParams = scaleAnimSpeed(makeSpringParams(0.26, 1.0, 1));
  state.subpageSpring.reconfigure(snappySubpageParams);
  // v7.41：前进导航永远走规范右滑入场通道 —— 清掉上次手势遗留的方向/纵向偏移
  state.subpageBackDir = 0;
  state.subpageBackTy = 0;

  if (state.popInProgress) {
    // 返回途中再次前进：取消待弹栈，继承弹簧当前位置/速度 → 无缝反转
    state.popInProgress = false;
    state.navHistory.push(pageIdx);
    renderPageStack();
    state.subpageSpring.setTarget(1);
  } else {
    state.navHistory.push(pageIdx);
    renderPageStack();
    // 全新推入：进度归零起滑；同步写出第 0 帧位姿，
    // 消除“renderPageStack 先摆到位 → 下一帧又从最右开始滑”的单帧闪现
    state.subpageSpring.x = 0;
    state.subpageSpring.v = 0;
    state.subpageSpring.setTarget(1, 0);
  }
  renderSubPages(true);
  startLoop();
}

/**
 * 弹出子页面（返回上级）—— 统一弹簧物理。
 * 弹簧收敛后由主循环执行真正的 navHistory.pop()，动画到位才交接，
 * 与推入共用同一套弹簧参数，来回物理完全对称；支持继承手势释放速度。
 * @param {number} velocity 弹簧初速（进度单位/秒，边缘拖拽释放时传入）
 * @param {{fromGesture?: boolean}} [opts] fromGesture=true（手势提交）：保留
 *        手势方向/纵向偏移 —— 页面沿手指方向飞离；按钮触发重置为规范右滑通道
 */
export function popSubPage(velocity = 0, opts = {}) {
  if (!state.currentApp) return;

  if (state.navHistory.length > 1) {
    if (state.popInProgress) return; // 返回动画进行中忽略连点（与 AOSP 一致）
    state.popInProgress = true;
    // v7.75：subpageMotion 不再置 'back'（v7.72 官方居中缩放淡换通道退役）——
    // 返回键与手势统一走 v7.41 卡片渲染通道（横移跟手 + 缩放 + 下方压暗）
    // v7.18：同上 —— 返回弹簧也套用动画倍率
    const snappySubpageParams = scaleAnimSpeed(makeSpringParams(0.24, 1.0, 1));
    state.subpageSpring.reconfigure(snappySubpageParams);
    // v7.41：按钮触发（导航栏返回键/应用内返回）重置方向为规范右滑；
    // 手势提交保留方向/纵向偏移，飞离方向与手指一致
    if (!opts.fromGesture) {
      state.subpageBackDir = 0;
      state.subpageBackTy = 0;
    }
    state.subpageSpring.setTarget(0, velocity);
    updateNavHeader(1); // 标题/返回键立即切到上级页面
    startLoop();
  } else {
    closeApp(0, 0, 0);
  }
}



