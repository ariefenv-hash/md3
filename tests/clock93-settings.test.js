// ==================== clock93-settings.test.js — v11.61 设置页（SettingsActivity 语义） ====================
// 验收三层（沿 clock93-ring-exec.test.js 惯例）：
//   ① 纯函数逻辑核 —— SETTINGS_DEFAULTS 键值缺省逐值（SettingsDAO.java L134/L237/L275/L284/L326-336/
//      L343/L352/L153/L293）；条目数组 = AOSP arrays.xml 逐值（auto_silence/snooze_duration/
//      volume_button_setting/week_start/crescendo）；weekStart 缺省 = ICU locale 首日（zh=周一）。
//   ② 9.3 结构锚 —— 设置页 DOM（层序 35 / 三区段 / 行文案 zh-strings.tsv 逐字断言）。
//   ③ 接线锚 —— app.mjs 消费面：默认铃声/静音位/渐强/自动静默/延后缺省/计时器铃声/振动/含秒数
//      /weekStart 驱动重复日序/铃声选择器与预听/音量滑杆真源。
// 证据源：docs/reference/deskclock/SettingsDAO.java、SettingsModel.java、AOSP res/xml/settings.xml
//         （Android 17 fork 实拉）+ gastown93/zh-strings.tsv
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as C from '../aosp-desktop/apps/clock-app/clock93-core.mjs';

const ROOT = process.cwd();
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const HTML = () => read('aosp-desktop/apps/clock-app/index.html');
const APP = () => read('aosp-desktop/apps/clock-app/app.mjs');
const CORE = () => read('aosp-desktop/apps/clock-app/clock93-core.mjs');
const ZH = () => read('docs/reference/deskclock/gastown93/zh-strings.tsv');

