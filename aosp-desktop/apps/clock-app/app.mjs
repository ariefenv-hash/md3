// ==================== app.mjs — Google Clock 9.3「Gastown」DOM 接线（按源码从零重写） ====================
//
// v11.61 #330 返工：v11.61 自创交互面全部废弃。本模块只做接线，全部语义来自
// clock93-core.mjs（AOSP 模型逐字）+ gastown93 布局证据：
//   · 闹钟页 = 城市列表壳：主时钟帧（AutoSizing 56sp + 日期 + 下次闹钟行）+ 城市卡
//     （fragment_world_clock / gastown_world_clock_item；城市按 City.java 比较器实时排序）
//   · 闹钟页 = 卡列表（gastown_alarm_time_collapsed：头行 天数·状态·标签 / 主行 36sp+开关）
//   · 计时器 = 多计时器（Timer.java 五态 + sortTimers 到期序；键盘 1-9/00/0/退格；
//     预设 5/10/30/45 分钟逐字取证；+1 分钟 = addMinute 剩余与总长同步加）
//   · 秒表 = StopwatchModel（98 圈上限 / 最快最慢标注 / H:MM:SS·MM:SS Gastown 格式串）
//   · 就寝 = 时间表卡（就寝/起床/开关 + 睡眠时长）+ 近期活动卡（无数据空态文案逐字）
// 9.3 原始 AVD 过渡由 avd/gastown-nav.mjs 监听 .nav-item.active 自动驱动，本模块只切 class。

import * as C from './clock93-core.mjs';
import { mountGastownNav } from './avd/gastown-nav.mjs';
// 9.3 动效层：时长/缓动/几何逐值对照 gastown93 arsc 与 RippleShader.java（见文件头注释）
import * as M93 from './g93-motion.mjs';
import { initM3Switch, createM3Slider } from '../../js/m3-controls.js'; // 安卓17 Expressive Switch / M3 竖柄滑杆引擎（单一真源）
// v11.61 响铃执行层：铃声资源真源（AOSP 元素系列 OGG 6 枚 + timer_expire.ogg，sha256 在测）
import { ALARM_RINGTONES, ALARM_ASSET_POOL, alarmRingtoneUrl, readAudioResourceMode } from '../../js/aosp/alarm-ringtone.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => (window.__mdEscape ? window.__mdEscape(String(s)) : String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
)));

// ---------------------------------------------------------------- 持久化（新键 + 旧键一次性迁移）
const KEY = 'aosp-desktop:clock93-v1';
const LEGACY_KEYS = ['clock93:state-v1'];

const CITY_PRESETS = [
  { id: 'shanghai', name: '上海', tzId: 'Asia/Shanghai' },
  { id: 'beijing', name: '北京', tzId: 'Asia/Shanghai' },
  { id: 'hongkong', name: '香港', tzId: 'Asia/Hong_Kong' },
  { id: 'taipei', name: '台北', tzId: 'Asia/Taipei' },
  { id: 'singapore', name: '新加坡', tzId: 'Asia/Singapore' },
  { id: 'tokyo', name: '东京', tzId: 'Asia/Tokyo' },
  { id: 'seoul', name: '首尔', tzId: 'Asia/Seoul' },
  { id: 'sydney', name: '悉尼', tzId: 'Australia/Sydney' },
  { id: 'auckland', name: '奥克兰', tzId: 'Pacific/Auckland' },
  { id: 'bangkok', name: '曼谷', tzId: 'Asia/Bangkok' },
  { id: 'dubai', name: '迪拜', tzId: 'Asia/Dubai' },
  { id: 'moscow', name: '莫斯科', tzId: 'Europe/Moscow' },
  { id: 'istanbul', name: '伊斯坦布尔', tzId: 'Europe/Istanbul' },
  { id: 'cairo', name: '开罗', tzId: 'Africa/Cairo' },
  { id: 'paris', name: '巴黎', tzId: 'Europe/Paris' },
  { id: 'berlin', name: '柏林', tzId: 'Europe/Berlin' },
  { id: 'london', name: '伦敦', tzId: 'Europe/London' },
  { id: 'newyork', name: '纽约', tzId: 'America/New_York' },
  { id: 'toronto', name: '多伦多', tzId: 'America/Toronto' },
  { id: 'chicago', name: '芝加哥', tzId: 'America/Chicago' },
  { id: 'mexico', name: '墨西哥城', tzId: 'America/Mexico_City' },
  { id: 'losangeles', name: '洛杉矶', tzId: 'America/Los_Angeles' },
  { id: 'honolulu', name: '檀香山', tzId: 'Pacific/Honolulu' },
  { id: 'saopaulo', name: '圣保罗', tzId: 'America/Sao_Paulo' },
];

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) return raw;
    for (const lk of LEGACY_KEYS) {
      const old = JSON.parse(localStorage.getItem(lk) || 'null');
      if (old) { localStorage.removeItem(lk); return migrateLegacy(old); }
    }
  } catch (e) { /* 隐私模式静默降级 */ }
  return null;
}

/** v11.61 旧结构（days 数组 / 固定 offset 城市）一次性迁移到位掩码 + IANA tzId */
function migrateLegacy(o) {
  const daysBit = (arr) => ((arr || []).reduce((m, d) => m | ({ 1: 0x01, 2: 0x02, 3: 0x04, 4: 0x08, 5: 0x10, 6: 0x20, 0: 0x40 }[d] || 0), 0));
  return {
    alarms: (o.alarms || []).map((a, i) => C.makeAlarm({ id: a.id || `a${i}`, h: a.h, m: a.m, days: daysBit(a.days), label: a.label || '', enabled: a.enabled !== false })),
    cities: (o.cities || []).map((c) => ({ id: c.id, name: c.name, tzId: legacyTz(c.id, c.name) })),
    bed: o.bed || { bedH: 22, bedM: 30, wakeH: 7, wakeM: 0, enabled: true },
    tab: C.TAB_ORDER.includes(o.tab) ? o.tab : 'Alarm',
  };
}

const LEGACY_TZ = {
  beijing: 'Asia/Shanghai', shanghai: 'Asia/Shanghai', tokyo: 'Asia/Tokyo', seoul: 'Asia/Seoul',
  london: 'Europe/London', paris: 'Europe/Paris', newyork: 'America/New_York', sydney: 'Australia/Sydney',
  dubai: 'Asia/Dubai',
};
const legacyTz = (id, name) => LEGACY_TZ[id] || CITY_PRESETS.find((p) => p.name === name)?.tzId || 'Asia/Shanghai';

const state = Object.assign(loadState() || {
  alarms: [
    C.makeAlarm({ id: 'a1', h: 7, m: 0, days: 0x1f, label: '工作日起床' }), // 周一~周五
    C.makeAlarm({ id: 'a2', h: 9, m: 30, days: 0x60, label: '周末', enabled: false }),
  ],
  cities: [
    { id: 'shanghai', name: '上海', tzId: 'Asia/Shanghai' },
    { id: 'tokyo', name: '东京', tzId: 'Asia/Tokyo' },
    { id: 'london', name: '伦敦', tzId: 'Europe/London' },
  ],
  bed: { bedH: 22, bedM: 30, wakeH: 7, wakeM: 0, enabled: true },
  tab: 'Alarm',
}, {
  timers: [], // 多计时器（Timer.java 五态；运行态不入存档——重启即失，与真机进程模型一致）
});
if (!Array.isArray(state.alarms)) state.alarms = [];
if (!Array.isArray(state.cities)) state.cities = [];
if (!Array.isArray(state.timers)) state.timers = [];
// v11.61 就寝面归一（makeBed 缺省合并：days/reminderMin/soundId/soundMin/onboarded 逐键补缺）
state.bed = C.makeBed(state.bed || {});
// v11.61 旧存档闹钟逐个 makeAlarm 补 per-alarm 键（ringtone/vibrate 缺省），不改原值
state.alarms = state.alarms.map((a) => C.makeAlarm({ ...a }));
// v11.61 设置面（SettingsActivity 语义；缺省/钳制真源 core.makeSettings，落 clock93-v1.settings）
state.settings = C.makeSettings(state.settings);

let sw = { state: 4, elapsedMs: 0, lastStartMs: 0, laps: [], view: -1 }; // AOSP Stopwatch.State RESET=4/RUNNING=1/PAUSED=2
let timerDraft = { digits: '000000' };
let timerSetupOpen = state.timers.length === 0;

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      alarms: state.alarms, cities: state.cities, bed: state.bed, tab: state.tab,
      settings: state.settings, // v11.61 SettingsActivity 语义键值入存档
    }));
  } catch (e) { /* 隐私模式静默降级 */ }
}

// ---------------------------------------------------------------- 通用工具
const NOW = () => Date.now();
const LOCAL_OFFSET = -new Date().getTimezoneOffset();

// ---------------------------------------------------------------- 导航（9.3 AVD 驱动）
function selectTab(tab, opts = {}) {
  if (!C.TAB_ORDER.includes(tab)) return;
  state.tab = tab;
  $('g93App').dataset.tab = tab;
  $('g93Title').textContent = C.TAB_LABELS[tab];
  document.querySelectorAll('.g93-page').forEach((p) => {
    p.classList.toggle('is-active', p.dataset.page === tab);
  });
  document.querySelectorAll('.gastown-nav .nav-item').forEach((it) => {
    const sel = it.dataset.tab === tab;
    it.classList.toggle('active', sel);
    it.setAttribute('aria-selected', sel ? 'true' : 'false');
  });
  const fab = $('g93Fab');
  const show = tab === 'Alarm' || tab === 'World' || (tab === 'Timer' && !timerSetupOpen);
  fab.hidden = !show;
  fab.setAttribute('aria-label', tab === 'World' ? '添加城市' : tab === 'Timer' ? C.TAB_LABELS.Timer + '：添加定时器' : '添加闹钟');
  if (!opts.silent) save();
}

document.querySelectorAll('.gastown-nav .nav-item').forEach((it) => {
  it.addEventListener('click', () => selectTab(it.dataset.tab));
});

// ---------------------------------------------------------------- 闹钟页（gastown_alarm_time_collapsed 结构）
// v11.61 拆分：renderAlarms = 结构重建（增删/开关/编辑交互路径）；tickAlarms =
// 每秒文本级增量（upcoming 文本值比对写入）。旧实现在主循环里每秒全量重建
// innerHTML —— 全新 DOM 导致开关 transition 重放（「开关小球乱飞」根因之二：
// 每秒一次小球从初始位置动画到选中位） + 每秒无谓重排，为性能杀手。
function renderAlarms() {
  const list = $('alarmList');
  const items = C.sortAlarms(state.alarms);
  $('alarmEmpty').hidden = items.length > 0; // no_alarms = 没有闹钟（zh 逐字）
  list.innerHTML = items.map((a) => {
    const up = C.upcomingText(a, NOW(), LOCAL_OFFSET);
    const note = C.alarmCardNote(a, state.settings); // alarm_card_silent/vibrate 底行（静音/仅振动）
    return `<article class="g93-alarm-card${a.enabled ? '' : ' is-off'}" data-alarm="${esc(a.id)}">
      <div class="g93-alarm-head">
        <span class="g93-alarm-days">${esc(C.describeDays(a.days, state.settings.weekStart))}</span>
        <span class="g93-alarm-upcoming" data-upcoming>${esc(up)}</span>
        ${a.label ? `<span class="g93-alarm-label">${esc(a.label)}</span>` : ''}
        <button type="button" class="g93-icon-btn" data-edit="${esc(a.id)}" aria-label="编辑闹钟"><svg viewBox="0 -960 960 960" aria-hidden="true"><path d="M150-120q-13 0-21.5-8.5T120-150v-73q0-12 5-23.5t13-19.5l557-556q8-8 19-12.5t23-4.5q11 0 22 4.5t20 12.5l44 44q9 9 13 20t4 22q0 11-4.5 22.5T823-694L266-138q-8 8-19.5 13t-23.5 5h-73Zm589-577 40-40-41-41-40 40 41 41Z"/></svg></button>
      </div>
      <div class="g93-alarm-mainrow">
        <div class="g93-alarm-time g93-time${a.enabled ? '' : ' is-paused'}">${C.formatAlarmTime(a.h, a.m)}</div>
        <label class="md3-switch">
          <input type="checkbox" data-toggle="${esc(a.id)}" ${a.enabled ? 'checked' : ''} aria-label="启用闹钟">
          <span class="slider"><span class="thumb"></span></span>
        </label>
      </div>
      ${note ? `<div class="g93-alarm-note">${esc(note)}</div>` : ''}
    </article>`;
  }).join('');
  list.querySelectorAll('.md3-switch').forEach(initM3Switch);
}

/** 每秒文本级增量：upcoming 值比对写入（结构不重建 → 开关不重绑不重放） */
function tickAlarms(now) {
  $('alarmList').querySelectorAll('[data-upcoming]').forEach((el) => {
    const card = el.closest('[data-alarm]');
    const a = card && state.alarms.find((x) => x.id === card.dataset.alarm);
    if (!a) return;
    const up = C.upcomingText(a, now, LOCAL_OFFSET);
    if (el.textContent !== up) el.textContent = up;
  });
}

$('alarmList').addEventListener('change', (e) => {
  const id = e.target.dataset.toggle;
  if (!id) return;
  const a = state.alarms.find((x) => x.id === id);
  if (a) { a.enabled = e.target.checked; save(); renderAlarms(); }
});
$('alarmList').addEventListener('click', (e) => {
  const id = e.target.closest('[data-edit]')?.dataset.edit;
  if (id) openAlarmSheet(state.alarms.find((x) => x.id === id));
});

/**
 * 闹钟编辑表单（v11.61 alarm_detail_dialog_fragment 结构逐区段）：
 *   ① 大钟头 TextTime + clock_edit_button「修改」（time input 收起为编辑态）；
 *   ② 名称行（alarm_label_setting_title「闹钟名称」hint）；
 *   ③ 重复周选择器（gastown_weekdays_selector 序 = weekStart）；
 *   ④ 设置组：音效行（ringtone_label zh 逐字 = 音效，值 = per-alarm 实态）+ 振动开关（alarm_vibrate）+ 延后时长。
 * 底部按钮行在 openSheet opts.actions：删除(colorError)+保存(colorPrimary)。
 */
