// ==================== clock93-core.mjs — Google Clock 9.3「Gastown」逻辑核（按源码从零重写） ====================
//
// v11.61 #330 返工：v11.61 的自创逻辑全部废弃，本文件逐条对齐反编译源码：
//   · 逻辑真源 = docs/reference/deskclock/*.java（AOSP DeskClock 模型，Google Clock 同源逻辑层）
//     —— Timer.java 五态 / StopwatchModel.java 98 圈 / Weekdays.java 位掩码 / SettingsDAO.java snooze
//     —— City.java 比较器（按当前 UTC 偏移（DST 实时）→ 名称）
//   · 9.3 增量 = gastown93 反编译证据卷（docs/reference/deskclock/gastown93/）：
//     布局 time_digit 属性（预设 5/10/30/45）、样式 bag（fontVariationSettings 矩阵）、
//     字体链（GMS 可下载字体 Google Sans Flex）、zh 字符串（文案逐字）。
// 纪律：零 DOM / 零 Date.now / 零 Math.random（时基与随机源全注入），供 vitest 直接 import。
// DOM 接线在 app.mjs；9.3 原始 AVD 资产在 avd/（逐字证据，禁改）。

/** 9.3 主壳 tab 顺序（gastown_tab_menu，真机序，不可调换） */
export const TAB_ORDER = ['Alarm', 'World', 'Timer', 'Stopwatch', 'Bedtime'];

/** zh 文案（gastown-menu_* / menu_* 字符串逐字） */
export const TAB_LABELS = {
  Alarm: '闹钟', World: '世界时钟', Timer: '计时器',
  Stopwatch: '秒表', Bedtime: '就寝时间',
};

/** 9.3 实测规格（结构断言的单源；Web 以 CSS 变量/px 落地，dp≈px @1x） */
export const GASTOWN93_SPEC = Object.freeze({
  fabSize: 80, fabCorner: 24, fabIcon: 28, fabMargin: 16, // fabMargin ← gastown_fab_margin (gastown_desk_clock TM.xml)
  alarmCardCorner: 24, alarmCardElevation: 0, alarmTimeSp: 36,
  mainClockSp: 56, mainAnalogDp: 240, wideAnalogDp: 300,
  cityNameSp: 24, cityOffsetSp: 16, cityClockSp: 57, cityAnalogDp: 76,
  timerTrackDp: 340, timerTrackThickness: 12, timerTrackCorner: 6, timerGap: 12,
  // ↓ 以下三项取自 gastown93 arsc（layouts-resolved.txt / gastown_timer_card res/N4.xml）
  timerLabelSp: 16,            // timer_label  textSize=16sp
  timerAddMinGuide: 0.68,      // add_one_min_button_end_guide  Guideline percent=0.68
  timerCardSpacer: 0.06,       // timer_card_spacer_size  Space percent=0.06
  stopwatchNavPadding: 12,     // gastown_stopwatch_nav_button_padding
  stopwatchLapMargin: 12,      // gastown_stopwatch_lap_view_margin
  // CircularProgressIndicator 派生量（MDC 几何：drawIndicator 以 trackThickness 为环宽，
  // gap 为 indicator 与 track 的同心断隙，corner 为 stroke cap 的圆角半径钳制）
  ringRadius: (340 - 12) / 2,  // (indicatorSize - trackThickness) / 2 = 164
  ringCircumference: 2 * Math.PI * ((340 - 12) / 2), // ≈ 1030.088
  timerTextSp: 80, timerButtonCorner: 512, timerUnitSp: 16,
  timerSetupDigitsSp: 200, presetChipSize: 80,
  stopwatchNavDp: 48, railWidth: 80,
  /** 预设分钟（core_time_preset_view 布局 time_digit 属性逐字：5/10/30/45 四枚，
   *  HorizontalScrollView 横滚；v11.50 的 1/3/5/10/15 五枚已翻面废弃） */
  presetMinutes: [5, 10, 30, 45],
  /** 秒表圈数上限（StopwatchModel.java canLap(): getLaps().size() < 98） */
  maxLaps: 98,
  /** 闹钟默认延后分钟（SettingsDAO.java: KEY_ALARM_SNOOZE 缺省 "10"） */
  defaultSnoozeMinutes: 10,
  /** 9.3 大时间字体轴（TextAppearance.Time.DisplayLarge + 家族层 opsz 57 合成） */
  fontAxes: { wght: 450, ROND: 100, wdth: 80, opsz: 57 },
  cityAxes: { wght: 500, ROND: 100, wdth: 100, opsz: 57 },
  pausedAxes: { wght: 250, ROND: 100, wdth: 80, opsz: 57 },
  multiAxes: { wght: 500, ROND: 100, wdth: 80, opsz: 57 },
  setupAxes: { wght: 500, ROND: 100, wdth: 70, opsz: 144 },
  letterSpacing: -0.04,
  breakpoints: { height600: 600, height800: 800, width1536: 1536 },
});

/** 计时器预设分钟（布局 time_digit 逐字证据） */
export const PRESET_MINUTES = GASTOWN93_SPEC.presetMinutes;

/** 闹钟延后时长可选值（settings.xml snooze_duration_values 逐值 = 1..30 每分钟；缺省 10
 *  = SettingsDAO.java L352 getString(KEY_ALARM_SNOOZE, "10")；zh-rCN arrays
 *  snooze_duration_entries「1 分钟…30 分钟」逐字。v11.61 的「5..30 步进 5」与源码不符，本版翻面） */
export const SNOOZE_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];

// ---------------------------------------------------------------- 星期（Weekdays.java）
/** AOSP Weekdays.java 位掩码：Calendar.MONDAY=0x01 … Calendar.SUNDAY=0x40（逐字移植） */
export const WEEKDAY_BIT = Object.freeze({
  Mon: 0x01, Tue: 0x02, Wed: 0x04, Thu: 0x08, Fri: 0x10, Sat: 0x20, Sun: 0x40,
});
/** Calendar.DAY_OF_WEEK → 位（Weekdays.java sCalendarDayToBit 同表） */
export const CAL_DAY_TO_BIT = Object.freeze({ 2: 0x01, 3: 0x02, 4: 0x04, 5: 0x08, 6: 0x10, 7: 0x20, 1: 0x40 });
/** zh 短标签（getFirstDayOfWeek=zh 惯例日一~六序；getShortWeekdays "周一" 形态） */
export const WEEKDAY_ZH = Object.freeze(['周日', '周一', '周二', '周三', '周四', '周五', '周六']);