// ================================================================ ① 纯函数逻辑核
describe('设置核 · 缺省值（SettingsDAO.java 逐值）', () => {
  it('SETTINGS_DEFAULTS 十一键逐值', () => {
    expect(C.SETTINGS_DEFAULTS.alarmRingtone).toBe('oxygen');       // 缺省位=池首位（v11.61 消费语义）
    expect(C.SETTINGS_DEFAULTS.timerRingtone).toBe('timer_expire'); // SettingsModel.getDefaultTimerRingtoneUri R.raw.timer_expire
    expect(C.SETTINGS_DEFAULTS.alarmCrescendoSec).toBe(0);          // L275 getString(KEY_ALARM_CRESCENDO, "0")
    expect(C.SETTINGS_DEFAULTS.timerCrescendoSec).toBe(0);          // L284 getString(KEY_TIMER_CRESCENDO, "0")
    expect(C.SETTINGS_DEFAULTS.autoSilenceMin).toBe(10);            // L343 getString(KEY_AUTO_SILENCE, "10")
    expect(C.SETTINGS_DEFAULTS.snoozeMin).toBe(10);                 // L352 getString(KEY_ALARM_SNOOZE, "10")
    expect(C.SETTINGS_DEFAULTS.volumeButton).toBe('0');             // L326-336 DEFAULT_VOLUME_BEHAVIOR="0"→NOTHING
    expect(C.SETTINGS_DEFAULTS.timerVibrate).toBe(false);           // L236-238 getTimerVibrate false
    expect(C.SETTINGS_DEFAULTS.displaySeconds).toBe(false);         // L152-153 KEY_CLOCK_DISPLAY_SECONDS false
    expect(C.SETTINGS_DEFAULTS.weekStart).toBe(2);                  // L292-303 动态缺省 locale 首日（zh=周一=Calendar.MONDAY）
    expect(C.SETTINGS_DEFAULTS.alarmVolumePct).toBe(100);           // AlarmVolumePreference web 映射=全量
  });
  it('自动静默可选值 = auto_silence_values 逐值（1/5/10/15/20/25 + -1 永不）', () => {
    expect(C.AUTO_SILENCE_CHOICES).toEqual([-1, 1, 5, 10, 15, 20, 25]);
  });
  it('音量按钮行为值/条目 = arrays 逐字（1=暂停 2=关闭 0=控制音量；SettingsDAO L330-332 同映射）', () => {
    expect(C.VOLUME_BUTTON_VALUES).toEqual(['1', '2', '0']);
    expect(C.VOLUME_BUTTON_LABELS['1']).toBe('暂停');     // SNOOZE
    expect(C.VOLUME_BUTTON_LABELS['2']).toBe('关闭');     // DISMISS
    expect(C.VOLUME_BUTTON_LABELS['0']).toBe('控制音量'); // NOTHING
  });
  it('一周首日值/条目 = arrays 逐字（[7,1,2]=星期六/日/一）', () => {
    expect(C.WEEK_START_VALUES).toEqual([7, 1, 2]);
    expect(C.WEEK_START_LABELS[7]).toBe('星期六');
    expect(C.WEEK_START_LABELS[1]).toBe('星期日');
    expect(C.WEEK_START_LABELS[2]).toBe('星期一');
  });
  it('延后时长翻面 = snooze_duration_values 1..30 每分钟（v11.61 的 5..30 步进与源码不符）', () => {
    expect(C.SNOOZE_CHOICES).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    const a = C.makeAlarm({ id: 's3', h: 6, m: 0, snoozeMinutes: 3 }); // 3 分钟合法（翻面后真值域内）
    expect(a.snoozeMinutes).toBe(3);
  });
  it('weekStart 缺省 = ICU locale 首日（zh-CN→java 2/周一；en-US→java 1/周日；L293 语义）', () => {
    expect(C.firstDayOfWeekJava('zh-CN')).toBe(2);
    expect(C.firstDayOfWeekJava('en-US')).toBe(1);
    expect(C.firstDayOfWeekJava('xx-YY')).toBe(2); // 未知 locale 回落 zh 惯例
  });
  it('weekdayRing 三种首日序逐值', () => {
    expect(C.weekdayRing(2)).toEqual([2, 3, 4, 5, 6, 7, 1]); // 周一…周日
    expect(C.weekdayRing(7)).toEqual([7, 1, 2, 3, 4, 5, 6]); // 周六…周五
    expect(C.weekdayRing(1)).toEqual([1, 2, 3, 4, 5, 6, 7]); // 周日…周六
    expect(C.weekdayRing(99)).toEqual([2, 3, 4, 5, 6, 7, 1]); // 非法值回落周一先行
  });
  it('describeDays weekStart：缺省序与 v11.61 锚零差，非缺省序随周首翻面', () => {
    expect(C.describeDays(0x05)).toBe('周一、周三');
    expect(C.describeDays(0x60)).toBe('周六、周日');
    expect(C.describeDays(0x7f)).toBe('每天');
    expect(C.describeDays(0)).toBe('');
    expect(C.describeDays(0x60, 7)).toBe('周六、周日'); // 周六先行，周末仍相邻升序
    expect(C.describeDays(0x05, 1)).toBe('周一、周三');
    expect(C.describeDays(0x01, 1)).toBe('周一');
    expect(C.describeDays(0x40, 1)).toBe('周日');
  });
  it('makeSettings 钳制：非法值落缺省，合法值原样', () => {
    const s = C.makeSettings({ alarmCrescendoSec: 44, autoSilenceMin: 7, snoozeMin: 999, weekStart: 3, alarmVolumePct: 'abc', volumeButton: '9' });
    expect(s.alarmCrescendoSec).toBe(0);
    expect(s.autoSilenceMin).toBe(10);
    expect(s.snoozeMin).toBe(10);
    expect(s.weekStart).toBe(2);
    expect(s.alarmVolumePct).toBe(100);
    expect(s.volumeButton).toBe('0');
    const ok = C.makeSettings({ alarmCrescendoSec: 15, autoSilenceMin: -1, snoozeMin: 3, weekStart: 7, alarmVolumePct: 40, volumeButton: '1' });
    expect(ok).toMatchObject({ alarmCrescendoSec: 15, autoSilenceMin: -1, snoozeMin: 3, weekStart: 7, alarmVolumePct: 40, volumeButton: '1' });
  });
  it('条目文案：永不（9.3 逐字）/ 一律不（9.3 逐字）/ 仅限设备音效摘要 / 静音位 id', () => {
    expect(C.autoSilenceLabel(-1)).toBe('永不');
    expect(C.autoSilenceLabel(10)).toBe('10 分钟');
    expect(C.crescendoLabel(0)).toBe('一律不');
    expect(C.crescendoLabel(15)).toBe('15 秒');
    expect(C.crescendoSummary(15)).toBe('15 秒（仅限设备音效）');
    expect(C.crescendoSummary(0)).toBe('一律不');
    expect(C.RINGTONE_SILENT).toBe('silent');
  });
  it('zh 文案逐字锚：zh-strings.tsv 行在库（9.3 逐字）+ AOSP zh-rCN 缺项值', () => {
    const zh = ZH();
    expect(zh).toContain('settings\t设置');
    expect(zh).toContain('alarm_settings\t闹钟');
    expect(zh).toContain('timer_settings\t定时器');
    expect(zh).toContain('default_alarm_ringtone_title\t默认闹钟提示音');
    expect(zh).toContain('default_timer_ringtone_title\t计时结束');
    expect(zh).toContain('timer_sound\t定时器提示音');
    expect(zh).toContain('timer_vibrate_title\t定时器振动');
    expect(zh).toContain('alarm_volume_title\t闹钟音量');
    expect(zh).toContain('auto_silence_title\t闹铃时长');
    expect(zh).toContain('snooze_duration_title\t延后时长');
    expect(zh).toContain('crescendo_duration_title\t逐步增大音量');
    expect(zh).toContain('crescendo_duration_summary\t%1$s（仅限设备音效）');
    expect(zh).toContain('crescendo_entry_never\t一律不');
    expect(zh).toContain('auto_silence_entry_never\t永不');
    expect(zh).toContain('volume_button_setting_title\t闹钟振铃期间，音量按钮的功能');
    expect(zh).toContain('week_start_title\t一周的第一天');
    expect(zh).toContain('display_clock_seconds_pref\t显示含秒数的时间');
    expect(zh).toContain('silent_ringtone_title\t静音');
    expect(zh).toContain('play_sound\t播放声音');
    expect(zh).toContain('stop_sound\t停止声音测试');
    expect(zh).toContain('ringtone_description\t铃声');
    // AOSP zh-rCN 缺项（9.3 池无此键）：区段时钟 + 选择条目
    expect(C.SETTINGS_STRINGS.catClock).toBe('时钟');
    expect(C.VOLUME_BUTTON_LABELS['1']).toBe('暂停');
    expect(C.WEEK_START_LABELS[2]).toBe('星期一');
  });
});