function alarmSheetBody(draft) {
  // 一周首日序 = 设置面 week_start（week_start_values [7,1,2]；缺省 locale 首日，zh = 周一先行）。
  const ringDays = C.weekdayRing(state.settings.weekStart);
  const zhOrder = ringDays.map((d) => C.WEEKDAY_ZH[d - 1]);
  const bitOrder = ringDays.map((d) => Number(Object.keys(C.CAL_BIT_TO_JAVA).find((b) => C.CAL_BIT_TO_JAVA[b] === d)));
  const ringName = draft.ringtone
    ? ringtoneDisplayName(draft.ringtone)
    : `${C.SETTINGS_STRINGS.defaultAlarmRingtone}（${ringtoneDisplayName(state.settings.alarmRingtone)}）`;
  return `
    <div class="g93-sheet-bigclock">
      <span class="g93-sheet-bigclock-time g93-time" id="sheetBigClock">${C.formatAlarmTime(draft.h, draft.m)}</span>
      <button type="button" class="g93-sheet-bigclock-edit" id="sheetTimeEdit" aria-label="${esc(C.ALARM_STRINGS.setHour)}">${esc(C.ALARM_STRINGS.edit)}</button>
    </div>
    <div class="g93-sheet-row"><span>${esc(C.ALARM_STRINGS.labelTitle)}</span><input type="text" id="sheetLabel" value="${esc(draft.label)}" maxlength="32" placeholder="${esc(C.ALARM_STRINGS.labelTitle)}"></div>
    <div class="g93-sheet-blocktitle">重复</div>
    <div class="g93-days" id="sheetDays" role="group" aria-label="重复日">${zhOrder.map((d, i) =>
      `<button type="button" class="g93-day${draft.days & bitOrder[i] ? ' on' : ''}" data-bit="${bitOrder[i]}" aria-pressed="${!!(draft.days & bitOrder[i])}">${d}</button>`).join('')}</div>
    <div class="g93-sheet-setting-group">
      <button type="button" class="g93-sheet-row g93-sheet-row-btn" id="sheetRingtoneRow" aria-label="${esc(C.ALARM_STRINGS.ringtone)}">
        <span>${esc(C.ALARM_STRINGS.ringtone)}</span><span class="g93-sheet-value" id="sheetRingtoneName">${esc(ringName)}</span>
      </button>
      <div class="g93-sheet-row is-static">
        <span>${esc(C.ALARM_STRINGS.vibrate)}</span>
        <label class="md3-switch"><input type="checkbox" id="sheetVibrate" ${draft.vibrate ? 'checked' : ''} aria-label="${esc(C.ALARM_STRINGS.vibrate)}"><span class="slider"><span class="thumb"></span></span></label>
      </div>
      <div class="g93-sheet-row"><span>${esc(C.SETTINGS_STRINGS.snoozeDuration)}</span>
        <select id="sheetSnooze" aria-label="${esc(C.SETTINGS_STRINGS.snoozeDuration)}">${C.SNOOZE_CHOICES.map((m) =>
          `<option value="${m}" ${draft.snoozeMinutes === m ? 'selected' : ''}>${m} 分钟</option>`).join('')}</select>
      </div>
    </div>
    <div class="g93-sheet-actions">
      ${draft.__editing ? `<button type="button" class="g93-sheet-danger" data-alarm-del aria-label="${esc(C.ALARM_STRINGS.delete)}">${esc(C.ALARM_STRINGS.delete)}</button>` : ''}
      <button type="button" class="g93-sheet-ok" data-alarm-save aria-label="${esc(C.ALARM_STRINGS.save)}">${esc(C.ALARM_STRINGS.save)}</button>
    </div>`;
}

/**
 * 就寝编辑主表单落盘（布局内确定钮：快照入存档 + 重渲主卡群；
 * 不依赖 sheetActions sheetOk——提醒子弹层 openSheet 会覆盖模块级 sheetOk 引用，
 * 子弹层确定后主表单必须走自有按钮，与闹钟 data-alarm-save 同构）
 */
let bedDraftRef = null;
function saveBedDraft() {
  if (!bedDraftRef) return;
  state.bed = { ...state.bed, ...bedDraftRef };
  bedDraftRef = null;
  save(); renderBedtime();
  closeSheet();
}

/** 本闹钟铃声选择器（RingtonePicker 语义复用：取消/确定 + 逐行预听；确定回写 draft + 主表单重渲） */
function openAlarmRingtoneSheet(draft, rerender) {
  const pick = { value: draft.ringtone };
  const rows = [{ id: '' }].concat([{ id: C.RINGTONE_SILENT }]).concat(ALARM_RINGTONES.map((r) => ({ id: r.id })));
  const rowName = (id) => (id
    ? (id === C.RINGTONE_SILENT ? C.SETTINGS_STRINGS.silentRingtone : ringtoneDisplayName(id))
    : `${C.SETTINGS_STRINGS.defaultAlarmRingtone}（${ringtoneDisplayName(state.settings.alarmRingtone)}）`);
  const body = `<div class="g93-choice-list" role="radiogroup" aria-label="${esc(C.ALARM_STRINGS.ringtone)}">${rows.map((r) => {
    const on = r.id === pick.value;
    return `<button type="button" class="g93-choice${on ? ' on' : ''}" data-ring-id="${esc(r.id)}" role="radio" aria-checked="${on}">
      <span class="g93-choice-name">${esc(rowName(r.id))}</span>
      <span class="g93-choice-tools">
        ${r.id && r.id !== C.RINGTONE_SILENT ? `<span class="g93-preview-btn" data-preview="${esc(r.id)}" role="button" tabindex="0" aria-label="${esc(C.SETTINGS_STRINGS.playSound)}" title="${esc(C.SETTINGS_STRINGS.playSound)}">▶</span>` : ''}
        <span class="g93-choice-dot" aria-hidden="true"></span>
      </span>
    </button>`;
  }).join('')}</div>`;
  openSheet(C.ALARM_STRINGS.ringtone, body, () => {
    draft.ringtone = pick.value;
    if (rerender) rerender();
  });
  const syncRows = () => {
    $('sheetBody').querySelectorAll('[data-ring-id]').forEach((b) => {
      const on = b.dataset.ringId === pick.value;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(on));
    });
  };
  $('sheetBody').querySelectorAll('[data-ring-id]').forEach((b) => {
    b.addEventListener('click', (e) => {
      if (e.target.closest('[data-preview]')) return;
      pick.value = b.dataset.ringId;
      syncRows();
      if (!pick.value || pick.value === C.RINGTONE_SILENT) stopPreview();
      else startPreview(alarmRingtoneUrl(pick.value));
    });
  });
  $('sheetBody').querySelectorAll('[data-preview]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = b.dataset.preview;
      if (previewAudio && b.dataset.playing === '1') { stopPreview(); b.dataset.playing = '0'; b.textContent = '▶'; return; }
      stopPreview();
      $('sheetBody').querySelectorAll('[data-preview]').forEach((o) => { o.dataset.playing = '0'; o.textContent = '▶'; });
      startPreview(alarmRingtoneUrl(id));
      b.dataset.playing = '1';
      b.textContent = '⏹';
    });
  });
}

function openAlarmSheet(a) {
  const editing = !!a;
  // 表单快照（铃声选择器在子弹层内改值后回写主表单；振动画开关即时回写快照）；
  // __editing/__ref 支撑布局内按钮行（删除/保存）在子弹层重渲后随 body 恢复
  const draft = {
    h: a ? a.h : 7, m: a ? a.m : 0,
    days: a ? a.days : 0,
    label: a ? a.label : '',
    snoozeMinutes: a ? a.snoozeMinutes : state.settings.snoozeMin,
    ringtone: a ? a.ringtone : '',
    vibrate: a ? !!a.vibrate : false,
    __editing: editing, __ref: a || null,
  };
  openSheet(editing ? C.ALARM_STRINGS.edit : '添加闹钟', alarmSheetBody(draft), null, { hideActions: true });
  bindAlarmSheet(draft, () => renderAlarmSheetBody(draft));
}

/** 表单快照落盘（编辑态 Object.assign 原对象 / 新建态追加；openAlarmSheet 与按钮行共用单一真源） */
function saveAlarmDraft(draft) {
  if (draft.__editing && draft.__ref) {
    Object.assign(draft.__ref, C.makeAlarm({ ...draft.__ref, h: draft.h, m: draft.m, days: draft.days, label: draft.label, snoozeMinutes: draft.snoozeMinutes, ringtone: draft.ringtone, vibrate: draft.vibrate }));
  } else {
    state.alarms.push(C.makeAlarm({
      id: `a${NOW()}`, h: draft.h, m: draft.m, days: draft.days, label: draft.label,
      snoozeMinutes: draft.snoozeMinutes, ringtone: draft.ringtone, vibrate: draft.vibrate,
    }));
  }
  save(); renderAlarms();
}

/** 删除（delete_button_text 逐字；AlarmActivity DISMISS 语义） */
function deleteAlarmDraft(draft) {
  if (!draft.__ref) return;
  state.alarms = state.alarms.filter((x) => x.id !== draft.__ref.id);
  save(); renderAlarms(); closeSheet();
}

/** 主表单重渲（铃声子弹层回写后调用；按钮行随 body 恢复） */
function renderAlarmSheetBody(draft) {
  $('sheetBody').innerHTML = alarmSheetBody(draft);
  bindAlarmSheet(draft, () => renderAlarmSheetBody(draft));
}

/**
 * v11.61 时间选择器（gastown temporalpicker 双样式；用户指令：仿真表盘可转动 + 键盘直输）：
 *  · 表盘样式 = material timepicker ClockFaceView/ClockHandView 语义——12 刻度盘 + 时/分针，
 *    指针拖转即时换算（小时拖定自动进到分钟；上午/下午 ChipTextInputComboView 12h 换算）；
 *  · 键盘样式 = gastown TimeElementTextInputLayout（hour/minute 数字输入，inputmode numeric）；
 *  · 右上角切换钮在两种样式间切换；确定回写 draft（取消不回写）。
 */