// ---------------------------------------------------------------- 时间格式化
export const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

/** 时/分 → HH:MM（闹钟卡 36sp TextTime / 就寝行） */
export function formatAlarmTime(h, m) {
  return `${pad2(h)}:${pad2(m)}`;
}

/**
 * 秒表主时间（Gastown zh 格式串逐字）：
 *   gastown_stopwatch_minutes_seconds "%1$02d:%2$02d"（<1 小时）
 *   gastown_stopwatch_hours_minutes_seconds "%1$02d:%2$02d:%3$02d"（≥1 小时）
 * 9.3 Gastown 主显示无厘秒（AutoSizingTextView 单节点，布局无 .cs 子 TextView）。
 */
export function formatStopwatch(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const s = t % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600);
  return h > 0 ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
}

/**
 * 计时器倒计时（80sp 内嵌文本，tnum）：剩余取整秒（AOSP 语义：剩余向下取整显示），
 * <1 小时 → MM:SS，≥1 小时 → H:MM:SS。
 */
export function formatCountdown(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const s = t % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600);
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
}

/** zh 时长文案（SettingsDAO/时长条目惯例："X 小时"/"X 小时 Y 分钟"；0 分钟 → "" 由调用方隐藏） */
export function formatDurationZh(mins) {
  const h = Math.floor(mins / 60), m = Math.round(mins % 60);
  if (h === 0 && m === 0) return '';
  if (h === 0) return `${m} 分钟`;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分钟`;
}

// ---------------------------------------------------------------- 世界时钟（City.java 语义）
/**
 * 城市时区偏移（分钟）——真实 IANA 时区 + DST 实时计算（City.java:
 * TimeZone.getOffset(now) 语义；v11.61 写死固定偏移已废弃）。
 * Intl.DateTimeFormat timeZoneName='longOffset' → "GMT+09:00"。
 */
export function cityOffsetMinutes(tzId, nowMs) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tzId, timeZoneName: 'longOffset' })
      .formatToParts(new Date(nowMs));
    const tz = parts.find((p) => p.type === 'timeZoneName')?.value || 'GMT';
    const m = /^GMT([+-])(\d{1,2}):?(\d{2})?$/.exec(tz);
    if (!m) return 0;
    const sign = m[1] === '+' ? 1 : -1;
    return sign * (Number(m[2]) * 60 + Number(m[3] || 0));
  } catch (e) {
    return 0;
  }
}

/** 城市当地时间（注入 now）→ { h, m, text } */
export function cityClockAt(tzId, nowMs) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tzId, hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(new Date(nowMs));
    const h = Number(parts.find((p) => p.type === 'hour')?.value || 0);
    const m = Number(parts.find((p) => p.type === 'minute')?.value || 0);
    const d = Number(parts.find((p) => p.type === 'day')?.value || 0);
    return { h, m, d, text: `${pad2(h)}:${pad2(m)}` };
  } catch (e) {
    return { h: 0, m: 0, d: 0, text: '00:00' };
  }
}

/** 城市日序（1=周一 … 7=周日，ISO 语义；与 WEEKDAY_ZH 数组序差一位，此处换算） */
export function cityWeekdayIso(tzId, nowMs) {
  const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tzId, weekday: 'short' });
  const w = dtf.format(new Date(nowMs));
  return { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[w] || 1;
}

/**
 * City.java 比较器：先按当前 UTC 偏移升序（DST 实时），偏移相同按名称。
 * AOSP UtcOffsetComparator(now) + UtcOffsetNameComparator 链式语义。
 */
export function sortCities(cities, nowMs) {
  return [...cities].sort((a, b) => {
    const oa = cityOffsetMinutes(a.tzId, nowMs);
    const ob = cityOffsetMinutes(b.tzId, nowMs);
    if (oa !== ob) return oa - ob;
    return String(a.name).localeCompare(String(b.name), 'zh-Hans-CN');
  });
}

/**
 * 时差行文案（world_* zh 字符串逐字）：
 *   早 %s / 晚 %s（world_time_ahead/behind，纯小时）；跨日城市附 world_day_of_week_label「/ 周X」。
 *   差为零 → 返回 ''（调用方隐藏该行，与真机行隐藏一致）。
 * 早/晚方向：AOSP ClockFragment 语义 = 城市相对本地的偏移差（offset - localOffset）。
 */
export function worldOffsetText(tzId, nowMs, localOffsetMin) {
  const diff = cityOffsetMinutes(tzId, nowMs) - localOffsetMin;
  if (diff === 0) return '';
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 60), m = abs % 60;
  const dur = m === 0 ? formatDurationZh(h * 60) : `${formatDurationZh(h * 60)} ${m} 分钟`;
  const dir = diff > 0 ? '早' : '晚';
  // 跨日标注：城市日历日 ≠ 本地日 → world_hours_tomorrow/yesterday「明天/昨天」标注位
  const localIso = cityWeekdayIso('Etc/UTC', nowMs + localOffsetMin * 60000);
  const cityIso = cityWeekdayIso(tzId, nowMs);
  let dayTag = '';
  if (cityIso === (localIso % 7) + 1) dayTag = '（明天）';
  else if (cityIso === ((localIso + 5) % 7) + 1) dayTag = '（昨天）';
  return `${dir} ${dur}${dayTag}`;
}

// ---------------------------------------------------------------- 闹钟（Alarm.java / Weekdays.java）
/**
 * 建闹钟（位掩码 days；label；snooze 分钟缺省 10 —— SettingsDAO 缺省）。
 * v11.61 per-alarm 字段（alarm_detail_dialog_fragment 语义）：
 *   ringtone —— 本闹钟铃声（'' = 跟随全局默认 KEY_DEFAULT_ALARM_RINGTONE_URI 链；
 *               静音位 RINGTONE_SILENT 共用池 id）；消费面 resolveAlarmRingtone。
 *   vibrate  —— 本闹钟振动（AlarmActivity 振动链；AOSP Alarm.vibrate 缺省 false，标注同源缺省）。
 */
export function makeAlarm({ id, h, m, days = 0, label = '', enabled = true, snoozeMinutes = GASTOWN93_SPEC.defaultSnoozeMinutes, ringtone = '', vibrate = false }) {
  return {
    id: String(id),
    h: ((Math.trunc(h) % 24) + 24) % 24,
    m: ((Math.trunc(m) % 60) + 60) % 60,
    days: days & 0x7f,
    label: String(label || ''),
    enabled: !!enabled,
    snoozeMinutes: SNOOZE_CHOICES.includes(snoozeMinutes) ? snoozeMinutes : 10,
    ringtone: typeof ringtone === 'string' ? ringtone : '',
    vibrate: !!vibrate,
  };
}

/**
 * 本闹钟铃声实态（AlarmActivity/Klaxon 消费链）：per-alarm 优先，空值回落全局默认
 * （DefaultRingtonePreference 语义）；缺位回落池首位与 v11.61 消费面同构。
 */
export function resolveAlarmRingtone(alarm, settings = {}) {
  if (alarm && typeof alarm.ringtone === 'string' && alarm.ringtone) return alarm.ringtone;
  return (settings && settings.alarmRingtone) || 'oxygen';
}

/**
 * 闹钟卡底行说明（alarm_card_silent/vibrate zh 逐字；FlexboxLayout 底行语义）：
 *   铃声实态 = 静音且振动开 → 仅振动；静音且振动关 → 静音；其余 → ''（真机不显示）。
 */
export function alarmCardNote(alarm, settings = {}) {
  if (!alarm) return '';
  if (resolveAlarmRingtone(alarm, settings) !== RINGTONE_SILENT) return '';
  return alarm.vibrate ? ALARM_STRINGS.cardVibrate : ALARM_STRINGS.cardSilent;
}

/**
 * 下次响铃时刻（毫秒时间戳，注入 now 与本地偏移）。
 * 空掩码 = 单次：只取今天/明天下一次；有掩码 = Weekdays 命中最近未来日（AOSP
 * AlarmInstance.getNextAlarmTime 语义）。
 */
export function nextAlarmAt(alarm, nowMs, localOffsetMin = 0) {
  const local = new Date(nowMs + localOffsetMin * 60000);
  const baseMidnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - localOffsetMin * 60000;
  // Calendar.MONDAY=0x01 … SUNDAY=0x40（Weekdays.java sCalendarDayToBit 同表）
  const dowBit = { 1: 0x01, 2: 0x02, 3: 0x04, 4: 0x08, 5: 0x10, 6: 0x20, 0: 0x40 };
  for (let i = 0; i < 8; i++) {
    const at = baseMidnight + (alarm.h * 3600 + alarm.m * 60) * 1000 + i * 86400000;
    if (at <= nowMs) continue;
    if (alarm.days === 0) return at;
    const dow = new Date(at + localOffsetMin * 60000).getUTCDay();
    if (alarm.days & dowBit[dow]) return at;
  }
  return -1;
}

/** 下次响铃状态行（alarm_scheduled_for_today/tomorrow/date zh 逐字；关闭态 alarm_is_off） */
export function upcomingText(alarm, nowMs, localOffsetMin = 0) {
  if (!alarm.enabled) return '闹钟已关闭'; // alarm_alert_off_text
  const at = nextAlarmAt(alarm, nowMs, localOffsetMin);
  if (at < 0) return '闹钟已关闭';
  const local = new Date(nowMs + localOffsetMin * 60000);
  const ring = new Date(at + localOffsetMin * 60000);
  const sameDay = local.getUTCFullYear() === ring.getUTCFullYear()
    && local.getUTCMonth() === ring.getUTCMonth() && local.getUTCDate() === ring.getUTCDate();
  const tomorrow = new Date(nowMs + localOffsetMin * 60000 + 86400000);
  const isTomorrow = ring.getUTCDate() === tomorrow.getUTCDate()
    && ring.getUTCMonth() === tomorrow.getUTCMonth() && ring.getUTCFullYear() === tomorrow.getUTCFullYear();
  if (sameDay) return '时间预定在今天'; // alarm_scheduled_for_today
  if (isTomorrow) return '时间预定在明天'; // alarm_scheduled_for_tomorrow
  return `时间预定在 ${WEEKDAY_ZH[ring.getUTCDay()]}`; // alarm_scheduled_for_date %s
}

export const sortAlarms = (list) => [...list].sort((a, b) => a.h - b.h || a.m - b.m || String(a.id).localeCompare(String(b.id)));

// ---------------------------------------------------------------- 计时器（Timer.java 逐字）
/** Timer.java State 枚举值（RUNNING=1, PAUSED=2, EXPIRED=3, RESET=4, MISSED=5） */
export const TIMER_STATE = Object.freeze({ RUNNING: 1, PAUSED: 2, EXPIRED: 3, RESET: 4, MISSED: 5 });

/** Timer.java MIN_LENGTH = SECOND_IN_MILLIS */
export const TIMER_MIN_LENGTH = 1000;

/** Timer.java 到期排序 stateExpiryOrder（MISSED, EXPIRED, RUNNING, PAUSED, RESET） */
const TIMER_EXPIRY_ORDER = [
  TIMER_STATE.MISSED, TIMER_STATE.EXPIRED, TIMER_STATE.RUNNING, TIMER_STATE.PAUSED, TIMER_STATE.RESET,
];

export const timerStateOrder = (s) => TIMER_EXPIRY_ORDER.indexOf(s);

/** 建计时器（RESET 态；length/totalLength 毫秒） */
export function makeTimer({ id, length, label = '' }) {
  return {
    id: String(id),
    state: TIMER_STATE.RESET,
    length,
    totalLength: length,
    remainingTime: length,
    lastStartTime: 0,
    label: String(label || ''),
  };
}

/**
 * Timer.java getRemainingTime：PAUSED/RESET 返回冻结剩余；
 * RUNNING/EXPIRED/MISSED = remainingTime - max(0, now - lastStartTime)（单调递减）。
 */
export function timerRemaining(timer, nowMs) {
  if (timer.state === TIMER_STATE.PAUSED || timer.state === TIMER_STATE.RESET) {
    return timer.remainingTime;
  }
  return timer.remainingTime - Math.max(0, nowMs - timer.lastStartTime);
}

/** Timer.java start()：RESET/PAUSED → RUNNING（记 lastStartTime） */
export function timerStart(timer, nowMs) {
  if (timer.state === TIMER_STATE.RUNNING || timer.state === TIMER_STATE.EXPIRED || timer.state === TIMER_STATE.MISSED) {
    return timer;
  }
  return { ...timer, state: TIMER_STATE.RUNNING, lastStartTime: nowMs };
}

/** Timer.java pause()：RUNNING → PAUSED（剩余冻结） */
export function timerPause(timer, nowMs) {
  if (timer.state !== TIMER_STATE.RUNNING) return timer;
  return { ...timer, state: TIMER_STATE.PAUSED, remainingTime: timerRemaining(timer, nowMs), lastStartTime: 0 };
}

/** Timer.java addMinute()：RUNNING/PAUSED → 剩余与总长各 +60000 */
export function timerAddMinute(timer, nowMs) {
  if (timer.state !== TIMER_STATE.RUNNING && timer.state !== TIMER_STATE.PAUSED) return timer;
  return { ...timer, totalLength: timer.totalLength + 60000, remainingTime: timerRemaining(timer, nowMs) + 60000, lastStartTime: nowMs };
}

/** Timer.java reset()：任意态 → RESET（回到原长） */
export function timerReset(timer) {
  return { ...timer, state: TIMER_STATE.RESET, remainingTime: timer.length, totalLength: timer.length, lastStartTime: 0 };
}

/** 过期翻转（tick 判定：RUNNING 且剩余 ≤0 → EXPIRED） */
export function timerExpireIfDue(timer, nowMs) {
  if (timer.state === TIMER_STATE.RUNNING && timerRemaining(timer, nowMs) <= 0) {
    return { ...timer, state: TIMER_STATE.EXPIRED, remainingTime: 0 };
  }
  return timer;
}

/** 多计时器列表排序（TimerListAdapter stateExpiryOrder 同序） */
export function sortTimers(timers, nowMs) {
  const scored = timers.map((t) => ({ t, r: timerRemaining(t, nowMs) }));
  return scored.sort((a, b) => {
    const so = timerStateOrder(a.t.state) - timerStateOrder(b.t.state);
    if (so !== 0) return so;
    return a.r - b.r;
  }).map((x) => x.t);
}

// ---------------------------------------------------------------- 计时器键盘（TimerSetupView 语义）
/**
 * 3×4 键盘（1-9 / 00 / 0 / 退格）→ 六位数字串 HHMMSS，逐位左移压入（AOSP TimerSetupView
 * shiftLeft 同构）；00 键压入两位。h 上限 99、m/s 不钳制（90 分钟合法，启动后按进位显示）。
 */
export function keypadReducer(state, key) {
  const d = String((state && state.digits) || '000000').padStart(6, '0').slice(-6);
  if (key === 'backspace') return { digits: ('0' + d.slice(0, -1)).slice(-6) };
  if (key === 'clear') return { digits: '000000' };
  const s = String(key);
  if (!/^\d{1,2}$/.test(s)) return { digits: d };
  return { digits: (d + s).slice(-6) };
}

/** 六位数字串 → 总秒数（时 ≤99；分/秒不钳 59——AOSP 允许 90 分钟输入） */
export function digitsToSeconds(digits) {
  const d = String(digits || '000000').padStart(6, '0').slice(-6);
  const h = Number(d.slice(0, 2)), m = Number(d.slice(2, 4)), s = Number(d.slice(4, 6));
  return h * 3600 + m * 60 + s;
}

/** 预设分钟 → 六位数字串（00 + mm + 00；预设全部 <60 分钟，落分位） */
export function presetDigits(minutes) {
  return '00' + pad2(minutes) + '00';
}

/** 三列显示（时/分/秒 + 各自单位标签；timer_setup_description zh 序 = 时 分 秒） */
export function timerColumns(digits) {
  const d = String(digits || '000000').padStart(6, '0').slice(-6);
  return [
    { value: d.slice(0, 2), unit: '时' },
    { value: d.slice(2, 4), unit: '分' },
    { value: d.slice(4, 6), unit: '秒' },
  ];
}

/** 环形进度（indicatorSize 340 / trackThickness 12 / gap 12）→ SVG stroke-dasharray 参数 */
export function ringProgress(remainingMs, totalMs, circumference) {
  const p = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  return { fraction: p, dash: (p * circumference).toFixed(3), gap: (circumference * (1 - p)).toFixed(3) };
}

// ---------------------------------------------------------------- 秒表（StopwatchModel.java 逐字）
/** 记一圈：lapNumber 递增 / lapTime = 本次段时 / totalTime = 累计（StopwatchModel.addLap 同构） */
export function lapReducer(laps, elapsedMs) {
  const prevTotal = laps.length ? laps[laps.length - 1].totalTime : 0;
  const total = Math.max(prevTotal, elapsedMs);
  return [...laps, { lapNumber: laps.length + 1, lapTime: total - prevTotal, totalTime: total }];
}

/** StopwatchModel.canLap(): laps.size() < 98 */
export const canLap = (laps) => laps.length < GASTOWN93_SPEC.maxLaps;

/** 最快/最慢圈序号（StopwatchFragment：lapTime 最小/最大，≥2 圈才标注；同值取先出现） */
export function lapBestWorst(laps) {
  if (laps.length < 2) return { best: -1, worst: -1 };
  let best = 0, worst = 0;
  for (let i = 1; i < laps.length; i++) {
    if (laps[i].lapTime < laps[best].lapTime) best = i;
    if (laps[i].lapTime > laps[worst].lapTime) worst = i;
  }
  return { best: laps[best].lapTime === laps[worst].lapTime ? -1 : best, worst };
}

export const formatLap = (ms) => formatStopwatch(ms);

// ---------------------------------------------------------------- 就寝时间（Bedtime 语义）
/** 就寝→起床时长（分钟，跨零点加一天） */
export function bedtimeDurationMinutes(bedH, bedM, wakeH, wakeM) {
  const bed = bedH * 60 + bedM, wake = wakeH * 60 + wakeM;
  return (wake - bed + 1440) % 1440;
}

/**
 * v11.61 就寝页全功能（bedtime_dialog_fragment_template + 卡群真值）：
 *   days       —— 重复日位掩码（bedtime_dialog 含 weekdays_selector；缺省全选 = 每天沿用闹钟表单缺省语义，推断标注）
 *   reminderMin —— 就寝前提醒（bedtime_reminder_entries 逐值 15/30/45min/1h/Off；缺省 Off 标注推断）
 *   soundId    —— 助眠音效（sleep_sound_title_contemplation/deep_space/waves 三声场；'' = 未选）
 *   soundMin   —— 音效时长（sleep_sound_length_entries 逐值 10/20/30/40/50min/1h；缺省第二位标注推断）
 *   onboarded  —— 引导态翻面（bedtime_onboarding_intro：首访引导卡 → 开始使用）
 */
export function makeBed(p = {}) {
  return {
    bedH: 22, bedM: 30, wakeH: 7, wakeM: 0, enabled: true,
    days: 0x7f, reminderMin: 0, soundId: '', soundMin: 20, onboarded: false,
    ...p,
  };
}

/** 就寝提醒可选值（bedtime_reminder_entries 逐值 = [15,30,45,60,0]；0=Off 末位） */
export const BEDTIME_REMINDER_CHOICES = Object.freeze([15, 30, 45, 60, 0]);
/** 提醒条目文案（分钟态 zh 惯例「N 分钟」；1h「1 小时」；Off「关闭」——zh-strings 无逐值行，回落 AOSP zh-rCN 惯例） */
export function bedtimeReminderLabel(min) {
  if (!min || min <= 0) return '关闭';
  if (min === 60) return '1 小时';
  return `${min} 分钟`;
}

/** 助眠音效声场（sleep_sound_title_* zh 逐字；音色 = WebAudio 合成自创，无 APK 资产取证） */
export const SLEEP_SOUND_CHOICES = Object.freeze([
  { id: 'contemplation', name: '沉思' },
  { id: 'deep_space', name: '深邃的太空' },
  { id: 'waves', name: '海浪' },
]);
/** 音效时长可选值（sleep_sound_length_entries 逐值 = [10,20,30,40,50,60] 分钟） */
export const SLEEP_SOUND_LENGTH_CHOICES = Object.freeze([10, 20, 30, 40, 50, 60]);
/** 音效时长条目（60 → 1 小时；zh 惯例回落标注同提醒行） */
export function sleepSoundLengthLabel(min) {
  return min === 60 ? '1 小时' : `${min} 分钟`;
}

/** 就寝页 zh 文案（zh-strings.tsv 逐字；缺项 AOSP zh-rCN 惯例回落标注） */
export const BEDTIME_STRINGS = Object.freeze({
  title: '就寝时间',                       // menu_bedtime 0x7f14037f
  cardSchedule: '时间表',                  // bedtime_card_title_schedule 0x7f140209
  cardActivity: '近期就寝时间的活动',        // bedtime_card_title_activity_sleep 0x7f140205
  cardSounds: '助眠音效',                  // bedtime_card_title_sleep_sounds 0x7f14020a
  wakeLabel: '起床时间',                   // bedtime_wake 0x7f140225
  introTitle: '设置规律的就寝时间，改善睡眠质量',  // bedtime_onboarding_intro_title 0x7f14021d
  introDesc: '选择规律的就寝时间、放下设备并聆听舒缓的音效', // bedtime_onboarding_intro_description 0x7f14021c
  introButton: '开始使用',                 // bedtime_onboarding_intro_button 0x7f14021b
  reminderLabel: '提醒通知',               // bedtime_reminder_label 0x7f140222
  soundPlaying: '正在播放助眠音效',          // sleep_sound_playing 0x7f14051f
  soundPaused: '已暂停播放助眠音效',        // sleep_sound_paused 0x7f14051e
  disabledExplanation: '未设置就寝时间',     // bedtime_disabled_explanation 0x7f140212
});

/** 闹钟编辑层 zh 文案（alarm_detail_dialog_fragment 真值；ringtone_label zh 逐字 = 音效） */
export const ALARM_STRINGS = Object.freeze({
  ringtone: '音效',            // ringtone_label 0x7f1404de
  vibrate: '振动',             // alarm_vibrate 0x7f1401cb
  labelTitle: '闹钟名称',       // alarm_label_setting_title 0x7f1401a6
  delete: '删除',              // delete_button_text 0x7f1402a4
  save: '保存',                // save_button_text 0x7f1404e3
  edit: '修改',                // alarm_edit 0x7f14019b
  cardSilent: '静音',          // alarm_card_silent 0x7f140196
  cardVibrate: '仅振动',        // alarm_card_vibrate 0x7f140198
  // v11.61 时间选择器（gastown temporalpicker：表盘 ClockFaceView/ClockHandView +
  // 键盘 TimeElementTextInputLayout 双样式）；标签 zh 逐字：
  setHour: '设置小时',          // description_set_hour_button 0x7f1402a5
  setMinute: '设置分钟',        // description_set_minute_button 0x7f1402a6
  hourStatic: '小时',           // label_hours_static 0x7f14033d
  minuteStatic: '分钟',         // label_minutes_static 0x7f14033e
  // 真值键（arsc93-full.tsv zhCN）：material_timepicker_select_time 0x7f14037b / am 0x7f140372 / pm 0x7f14037a
  pickerTitle: '选择时间',       // material_timepicker_select_time zhCN（原自造「设置时间」退役）
  am: '上午',                   // material_timepicker_am zhCN
  pm: '下午',                   // material_timepicker_pm zhCN
});

/** 计时器补行 zh 文案（timer_label_setting_title / timer_stop 逐字） */
export const TIMER_STRINGS = Object.freeze({
  labelTitle: '计时器名称',  // timer_label_setting_title 0x7f14056d
  stop: '停止',             // timer_stop 0x7f14058c
});

/** 城市管理 zh 文案（popup_window_* / city_search_empty / cities_activity_title 逐字） */
export const CITY_STRINGS = Object.freeze({
  addCity: '添加城市',   // button_cities 0x7f14023d
  searchEmpty: '搜索城市', // city_search_empty 0x7f14026c
  citiesTitle: '城市',    // cities_activity_title 0x7f140264
  moveUp: '上移',        // popup_window_move_up_city 0x7f1404b4
  moveDown: '下移',      // popup_window_move_down_city 0x7f1404b2
  remove: '移除城市',     // popup_window_remove_city 0x7f1404b6
});

/** 9.3 字体轴串（序与源 fontVariationSettings 串逐字同构；含家族层 opsz；
 *  CRSV/FILL/GRAD/HEXP 为 GMS 件轴，OFL 发行缺列——浏览器对未注册轴静默忽略） */
export function fontVariation(axes = GASTOWN93_SPEC.fontAxes) {
  const parts = [`'wght' ${axes.wght}`];
  if (axes.ROND != null) parts.push(`'ROND' ${axes.ROND}`);
  if (axes.wdth != null) parts.push(`'wdth' ${axes.wdth}`);
  if (axes.opsz != null) parts.push(`'opsz' ${axes.opsz}`);
  return parts.join(', ');
}

/** 五 tab 键盘循环（左右键） */
export function nextTab(current, dir = 1) {
  const i = TAB_ORDER.indexOf(current);
  if (i < 0) return TAB_ORDER[0];
  return TAB_ORDER[(i + (dir > 0 ? 1 : -1) + TAB_ORDER.length) % TAB_ORDER.length];
}

// ---------------------------------------------------------------- 响铃执行层（v11.61 · docs/reference/deskclock 逐值移植）
/** 响铃自动静默缺省分钟（SettingsDAO.java L343 getString(KEY_AUTO_SILENCE, "10")） */
export const AUTO_SILENCE_DEFAULT_MIN = 10;
/** 闹钟渐强缺省秒（SettingsDAO.java L275 getString(KEY_ALARM_CRESCENDO, "0") = 关） */
export const ALARM_CRESCENDO_DEFAULT_SEC = 0;
/** 计时器渐强缺省秒（SettingsDAO.java L284 getString(KEY_TIMER_CRESCENDO, "0") = 关） */
export const TIMER_CRESCENDO_DEFAULT_SEC = 0;
/** 渐强时长可选项（SettingsActivity crescendo_values 逐值：0=关 + 5..60 秒步进 5；
 *  zh-strings.tsv crescendo_entries「渐强关闭/5 秒…60 秒」） */
export const CRESCENDO_CHOICES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];

/** 响铃层文案（zh-strings.tsv 逐字：alarm_alert_snooze_text「延后」/ alarm_alert_dismiss_text
 *  「停止」/ alarm_alert_snooze_until「延后至%s」/ alarm_alert_snoozed_text「已延后」） */
export const RING_STRINGS = Object.freeze({
  snooze: '延后',
  dismiss: '停止',
  snoozeUntilPrefix: '延后至',
  snoozed: '已延后',
});

/**
 * 渐强音量包络（AsyncRingtonePlayer.java L194-206 computeVolume 逐字）：
 *   fractionComplete = 1 - (stopTime - currentTime) / duration
 *   （elapsedCrescendoTime = stopTime - currentTime 为距渐强完成的剩余时间，
 *     故 fractionComplete 等价于已进行时间占比）；
 *   gain dB = (fractionComplete * 40) - 40（-40dB 近无声 → 0dB 全量）；
 *   volume = 10^(gain / 20)。
 * duration <= 0（渐强关闭）→ 恒 1（不缩放）。
 */
export function computeCrescendoVolume(elapsedMs, durationMs) {
  if (!durationMs || durationMs <= 0) return 1;
  const fractionComplete = elapsedMs / durationMs;
  const gain = (fractionComplete * 40) - 40;
  return Math.pow(10, gain / 20);
}

/**
 * 闹钟当秒触发判定：把时钟回退 1s 再求 nextAlarmAt，命中 (nowMs - 1000, nowMs]
 * 即为「该秒触发」——每秒 tick 单次判定语义，同一闹钟不会跨秒重复触发。
 * 贪睡态由调用方另册（snoozed 数组），本函数只判常规到期。
 */
export function isAlarmDueAt(alarm, nowMs, localOffsetMin = 0) {
  if (!alarm || !alarm.enabled) return false;
  // 探针回退 2s：nextAlarmAt 严格取「严格未来」时刻，闹钟目标恒为 X:X0:00.000 整秒界，
  // 而 tick 门落在整秒界后 ~0-16ms —— 回退 1s 会让目标秒界 <= 探针被跳过（E2E 实证）。
  // 命中窗 1100ms：秒界时刻在 (nowMs-1100, nowMs] 内即为「本 tick 该触发」，
  // 每秒恰好一个 tick 调用 → 单次触发；冻结丢秒（rAF 断流）语义 = 错过不补（MISSED 略）。
  const atBack = nextAlarmAt(alarm, nowMs - 2000, localOffsetMin);
  return atBack > 0 && atBack <= nowMs && (nowMs - atBack) <= 1100;
}

/** 贪睡再响时刻（AlarmStateManager.setSnoozeState L438-444：实例响铃时刻 += snooze 分钟） */
export function snoozeUntilMs(nowMs, minutes) {
  return nowMs + minutes * 60000;
}

// ---------------------------------------------------------------- 设置页（v11.61 · SettingsActivity/SettingsDAO + settings.xml 逐值）
// 真源链：① 结构 = AOSP res/xml/settings.xml（Android 17，三区段 时钟/闹钟/定时器）
//         ② 键值缺省 = docs/reference/deskclock/SettingsDAO.java（getString 带缺省实参）
//         ③ 条目数组 = AOSP arrays.xml 逐值（aosp-mirror 同源 fork 实拉）
//         ④ zh 文案 = gastown93/zh-strings.tsv 逐字优先，缺项回落 AOSP zh-rCN arrays
//
// 以下四项不在本窗落地（诚实边界，取证/宿主语义缺口）——见 #330 交付帖：
//   clock_style（9.3 Gastown 主钟仅数字形态，指针表盘零视觉取证，勿臆造）、
//   automatic_home_clock/home_time_zone（家钟卡语义 + 时区 zh 标签清单未取证）、
//   date_time（系统设置入口，web 无宿主）。

/** 设置缺省值（键名注释 = AOSP SharedPreferences 键；storage 落 clock93-v1.settings） */
export const SETTINGS_DEFAULTS = Object.freeze({
  alarmRingtone: 'oxygen',       // KEY_DEFAULT_ALARM_RINGTONE_URI：缺省位 = 铃声池首位（v11.61 消费语义延续）
  timerRingtone: 'timer_expire', // KEY_TIMER_RINGTONE：缺省 = R.raw.timer_expire（SettingsModel.getDefaultTimerRingtoneUri L134）
  alarmCrescendoSec: 0,          // KEY_ALARM_CRESCENDO "0"（SettingsDAO.java L275）
  timerCrescendoSec: 0,          // KEY_TIMER_CRESCENDO "0"（SettingsDAO.java L284）
  autoSilenceMin: 10,            // KEY_AUTO_SILENCE "10"（SettingsDAO.java L343）；-1 = 永不（auto_silence_values 末位）
  snoozeMin: 10,                 // KEY_ALARM_SNOOZE "10"（SettingsDAO.java L352）
  volumeButton: '0',             // KEY_VOLUME_BUTTONS 缺省 DEFAULT_VOLUME_BEHAVIOR="0"（SettingsDAO.java L326-336）
  timerVibrate: false,           // KEY_TIMER_VIBRATE false（SettingsDAO.java L237）
  displaySeconds: false,         // KEY_CLOCK_DISPLAY_SECONDS false（SettingsDAO.java L153）
  weekStart: 2,                  // KEY_WEEK_START：动态缺省 = locale 首日（SettingsDAO.java L293 getFirstDayOfWeek）——zh-CN = 周一
  alarmVolumePct: 100,           // 闹钟音量（AlarmVolumePreference：设备 STREAM_ALARM 音量；web 映射响铃增益百分比）
  fontScale: 1,                  // 字体大小倍率（md3 扩展车道：AOSP settings.xml 无此行；档位值 0.85/1/1.1/1.3 为 md3 自设无逐值取证，诚实标注）
});

/** 自动静默可选值（auto_silence_values 逐值：1/5/10/15/20/25 分钟 + -1=永不） */
export const AUTO_SILENCE_CHOICES = Object.freeze([-1, 1, 5, 10, 15, 20, 25]);

/** 音量按钮行为值（volume_button_setting_values 逐值 = ['1','2','0']，缺省 '0'） */
export const VOLUME_BUTTON_VALUES = Object.freeze(['1', '2', '0']);
/** 音量按钮行为条目（volume_button_setting_entries zh-rCN 逐字：1=暂停(SNOOZE) 2=关闭(DISMISS) 0=控制音量(NOTHING)；SettingsDAO.java L330-332 同映射） */
export const VOLUME_BUTTON_LABELS = Object.freeze({ 1: '暂停', 2: '关闭', 0: '控制音量' });

/** 一周首日可选值（week_start_values 逐值 = [7,1,2]，java Calendar：7=周六 1=周日 2=周一；缺省动态取 locale） */
export const WEEK_START_VALUES = Object.freeze([7, 1, 2]);
/** 一周首日条目（week_start_entries zh-rCN 逐字） */
export const WEEK_START_LABELS = Object.freeze({ 7: '星期六', 1: '星期日', 2: '星期一' });

/** 字体大小可选倍率（md3 扩展车道：四档自设，缺省 1；消费 = --g93-fs 乘子，全部字号声明 calc 化） */
export const FONT_SCALE_CHOICES = Object.freeze([0.85, 1, 1.1, 1.3]);
/** 字体大小档位条目（md3 扩展 zh 文案自创标注：无 AOSP 对应行） */
export const FONT_SCALE_LABELS = Object.freeze({ 0.85: '小', 1: '标准', 1.1: '大', 1.3: '特大' });

/** 位掩码 → java Calendar 日序（CAL_DAY_TO_BIT 逆表；0x01=周一(2) … 0x40=周日(1)） */
export const CAL_BIT_TO_JAVA = Object.freeze({ 0x01: 2, 0x02: 3, 0x04: 4, 0x08: 5, 0x10: 6, 0x20: 7, 0x40: 1 });

/**
 * locale 首日 → java Calendar 值（SettingsDAO.java L293 Calendar.getInstance().getFirstDayOfWeek()
 * 语义；ICU weekInfo.firstDay 为 ISO 序 1=周一…7=周日，java = (iso % 7) + 1。
 * zh-CN = ISO 1 → java 2（周一）；web 无 locale 宿主时回落 zh 惯例（周一）。
 */
export function firstDayOfWeekJava(localeTag = 'zh-CN') {
  try {
    const wi = new Intl.Locale(localeTag).weekInfo;
    if (wi && Number.isFinite(wi.firstDay)) return (wi.firstDay % 7) + 1;
  } catch (e) { /* weekInfo 不可用回落 */ }
  return 2;
}

/**
 * 一周按钮/描述扫描序（weekStart 起，java 日序，长 7）。
 * java Calendar 日循环 = [2,3,4,5,6,7,1]（周一…周日）：
 *   2 → [2,3,4,5,6,7,1]（周一…周日）；7 → [7,1,2,3,4,5,6]（周六…周五）；1 → [1,2,…,7]（周日…周六）。
 */
export function weekdayRing(javaStart) {
  const JAVA_WEEK = [2, 3, 4, 5, 6, 7, 1]; // Calendar.SUNDAY=1 … SATURDAY=7，周一先行循环
  const from = JAVA_WEEK.indexOf(WEEK_START_VALUES.includes(javaStart) ? javaStart : 2);
  return Array.from({ length: 7 }, (_, i) => JAVA_WEEK[(from + i) % 7]);
}

/**
 * 重复日文案（weekStart 决定扫描序；缺省周一先行，与 v11.61 及其测试锚零差）。
 * 0x7f → 每天；0 → ''（真机单次闹钟不显示该行）；否则「周一、周三」。
 */
export function describeDays(days, weekStart = 2) {
  const d = days & 0x7f;
  if (d === 0) return '';
  if (d === 0x7f) return '每天';
  const bitToZh = { 0x01: '周一', 0x02: '周二', 0x04: '周三', 0x08: '周四', 0x10: '周五', 0x20: '周六', 0x40: '周日' };
  return weekdayRing(weekStart)
    .map((jd) => Object.keys(bitToZh).find((b) => CAL_BIT_TO_JAVA[b] === jd))
    .filter((b) => d & Number(b))
    .map((b) => bitToZh[b])
    .join('、');
}

/** 设置面归一（缺省合并 + 值域钳制；未知键丢弃，ringtone 串原样透传由消费面回落） */
export function makeSettings(partial = {}) {
  const s = { ...SETTINGS_DEFAULTS, ...partial };
  s.alarmCrescendoSec = CRESCENDO_CHOICES.includes(Number(s.alarmCrescendoSec)) ? Number(s.alarmCrescendoSec) : 0;
  s.timerCrescendoSec = CRESCENDO_CHOICES.includes(Number(s.timerCrescendoSec)) ? Number(s.timerCrescendoSec) : 0;
  s.autoSilenceMin = AUTO_SILENCE_CHOICES.includes(Number(s.autoSilenceMin)) ? Number(s.autoSilenceMin) : 10;
  s.snoozeMin = SNOOZE_CHOICES.includes(Number(s.snoozeMin)) ? Number(s.snoozeMin) : 10;
  s.volumeButton = VOLUME_BUTTON_VALUES.includes(String(s.volumeButton)) ? String(s.volumeButton) : '0';
  s.weekStart = WEEK_START_VALUES.includes(Number(s.weekStart)) ? Number(s.weekStart) : 2;
  s.fontScale = FONT_SCALE_CHOICES.includes(Number(s.fontScale)) ? Number(s.fontScale) : SETTINGS_DEFAULTS.fontScale;
  const av = Math.round(Number(s.alarmVolumePct));
  s.alarmVolumePct = Number.isFinite(av) ? Math.min(100, Math.max(0, av)) : SETTINGS_DEFAULTS.alarmVolumePct;
  s.alarmRingtone = typeof s.alarmRingtone === 'string' && s.alarmRingtone ? s.alarmRingtone : 'oxygen';
  s.timerRingtone = typeof s.timerRingtone === 'string' && s.timerRingtone ? s.timerRingtone : 'timer_expire';
  s.timerVibrate = !!s.timerVibrate;
  s.displaySeconds = !!s.displaySeconds;
  return s;
}

/** 自动静默条目文案（auto_silence_entry_never「永不」9.3 zh 逐字；分钟态 zh-rCN arrays「N 分钟」） */
export function autoSilenceLabel(min) {
  return min < 0 ? '永不' : `${min} 分钟`;
}

/** 渐强条目文案（crescendo_entry_never「一律不」9.3 zh 逐字；秒态 zh-rCN arrays「N 秒」） */
export function crescendoLabel(sec) {
  return sec > 0 ? `${sec} 秒` : '一律不';
}

/** 渐强行摘要（crescendo_duration_summary「%1$s（仅限设备音效）」9.3 zh 逐字；关态显 一律不） */
export function crescendoSummary(sec) {
  return sec > 0 ? `${crescendoLabel(sec)}（仅限设备音效）` : '一律不';
}

/** 设置面 zh 文案（zh-strings.tsv 逐字优先，缺项 AOSP zh-rCN 逐字；测试对 tsv 行断言） */
export const SETTINGS_STRINGS = Object.freeze({
  title: '设置',                        // settings 0x7f1404fd / menu_item_settings 0x7f140386
  catClock: '时钟',                     // clock_settings（AOSP zh-rCN；9.3 池无此键）
  catAlarm: '闹钟',                     // alarm_settings 0x7f1401bd
  catTimer: '定时器',                   // timer_settings 0x7f140585
  defaultAlarmRingtone: '默认闹钟提示音', // default_alarm_ringtone_title 0x7f1402a0
  timerSound: '定时器提示音',            // timer_sound 0x7f140589
  timerVibrate: '定时器振动',            // timer_vibrate_title 0x7f140590
  alarmVolume: '闹钟音量',              // alarm_volume_title 0x7f1401d0
  autoSilence: '闹铃时长',              // auto_silence_title 0x7f1401f2
  snoozeDuration: '延后时长',            // snooze_duration_title 0x7f140529
  crescendo: '逐步增大音量',             // crescendo_duration_title 0x7f140294
  volumeButtons: '闹钟振铃期间，音量按钮的功能', // volume_button_setting_title 0x7f1405ad
  weekStart: '一周的第一天',             // week_start_title 0x7f1405f6
  displaySeconds: '显示含秒数的时间',     // display_clock_seconds_pref 0x7f1402b5
  fontScale: '字体大小',                 // md3 扩展车道（AOSP settings.xml 无对应行，文案自创标注）
  silentRingtone: '静音',               // silent_ringtone_title 0x7f140518
  playSound: '播放声音',                 // play_sound 0x7f1404ac
  stopSound: '停止声音测试',             // stop_sound 0x7f14053b
  ringtoneDescription: '铃声',          // ringtone_description 0x7f1404dd
  timerDefaultName: '计时结束',          // default_timer_ringtone_title 0x7f1402a3 —— AOSP 兼作计时器缺省铃声显示名（SettingsActivity summary 语义）
  back: '返回',                         // web 导航件（9.3 设置页返回键语义，文案自创标注）
});

/** 铃声选择器静音位 id（silent_ringtone_title 静音；alarm_silenced_silent_ringtone 语义 = 响铃层在场无声） */
export const RINGTONE_SILENT = 'silent';