// ================================================================ ② 9.3 结构锚
describe('设置页结构（SettingsActivity 全屏页 + 层序）', () => {
  it('页面骨架：section + aria-label=设置 + 返回钮 + 标题节点 + body 容器', () => {
    const html = HTML();
    expect(html).toContain('<section id="g93Settings" hidden aria-label="设置">');
    expect(html).toContain('<button type="button" id="g93SettingsBack" class="g93-icon-btn" aria-label="返回">←</button>');
    expect(html).toContain('<h2 id="g93SettingsTitle">设置</h2>');
    expect(html).toContain('<div id="g93SettingsBody" class="g93-set-body"></div>');
  });
  it('层序 35：压菜单(30) 被弹层(40)/响铃层(60) 压（ListPreference 弹窗复用 sheet 真源）', () => {
    const html = HTML();
    expect(html).toContain('position: fixed; inset: 0; z-index: 35;');
    expect(html).toContain('#g93Settings[hidden] { display: none; }');
    expect(html).toContain('#sheetMask {\n    position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 40;');
    expect(html).toContain('z-index: 60');
  });
  it('选择单/预听件样式与 hideActions 底座在库', () => {
    const html = HTML();
    expect(html).toContain('<div class="g93-sheet-actions" id="sheetActions">');
    expect(html).toContain('.g93-choice-list');
    expect(html).toContain('.g93-choice-dot');
    expect(html).toContain('.g93-preview-btn');
    expect(html).toContain('.g93-volume-line .m3-slider-container { flex: 1; }');
  });
});