function openTimePickerSheet(draft, rerender) {
  const pick = { h: draft.h, m: draft.m, mode: 'dial', unit: 'hour', ampm: draft.h < 12 ? 'am' : 'pm' };
  const pad = (n) => C.pad2(n);
  const ICON_KB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-3 0h2v2H5v-2zm0-3h2v2H5V8zm3 6h8v2H8v-2zm6-3h2v2h-2v-2zm0-3h2v2h-2V8zm3 3h2v2h-2v-2zm0-3h2v2h-2V8z"/></svg>';
  const ICON_DIAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>';
  // ===== 9.3 表盘真值（arsc93-full.tsv / axml-all93.txt + MDC ClockFaceView·ClockHandView 同源实现）=====
  //  material_clock_size 256dp     → viewBox 0 0 256 256
  //  res/TJ.xml selectorSize 24dp  → ClockHandView.selectorRadius = 24（圆盘直径 48dp = 数字网格）
  //  material_clock_hand_padding 4dp → ClockFaceView.onMeasure: circleRadius = 128-24-4 = 100dp
  //  ClockHandView.drawSelector: lineLength = circleRadius - selectorRadius = 76dp
  //  material_clock_hand_stroke_width 2dp / center_dot_radius 4dp
  //  res/1R.xml 数字 48dp 网格 · 15sp · colorOnSurface；state_selected → colorOnPrimary
  //  material_timepicker_clockface = colorOnSurface @0.1 alpha（res/color/*.xml 的 0x3dcccccd）
  //  ClockFaceView.setValues：首值在 12 点位、每 30° 一格；小时 1..12 / 分钟 00,05…55
  const DIAL = { cx: 128, cy: 128, selectorR: 24, numberR: 100, lineTo: 76 };
  // ClockFaceView.setValues：values[0] 落在 12 点位，其后每 30° 一格。
  // 小时环：12 点位 = "12"、30° = "1"…330° = "11"；分钟环：0° = "00"、30° = "05"…330° = "55"。
  const dialValues = () => pick.unit === 'hour'
    ? Array.from({ length: 12 }, (_, i) => String(i === 0 ? 12 : i))
    : Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
  const dialAngle = () => (pick.unit === 'hour' ? (pick.h % 12) * 30 : pick.m * 6);
  const dialSelected = () => pick.unit === 'hour'
    ? pick.h % 12
    : Math.round(pick.m / 5) % 12;
  const dialNumMarkup = (vals, sel) => vals.map((v, i) => {
    const a = i * 30 * Math.PI / 180;
    const x = DIAL.cx + Math.sin(a) * DIAL.numberR;
    const y = DIAL.cy - Math.cos(a) * DIAL.numberR;
    return `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" class="g93-tp-num${i === sel ? ' on' : ''}">${v}</text>`;
  }).join('');
  const dialSVG = () => {
    const { cx, cy, selectorR, numberR, lineTo } = DIAL;
    const rad = dialAngle() * Math.PI / 180;
    const sx = cx + Math.sin(rad) * numberR, sy = cy - Math.cos(rad) * numberR;
    const lx = cx + Math.sin(rad) * lineTo, ly = cy - Math.cos(rad) * lineTo;
    return `<svg class="g93-tp-dial" id="tpDial" viewBox="0 0 256 256" role="img" aria-label="${esc(C.ALARM_STRINGS.pickerTitle)}">
      <circle cx="${cx}" cy="${cy}" r="${cx}" class="g93-tp-face"/>
      <circle class="g93-tp-selector" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${selectorR}"/>
      <line x1="${cx}" y1="${cy}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" class="g93-tp-hand"/>
      <circle cx="${cx}" cy="${cy}" r="4" class="g93-tp-pin"/>
      <g id="tpNums">${dialNumMarkup(dialValues(), dialSelected())}</g>
    </svg>`;
  };
  const body = `
    <div class="g93-tp" id="g93Tp">
      <div class="g93-tp-head">
        <div class="g93-tp-time g93-time" id="tpTime" hidden>${C.formatAlarmTime(pick.h, pick.m)}</div>
        <div class="g93-tp-display" role="group" aria-label="${esc(C.ALARM_STRINGS.hourStatic)}/${esc(C.ALARM_STRINGS.minuteStatic)}">
          <button type="button" class="g93-tp-field-btn${pick.unit === 'hour' ? ' on' : ''}" data-unit="hour" id="tpHourField" aria-label="${esc(C.ALARM_STRINGS.setHour)}">${pad(pick.h)}</button>
          <span class="g93-tp-display-colon" aria-hidden="true">:</span>
          <button type="button" class="g93-tp-field-btn${pick.unit === 'minute' ? ' on' : ''}" data-unit="minute" id="tpMinuteField" aria-label="${esc(C.ALARM_STRINGS.setMinute)}">${pad(pick.m)}</button>
        </div>
        <div class="g93-tp-ampm" id="tpAmpm" role="group" aria-label="${esc(C.ALARM_STRINGS.am)}/${esc(C.ALARM_STRINGS.pm)}">
          <button type="button" data-ampm="am"${pick.ampm === 'am' ? ' class="on"' : ''}>${esc(C.ALARM_STRINGS.am)}</button>
          <button type="button" data-ampm="pm"${pick.ampm === 'pm' ? ' class="on"' : ''}>${esc(C.ALARM_STRINGS.pm)}</button>
        </div>
        <button type="button" class="g93-tp-mode" id="tpModeBtn" aria-label="切换输入方式">${ICON_KB}</button>
      </div>
      <div class="g93-tp-dial-wrap" id="tpDialWrap">${dialSVG()}</div>
      <div class="g93-tp-inputs" id="tpInputs" hidden>
        <label class="g93-tp-field"><span>${esc(C.ALARM_STRINGS.hourStatic)}</span>
          <input id="tpHour" inputmode="numeric" maxlength="2" value="${pad(pick.h)}" aria-label="${esc(C.ALARM_STRINGS.setHour)}"></label>
        <span class="g93-tp-colon">:</span>
        <label class="g93-tp-field"><span>${esc(C.ALARM_STRINGS.minuteStatic)}</span>
          <input id="tpMinute" inputmode="numeric" maxlength="2" value="${pad(pick.m)}" aria-label="${esc(C.ALARM_STRINGS.setMinute)}"></label>
      </div>
    </div>`;
  openSheet(C.ALARM_STRINGS.pickerTitle, body, () => { draft.h = pick.h; draft.m = pick.m; rerender(); }, { variant: 'dialog' });

  const sync = () => {
    const timeEl = $('tpTime');
    if (timeEl) timeEl.textContent = C.formatAlarmTime(pick.h, pick.m);
    const hf = $('tpHourField'), mf = $('tpMinuteField');
    if (hf) hf.textContent = pad(pick.h);
    if (mf) mf.textContent = pad(pick.m);
    // 表盘就地更新（不替换 svg 节点——替换会丢 pointer 监听与 setPointerCapture）
    const svg = $('tpDial');
    if (svg) {
      const { cx, cy, numberR, lineTo } = DIAL;
      const rad = dialAngle() * Math.PI / 180;
      const vals = dialValues(), sel = dialSelected();
      const nums = svg.querySelector('#tpNums');
      if (nums) {
        if (nums.dataset.unit !== pick.unit) {
          nums.innerHTML = dialNumMarkup(vals, sel);  // 小时↔分钟切换：换 12 格数值，不动 svg
          nums.dataset.unit = pick.unit;
        } else {
          nums.querySelectorAll('.g93-tp-num').forEach((t, i) => {
            t.textContent = vals[i];
            t.classList.toggle('on', i === sel);     // state_selected → colorOnPrimary
          });
        }
      }
      const selC = svg.querySelector('.g93-tp-selector');
      if (selC) {
        selC.setAttribute('cx', (cx + Math.sin(rad) * numberR).toFixed(1));
        selC.setAttribute('cy', (cy - Math.cos(rad) * numberR).toFixed(1));
      }
      const hand = svg.querySelector('.g93-tp-hand');
      if (hand) {
        hand.setAttribute('x2', (cx + Math.sin(rad) * lineTo).toFixed(1));
        hand.setAttribute('y2', (cy - Math.cos(rad) * lineTo).toFixed(1));
      }
    }
    const modeBtn = $('tpModeBtn');
    if (modeBtn) modeBtn.innerHTML = pick.mode === 'dial' ? ICON_KB : ICON_DIAL;
    $('sheetBody').querySelectorAll('[data-unit]').forEach((b) => b.classList.toggle('on', b.dataset.unit === pick.unit));
    $('sheetBody').querySelectorAll('[data-ampm]').forEach((b) => b.classList.toggle('on', b.dataset.ampm === pick.ampm));
    const inputs = $('tpInputs');
    if (inputs) inputs.hidden = pick.mode !== 'keyboard';
    const dw = $('tpDialWrap');
    if (dw) dw.hidden = pick.mode !== 'dial';
    const hIn = $('tpHour'), mIn = $('tpMinute');
    if (hIn) hIn.value = pad(pick.h);
    if (mIn) mIn.value = pad(pick.m);
  };
  const setFromPointer = (e) => {
    const svg = $('tpDial');
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    let a = Math.atan2(dx, -dy) * 180 / Math.PI;
    if (a < 0) a += 360;
    if (pick.unit === 'hour') {
      const h12 = Math.round(a / 30) % 12 || 12;
      pick.h = (pick.ampm === 'pm' ? 12 : 0) + (h12 % 12);
    } else {
      pick.m = Math.round(a / 6) % 60;
    }
    sync();
  };
  const bindDial = () => {
    const svg = $('tpDial');
    if (!svg) return;
    let dragging = false;
    svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); setFromPointer(e); });
    svg.addEventListener('pointermove', (e) => { if (dragging) setFromPointer(e); });
    svg.addEventListener('pointerup', () => {
      dragging = false;
      if (pick.unit === 'hour') { pick.unit = 'minute'; sync(); } // 小时拖定 → 自动进到分钟
    });
  };
  bindDial();
  $('sheetBody').querySelectorAll('[data-unit]').forEach((b) => b.addEventListener('click', () => { pick.unit = b.dataset.unit; sync(); bindDial(); }));
  $('sheetBody').querySelectorAll('[data-ampm]').forEach((b) => b.addEventListener('click', () => {
    pick.ampm = b.dataset.ampm;
    pick.h = (pick.ampm === 'pm' ? 12 : 0) + (pick.h % 12);
    sync(); bindDial();
  }));
  $('tpModeBtn')?.addEventListener('click', () => {
    pick.mode = pick.mode === 'dial' ? 'keyboard' : 'dial';
    sync(); bindDial();
    if (pick.mode === 'keyboard') $('tpHour')?.focus();
  });
  const bindInputs = () => {
    const hIn = $('tpHour'), mIn = $('tpMinute');
    if (hIn) hIn.addEventListener('input', () => {
      const v = Number(hIn.value);
      if (Number.isFinite(v)) { pick.h = Math.max(0, Math.min(23, v)); }
      const t = $('tpTime'); if (t) t.textContent = C.formatAlarmTime(pick.h, pick.m);
      const hf = $('tpHourField'), mf = $('tpMinuteField');
      if (hf) hf.textContent = pad(pick.h); if (mf) mf.textContent = pad(pick.m);
    });
    if (mIn) mIn.addEventListener('input', () => {
      const v = Number(mIn.value);
      if (Number.isFinite(v)) { pick.m = Math.max(0, Math.min(59, v)); }
      const t = $('tpTime'); if (t) t.textContent = C.formatAlarmTime(pick.h, pick.m);
      const hf = $('tpHourField'), mf = $('tpMinuteField');
      if (hf) hf.textContent = pad(pick.h); if (mf) mf.textContent = pad(pick.m);
    });
    if (hIn) hIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); mIn?.focus(); mIn?.select(); } });
  };
  bindInputs();
  sync();
}

function bindAlarmSheet(draft, rerender) {
  const bigClock = $('sheetBigClock');
  const syncClock = () => { if (bigClock) bigClock.textContent = C.formatAlarmTime(draft.h, draft.m); };
  // v11.61：修改 → gastown temporalpicker 双样式（表盘拖转 / 键盘输入）
  const editBtn = $('sheetTimeEdit');
  if (editBtn) editBtn.addEventListener('click', () => openTimePickerSheet(draft, () => { syncClock(); rerender(); }));
  const lbl = $('sheetLabel');
  if (lbl) lbl.addEventListener('input', () => { draft.label = lbl.value.trim(); });
  $('sheetBody').querySelectorAll('.g93-day').forEach((b) => {
    b.addEventListener('click', () => {
      const on = b.classList.toggle('on');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      const bit = Number(b.dataset.bit);
      draft.days = on ? (draft.days | bit) : (draft.days & ~bit);
    });
  });
  const sz = $('sheetSnooze');
  if (sz) sz.addEventListener('change', () => { draft.snoozeMinutes = Number(sz.value); });
  const vib = $('sheetVibrate');
  if (vib) vib.addEventListener('change', () => { draft.vibrate = vib.checked; });
  const ringRow = $('sheetRingtoneRow');
  if (ringRow) {
    ringRow.addEventListener('click', () => openAlarmRingtoneSheet(draft, rerender));
  }
  // 布局内按钮行（alarm_detail_dialog_fragment 底部）：保存=落盘收面 / 删除=DISMISS 收面；
  // 子弹层重渲后随 body 恢复（sheetCustomActions 外置行会被子弹层清空，故不用 opts.actions）
  $('sheetBody').querySelector('[data-alarm-save]')?.addEventListener('click', () => { saveAlarmDraft(draft); closeSheet(); });
  $('sheetBody').querySelector('[data-alarm-del]')?.addEventListener('click', () => deleteAlarmDraft(draft));
}

// ---------------------------------------------------------------- 世界时钟页（主时钟帧 + 城市卡）
// v11.61：显示序 = 存储序（9.3 popup_window_move_up/down_city 手动排序语义：
//         上移/下移直接改存储序；City.java 比较器降级为「添加时插入位」真源）。
// renderWorld = 结构重建（城市增删/排序交互路径）；tickWorld =
// 每秒文本级增量（时间/时差值比对写入），主循环不再每秒全量重建 innerHTML。
function renderWorld() {
  const now = NOW();
  const list = state.cities; // 存储序（手动排序优先，见上）
  $('cityList').innerHTML = list.map((c, i) => {
    const t = C.cityClockAt(c.tzId, now);
    const off = C.worldOffsetText(c.tzId, now, LOCAL_OFFSET);
    return `<article class="g93-city-card" data-city="${esc(c.id)}">
      <div class="g93-city-left">
        <div class="g93-city-name">${esc(c.name)}</div>
        ${off ? `<div class="g93-city-offset" data-offset>${esc(off)}</div>` : ''}
      </div>
      <div class="g93-city-right">
        <div class="g93-city-clock g93-time is-city" data-clock>${t.text}</div>
        <button type="button" class="g93-icon-btn" data-city-more="${esc(c.id)}" aria-label="城市管理：${esc(c.name)}">⋮</button>
      </div>
      <div class="g93-city-popup" data-city-popup="${esc(c.id)}" hidden>
        <button type="button" data-city-up="${esc(c.id)}" ${i === 0 ? 'disabled' : ''} aria-label="${esc(C.CITY_STRINGS.moveUp)}">${esc(C.CITY_STRINGS.moveUp)}</button>
        <button type="button" data-city-down="${esc(c.id)}" ${i === list.length - 1 ? 'disabled' : ''} aria-label="${esc(C.CITY_STRINGS.moveDown)}">${esc(C.CITY_STRINGS.moveDown)}</button>
        <button type="button" data-city-del="${esc(c.id)}" aria-label="${esc(C.CITY_STRINGS.remove)}">${esc(C.CITY_STRINGS.remove)}</button>
      </div>
    </article>`;
  }).join('') || '<div class="g93-empty">还没有城市 · 点右下角 + 添加</div>';
}

/** 每秒文本级增量：城市钟/时差值比对写入（DST 边界自动跟进，结构不动） */
function tickWorld(now) {
  $('cityList').querySelectorAll('[data-city]').forEach((card) => {
    const c = state.cities.find((x) => x.id === card.dataset.city);
    if (!c) return;
    const clock = card.querySelector('[data-clock]');
    if (clock) {
      const t = C.cityClockAt(c.tzId, now).text;
      if (clock.textContent !== t) clock.textContent = t;
    }
    const off = card.querySelector('[data-offset]');
    if (off) {
      const text = C.worldOffsetText(c.tzId, now, LOCAL_OFFSET);
      if (off.textContent !== text) off.textContent = text;
    }
  });
}
$('cityList').addEventListener('click', (e) => {
  // v11.61 城市 popup（popup_window_move_up/down/remove_city 语义；⋮ 展开层内菜单）
  const moreId = e.target.closest('[data-city-more]')?.dataset.cityMore;
  if (moreId) {
    const card = e.target.closest('[data-city]');
    const pop = card?.querySelector('[data-city-popup]');
    if (pop) {
      const willShow = pop.hidden;
      $('cityList').querySelectorAll('[data-city-popup]').forEach((p) => { p.hidden = true; });
      pop.hidden = !willShow;
    }
    return;
  }
  const upId = e.target.closest('[data-city-up]')?.dataset.cityUp;
  const downId = e.target.closest('[data-city-down]')?.dataset.cityDown;
  if (upId || downId) {
    const id = upId || downId;
    const i = state.cities.findIndex((c) => c.id === id);
    const j = i + (upId ? -1 : 1);
    if (i >= 0 && j >= 0 && j < state.cities.length) {
      [state.cities[i], state.cities[j]] = [state.cities[j], state.cities[i]];
      save(); renderWorld();
    }
    return;
  }
  const id = e.target.closest('[data-city-del]')?.dataset.cityDel;
  if (!id) return;
  state.cities = state.cities.filter((c) => c.id !== id);
  save(); renderWorld();
});
// 点卡外收起 popup
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-city-more]') || e.target.closest('[data-city-popup]')) return;
  $('cityList').querySelectorAll('[data-city-popup]').forEach((p) => { p.hidden = true; });
});

/**
 * 城市添加（9.3 CitiesActivity 语义重做：city_search_empty「搜索城市」输入 +
 * city_list_item 行（名称 + 当前时刻 + 添加动作）；预设池过滤已添加）。
 * 添加插入位 = City.java 比较器序（sortCities 偏移序）——手动排序随时覆盖。
 */
