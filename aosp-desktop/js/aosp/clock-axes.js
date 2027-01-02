// ==================== clock-axes.js — 时钟可变字体五轴调节（v11.61 · #330 超越源码交付） ====================
/**
 * 单一实现线：五轴状态域（ROND/opsz/slnt/wdth/wght）+ 预设档真值 + 跨页同步。
 *
 * 真源链：
 *  - 轴域 = GoogleSansFlex.ttf fvar 实测（assets/fonts/google-sans-flex.css 头注 v11.53）：
 *      ROND 0~100 / opsz 1~144 / slnt -10~0 / wdth 25~151 / wght 1~1000
 *  - 预设档 = deskclock 9.3 style-bag 展开（docs/reference/deskclock-9.3/style-bag-9.3.tsv，
 *      72 条 fontVariationSettings 全录；本档精选时钟上下文 6 档 + 锁屏基线）
 *  - 同步 = CLOCK_AXES_KEY 单一真源（localStorage）+ CLOCK_AXES_CHANGED_EVENT 跨页事件
 *      （clock-font-v1 分键先例：表盘/字体族/轴参数是三个 AOSP 设置域，互不覆写）
 *
 * 消费方（三处，改轴即全局同步——用户裁决「一处调全局同步」）：
 *  - lock-screen.js applyClockVariation()：锁屏大时钟（font-variation-settings 直写）
 *  - apps/clock-app/index.html：--g93-axes-* CSS 变量运行时覆盖（主钟/城市钟/暂停态）
 *  - theme-engine.js 五轴面板：设置入口 + 实时预览格
 */

/** 轴参数存储键（与 clock-font-v1 键分离——字体族选择与轴参数是两个设置域） */
export const CLOCK_AXES_KEY = 'aosp-desktop:clock-axes-v1';
/** 轴参数变更事件（跨页同步：lock-screen / clock-app / theme-engine 三消费方） */
export const CLOCK_AXES_CHANGED_EVENT = 'clock-axes-changed';

/** fvar 轴域（GoogleSansFlex.ttf fontTools.ttLib 实测，见 google-sans-flex.css 头注） */
export const CLOCK_AXIS_RANGES = {
  wght: { min: 1, max: 1000, step: 1, def: 300 },
  wdth: { min: 25, max: 151, step: 0.5, def: 100 },
  opsz: { min: 1, max: 144, step: 1, def: 96 },
  ROND: { min: 0, max: 100, step: 1, def: 0 },
  slnt: { min: -10, max: 0, step: 0.5, def: 0 },
};

/** 五轴面板 UI 顺序（用户口径「五轴」：ROND/opsz/slnt/wdth/wght） */
export const CLOCK_AXIS_ORDER = ['ROND', 'opsz', 'slnt', 'wdth', 'wght'];

/** 锁屏基线（v9.26 LOCK_CLOCK_VARIATION 同值：wght300/wdth100/opsz96 + slnt/ROND 缺省 0） */
export const CLOCK_AXES_DEFAULT = Object.freeze(
  Object.fromEntries(Object.entries(CLOCK_AXIS_RANGES).map(([k, r]) => [k, r.def]))
);

/**
 * deskclock 9.3 真值预设档（docs/reference/deskclock-9.3/REFERENCE.md 发现二精选；
 * 每档 note = 源 style 名——AOSP 设置内可溯源）。
 */