// ================================================================ ③ 接线锚（app.mjs 消费面）
describe('设置页接线（app.mjs）', () => {
  it('设置面入状态：makeSettings 归一 + save() 落 clock93-v1.settings', () => {
    expect(APP()).toContain('state.settings = C.makeSettings(state.settings);');
    expect(APP()).toContain('settings: state.settings, // v11.61 SettingsActivity 语义键值入存档');
  });
  it('菜单「设置」→ openSettings（menu_item_settings 语义）+ Escape 收起序 弹层>设置页>菜单', () => {
    expect(APP()).toContain("if (item.dataset.menuItem === 'settings') openSettings();");
    expect(APP()).toContain("if (!$('g93Settings').hidden) { closeSettings(); return; }");
    expect(APP()).toContain("if (!$('sheetMask').hidden || !$('g93Settings').hidden) return;");
  });
  it('默认铃声消费（v11.61 重锚）：per-alarm resolveAlarmRingtone 优先，空值回落全局默认 → 静音位无声 / 缺位回落池首位', () => {
    expect(APP()).toContain('const sel = C.resolveAlarmRingtone(alarm, state.settings);');
    expect(APP()).toContain('if (sel === C.RINGTONE_SILENT) return;');
    expect(APP()).toContain('const url = alarmRingtoneUrl(sel) || alarmRingtoneUrl(ALARM_RINGTONES[0].id);');
  });
  it('闹钟渐强/自动静默消费设置面（v11.61 重锚：per-alarm 响铃面 startRingAudio(alarm, …)；KEY_AUTO_SILENCE -1 永不→不武装）', () => {
    expect(APP()).toContain('startRingAudio(alarm, state.settings.alarmCrescendoSec);');
    expect(APP()).toContain('if (state.settings.autoSilenceMin > 0) {');
    expect(APP()).toContain('ring.silenceTimer = setTimeout(() => stopRinging(true), state.settings.autoSilenceMin * 60000);');
  });
  it('闹钟音量倍率：合成 volGain 链 / 资产 volume / 预听三面同源', () => {
    expect(APP()).toContain('function ringVolumeGain() {');
    expect(APP()).toContain('return Math.max(0, Math.min(1, state.settings.alarmVolumePct / 100));');
    expect(APP()).toContain('const volGain = ctx.createGain(); volGain.gain.value = ringVolumeGain();');
    expect(APP()).toContain('ring.nodes = { master, volGain };');
    expect(APP()).toContain('C.computeCrescendoVolume(0, crescendoSec * 1000) * ringVolumeGain()');
  });
  it('计时器消费设置面：铃声/silent/渐强包络/振动脉冲/音量倍率', () => {
    expect(APP()).toContain('const sel = state.settings.timerRingtone;');
    expect(APP()).toContain("if (sel === C.RINGTONE_SILENT) return; // 静音铃声：无音（振动开关独立生效）");
    expect(APP()).toContain("alarmRingtoneUrl(sel) || alarmRingtoneUrl('timer_expire')");
    expect(APP()).toContain('const cresMs = state.settings.timerCrescendoSec * 1000;');
    expect(APP()).toContain('navigator.vibrate(400)');
    expect(APP()).toContain('C.computeCrescendoVolume(elapsed, cresMs) * ringVolumeGain()');
  });
  it('主钟含秒数开关（display_clock_seconds → HH:MM:SS）', () => {
    expect(APP()).toContain("state.settings.displaySeconds ? `:${C.pad2(d.getSeconds())}` : ''");
  });
  it('weekStart 驱动（v11.61 重锚）：重复日 describeDays + 闹钟表单日序 ringOrder + 新闹钟延后缺省入 draft', () => {
    expect(APP()).toContain('C.describeDays(a.days, state.settings.weekStart)');
    expect(APP()).toContain('const ringDays = C.weekdayRing(state.settings.weekStart);');
    expect(APP()).toContain("snoozeMinutes: a ? a.snoozeMinutes : state.settings.snoozeMin,");
  });
  it('铃声选择器：池分流（alarm 6 / timer 7 含 timer_expire）+ 取消/确定 + 选中即预听', () => {
    expect(APP()).toContain('const pool = isAlarm ? ALARM_RINGTONES : ALARM_ASSET_POOL;');
    expect(APP()).toContain('import { ALARM_RINGTONES, ALARM_ASSET_POOL, alarmRingtoneUrl, readAudioResourceMode }');
    expect(APP()).toContain("openSheet(isAlarm ? C.SETTINGS_STRINGS.defaultAlarmRingtone : C.SETTINGS_STRINGS.timerSound, body, () => {");
    expect(APP()).toContain('if (pick.value === C.RINGTONE_SILENT) stopPreview();');
    expect(APP()).toContain("startPreview(alarmRingtoneUrl(pick.value));");
  });
  it('选项单 = ListPreference 语义（hideActions 点击即应用即关）；弹层关闭同停预听', () => {
    expect(APP()).toContain('openSheet(title, `<div class="g93-choice-list" role="radiogroup" aria-label="${esc(title)}">${entries.map((en) => `');
    expect(APP()).toContain("{ hideActions: true }");
    expect(APP()).toContain("$('sheetActions').hidden = !!opts.hideActions;");
    // v11.61 演进重锚：closeSheet 多行化（自定义按钮行清空 + 助眠音效预听随停 + 返回门闸）
    expect(APP()).toContain("function closeSheet() {\n  $('sheetMask').hidden = true; sheetOk = null; $('sheetActions').hidden = false;");
    expect(APP()).toContain("stopPreview(); stopSleepSound(); // v11.61：助眠音效预听随弹层关停");
  });
  it('音量滑杆 = M3 竖柄引擎单一真源 + 预听 播放声音/停止声音测试', () => {
    expect(APP()).toContain("import { initM3Switch, createM3Slider } from '../../js/m3-controls.js'");
    expect(APP()).toContain("createM3Slider($('alarmVolSlider'), {");
    expect(APP()).toContain('min: 0, max: 100, step: 1, value: s.alarmVolumePct,');
    expect(APP()).toContain("b.setAttribute('aria-label', C.SETTINGS_STRINGS.stopSound);");
  });
  it('设置页区段序 = AOSP settings.xml（时钟→闹钟→定时器）+ 行序逐段', () => {
    const app = APP();
    const iCatClock = app.indexOf('cat(C.SETTINGS_STRINGS.catClock)');
    const iDisplay = app.indexOf("rowSwitch('setClockSeconds'");
    const iCatAlarm = app.indexOf('cat(C.SETTINGS_STRINGS.catAlarm)');
    const iRingtone = app.indexOf("rowValue(C.SETTINGS_STRINGS.defaultAlarmRingtone");
    const iVolume = app.indexOf('alarmVolSlider');
    const iCrescendo = app.indexOf("'alarm-crescendo'");
    const iAutoSilence = app.indexOf("'auto-silence'");
    const iSnooze = app.indexOf("'snooze-min'");
    const iVolBtn = app.indexOf("'volume-buttons'");
    const iWeek = app.indexOf("'week-start'");
    const iCatTimer = app.indexOf('cat(C.SETTINGS_STRINGS.catTimer)');
    const iTimerSound = app.indexOf("rowValue(C.SETTINGS_STRINGS.timerSound");
    const iTimerCres = app.indexOf("'timer-crescendo'");
    const iTimerVib = app.indexOf("rowSwitch('setTimerVibrate'");
    expect([iCatClock, iDisplay, iCatAlarm, iRingtone, iVolume, iCrescendo, iAutoSilence, iSnooze, iVolBtn, iWeek, iCatTimer, iTimerSound, iTimerCres, iTimerVib].every((n) => n > 0)).toBe(true);
    expect(iCatClock).toBeLessThan(iDisplay);
    expect(iDisplay).toBeLessThan(iCatAlarm);
    expect(iCatAlarm).toBeLessThan(iRingtone);
    expect(iRingtone).toBeLessThan(iVolume);
    expect(iVolume).toBeLessThan(iCrescendo);
    expect(iCrescendo).toBeLessThan(iAutoSilence);
    expect(iAutoSilence).toBeLessThan(iSnooze);
    expect(iSnooze).toBeLessThan(iVolBtn);
    expect(iVolBtn).toBeLessThan(iWeek);
    expect(iWeek).toBeLessThan(iCatTimer);
    expect(iCatTimer).toBeLessThan(iTimerSound);
    expect(iTimerSound).toBeLessThan(iTimerCres);
    expect(iTimerCres).toBeLessThan(iTimerVib);
  });
  it('观测面：settings 只读 + openSettings/closeSettings/renderSettings 钩', () => {
    expect(APP()).toContain('settings: () => ({ ...state.settings }),');
    expect(APP()).toContain('openSettings, closeSettings, renderSettings,');
  });

  it('v11.61 字体大小：core 档位/条目/钳制 + 缺省 1（md3 扩展车道诚实标注）', () => {
    expect(CORE()).toContain('export const FONT_SCALE_CHOICES = Object.freeze([0.85, 1, 1.1, 1.3]);');
    expect(CORE()).toContain("export const FONT_SCALE_LABELS = Object.freeze({ 0.85: '小', 1: '标准', 1.1: '大', 1.3: '特大' });");
    expect(CORE()).toContain('fontScale: 1,');
    expect(CORE()).toMatch(/s\.fontScale = FONT_SCALE_CHOICES\.includes\(Number\(s\.fontScale\)\) \? Number\(s\.fontScale\) : SETTINGS_DEFAULTS\.fontScale;/);
    expect(CORE()).toContain("fontScale: '字体大小'");
  });
  it('v11.61 字体大小消费面：--g93-fs 落根元素 + 设置行 + 选择单接线 + boot 恢复', () => {
    expect(APP()).toContain("document.documentElement.style.setProperty('--g93-fs', String(state.settings.fontScale));");
    expect(APP()).toContain("rowValue(C.SETTINGS_STRINGS.fontScale, C.FONT_SCALE_LABELS[s.fontScale] || '标准', 'font-scale') +");
    expect(APP()).toContain("if (act === 'font-scale') openChoiceSheet(C.SETTINGS_STRINGS.fontScale,");
    expect(APP()).toContain('applyFontScale(); // v11.61 字体大小：boot 恢复用户档位（存档 makeSettings 钳制后）');
  });
  it('v11.61 返回门闸：PB 协议自报 + 层序消费（sheet→settings→menu 与 Escape 链同构）', () => {
    expect(APP()).toContain("window.parent.postMessage({ type: 'PB_STATE', canBack: !!backTarget() }, '*')");
    expect(APP()).toContain("if (d.type === 'PB_TRIGGER_BACK') { consumeBack(); return; }");
    expect(APP()).toContain("if (d.type === 'PB_GESTURE' && d.phase === 'end' && d.commit) consumeBack();");
    // 层序单一真源：backTarget 与 Escape 收起链同序
    const bt = APP().indexOf('function backTarget()');
    const esc = APP().indexOf("if (!$('sheetMask').hidden) { closeSheet(); return; }");
    expect(bt).toBeGreaterThan(-1);
    expect(esc).toBeGreaterThan(-1);
    expect(APP()).toContain("if (!$('sheetMask').hidden) return 'sheet';");
    expect(APP()).toContain("if (!$('g93Settings').hidden) return 'settings';");
    expect(APP()).toContain("if (!$('g93Menu').hidden) return 'menu';");
    // 开合面全部同步宿主：openSheet/closeSheet/openSettings/closeSettings/closeMenu
    expect(APP().match(/reportBackState\(\);/g).length).toBeGreaterThanOrEqual(7);
  });
  it('v11.61 字号乘子 CSS：全部 font-size 声明 calc 化（零裸 px 残留）', () => {
    // §7.29 独立车道：P0 内容资料层 CSS（与 shortcuts 逐字同源的紧凑文字分段条）
    // 不属 9.3 还原基准，其 12px/11px 排版值不进字号乘子断言；基准面单独抽取并阳性守护。
    const full = HTML();
    const cdCss = full.match(/<style data-cd="1">[\s\S]*?<\/style>/);
    expect(cdCss, '内容层 CSS 块在盘').toBeTruthy();
    expect(cdCss[0]).toContain('font-size:12px');
    const idx = full.replace(/<style data-cd="1">[\s\S]*?<\/style>/, '');
    const sizes = idx.match(/font-size:[^;]+;/g) || [];
    expect(sizes.length).toBeGreaterThanOrEqual(55);
    const bare = sizes.filter((s) => !s.includes('calc(') && !s.includes('var(--g93-fs'));
    expect(bare).toEqual([]);
    expect(idx).toContain('font-size: calc(var(--g93-main-clock) * var(--g93-fs, 1))');
    expect(idx).toContain('font-size: calc(clamp(72px, 26vw, var(--g93-timer-setup)) * var(--g93-fs, 1))');
  });
  it('纯函数核纪律：core 保持零 DOM / 零 Date.now / 零 Math.random', () => {
    const core = CORE();
    expect(core).not.toMatch(/\bdocument\./);
    expect(core).not.toMatch(/\bDate\.now\(/);
    expect(core).not.toMatch(/\bMath\.random\(/);
  });
});