function openCitySheet() {
  const avail = () => CITY_PRESETS.filter((p) => !state.cities.some((c) => c.id === p.id));
  openSheet(C.CITY_STRINGS.citiesTitle, `
    <div class="g93-city-toolbar"><button type="button" class="g93-icon-btn" data-sheet-close aria-label="返回">←</button><span class="g93-city-toolbar-title">${esc(C.CITY_STRINGS.citiesTitle)}</span></div>
    <div class="g93-sheet-row"><input type="search" id="citySearch" placeholder="${esc(C.CITY_STRINGS.searchEmpty)}" aria-label="${esc(C.CITY_STRINGS.searchEmpty)}"></div>
    <div class="g93-city-picker" id="cityPickList" role="listbox" aria-label="${esc(C.CITY_STRINGS.citiesTitle)}"></div>
    <div class="g93-empty" id="cityPickEmpty" hidden>没有匹配的城市</div>
  `, null, { variant: 'fullscreen', hideActions: true });
  const renderList = () => {
    const q = ($('citySearch').value || '').trim().toLowerCase();
    const rows = avail().filter((p) => !q || p.name.toLowerCase().includes(q));
    const now = NOW();
    $('cityPickList').innerHTML = rows.map((p) => {
      const t = C.cityClockAt(p.tzId, now);
      return `<button type="button" class="g93-city-item" data-city-pick="${esc(p.id)}" role="option" aria-label="添加${esc(p.name)}">
        <span class="g93-city-item-name">${esc(p.name)}</span>
        <span class="g93-city-item-time">${t.text}</span>
        <span class="g93-city-item-add" aria-hidden="true">+</span>
      </button>`;
    }).join('');
    $('cityPickEmpty').hidden = rows.length > 0;
    $('cityPickList').querySelectorAll('[data-city-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = CITY_PRESETS.find((x) => x.id === b.dataset.cityPick);
        if (!p) return;
        // 插入位 = City.java 偏移序（sortCities 真源）：首个偏移大于新城市的城市之前
        const off = C.cityOffsetMinutes(p.tzId, NOW());
        let at = state.cities.length;
        for (let i = 0; i < state.cities.length; i++) {
          if (C.cityOffsetMinutes(state.cities[i].tzId, NOW()) > off) { at = i; break; }
        }
        state.cities.splice(at, 0, { ...p });
        save(); renderWorld(); renderList();
      });
    });
  };
  $('citySearch').addEventListener('input', renderList);
  renderList();
}