export const CLOCK_AXES_PRESETS = [
  {
    id: 'legacy-time-display',
    label: '主时钟·瘦长',
    note: 'TextAppearance.Legacy.Time.DisplayLarge',
    axes: { wght: 450, wdth: 70, opsz: 57, ROND: 100, slnt: 0 },
  },
  {
    id: 'timer-paused',
    label: '计时暂停',
    note: 'TimerCountdownTextPausedStyle',
    axes: { wght: 300, wdth: 70, opsz: 57, ROND: 100, slnt: 0 },
  },
  {
    id: 'city-clock',
    label: '城市钟',
    note: 'CityDigitalClockTextStyle',
    axes: { wght: 500, wdth: 100, opsz: 57, ROND: 100, slnt: 0 },
  },
  {
    id: 'alarm-enabled',
    label: '闹钟卡',
    note: 'AlarmCardDigitalClockEnabledStyle',
    axes: { wght: 500, wdth: 100, opsz: 57, ROND: 100, slnt: 0 },
  },
  {
    id: 'gastown-timers',
    label: '多计时器',
    note: 'GastownTimerCountdownTextMultipleTimersStyle',
    axes: { wght: 500, wdth: 80, opsz: 57, ROND: 100, slnt: 0 },
  },
  {
    id: 'gm3-emphasized',
    label: 'Gm3 强调',
    note: 'TextAppearance.Gm3.Sys.Typescale.Emphasized.Variable',
    axes: { wght: 500, wdth: 100, opsz: 57, ROND: 100, slnt: 0 },
  },
  {
    id: 'lock-baseline',
    label: '锁屏基线',
    note: 'v9.26 LOCK_CLOCK_VARIATION 同值基线',
    axes: { ...CLOCK_AXES_DEFAULT },
  },
];

/** 轴值钳制到 fvar 域（滑杆步进与手写 JSON 双入口共用） */
export function clampAxes(partial) {
  const out = { ...CLOCK_AXES_DEFAULT };
  for (const k of CLOCK_AXIS_ORDER) {
    const v = Number(partial?.[k]);
    if (Number.isFinite(v)) {
      const r = CLOCK_AXIS_RANGES[k];
      out[k] = Math.min(r.max, Math.max(r.min, v));
    }
  }
  return out;
}

/** 从 localStorage 读轴参数（损坏 JSON / 缺轴 → 默认补全，clock-font parseClockFontPref 同构） */
export function loadClockAxes() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLOCK_AXES_KEY) || '{}');
    return clampAxes(raw.axes || raw);
  } catch (e) {
    return { ...CLOCK_AXES_DEFAULT };
  }
}

/** 轴参数落盘 + 广播（单一真源写入口）。
 *  同步双通道（v11.61 架构注）：同文档走 CustomEvent（lock-screen 主文档即时跟随）；
 *  跨 iframe（settings/clock-app 各自独立文档）走原生 storage 事件——同源 iframe
 *  对 localStorage 写入自动收到 storage（不含写入者自身），消费方按 axesFromStorageEvent 过滤。 */
export function saveClockAxes(partial) {
  const axes = clampAxes(partial);
  try { localStorage.setItem(CLOCK_AXES_KEY, JSON.stringify({ axes })); } catch (e) { /* 配额满静默 */ }
  document.dispatchEvent(new CustomEvent(CLOCK_AXES_CHANGED_EVENT, { detail: { axes } }));
  return axes;
}

/** storage 事件过滤 helper（消费方通用：只认本键，解析失败静默忽略） */
export function axesFromStorageEvent(e) {
  if (!e || e.key !== CLOCK_AXES_KEY || !e.newValue) return null;
  try { return clampAxes(JSON.parse(e.newValue).axes || {}); } catch (err) { return null; }
}

/**
 * 五轴 → font-variation-settings 字符串。
 * 排序格式与 FontVariationUtils.kt L22-52 链路一致（轴名引号 + 逗号空格分隔）。
 * 全值等于默认时仍输出（调用方语义为显式注入——与 v9.26 「显式写回非清空」裁决一致，
 * 避免 .lock-clock 无静态 fvs 时回落 Roboto Flex 默认 wght 400 变粗 bug）。
 */
export function axesToCssString(axes) {
  const a = clampAxes(axes);
  return CLOCK_AXIS_ORDER.map((k) => `'${k}' ${a[k]}`).join(', ');
}

/** 两轴组近似等值（事件回环去抖用：detail 与当前 DOM 态一致则消费方可跳过重渲） */
export function axesEqual(a, b) {
  return CLOCK_AXIS_ORDER.every((k) => Number(a?.[k]) === Number(b?.[k]));
}