// 主时钟帧（gastown_main_clock_frame：AutoSizing 56sp + 日期 + 下次闹钟行）
// v11.61：display_clock_seconds 开关（缺省 false，SettingsDAO.java L153）→ 主钟含秒数
function tickMainClock() {
  const now = NOW();
  const d = new Date(now);
  const sec = state.settings.displaySeconds ? `:${C.pad2(d.getSeconds())}` : '';
  $('mainClock').textContent = `${C.pad2(d.getHours())}:${C.pad2(d.getMinutes())}${sec}`;
  $('mainDateText').textContent = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 ${C.WEEKDAY_ZH[d.getDay()]}`;
  const next = C.sortAlarms(state.alarms.filter((a) => a.enabled))
    .map((a) => ({ a, at: C.nextAlarmAt(a, now, LOCAL_OFFSET) }))
    .filter((x) => x.at > 0)
    .sort((x, y) => x.at - y.at)[0];
  $('nextAlarmText').textContent = next ? `下次闹钟时间：${C.formatAlarmTime(next.a.h, next.a.m)}` : '未设置闹钟';
}

// ---------------------------------------------------------------- 计时器页（Timer.java 五态 + 键盘 + 预设）
// 由 gastown93 arsc 令牌派生：indicatorSize 340 − trackThickness 12 → r=164
// （等值于 C.ringCircumference，此处保留局部常量避免热路径重复取属性）
const RING_C = C.ringCircumference;

function renderTimerSetup() {
  const cols = C.timerColumns(timerDraft.digits);
  $('timerDisplay').innerHTML = cols.map((c) =>
    `<div class="g93-timer-col"><span class="v g93-setup-digits">${c.value}</span><span class="u">${c.unit}</span></div>`).join('');
  $('timerStart').disabled = C.digitsToSeconds(timerDraft.digits) < C.TIMER_MIN_LENGTH / 1000;
  $('timerPresets').innerHTML = C.PRESET_MINUTES.map((m) =>
    `<button type="button" class="g93-preset" data-min="${m}" aria-label="${m} 分钟">
      <span class="p g93-preset-num">${m}</span><span class="u">分钟</span></button>`).join('');
  // v11.61 计时器名称行（timer_label_view：timer_label_setting_title「计时器名称」；
  // 模型 label 字段 v11.50 起在场，UI 入口本版落地）
  $('timerNameRow').hidden = false;
  $('timerName').placeholder = C.TIMER_STRINGS.labelTitle;
}

function renderKeypad() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'backspace'];
  $('timerKeypad').innerHTML = keys.map((k) =>
    `<button type="button" class="g93-key" data-key="${k}" aria-label="${k === 'backspace' ? '退格键' : k}">${k === 'backspace' ? '⌫' : k}</button>`).join('');
}

function renderTimerCards() {
  const wrap = $('timerCards');
  const now = NOW();
  const items = C.sortTimers(state.timers, now);
  timerSetupOpen = items.length === 0 || state.__addingTimer === true;
  $('timerSetup').hidden = !timerSetupOpen;
  wrap.innerHTML = items.map((t) => {
    const rem = Math.max(0, C.timerRemaining(t, now));
    const paused = t.state === C.TIMER_STATE.PAUSED;
    const expired = t.state === C.TIMER_STATE.EXPIRED || t.state === C.TIMER_STATE.MISSED;
    const p = M93.ringGeometry(expired ? 0 : rem, t.totalLength, RING_C, C.GASTOWN93_SPEC.timerGap);
    const axisCls = items.length > 1 ? ' is-multi' : paused ? ' is-paused' : '';
    // v11.61 到期停止（timer_stop zh 逐字「停止」；Timer.java 到期停铃 = 回 RESET 语义）
    const btn = expired
      ? `<button type="button" class="g93-timer-btn" data-timer-stop="${esc(t.id)}" aria-label="${esc(C.TIMER_STRINGS.stop)}">${esc(C.TIMER_STRINGS.stop)}</button>`
      : `<button type="button" class="g93-timer-btn" data-timer-toggle="${esc(t.id)}" aria-label="${paused ? '继续' : '暂停'}">${paused ? '继续' : '暂停'}</button>`;
    return `<article class="g93-timer-card" data-timer="${esc(t.id)}">
      <div class="g93-ring-wrap">
        <svg class="g93-ring" viewBox="0 0 340 340" aria-hidden="true">
          <circle class="track" cx="170" cy="170" r="164"/>
          <circle class="indicator ${expired ? 'expired' : ''}" cx="170" cy="170" r="164"
            stroke-dasharray="${p.dash} ${p.gap}" stroke-dashoffset="${p.offset}"/>
        </svg>
        <!-- @id/timer_track_expired  src=@drawable/timer_expired_round（gastown_timer_card res/N4.xml） -->
        <span class="g93-timer-track-expired" ${expired ? '' : 'hidden'} aria-hidden="true"></span>
        <div class="g93-ring-center">
          <div class="g93-timer-text g93-time${axisCls}">${expired ? '时间到' : C.formatCountdown(rem)}</div>
          ${t.label ? `<div class="g93-timer-label">${esc(t.label)}</div>` : ''}
        </div>
      </div>
      <div class="g93-timer-actions">
        <button type="button" class="g93-icon-round" data-timer-del="${esc(t.id)}" aria-label="删除">✕</button>
        <button type="button" class="g93-icon-round" data-timer-plus="${esc(t.id)}" aria-label="增加 1 分钟" ${expired ? 'hidden' : ''}>+1分</button>
        ${btn}
      </div>
    </article>`;
  }).join('');
}

function startDraftTimer() {
  const s = C.digitsToSeconds(timerDraft.digits) * 1000;
  if (s < C.TIMER_MIN_LENGTH) return;
  // v11.61 勘误：setup 启动 = TimerModel start（RESET → RUNNING 记 lastStartTime）——
  // v11.50 起仅 push RESET 态，倒计时根本不走（主循环 some(RUNNING||PAUSED) 不命中）
  state.timers.push(C.timerStart(C.makeTimer({ id: `t${NOW()}`, length: s, label: ($('timerName').value || '').trim().slice(0, 32) }), NOW()));
  $('timerName').value = ''; // 9.3 名称不驻留（下一计时器默认无名）
  state.__addingTimer = false;
  timerDraft = { digits: '000000' };
  renderTimerCards();
  renderTimerSetup();
  selectTab('Timer', { silent: true });
}

$('timerKeypad').addEventListener('click', (e) => {
  const k = e.target.dataset.key;
  if (!k) return;
  timerDraft = C.keypadReducer(timerDraft, k);
  renderTimerSetup();
});
$('timerPresets').addEventListener('click', (e) => {
  const m = Number(e.target.closest('[data-min]')?.dataset.min);
  if (!m) return;
  timerDraft = { digits: C.presetDigits(m) };
  renderTimerSetup();
});
$('timerStart').addEventListener('click', startDraftTimer);
$('timerCards').addEventListener('click', (e) => {
  const card = e.target.closest('[data-timer]');
  if (!card) return;
  const id = card.dataset.timer;
  const now = NOW();
  let t = state.timers.find((x) => x.id === id);
  if (!t) return;
  if (e.target.closest('[data-timer-del]')) {
    state.timers = state.timers.filter((x) => x.id !== id);
  } else if (e.target.closest('[data-timer-stop]')) {
    // v11.61 到期停止：timer_stop「停止」→ Timer.java reset 语义（回原长 RESET 态）
    t = C.timerReset(t);
    state.timers = state.timers.map((x) => (x.id === id ? t : x));
  } else if (e.target.closest('[data-timer-plus]')) {
    t = C.timerAddMinute(t, now);
    state.timers = state.timers.map((x) => (x.id === id ? t : x));
  } else if (e.target.closest('[data-timer-toggle]')) {
    t = t.state === C.TIMER_STATE.RUNNING ? C.timerPause(t, now) : C.timerStart(t, now);
    state.timers = state.timers.map((x) => (x.id === id ? t : x));
  } else return;
  renderTimerCards();
});

// ---------------------------------------------------------------- 秒表页（StopwatchModel 语义）
function renderStopwatch() {
  const running = sw.state === 1;
  const elapsed = sw.state === 4 ? 0 : (running ? sw.elapsedMs + (NOW() - sw.lastStartMs) : sw.elapsedMs);
  $('swTime').textContent = C.formatStopwatch(elapsed);
  const laps = sw.laps;
  const bw = C.lapBestWorst(laps);
  if (sw.view >= 0 && sw.view < laps.length) {
    const lap = laps[sw.view];
    $('lapCurrent').innerHTML = `<span class="g93-lap-num">第${C.pad2(lap.lapNumber)}圈</span>` +
      `<span class="g93-lap-time g93-lap">${C.formatLap(lap.lapTime)}</span>`;
  } else if (laps.length) {
    $('lapCurrent').innerHTML = `<span class="g93-lap-num">总时长</span><span class="g93-lap-time g93-lap">${C.formatLap(elapsed)}</span>`;
  } else {
    $('lapCurrent').innerHTML = '<span class="g93-lap-num">—</span>';
  }
  $('lapPrev').disabled = !laps.length;
  $('lapNext').disabled = !laps.length;
  $('swLap').disabled = !running || !C.canLap(laps);
  $('swReset').disabled = sw.state === 4 || (!running && elapsed === 0 && !laps.length);
  $('swMain').textContent = running ? '暂停' : (sw.state === 2 ? '继续' : '开始'); // sw_pause/resume/start_button
  const lapsList = laps.length ? laps.slice().reverse().map((l, idx) => {
    const i = laps.length - 1 - idx;
    const cls = i === bw.best ? ' best' : i === bw.worst ? ' worst' : '';
    return `<li class="g93-lap-row${cls}"><span>第${C.pad2(l.lapNumber)}圈</span>` +
      `<span class="g93-lap">${C.formatLap(l.lapTime)}</span><span class="g93-lap">${C.formatLap(l.totalTime)}</span></li>`;
  }).join('') : '';
  $('lapList').innerHTML = lapsList;
  $('lapListWrap').hidden = !laps.length;
}
$('swMain').addEventListener('click', () => {
  const now = NOW();
  if (sw.state === 1) { // RUNNING → PAUSED
    sw.elapsedMs += now - sw.lastStartMs;
    sw.state = 2; sw.lastStartMs = 0;
  } else if (sw.state === 2 || sw.state === 4) { // PAUSED/RESET → RUNNING
    sw.state = 1; sw.lastStartMs = now;
  }
  sw.view = -1;
  renderStopwatch();
});
$('swLap').addEventListener('click', () => {
  if (sw.state !== 1 || !C.canLap(sw.laps)) return;
  const elapsed = sw.elapsedMs + (NOW() - sw.lastStartMs);
  sw.laps = C.lapReducer(sw.laps, elapsed);
  sw.view = sw.laps.length - 1;
  renderStopwatch();
});
$('swReset').addEventListener('click', () => {
  sw = { state: 4, elapsedMs: 0, lastStartMs: 0, laps: [], view: -1 };
  renderStopwatch();
});
$('lapPrev').addEventListener('click', () => {
  if (!sw.laps.length) return;
  sw.view = sw.view <= 0 ? 0 : sw.view - 1;
  renderStopwatch();
});
$('lapNext').addEventListener('click', () => {
  const n = sw.laps.length;
  if (!n) { sw.view = -1; renderStopwatch(); return; }
  sw.view = sw.view < 0 ? n - 1 : Math.min(n - 1, sw.view + 1);
  renderStopwatch();
});

// ---------------------------------------------------------------- 就寝页（v11.61 全功能落地）
// 真值 = bedtime_card 群 + bedtime_dialog_fragment_template + onboarding（gastown93 布局/zh 逐字）：
//   ① 引导态 bedtime_onboarding_intro（title/description/开始使用）→ 翻面 onboarded；
//   ② 时间表卡 bedtime_schedule_card_view（就寝/起床分栏 + 开关 + 睡眠时长 + 摘要行 wakeup_alarm_time_and_sleep_duration）；
//   ③ 近期活动卡（无数据空态逐字）；
//   ④ 助眠音效卡 bedtime_card_title_sleep_sounds（三声场 sleep_sound_title_* + 时长 sleep_sound_length_entries
//       + 播放/暂停 sleep_sound_playing/paused；音色 WebAudio 合成自创，无 APK 资产取证）；
//   ⑤ 编辑弹层 = bedtime_dialog_fragment_template：大钟 + 开关 + 周选择器 + 起床行 + 提醒通知 bedtime_reminder_entries。
function renderBedtime() {
  const b = state.bed;
  const onboarding = $('bedOnboarding');
  const mainCards = $('bedMainCards');
  const showIntro = !b.onboarded;
  onboarding.hidden = !showIntro;
  mainCards.hidden = showIntro;
  if (showIntro) return;
  $('bedTime').textContent = C.formatAlarmTime(b.bedH, b.bedM);
  $('wakeTime').textContent = C.formatAlarmTime(b.wakeH, b.wakeM);
  const durMin = C.bedtimeDurationMinutes(b.bedH, b.bedM, b.wakeH, b.wakeM);
  const dur = C.formatDurationZh(durMin);
  $('bedDuration').textContent = dur ? `睡眠时长：${dur}` : '';
  // 摘要行（wakeup_alarm_time_and_sleep_duration zh 逐字：「您设定了在%s 起床，睡眠时长 %s。」）
  $('bedSummary').textContent = b.enabled && dur
    ? `您设定了在${C.formatAlarmTime(b.wakeH, b.wakeM)} 起床，睡眠时长 ${dur}。`
    : C.BEDTIME_STRINGS.disabledExplanation;
  $('bedDays').textContent = C.describeDays(b.days, state.settings.weekStart) || '每天';
  $('bedSwitch').checked = !!b.enabled;
  $('bedSwitch').setAttribute('aria-label', '开启睡眠时间表');
  // 助眠音效卡（三声场 + 时长 + 播放/暂停）
  const soundOn = b.soundId && b.enabled;
  $('bedSoundName').textContent = soundOn
    ? C.SLEEP_SOUND_CHOICES.find((s) => s.id === b.soundId)?.name || ''
    : '未选择';
  $('bedSoundLen').textContent = soundOn ? C.sleepSoundLengthLabel(b.soundMin) : '';
  $('bedSoundPlay').textContent = sleepSound && sleepSound.id === b.soundId && sleepSound.on
    ? '暂停' : '播放';
  $('bedSoundPlay').disabled = !soundOn;
}

$('bedSwitch').addEventListener('change', (e) => { state.bed.enabled = e.target.checked; save(); renderBedtime(); });

/** onboarding 开始（bedtime_onboarding_intro_button「开始使用」→ 翻面 onboarded） */
$('bedIntroStart').addEventListener('click', () => {
  state.bed.onboarded = true;
  save();
  renderBedtime();
});

/** 就寝编辑弹层表单（bedtime_dialog_fragment_template 结构；独立 body/bind 支撑提醒子弹层重渲） */
function bedtimeSheetBody(draft) {
  const ringDays = C.weekdayRing(state.settings.weekStart);
  const zhOrder = ringDays.map((d) => C.WEEKDAY_ZH[d - 1]);
  const bitOrder = ringDays.map((d) => Number(Object.keys(C.CAL_BIT_TO_JAVA).find((x) => C.CAL_BIT_TO_JAVA[x] === d)));
  return `
    <div class="g93-sheet-bigclock">
      <span class="g93-sheet-bigclock-time g93-time" id="bedBigClock">${C.formatAlarmTime(draft.bedH, draft.bedM)}</span>
    </div>
    <div class="g93-sheet-row is-static"><span>${esc(C.BEDTIME_STRINGS.wakeLabel)}</span>
      <input type="time" id="bedWakeEdit" value="${C.formatAlarmTime(draft.wakeH, draft.wakeM)}" aria-label="${esc(C.BEDTIME_STRINGS.wakeLabel)}"></div>
    <div class="g93-sheet-row is-static"><span>${esc(C.BEDTIME_STRINGS.cardSchedule)}</span>
      <input type="time" id="bedBedEdit" value="${C.formatAlarmTime(draft.bedH, draft.bedM)}" aria-label="${esc(C.BEDTIME_STRINGS.cardSchedule)}"></div>
    <div class="g93-sheet-row is-static">
      <span>开启时间表</span>
      <label class="md3-switch"><input type="checkbox" id="bedToggle" ${draft.enabled ? 'checked' : ''} aria-label="开启睡眠时间表"><span class="slider"><span class="thumb"></span></span></label>
    </div>
    <div class="g93-sheet-blocktitle">重复</div>
    <div class="g93-days" id="bedDaysEdit" role="group" aria-label="重复日">${zhOrder.map((d, i) =>
      `<button type="button" class="g93-day${draft.days & bitOrder[i] ? ' on' : ''}" data-bit="${bitOrder[i]}" aria-pressed="${!!(draft.days & bitOrder[i])}">${d}</button>`).join('')}</div>
    <div class="g93-sheet-row g93-sheet-row-btn" id="bedReminderRow" role="button" tabindex="0" aria-label="${esc(C.BEDTIME_STRINGS.reminderLabel)}">
      <span>${esc(C.BEDTIME_STRINGS.reminderLabel)}</span><span class="g93-sheet-value" id="bedReminderVal">${esc(C.bedtimeReminderLabel(draft.reminderMin))}</span>
    </div>
    <div class="g93-sheet-actions">
      <button type="button" class="g93-sheet-ok" data-bed-save aria-label="确定">确定</button>
    </div>`;
}

function bindBedtimeSheet(draft) {
  const bedEl = $('bedBedEdit'), wakeEl = $('bedWakeEdit'), big = $('bedBigClock');
  bedEl.addEventListener('input', () => {
    const [h, m] = (bedEl.value || '22:30').split(':').map(Number);
    if (Number.isFinite(h)) draft.bedH = h;
    if (Number.isFinite(m)) draft.bedM = m;
    big.textContent = C.formatAlarmTime(draft.bedH, draft.bedM);
  });
  wakeEl.addEventListener('input', () => {
    const [h, m] = (wakeEl.value || '07:00').split(':').map(Number);
    if (Number.isFinite(h)) draft.wakeH = h;
    if (Number.isFinite(m)) draft.wakeM = m;
  });
  $('bedToggle').addEventListener('change', (e) => { draft.enabled = e.target.checked; });
  $('bedDaysEdit').querySelectorAll('.g93-day').forEach((btn) => {
    btn.addEventListener('click', () => {
      const on = btn.classList.toggle('on');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const bit = Number(btn.dataset.bit);
      draft.days = on ? (draft.days | bit) : (draft.days & ~bit);
    });
  });
  $('bedReminderRow').addEventListener('click', () => {
    // 提醒通知子弹层（与 openAlarmRingtoneSheet 同构：选择行不关弹层，确定回写 draft + 主表单重渲）
    const pick = { value: draft.reminderMin };
    const body = `<div class="g93-choice-list" role="radiogroup" aria-label="${esc(C.BEDTIME_STRINGS.reminderLabel)}">${C.BEDTIME_REMINDER_CHOICES.map((v) => `
      <button type="button" class="g93-choice${String(v) === String(pick.value) ? ' on' : ''}" data-choice-value="${v}" role="radio" aria-checked="${String(v) === String(pick.value)}">
        <span class="g93-choice-name">${esc(C.bedtimeReminderLabel(v))}</span>
        <span class="g93-choice-dot" aria-hidden="true"></span>
      </button>`).join('')}</div>`;
    openSheet(C.BEDTIME_STRINGS.reminderLabel, body, () => {
      draft.reminderMin = pick.value;
      renderBedtimeSheetBody(draft);
    });
    const syncRows = () => {
      $('sheetBody').querySelectorAll('[data-choice-value]').forEach((b) => {
        const on = String(b.dataset.choiceValue) === String(pick.value);
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', String(on));
      });
    };
    $('sheetBody').querySelectorAll('[data-choice-value]').forEach((b) => {
      b.addEventListener('click', () => { pick.value = Number(b.dataset.choiceValue); syncRows(); });
    });
  });
  // 布局内确定钮（快照入存档；sheetOk 模块变量可能被子弹层覆盖，主表单走自有按钮）
  $('sheetBody').querySelector('[data-bed-save]')?.addEventListener('click', saveBedDraft);
}

/** 主表单重渲（提醒子弹层回写后调用） */
function renderBedtimeSheetBody(draft) {
  $('sheetBody').innerHTML = bedtimeSheetBody(draft);
  bindBedtimeSheet(draft);
}

$('bedEdit').addEventListener('click', () => {
  const b = state.bed;
  // 弹层快照（bedtime_dialog_fragment_template 语义）
  const draft = {
    bedH: b.bedH, bedM: b.bedM, wakeH: b.wakeH, wakeM: b.wakeM,
    enabled: !!b.enabled, days: b.days, reminderMin: b.reminderMin,
  };
  bedDraftRef = draft; // saveBedDraft 单一真源（主表单布局内确定钮）
  openSheet(C.BEDTIME_STRINGS.cardSchedule, bedtimeSheetBody(draft), null, { hideActions: true });
  bindBedtimeSheet(draft);
});

// 助眠音效卡行点击（三声场选择 + 时长选择；值即刻入存档）
$('bedSoundPlay').addEventListener('click', () => {
  const b = state.bed;
  if (!b.soundId) return;
  if (sleepSound && sleepSound.id === b.soundId && sleepSound.on) {
    stopSleepSound();
  } else {
    stopSleepSound();
    startSleepSound(b.soundId, b.soundMin);
  }
  renderBedtime();
});
$('bedSoundRow').addEventListener('click', (e) => {
  if (e.target.closest('#bedSoundPlay')) return;
  openChoiceSheet(C.BEDTIME_STRINGS.cardSounds,
    C.SLEEP_SOUND_CHOICES.map((s) => ({ value: s.id, label: s.name })),
    state.bed.soundId,
    (v) => {
      const prev = state.bed.soundId;
      state.bed.soundId = v;
      if (prev !== v) stopSleepSound();
      save(); renderBedtime();
    });
});
$('bedSoundLenRow').addEventListener('click', () => {
  openChoiceSheet(C.BEDTIME_STRINGS.cardSounds,
    C.SLEEP_SOUND_LENGTH_CHOICES.map((v) => ({ value: v, label: C.sleepSoundLengthLabel(v) })),
    state.bed.soundMin,
    (v) => { state.bed.soundMin = Number(v); save(); renderBedtime(); });
});

/**
 * 助眠音效合成（WebAudio 自创音色，无 APK 资产取证——诚实标注）：
 *   contemplation 沉思 = 正弦五声琶音缓起缓落；deep_space 深邃的太空 = 低频正弦双叠 + 慢漂移；
 *   waves 海浪 = 白噪声 + 低通 + 慢包络起伏。时长到点自动停（sleep_sound_length_entries）。
 */
let sleepSound = null; // { id, on, ctx, stop() }
function stopSleepSound() {
  if (!sleepSound) return;
  try { sleepSound.stop(); } catch (e) { /* 静默 */ }
  sleepSound = null;
}
function startSleepSound(id, minutes) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  stopSleepSound();
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0.0;
  master.connect(ctx.destination);
  const stops = [];
  if (id === 'waves') {
    // 白噪声 + 低通 800Hz + 慢包络（0.003→0.12，周期 ~7s）
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 0.7;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.frequency.value = 1 / 7; lfoG.gain.value = 0.06;
    lfo.connect(lfoG);
    lfoG.connect(master.gain);
    src.connect(lp); lp.connect(master);
    src.start(); lfo.start();
    stops.push(() => { try { src.stop(); lfo.stop(); } catch (e) {} });
    master.gain.setTargetAtTime(0.12, ctx.currentTime, 1.5);
  } else if (id === 'deep_space') {
    // 55Hz + 82.5Hz 正弦双叠 + 慢漂移 LFO
    [55, 82.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.value = i === 0 ? 0.16 : 0.09;
      const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
      lfo.frequency.value = 1 / (9 + i * 5); lfoG.gain.value = i === 0 ? 0.05 : 0.03;
      lfo.connect(lfoG); lfoG.connect(g.gain);
      o.connect(g); g.connect(master);
      o.start(); lfo.start();
      stops.push(() => { try { o.stop(); lfo.stop(); } catch (e) {} });
    });
    master.gain.setTargetAtTime(1, ctx.currentTime, 2);
  } else {
    // contemplation：五声琶音（C4 D4 E4 G4 A4）每 2.4s 一轮，正弦 + 慢包络
    const chord = [261.63, 293.66, 329.63, 392.0, 440.0];
    let round = 0;
    const iv = setInterval(() => {
      chord.forEach((f, i) => {
        const t0 = ctx.currentTime + i * 0.45;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.1, t0 + 0.9);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
        o.connect(g); g.connect(master);
        o.start(t0); o.stop(t0 + 2.3);
      });
      round++;
    }, 2400);
    stops.push(() => clearInterval(iv));
    master.gain.setTargetAtTime(1, ctx.currentTime, 1.2);
  }
  const stop = () => {
    try { master.gain.setTargetAtTime(0, ctx.currentTime, 0.3); } catch (e) {}
    setTimeout(() => {
      stops.forEach((s) => { try { s(); } catch (e) {} });
      try { ctx.close(); } catch (e) {}
    }, 500);
  };
  const to = setTimeout(stop, minutes * 60000); // 时长到点自动停
  const baseStop = stop;
  sleepSound = {
    id, on: true,
    stop: () => { clearTimeout(to); baseStop(); },
  };
}

// ---------------------------------------------------------------- 通用弹层
// v11.61：opts.hideActions —— ListPreference 语义弹窗（点击即应用即关）隐藏底部 取消/确定；
// v11.61：opts.actions —— 自定义底部按钮组（alarm_detail_dialog_fragment 底部 删除/保存 行语义：
//         [{ id, label, cls, onClick }]，保存默认接 sheetOk 链）；弹层关闭时同停铃声预览。
// v11.61 动效挂接：bottom sheet 150ms translateY 20%→0（motion-spec §六 slide_in/out 逐值，
//         g93-sheet-up/down + g93-scrim-in/out keyframes 本版前已定义未接线）。
let sheetOk = null;
function openSheet(title, body, onOk, opts = {}) {
  // 9.3 真值形态：material_timepicker_dialog = 居中 AlertDialog / CitiesActivity = 全屏
  $('sheetMask').classList.remove('is-dialog', 'is-fullscreen');
  if (opts.variant) $('sheetMask').classList.add('is-' + opts.variant);
  $('sheetTitle').textContent = title;
  $('sheetBody').innerHTML = body;
  sheetOk = onOk;
  $('sheetActions').hidden = !!opts.hideActions;
  const actRow = $('sheetCustomActions');
  actRow.innerHTML = (opts.actions || []).map((a) =>
    `<button type="button" class="${esc(a.cls || 'g93-sheet-ok')}" data-sheet-act="${esc(a.id)}">${esc(a.label)}</button>`).join('');
  actRow.hidden = !(opts.actions || []).length;
  actRow.querySelectorAll('[data-sheet-act]').forEach((b) => {
    b.addEventListener('click', () => {
      const def = (opts.actions || []).find((x) => x.id === b.dataset.sheetAct);
      if (def && def.onClick) def.onClick();
    });
  });
  $('sheetMask').hidden = false;
  // 动效挂接：重新进场从 translateY 20% 起步（移除类 → 强制重排 → 重加类）
  $('sheetPanel').classList.remove('g93-sheet-up');
  $('sheetMask').classList.remove('g93-scrim-in');
  void $('sheetPanel').offsetHeight;
  $('sheetPanel').classList.add('g93-sheet-up');
  $('sheetMask').classList.add('g93-scrim-in');
  reportBackState(); // v11.61 返回门闸：canBack 状态同步宿主
  // v11.61：周选择器改由各表单 bind 函数绑定（需同步 draft 状态，openSheet 不再通用绑定）；
  // M3 开关统一初始化（振动开关等动态生成面）。
  $('sheetBody').querySelectorAll('.md3-switch').forEach(initM3Switch);
  $('sheetBody').querySelectorAll('[data-sheet-close]').forEach((b) => b.addEventListener('click', closeSheet));
}
function closeSheet() {
  $('sheetMask').hidden = true; sheetOk = null; $('sheetActions').hidden = false;
  $('sheetMask').classList.remove('is-dialog', 'is-fullscreen');
  $('sheetCustomActions').innerHTML = '';
  stopPreview(); stopSleepSound(); // v11.61：助眠音效预听随弹层关停
  reportBackState();
}
$('sheetCancel').addEventListener('click', closeSheet);
$('sheetOk').addEventListener('click', () => { if (sheetOk) sheetOk(); closeSheet(); });
$('sheetMask').addEventListener('click', (e) => { if (e.target === $('sheetMask')) closeSheet(); });
$('g93Fab').addEventListener('click', () => {
  if (state.tab === 'World') openCitySheet();
  else if (state.tab === 'Timer') { state.__addingTimer = true; renderTimerCards(); renderTimerSetup(); }
  else openAlarmSheet(null);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheetMask').hidden) { closeSheet(); return; }
    if (!$('g93Settings').hidden) { closeSettings(); return; } // v11.61 设置页先于菜单收起
    if (!$('g93Menu').hidden) { closeMenu(); return; }
  }
  if (!$('sheetMask').hidden || !$('g93Settings').hidden) return; // 设置页在场：方向键不切 tab
  if (e.key === 'ArrowRight') { selectTab(C.nextTab(state.tab, 1)); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { selectTab(C.nextTab(state.tab, -1)); e.preventDefault(); }
});

// ---------------------------------------------------------------- 返回通道（v11.61：返回键 + 返回手势接宿主 PB 协议）
// 用户指令：应用内有二级/更多菜单打开时，返回键/返回手势应先逐层回退而非直接退出应用。
// 层序语义与 Escape 链同构（单一真源）：弹层 sheet → 设置页 → 菜单 → null（根层交还
// 宿主关窗语义）。宿主两端消费：导航栏返回键 PB_TRIGGER_BACK（nav-bar.js sysBack
// getActivePBTarget 分支）+ 边缘返回手势 PB_GESTURE（gestures.js 转发，end+commit 消费）。
// canBack 动态上报 PB_STATE（iframe-pb.js handlePBMessage 记账）——与 pb-nav.js 同一
// 通道，本应用浮层制无视图栈，不采用 PBNav 视图渲染（避免与既有层序/动效双写）。
// 响铃层不在此链：AlarmActivity 全屏语义，返回不消音（停止/延后钮是唯一出口）。
function backTarget() {
  if (!$('sheetMask').hidden) return 'sheet';
  if (!$('g93Settings').hidden) return 'settings';
  if (!$('g93Menu').hidden) return 'menu';
  return null;
}
function consumeBack() {
  const t = backTarget();
  if (!t) return false;
  if (t === 'sheet') closeSheet();
  else if (t === 'settings') closeSettings();
  else closeMenu();
  return true;
}
function reportBackState() {
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'PB_STATE', canBack: !!backTarget() }, '*');
    }
  } catch (e) { /* 宿主不可达静默（file:// 直开等） */ }
}
window.addEventListener('message', (e) => {
  if (window.parent === window || e.source !== window.parent) return;
  const d = e.data;
  if (!d || typeof d !== 'object') return;
  if (d.type === 'PB_TRIGGER_BACK') { consumeBack(); return; }
  if (d.type === 'PB_GESTURE' && d.phase === 'end' && d.commit) consumeBack();
});

// ---------------------------------------------------------------- 顶栏溢出菜单（menu_item_* zh 逐字）
// 9.3 Toolbar overflow 实锚（zh-strings.tsv L381-386：帮助/设置/发送反馈/
// 开源许可/屏保/隐私权政策）；v11.61 半成品缺失即用户报告的「设置图标飞到
// 哪里去了」。菜单项为系统级入口，桌面复刻仅展开/收起（不伪造行为）。
function closeMenu() {
  $('g93Menu').hidden = true;
  $('g93MenuBtn').setAttribute('aria-expanded', 'false');
  reportBackState(); // v11.61 返回门闸：canBack 状态同步宿主
}
$('g93MenuBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const open = $('g93Menu').hidden;
  $('g93Menu').hidden = !open;
  $('g93MenuBtn').setAttribute('aria-expanded', String(open));
  reportBackState();
});
$('g93Menu').addEventListener('click', (e) => {
  const item = e.target.closest('[data-menu-item]');
  if (!item) return;
  closeMenu();
  // v11.61：menu_item_settings「设置」→ SettingsActivity 语义全屏页（其馀系统级入口仅展开/收起）
  if (item.dataset.menuItem === 'settings') openSettings();
});
document.addEventListener('click', (e) => {
  if ($('g93Menu').hidden) return;
  if ($('g93Menu').contains(e.target) || $('g93MenuBtn').contains(e.target)) return;
  closeMenu();
});

// ---------------------------------------------------------------- 响铃执行层（v11.61 · AlarmKlaxon/AsyncRingtonePlayer/AlarmStateManager 逐值移植）
// 触发：isAlarmDueAt 当秒判定（core）+ 贪睡再响（AlarmStateManager.setSnoozeState L438-444
// 语义：实例时刻 += snooze 分钟）；呈现：AlarmActivity 全屏告警（#g93RingLayer，深底 #18181B）；
// 音频：aosp/alarm-ringtone.js 资产真源（auto=OGG 优先失败回落合成 / asset / synth，#158 统一开关），
// 渐强 = computeCrescendoVolume 包络（AsyncRingtonePlayer.java L194-206 逐式；250ms 步进调度）；
// 自动静默：SettingsDAO.java L343 缺省 10 分钟，到点停铃（AlarmStateManager L622-635 超时转
// MISSED 态语义）；关闭：DISMISS（L96-97 删除实例）→ 单次闹钟（days===0）停用。
const ring = {
  alarmId: null, snoozeCount: 0, firedAtMs: 0,
  silenceTimer: 0, loopTimer: 0, cresDurMs: 0, cresStartMs: 0,
  audio: null, gain: null, ctx: null,           // asset 路径：<audio> + 音量包络定时器
  nodes: null,                                   // synth 路径：WebAudio 声部
};
let snoozedAlarms = []; // [{ alarmId, atMs, snoozeCount }]（内存态，不入存档——与真机实例语义一致）

/** 渐强包络落盘（250ms 步进 setValueAtTime；crescendoSec<=0 关闭=恒 1） */
function scheduleCrescendoGain(gainParam, ctxNow, crescendoSec) {
  const durMs = crescendoSec * 1000;
  ring.cresDurMs = durMs;
  ring.cresStartMs = NOW();
  gainParam.cancelScheduledValues(ctxNow);
  if (durMs <= 0) { gainParam.setValueAtTime(1, ctxNow); return; }
  for (let ts = 0; ts <= durMs; ts += 250) {
    gainParam.setValueAtTime(Math.max(0.0001, C.computeCrescendoVolume(ts, durMs)), ctxNow + ts / 1000);
  }
  gainParam.setValueAtTime(1, ctxNow + durMs / 1000 + 0.001);
}

/** 合成铃音（资源缺位/asset 模式静默失败/synth 强制时的兜底；音频资源语义见 alarm-ringtone.js 头注） */
function startSynthRing(crescendoSec) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();
  const master = ctx.createGain();
  // v11.61 闹钟音量（AlarmVolumePreference）：独立增益级乘响铃链，不干扰渐强包络调度
  const volGain = ctx.createGain(); volGain.gain.value = ringVolumeGain();
  master.connect(volGain); volGain.connect(ctx.destination);
  scheduleCrescendoGain(master.gain, ctx.currentTime, crescendoSec);
  ring.ctx = ctx; ring.nodes = { master, volGain };
  const chord = [261.63, 329.63, 392.0, 523.25];
  const hit = () => {
    const t0 = ctx.currentTime;
    chord.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t0 + i * 0.15);
      g.gain.setValueAtTime(0.01, t0 + i * 0.15);
      g.gain.linearRampToValueAtTime(0.28, t0 + i * 0.15 + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.15 + 0.75);
      o.connect(g); g.connect(master); o.start(t0 + i * 0.15); o.stop(t0 + i * 0.15 + 0.8);
    });
  };
  hit();
  ring.loopTimer = setInterval(hit, 2200);
}

/** 资产铃声（OGG loop + 音量包络按 250ms 步进跟随 computeCrescendoVolume ×闹钟音量） */
function startAssetRing(url, crescendoSec) {
  const audio = new Audio(url);
  audio.loop = true;
  audio.volume = Math.max(0.0001, Math.min(1, C.computeCrescendoVolume(0, crescendoSec * 1000) * ringVolumeGain()));
  audio.play().catch(() => { startSynthRing(crescendoSec); return; });
  ring.audio = audio;
  if (crescendoSec > 0) {
    ring.loopTimer = setInterval(() => {
      const elapsed = NOW() - ring.cresStartMs;
      if (elapsed >= ring.cresDurMs) { audio.volume = ringVolumeGain(); clearInterval(ring.loopTimer); ring.loopTimer = 0; return; }
      audio.volume = Math.max(0.0001, Math.min(1, C.computeCrescendoVolume(elapsed, ring.cresDurMs) * ringVolumeGain()));
    }, 250);
  }
}

/**
 * 闹钟音量倍率（AlarmVolumePreference：设备 STREAM_ALARM 音量的 web 映射；0..100% → 0..1）。
 * 应用点：合成 master→volGain 链 / 资产 audio.volume / 预听 —— 渐强包络之上独立乘。
 */
function ringVolumeGain() {
  return Math.max(0, Math.min(1, state.settings.alarmVolumePct / 100));
}

function startRingAudio(alarm, crescendoSec) {
  const mode = readAudioResourceMode(window.localStorage);
  // v11.61 per-alarm 铃声消费：本闹钟铃声优先，空值回落全局默认
  //（DefaultRingtonePreference 语义，resolveAlarmRingtone 单一真源）；
  // silent_ringtone_title 静音 = 响铃层在场无声；资源缺位回落池首位。
  const sel = C.resolveAlarmRingtone(alarm, state.settings);
  if (sel === C.RINGTONE_SILENT) return;
  const url = alarmRingtoneUrl(sel) || alarmRingtoneUrl(ALARM_RINGTONES[0].id);
  if (!url) return;
  if (mode === 'synth') { startSynthRing(crescendoSec); return; }
  if (mode === 'asset') { startAssetRing(url, crescendoSec); return; }
  // auto：资产优先，播放失败回落合成（startAssetRing 内 catch 已回落）
  startAssetRing(url, crescendoSec);
}

function stopRingAudio() {
  clearInterval(ring.loopTimer); ring.loopTimer = 0;
  stopAlarmVibrate(); // v11.61 per-alarm 振动链随停
  if (ring.audio) { try { ring.audio.pause(); } catch (e) {} ring.audio = null; }
  if (ring.nodes) {
    try { ring.nodes.master.disconnect(); } catch (e) {}
    if (ring.nodes.volGain) { try { ring.nodes.volGain.disconnect(); } catch (e) {} }
    ring.ctx.close(); ring.nodes = null; ring.ctx = null;
  }
}

/**
 * per-alarm 振动链（v11.61 alarm_vibrate 消费面）：本闹钟 vibrate=true 时随响铃循环脉冲。
 * AOSP 振动 pattern 未取证（VibratorClient 无 dex 级证据）——400ms 开/600ms 停循环为自创标注。
 * 静音铃声 + 振动 = alarm_card_vibrate「仅振动」实态（有声面无声，振动独立循环）。
 */
let vibTimer = 0;
function startAlarmVibrate() {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return;
  const pulse = () => { try { navigator.vibrate(400); } catch (e) { /* 无振动宿主静默 */ } };
  pulse();
  vibTimer = setInterval(pulse, 1000);
}
function stopAlarmVibrate() {
  clearInterval(vibTimer); vibTimer = 0;
  if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(0); } catch (e) {} }
}

/** 触发响铃（AlarmActivity 全屏告警 + 音频 + 自动静默 armed） */
function startRinging(alarm, nowMs, snoozeCount) {
  ring.alarmId = alarm.id; ring.snoozeCount = snoozeCount; ring.firedAtMs = nowMs;
  const d = new Date(nowMs);
  $('g93RingTime').textContent = `${C.pad2(d.getHours())}:${C.pad2(d.getMinutes())}`;
  $('g93RingLabel').textContent = alarm.label || '闹钟';
  $('g93RingSub').textContent = snoozeCount > 0
    ? `${C.RING_STRINGS.snoozed} ${snoozeCount} 次`
    : (C.describeDays(alarm.days) || '单次闹钟');
  $('g93RingLayer').hidden = false;
  // v11.61 per-alarm 铃声（resolveAlarmRingtone：本闹钟优先，空值回落全局默认）+ 振动链（alarm_vibrate）
  startRingAudio(alarm, state.settings.alarmCrescendoSec);
  if (alarm.vibrate) startAlarmVibrate();
  // 自动静默（SettingsDAO.java L343 缺省 10 分钟；AlarmStateManager L622-635 超时 → MISSED 态语义；
  // KEY_AUTO_SILENCE = -1「永不」→ 不武装超时）
  if (state.settings.autoSilenceMin > 0) {
    clearTimeout(ring.silenceTimer);
    ring.silenceTimer = setTimeout(() => stopRinging(true), state.settings.autoSilenceMin * 60000);
  }
}

/** 停铃收面：missed（自动静默超时）与 dismiss（手动停止）共用；
 *  单次闹钟（days===0）按 AlarmStateManager DISMISS/超时语义停用（参考源 L96-97 删除实例）。 */
function stopRinging(missed = false) {
  clearTimeout(ring.silenceTimer); ring.silenceTimer = 0;
  stopRingAudio();
  const a = state.alarms.find((x) => x.id === ring.alarmId);
  if (a && a.days === 0) { a.enabled = false; save(); renderAlarms(); }
  ring.alarmId = null; ring.snoozeCount = 0;
  $('g93RingLayer').hidden = true;
}

/** 贪睡（AlarmStateManager.setSnoozeState L438-444：snoozeMinutes 来自闹钟缺省 10 分） */
function snoozeRinging() {
  const a = state.alarms.find((x) => x.id === ring.alarmId);
  clearTimeout(ring.silenceTimer); ring.silenceTimer = 0;
  stopRingAudio();
  // 快照语义（AOSP AlarmInstance 自带响铃时刻）：贪睡再响以快照为准，不受闹钟后续编辑影响；
  // 合成闹钟（forceRing 测试钩）同样可贪睡 —— 状态表查无记录时以缺省 10 分建实例
  const snap = a || C.makeAlarm({ id: ring.alarmId || 'x', h: 0, m: 0 });
  snoozedAlarms.push({
    alarmId: snap.id,
    atMs: C.snoozeUntilMs(NOW(), snap.snoozeMinutes || C.GASTOWN93_SPEC.defaultSnoozeMinutes),
    snoozeCount: ring.snoozeCount + 1,
    alarm: snap,
  });
  ring.alarmId = null; ring.snoozeCount = 0;
  $('g93RingLayer').hidden = true;
}

/** 当秒触发判定（主循环 sec 门内调用）：常规到期 + 贪睡再响；响铃中不叠铃 */
function checkAlarmFiring(now) {
  if (ring.alarmId) return;
  const idx = snoozedAlarms.findIndex((s) => now >= s.atMs);
  if (idx >= 0) {
    const s = snoozedAlarms.splice(idx, 1)[0];
    // 快照优先（贪睡后闹钟被删/改不影响本次再响——AlarmInstance 实例语义）；
    // 状态表记录存在且已禁用 → 本次再响取消
    const live = state.alarms.find((x) => x.id === s.alarmId);
    if (live && !live.enabled) return;
    startRinging(live || s.alarm, now, s.snoozeCount);
    return;
  }
  const due = state.alarms.find((x) => C.isAlarmDueAt(x, now, LOCAL_OFFSET));
  if (due) startRinging(due, now, 0);
}

/** 计时器到期音（AsyncRingtonePlayer 双播放器语义：TimerStream 独立；渐强缺省关
 *  SettingsDAO.java L284 KEY_TIMER_CRESCENDO "0"；synth 兜底 = 短促三连音）。
 *  v11.61 消费设置面：KEY_TIMER_RINGTONE（缺省 R.raw.timer_expire）/ silent 静音 /
 *  KEY_TIMER_CRESCENDO 包络 / KEY_TIMER_VIBRATE 到期脉冲（web=单次 400ms，AOSP pattern 无取证）。 */
let timerToneGuard = 0;
function playTimerExpireTone() {
  const now = NOW();
  if (now - timerToneGuard < 1200) return; // 同批多计时器翻转只发一声
  timerToneGuard = now;
  if (state.settings.timerVibrate && typeof navigator !== 'undefined' && navigator.vibrate) {
    try { navigator.vibrate(400); } catch (e) { /* 无振动宿主静默 */ }
  }
  const sel = state.settings.timerRingtone;
  if (sel === C.RINGTONE_SILENT) return; // 静音铃声：无音（振动开关独立生效）
  const mode = readAudioResourceMode(window.localStorage);
  const url = alarmRingtoneUrl(sel) || alarmRingtoneUrl('timer_expire'); // 缺省 R.raw.timer_expire（SettingsModel L134）
  if (mode !== 'synth' && url) {
    const a = new Audio(url);
    a.volume = Math.max(0.0001, Math.min(1, ringVolumeGain()));
    const cresMs = state.settings.timerCrescendoSec * 1000;
    if (cresMs > 0) {
      const startMs = NOW();
      a.volume = Math.max(0.0001, C.computeCrescendoVolume(0, cresMs) * ringVolumeGain());
      const iv = setInterval(() => {
        const elapsed = NOW() - startMs;
        if (elapsed >= cresMs || a.ended) { a.volume = Math.min(1, ringVolumeGain()); clearInterval(iv); return; }
        a.volume = Math.max(0.0001, Math.min(1, C.computeCrescendoVolume(elapsed, cresMs) * ringVolumeGain()));
      }, 250);
      a.addEventListener('ended', () => clearInterval(iv), { once: true });
    }
    a.play().catch(() => {});
    return;
  }
  if (mode === 'asset') return; // asset 强制 + 资源缺位 → 静默（#158 语义）
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = new AC(), t0 = ctx.currentTime;
  const master = ctx.createGain();
  const volGain = ctx.createGain(); volGain.gain.value = ringVolumeGain();
  master.connect(volGain); volGain.connect(ctx.destination);
  const cresMs = state.settings.timerCrescendoSec * 1000;
  if (cresMs > 0) {
    for (let ts = 0; ts <= cresMs; ts += 250) {
      master.gain.setValueAtTime(Math.max(0.0001, C.computeCrescendoVolume(ts, cresMs)), t0 + ts / 1000);
    }
    master.gain.setValueAtTime(1, t0 + cresMs / 1000 + 0.001);
  } else {
    master.gain.setValueAtTime(1, t0);
  }
  [880, 880, 880].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(f, t0 + i * 0.35);
    g.gain.setValueAtTime(0.18, t0 + i * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.35 + 0.12);
    o.connect(g); g.connect(master); o.start(t0 + i * 0.35); o.stop(t0 + i * 0.35 + 0.14);
  });
}

$('g93RingSnooze').addEventListener('click', snoozeRinging);
$('g93RingDismiss').addEventListener('click', () => stopRinging(false));

// ---------------------------------------------------------------- 设置页（v11.61 · SettingsActivity 语义全屏页）
// 结构 = AOSP res/xml/settings.xml 三区段（时钟/闹钟/定时器）；区段/行文案 = core.SETTINGS_STRINGS
// （zh-strings.tsv 逐字优先，缺项 AOSP zh-rCN）。层序 35 压主壳、被 sheet(40)/响铃层(60) 压。
// ListPreference = 选项单（点击即应用即关，hideActions）；RingtonePicker = 取消/确定 + 逐行预听；
// AlarmVolumePreference = 行内 M3 竖柄滑杆（createM3Slider 单一真源）+ 播放声音/停止声音测试预听。
// 诚实边界（不在本页的 AOSP 行）：clock_style（指针形态零取证）/ automatic_home_clock /
// home_time_zone（家钟卡与时区 zh 清单未取证）/ date_time（系统入口无宿主）/ 音量按钮行为面
// （值落存档真实、设备音量键无宿主）——见 #330 交付帖。
let previewAudio = null;

function stopPreview() {
  if (previewAudio) { try { previewAudio.pause(); } catch (e) {} previewAudio = null; }
}

/** 预听（RingtonePickerActivity 选中即播语义；音量 = 闹钟音量倍率） */
function startPreview(url) {
  stopPreview();
  if (!url) return;
  const a = new Audio(url);
  a.volume = Math.max(0.0001, Math.min(1, ringVolumeGain()));
  a.play().catch(() => {});
  previewAudio = a;
}

/** 铃声显示名（池资产 = 文件基名专有名词；timer_expire 缺省位名 = default_timer_ringtone_title「计时结束」） */
function ringtoneDisplayName(id) {
  if (id === C.RINGTONE_SILENT) return C.SETTINGS_STRINGS.silentRingtone;
  if (id === 'timer_expire') return C.SETTINGS_STRINGS.timerDefaultName;
  const r = ALARM_ASSET_POOL.find((x) => x.id === id);
  if (!r) return id;
  return r.file.replace(/\.ogg$/, '');
}

function openSettings() {
  $('g93Settings').hidden = false;
  renderSettings();
  reportBackState(); // v11.61 返回门闸：canBack 状态同步宿主
}
function closeSettings() {
  $('g93Settings').hidden = true;
  stopPreview();
  reportBackState();
}
$('g93SettingsBack').addEventListener('click', closeSettings);

/** 字体大小消费面（md3 扩展车道）：--g93-fs 乘子落 iframe 根元素，
 *  全部字号声明 calc(px * var(--g93-fs,1)) 随动；boot 与改值双路径调用 */
function applyFontScale() {
  document.documentElement.style.setProperty('--g93-fs', String(state.settings.fontScale));
}

/** 选项单（ListPreference 语义：条目点击即应用即关，无底部按钮） */
function openChoiceSheet(title, entries, current, onPick) {
  openSheet(title, `<div class="g93-choice-list" role="radiogroup" aria-label="${esc(title)}">${entries.map((en) => `
    <button type="button" class="g93-choice${String(en.value) === String(current) ? ' on' : ''}" data-choice-value="${esc(en.value)}" role="radio" aria-checked="${String(en.value) === String(current)}">
      <span class="g93-choice-name">${esc(en.label)}</span>
      <span class="g93-choice-dot" aria-hidden="true"></span>
    </button>`).join('')}</div>`, null, { hideActions: true });
  $('sheetBody').querySelectorAll('[data-choice-value]').forEach((b) => {
    b.addEventListener('click', () => {
      onPick(b.dataset.choiceValue);
      renderSettings(); // 行值同步（页面在弹层之下可见，重渲后新值立现）
      closeSheet();
    });
  });
}

/** 铃声选择器（RingtonePicker 语义：取消/确定 + 逐行预听；池 = alarm 6 枚 / timer 7 枚 + 静音位） */
function openRingtoneSheet(kind) {
  const isAlarm = kind === 'alarm';
  const key = isAlarm ? 'alarmRingtone' : 'timerRingtone';
  const pool = isAlarm ? ALARM_RINGTONES : ALARM_ASSET_POOL;
  const current = state.settings[key];
  const pick = { value: current };
  const rows = [{ id: C.RINGTONE_SILENT }].concat(pool.map((r) => ({ id: r.id })));
  const body = `<div class="g93-choice-list" role="radiogroup" aria-label="${esc(C.SETTINGS_STRINGS.ringtoneDescription)}">${rows.map((r) => {
    const on = r.id === pick.value;
    return `<button type="button" class="g93-choice${on ? ' on' : ''}" data-ring-id="${esc(r.id)}" role="radio" aria-checked="${on}">
      <span class="g93-choice-name">${esc(ringtoneDisplayName(r.id))}</span>
      <span class="g93-choice-tools">
        ${r.id !== C.RINGTONE_SILENT ? `<span class="g93-preview-btn" data-preview="${esc(r.id)}" role="button" tabindex="0" aria-label="${esc(C.SETTINGS_STRINGS.playSound)}" title="${esc(C.SETTINGS_STRINGS.playSound)}">▶</span>` : ''}
        <span class="g93-choice-dot" aria-hidden="true"></span>
      </span>
    </button>`;
  }).join('')}</div>`;
  openSheet(isAlarm ? C.SETTINGS_STRINGS.defaultAlarmRingtone : C.SETTINGS_STRINGS.timerSound, body, () => {
    if (pick.value !== state.settings[key]) {
      state.settings[key] = pick.value;
      save();
    }
    renderSettings();
  });
  const syncRows = () => {
    $('sheetBody').querySelectorAll('[data-ring-id]').forEach((b) => {
      const on = b.dataset.ringId === pick.value;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(on));
    });
  };
  $('sheetBody').querySelectorAll('[data-ring-id]').forEach((b) => {
    b.addEventListener('click', (e) => {
      if (e.target.closest('[data-preview]')) return;
      pick.value = b.dataset.ringId;
      syncRows();
      // 选中即预听（静音位 = 停止预听，无音）
      if (pick.value === C.RINGTONE_SILENT) stopPreview();
      else startPreview(alarmRingtoneUrl(pick.value));
    });
  });
  $('sheetBody').querySelectorAll('[data-preview]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = b.dataset.preview;
      if (previewAudio && b.dataset.playing === '1') { stopPreview(); b.dataset.playing = '0'; b.textContent = '▶'; b.setAttribute('aria-label', C.SETTINGS_STRINGS.playSound); return; }
      stopPreview();
      $('sheetBody').querySelectorAll('[data-preview]').forEach((o) => { o.dataset.playing = '0'; o.textContent = '▶'; o.setAttribute('aria-label', C.SETTINGS_STRINGS.playSound); });
      startPreview(alarmRingtoneUrl(id));
      b.dataset.playing = '1';
      b.textContent = '⏹';
      b.setAttribute('aria-label', C.SETTINGS_STRINGS.stopSound);
    });
  });
}

/** 设置页渲染（行序 = AOSP settings.xml 区段序；已落地行见模块头注释） */
function renderSettings() {
  const s = state.settings;
  const cat = (t) => `<div class="g93-set-cat">${esc(t)}</div>`;
  const rowValue = (title, valueText, action) => `
    <button type="button" class="g93-set-row" data-set="${action}">
      <span class="g93-set-text"><span class="g93-set-title">${esc(title)}</span></span>
      <span class="g93-set-value">${esc(valueText)}</span>
    </button>`;
  const rowSwitch = (id, title, checked) => `
    <div class="g93-set-row is-static">
      <span class="g93-set-text"><span class="g93-set-title">${esc(title)}</span></span>
      <label class="md3-switch"><input type="checkbox" id="${id}" ${checked ? 'checked' : ''} aria-label="${esc(title)}"><span class="slider"><span class="thumb"></span></span></label>
    </div>`;
  $('g93SettingsTitle').textContent = C.SETTINGS_STRINGS.title;
  $('g93SettingsBody').innerHTML =
    cat(C.SETTINGS_STRINGS.catClock) +
    rowValue(C.SETTINGS_STRINGS.fontScale, C.FONT_SCALE_LABELS[s.fontScale] || '标准', 'font-scale') +
    rowSwitch('setClockSeconds', C.SETTINGS_STRINGS.displaySeconds, s.displaySeconds) +
    cat(C.SETTINGS_STRINGS.catAlarm) +
    rowValue(C.SETTINGS_STRINGS.defaultAlarmRingtone, ringtoneDisplayName(s.alarmRingtone), 'alarm-ringtone') +
    `<div class="g93-set-row is-col is-static">
      <div class="g93-volume-line" style="justify-content:space-between">
        <span class="g93-set-title">${esc(C.SETTINGS_STRINGS.alarmVolume)}</span>
        <span class="g93-set-value" id="alarmVolPct">${s.alarmVolumePct}%</span>
      </div>
      <div class="g93-volume-line">
        <div id="alarmVolSlider" aria-label="${esc(C.SETTINGS_STRINGS.alarmVolume)}"></div>
        <span class="g93-preview-btn" id="alarmVolPreview" role="button" tabindex="0" aria-label="${esc(C.SETTINGS_STRINGS.playSound)}">▶</span>
      </div>
    </div>` +
    rowValue(C.SETTINGS_STRINGS.crescendo, C.crescendoSummary(s.alarmCrescendoSec), 'alarm-crescendo') +
    rowValue(C.SETTINGS_STRINGS.autoSilence, C.autoSilenceLabel(s.autoSilenceMin), 'auto-silence') +
    rowValue(C.SETTINGS_STRINGS.snoozeDuration, `${s.snoozeMin} 分钟`, 'snooze-min') +
    rowValue(C.SETTINGS_STRINGS.volumeButtons, C.VOLUME_BUTTON_LABELS[s.volumeButton], 'volume-buttons') +
    rowValue(C.SETTINGS_STRINGS.weekStart, C.WEEK_START_LABELS[s.weekStart], 'week-start') +
    cat(C.SETTINGS_STRINGS.catTimer) +
    rowValue(C.SETTINGS_STRINGS.timerSound, ringtoneDisplayName(s.timerRingtone), 'timer-ringtone') +
    rowValue(C.SETTINGS_STRINGS.crescendo, C.crescendoSummary(s.timerCrescendoSec), 'timer-crescendo') +
    rowSwitch('setTimerVibrate', C.SETTINGS_STRINGS.timerVibrate, s.timerVibrate);
  $('g93SettingsBody').querySelectorAll('.md3-switch').forEach(initM3Switch);
  // 闹钟音量滑杆（M3 竖柄单一真源；onChange 落设置面 + 值即时回写，预听按当前倍率出声）
  createM3Slider($('alarmVolSlider'), {
    min: 0, max: 100, step: 1, value: s.alarmVolumePct,
    formatVal: (v) => `${Math.round(v)}%`,
    onChange: (v) => {
      state.settings.alarmVolumePct = Math.round(v);
      $('alarmVolPct').textContent = `${Math.round(v)}%`;
      save();
    },
  });
  $('alarmVolPreview').addEventListener('click', () => {
    const b = $('alarmVolPreview');
    if (previewAudio) { stopPreview(); b.textContent = '▶'; b.setAttribute('aria-label', C.SETTINGS_STRINGS.playSound); return; }
    const url = s.alarmRingtone === C.RINGTONE_SILENT ? alarmRingtoneUrl(ALARM_RINGTONES[0].id) : alarmRingtoneUrl(s.alarmRingtone);
    startPreview(url);
    b.textContent = '⏹';
    b.setAttribute('aria-label', C.SETTINGS_STRINGS.stopSound);
  });
}

// 设置页行点击（事件托底：innerHTML 重建不丢监听）
$('g93SettingsBody').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-set]');
  if (!btn) return;
  const act = btn.dataset.set;
  const s = state.settings;
  if (act === 'font-scale') openChoiceSheet(C.SETTINGS_STRINGS.fontScale,
    C.FONT_SCALE_CHOICES.map((v) => ({ value: v, label: C.FONT_SCALE_LABELS[v] })), s.fontScale,
    (v) => { s.fontScale = Number(v); save(); applyFontScale(); });
  if (act === 'alarm-ringtone') openRingtoneSheet('alarm');
  else if (act === 'timer-ringtone') openRingtoneSheet('timer');
  else if (act === 'alarm-crescendo') openChoiceSheet(C.SETTINGS_STRINGS.crescendo,
    C.CRESCENDO_CHOICES.map((v) => ({ value: v, label: C.crescendoLabel(v) })), s.alarmCrescendoSec,
    (v) => { s.alarmCrescendoSec = Number(v); save(); });
  else if (act === 'timer-crescendo') openChoiceSheet(C.SETTINGS_STRINGS.crescendo,
    C.CRESCENDO_CHOICES.map((v) => ({ value: v, label: C.crescendoLabel(v) })), s.timerCrescendoSec,
    (v) => { s.timerCrescendoSec = Number(v); save(); });
  else if (act === 'auto-silence') openChoiceSheet(C.SETTINGS_STRINGS.autoSilence,
    C.AUTO_SILENCE_CHOICES.map((v) => ({ value: v, label: C.autoSilenceLabel(v) })), s.autoSilenceMin,
    (v) => { s.autoSilenceMin = Number(v); save(); });
  else if (act === 'snooze-min') openChoiceSheet(C.SETTINGS_STRINGS.snoozeDuration,
    C.SNOOZE_CHOICES.map((v) => ({ value: v, label: `${v} 分钟` })), s.snoozeMin,
    (v) => { s.snoozeMin = Number(v); save(); });
  else if (act === 'volume-buttons') openChoiceSheet(C.SETTINGS_STRINGS.volumeButtons,
    C.VOLUME_BUTTON_VALUES.map((v) => ({ value: v, label: C.VOLUME_BUTTON_LABELS[v] })), s.volumeButton,
    (v) => { s.volumeButton = String(v); save(); });
  else if (act === 'week-start') openChoiceSheet(C.SETTINGS_STRINGS.weekStart,
    C.WEEK_START_VALUES.map((v) => ({ value: v, label: C.WEEK_START_LABELS[v] })), s.weekStart,
    (v) => { s.weekStart = Number(v); save(); });
});

// 设置页开关（display_clock_seconds / timer_vibrate；change 托底）
$('g93SettingsBody').addEventListener('change', (e) => {
  if (e.target.id === 'setClockSeconds') { state.settings.displaySeconds = e.target.checked; save(); tickMainClock(); }
  if (e.target.id === 'setTimerVibrate') { state.settings.timerVibrate = e.target.checked; save(); }
});

// ---------------------------------------------------------------- 主循环（单一 rAF；tick 全部经 Timer.java 语义）
let lastClockSec = -1;
function loop() {
  const now = NOW();
  // 计时器：运行帧只就地更新文本与环形进度；EXPIRED 翻转才全量重渲（rAF 面不重排 DOM）
  if (state.timers.some((t) => t.state === C.TIMER_STATE.RUNNING || t.state === C.TIMER_STATE.PAUSED)) {
    let flipped = false;
    state.timers.forEach((t, i) => {
      const next = C.timerExpireIfDue(t, now);
      if (next !== t) { state.timers[i] = next; flipped = true; }
    });
    if (flipped) { renderTimerCards(); playTimerExpireTone(); } // v11.61：到期音（res/raw/timer_expire.ogg 真源）
    else {
      $('timerCards').querySelectorAll('.g93-timer-card').forEach((card) => {
        const t = state.timers.find((x) => x.id === card.dataset.timer);
        if (!t || t.state !== C.TIMER_STATE.RUNNING) return;
        const rem = Math.max(0, C.timerRemaining(t, now));
        card.querySelector('.g93-timer-text').textContent = C.formatCountdown(rem);
        const p = M93.ringGeometry(rem, t.totalLength, RING_C, C.GASTOWN93_SPEC.timerGap);
        const ind = card.querySelector('.indicator');
        ind.setAttribute('stroke-dasharray', `${p.dash} ${p.gap}`);
        ind.setAttribute('stroke-dashoffset', `${p.offset}`);
      });
    }
  }
  if (sw.state === 1) $('swTime').textContent = C.formatStopwatch(sw.elapsedMs + (now - sw.lastStartMs));
  const sec = Math.floor(now / 1000);
  if (sec !== lastClockSec) {
    lastClockSec = sec;
    tickMainClock();
    checkAlarmFiring(now); // v11.61 响铃执行层：当秒触发判定（含贪睡再响）
    // v11.61：每秒文本级增量（值比对写），结构重建仅由交互路径触发 ——
    // 旧版每秒 renderWorld/renderAlarms 全量 innerHTML 是「开关小球乱飞」
    // （transition 重放）与滚动帧抖动的共同根因。
    tickWorld(now);
    tickAlarms(now);
  }
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- boot
mountGastownNav(); // 9.3 原始 AVD 过渡接线（avd/ 逐字资产）
renderAlarms();
renderWorld();
renderKeypad();
renderTimerSetup();
renderTimerCards();
renderStopwatch();
renderBedtime();
document.querySelectorAll('.md3-switch').forEach(initM3Switch);
selectTab(state.tab, { silent: true });

// g93 动效层接线（g93-motion.mjs —— M3 状态层涟漪，RippleShader.java ENTER 450 / EXIT 375）
// 必须在 selectTab 之后：卡片/预设按钮由 render* 生成，早于此则 querySelectorAll 命中为空。
// 卡片为 innerHTML 重建，故在 renderTimerCards 后重绑一次，避免重建后丢失状态层。
const RIPPLE_SEL = '.g93-timer-btn, .g93-preset, .g93-key, #swMain, #swLap, #swReset, #timerStart';
// createReduceGuard 返回 getter（无参），reduced-motion 变更时置脏以便重绑
const isReduced = M93.createReduceGuard();
const bindRipplesNow = () => M93.bindRipple(document, RIPPLE_SEL, isReduced());
bindRipplesNow();
// 卡片为 innerHTML 重建，重建后状态层丢失：用微任务在本次渲染提交后补绑，
// 不改写 renderTimerCards 本身（函数声明不可重新赋值）。
const _rafBind = requestAnimationFrame;
_rafBind(() => { bindRipplesNow(); });
if (typeof window !== 'undefined' && window.__clock93) {
  window.__clock93.bindRipples = bindRipplesNow;
}

tickMainClock();
applyFontScale(); // v11.61 字体大小：boot 恢复用户档位（存档 makeSettings 钳制后）
reportBackState(); // v11.61 返回门闸：boot 初次上报 canBack=false（宿主记账建立）
requestAnimationFrame(loop);

// 观测面（e2e / 调试）
window.__clock93 = {
  state, core: C, selectTab, renderAlarms, tickAlarms, renderWorld, tickWorld,
  renderTimerCards, renderStopwatch,
  keypad: (k) => { timerDraft = C.keypadReducer(timerDraft, k); renderTimerSetup(); },
  startTimer: startDraftTimer,
  sw: () => sw,
  swMain: () => $('swMain').click(), swLap: () => $('swLap').click(), swReset: () => $('swReset').click(),
  openAlarmSheet, openCitySheet,
  closeMenu,
  // v11.61 设置页观测面（e2e/调试）：settings 只读 + 页面开关/渲染钩
  settings: () => ({ ...state.settings }),
  openSettings, closeSettings, renderSettings,
  // v11.61 返回门闸 + 字体缩放观测面（e2e/调试）
  backState: () => ({ target: backTarget(), canBack: !!backTarget() }),
  consumeBack, applyFontScale,
  motion: M93,   // g93 动效层（DUR/EASE/ringGeometry）
  // v11.61 响铃执行层观测面（e2e/调试）：状态只读 + forceRing 强制触发（合成闹钟不落存档）
  ringing: () => (ring.alarmId ? { alarmId: ring.alarmId, snoozeCount: ring.snoozeCount } : null),
  snoozed: () => snoozedAlarms.map((x) => ({ ...x })),
  forceRing: (id, h = 0, m = 0) => {
    const a = state.alarms.find((x) => x.id === String(id)) || C.makeAlarm({ id: String(id || 'x'), h, m, days: 0x7f, label: '响铃测试' });
    startRinging(a, NOW(), 0);
  },
  // v11.61 观测面（e2e/调试）：Bedtime 引导态/助眠音效 + 城市排序 + 计时器名称
  bed: () => ({ ...state.bed }),
  bedOnboard: () => { $('bedIntroStart').click(); },
  openBedEdit: () => $('bedEdit').click(),
  sleepSoundState: () => (sleepSound ? { id: sleepSound.id, on: sleepSound.on } : null),
  cityOrder: () => state.cities.map((c) => c.name),
  openBedPage: () => { selectTab('Bedtime', { silent: true }); },
};
