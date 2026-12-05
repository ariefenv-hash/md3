// ================================================================ v11.61 时钟全功能落地（用户指令：落实所有功能，UI 完全移植）
// 真源 = alarm_detail_dialog_fragment / bedtime_dialog_fragment_template / bedtime_card 群 /
//        CitiesActivity(city_search_empty) / popup_window_*_city / timer_label_view / timer_stop /
//        sleep_sound_* / wakeup_alarm_time_and_sleep_duration（gastown93 zh-strings.tsv 逐字）
// 三层：core 纯函数逐值 → zh 语料行锚 → app.mjs/index.html 结构接线锚
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as C from '../aosp-desktop/apps/clock-app/clock93-core.mjs';

const ROOT = process.cwd();
const APP = () => readFileSync(join(ROOT, 'aosp-desktop/apps/clock-app/app.mjs'), 'utf8');
const HTML = () => readFileSync(join(ROOT, 'aosp-desktop/apps/clock-app/index.html'), 'utf8');
const TSV = () => readFileSync(join(ROOT, 'docs/reference/deskclock/gastown93/zh-strings.tsv'), 'utf8');

// ================================================================ ① core：per-alarm 模型扩展
describe('闹钟 per-alarm 模型（alarm_detail_dialog_fragment 语义）', () => {
  it('makeAlarm 新键：ringtone（空=跟随全局）/ vibrate（缺省 false）', () => {
    const a = C.makeAlarm({ id: 'x', h: 7, m: 0 });
    expect(a.ringtone).toBe('');
    expect(a.vibrate).toBe(false);
    const b = C.makeAlarm({ id: 'y', h: 7, m: 0, ringtone: 'silent', vibrate: true });
    expect(b.ringtone).toBe('silent');
    expect(b.vibrate).toBe(true);
    // 非法 ringtone 类型钳为 ''（透传由消费面回落）
    expect(C.makeAlarm({ id: 'z', h: 7, m: 0, ringtone: 42 }).ringtone).toBe('');
  });
  it('resolveAlarmRingtone：per-alarm 优先 → 全局缺省 → 池首位兜底', () => {
    expect(C.resolveAlarmRingtone({ ringtone: 'argon' }, { alarmRingtone: 'oxygen' })).toBe('argon');
    expect(C.resolveAlarmRingtone({ ringtone: '' }, { alarmRingtone: 'oxygen' })).toBe('oxygen');
    expect(C.resolveAlarmRingtone({}, {})).toBe('oxygen'); // 池首位兜底
    expect(C.resolveAlarmRingtone(null, { alarmRingtone: 'oxygen' })).toBe('oxygen');
  });
  it('alarmCardNote（zh 逐字）：静音+振动=仅振动 / 静音无振动=静音 / 有声=空', () => {
    expect(C.alarmCardNote({ ringtone: 'silent', vibrate: true }, {})).toBe('仅振动');
    expect(C.alarmCardNote({ ringtone: 'silent', vibrate: false }, {})).toBe('静音');
    expect(C.alarmCardNote({ ringtone: '', vibrate: true }, { alarmRingtone: 'silent' })).toBe('仅振动'); // 跟随全局默认也是静音
    expect(C.alarmCardNote({ ringtone: 'argon', vibrate: true }, {})).toBe('');
    expect(C.alarmCardNote(null, {})).toBe('');
  });
});

// ================================================================ ② core：Bedtime 全功能
describe('Bedtime 全功能（bedtime_dialog_fragment_template + 卡群真值）', () => {
  it('makeBed 缺省合并：days 全选 / reminderMin Off / soundId 空 / soundMin 第二位 / onboarded false', () => {
    const b = C.makeBed({});
    expect(b).toMatchObject({ bedH: 22, bedM: 30, wakeH: 7, wakeM: 0, enabled: true, days: 0x7f, reminderMin: 0, soundId: '', soundMin: 20, onboarded: false });
    const p = C.makeBed({ bedH: 23, onboarded: true });
    expect(p.bedH).toBe(23);
    expect(p.onboarded).toBe(true);
  });
  it('bedtime_reminder_entries 逐值 [15,30,45,60,0] + 条目文案', () => {
    expect(C.BEDTIME_REMINDER_CHOICES).toEqual([15, 30, 45, 60, 0]);
    expect(C.bedtimeReminderLabel(0)).toBe('关闭');
    expect(C.bedtimeReminderLabel(15)).toBe('15 分钟');
    expect(C.bedtimeReminderLabel(45)).toBe('45 分钟');
    expect(C.bedtimeReminderLabel(60)).toBe('1 小时');
  });
  it('sleep_sound_title_* 三声场 zh 逐字 + sleep_sound_length_entries 逐值', () => {
    expect(C.SLEEP_SOUND_CHOICES.map((s) => `${s.id}:${s.name}`)).toEqual([
      'contemplation:沉思', 'deep_space:深邃的太空', 'waves:海浪',
    ]);
    expect(C.SLEEP_SOUND_LENGTH_CHOICES).toEqual([10, 20, 30, 40, 50, 60]);
    expect(C.sleepSoundLengthLabel(10)).toBe('10 分钟');
    expect(C.sleepSoundLengthLabel(50)).toBe('50 分钟');
    expect(C.sleepSoundLengthLabel(60)).toBe('1 小时');
  });
  it('BEDTIME_STRINGS / ALARM_STRINGS / TIMER_STRINGS / CITY_STRINGS zh 逐字', () => {
    expect(C.BEDTIME_STRINGS.introTitle).toBe('设置规律的就寝时间，改善睡眠质量');
    expect(C.BEDTIME_STRINGS.introDesc).toBe('选择规律的就寝时间、放下设备并聆听舒缓的音效');
    expect(C.BEDTIME_STRINGS.introButton).toBe('开始使用');
    expect(C.BEDTIME_STRINGS.wakeLabel).toBe('起床时间');
    expect(C.BEDTIME_STRINGS.cardActivity).toBe('近期就寝时间的活动');
    expect(C.BEDTIME_STRINGS.soundPlaying).toBe('正在播放助眠音效');
    expect(C.ALARM_STRINGS).toMatchObject({ ringtone: '音效', vibrate: '振动', labelTitle: '闹钟名称', delete: '删除', save: '保存', edit: '修改', cardSilent: '静音', cardVibrate: '仅振动' });
    expect(C.TIMER_STRINGS).toMatchObject({ labelTitle: '计时器名称', stop: '停止' });
    expect(C.CITY_STRINGS).toMatchObject({ addCity: '添加城市', searchEmpty: '搜索城市', citiesTitle: '城市', moveUp: '上移', moveDown: '下移', remove: '移除城市' });
  });
});

// ================================================================ ③ zh 语料行锚（tsv 逐字在库）
describe('zh-strings.tsv 语料行锚（v11.61 新落地文案逐字在库）', () => {
  const rows = (key) => TSV().split('\n').filter((l) => l.split('\t').includes(key));
  it('闹钟编辑层', () => {
    for (const k of ['ringtone_label', 'alarm_vibrate', 'alarm_label_setting_title', 'delete_button_text', 'save_button_text', 'alarm_card_silent', 'alarm_card_vibrate']) {
      expect(rows(k).length, k).toBeGreaterThan(0);
    }
    expect(rows('ringtone_label')[0].endsWith('音效')).toBe(true);
    expect(rows('alarm_vibrate')[0].endsWith('振动')).toBe(true);
  });
  it('计时器补行 + 城市管理', () => {
    expect(rows('timer_label_setting_title')[0].endsWith('计时器名称')).toBe(true);
    expect(rows('timer_stop')[0].endsWith('停止')).toBe(true);
    expect(rows('city_search_empty')[0].endsWith('搜索城市')).toBe(true);
    expect(rows('popup_window_move_up_city')[0].endsWith('上移')).toBe(true);
    expect(rows('popup_window_move_down_city')[0].endsWith('下移')).toBe(true);
    expect(rows('popup_window_remove_city')[0].endsWith('移除城市')).toBe(true);
    expect(rows('button_cities')[0].endsWith('添加城市')).toBe(true);
    expect(rows('cities_activity_title')[0].endsWith('城市')).toBe(true);
  });
  it('Bedtime 群', () => {
    for (const k of ['bedtime_onboarding_intro_title', 'bedtime_onboarding_intro_description', 'bedtime_onboarding_intro_button', 'bedtime_card_title_schedule', 'bedtime_card_title_sleep_sounds', 'bedtime_card_title_activity_sleep', 'bedtime_wake', 'bedtime_reminder_label', 'sleep_sound_title_contemplation', 'sleep_sound_title_deep_space', 'sleep_sound_title_waves', 'sleep_sound_playing', 'sleep_sound_paused', 'wakeup_alarm_time_and_sleep_duration']) {
      expect(rows(k).length, k).toBeGreaterThan(0);
    }
    expect(rows('wakeup_alarm_time_and_sleep_duration')[0]).toContain('您设定了在');
  });
});

// ================================================================ ④ app.mjs 接线锚
describe('app.mjs 接线锚（v11.61 全功能）', () => {
  it('闹钟编辑 sheet：大钟头+修改钮 / 音效行 / 振动开关 / 布局内底部 删除+保存（9.3 无取消钮）', () => {
    expect(APP()).toContain('id="sheetBigClock"');
    expect(APP()).toContain('id="sheetTimeEdit"');
    expect(APP()).toContain('C.ALARM_STRINGS.ringtone');
    expect(APP()).toContain('id="sheetVibrate"');
    expect(APP()).toContain('class="g93-sheet-danger" data-alarm-del');
    expect(APP()).toContain('class="g93-sheet-ok" data-alarm-save');
    expect(APP()).toContain('saveAlarmDraft(draft); closeSheet();');
    expect(APP()).toContain('deleteAlarmDraft(draft)');
  });
  it('per-alarm 铃声选择器：默认位（跟随全局）+ 静音位 + 池；确定回写 draft', () => {
    expect(APP()).toContain('openAlarmRingtoneSheet(draft, rerender)');
    expect(APP()).toContain("const rows = [{ id: '' }].concat([{ id: C.RINGTONE_SILENT }])");
    expect(APP()).toContain('draft.ringtone = pick.value;');
  });
  it('闹钟卡底行 alarmCardNote + is-off 头行降透明（scrim 停用罩层语义）', () => {
    expect(APP()).toContain('const note = C.alarmCardNote(a, state.settings);');
    expect(APP()).toContain('g93-alarm-note');
    expect(APP()).toContain("g93-alarm-card${a.enabled ? '' : ' is-off'}");
  });
  it('响铃层 per-alarm 消费 + 振动链（vibrate → 循环脉冲，pattern 自创标注）', () => {
    expect(APP()).toContain('if (alarm.vibrate) startAlarmVibrate();');
    expect(APP()).toContain('function startAlarmVibrate() {');
    expect(APP()).toContain('navigator.vibrate(400)');
    expect(APP()).toContain('function stopAlarmVibrate() {');
    expect(APP()).toContain('stopAlarmVibrate(); // v11.61 per-alarm 振动链随停');
  });
  it('计时器：名称行（timer_label_view）+ 到期停止（timer_stop → timerReset 语义）', () => {
    expect(APP()).toContain("$('timerNameRow').hidden = false;");
    expect(APP()).toContain("$('timerName').placeholder = C.TIMER_STRINGS.labelTitle;");
    expect(APP()).toContain("label: ($('timerName').value || '').trim().slice(0, 32)");
    expect(APP()).toContain("data-timer-stop=\"${esc(t.id)}\"");
    expect(APP()).toContain('esc(C.TIMER_STRINGS.stop)');
    expect(APP()).toContain("e.target.closest('[data-timer-stop]')");
    expect(APP()).toContain('t = C.timerReset(t);');
  });
  it('城市：存储序显示（手动排序优先）+ popup 上移/下移/移除 + 搜索 sheet（city_search_empty）', () => {
    expect(APP()).toContain('const list = state.cities; // 存储序（手动排序优先，见上）');
    expect(APP()).toContain('data-city-more');
    expect(APP()).toContain("e.target.closest('[data-city-up]')");
    expect(APP()).toContain('[state.cities[i], state.cities[j]] = [state.cities[j], state.cities[i]];');
    expect(APP()).toContain("input type=\"search\" id=\"citySearch\"");
    expect(APP()).toContain('data-city-pick');
    // 添加插入位 = City.java 偏移序（sortCities 真源降级为插入位）
    expect(APP()).toContain('C.cityOffsetMinutes(p.tzId, NOW())');
  });
  it('Bedtime：onboarding 翻面 + 摘要行（wakeup_alarm_time_and_sleep_duration）+ 周选择器 + 提醒行 + 音效卡', () => {
    expect(APP()).toContain('state.bed.onboarded = true;');
    expect(APP()).toContain('您设定了在');
    expect(APP()).toContain('C.BEDTIME_STRINGS.disabledExplanation');
    expect(APP()).toContain('id="bedDaysEdit"');
    expect(APP()).toContain('C.BEDTIME_REMINDER_CHOICES.map((v) => `');
    expect(APP()).toContain("openSheet(C.BEDTIME_STRINGS.reminderLabel, body, () => {");
    expect(APP()).toContain('data-bed-save'); // 主表单布局内确定钮（sheetOk 被子弹层覆盖问题）
    expect(APP()).toContain('startSleepSound(b.soundId, b.soundMin)');
    expect(APP()).toContain('stopSleepSound();');
    expect(APP()).toContain('C.SLEEP_SOUND_CHOICES.map((s) => ({ value: s.id, label: s.name }))');
    expect(APP()).toContain('C.sleepSoundLengthLabel(v)');
  });
  it('Bedtime 归一：makeBed 缺省合并 + 旧存档闹钟逐个 makeAlarm 补 per-alarm 键', () => {
    expect(APP()).toContain('state.bed = C.makeBed(state.bed || {});');
    expect(APP()).toContain('state.alarms = state.alarms.map((a) => C.makeAlarm({ ...a }));');
  });
  it('sheet 动效挂接（motion-spec §六：bottom sheet 150ms translateY 20%→0 + standard_decel）', () => {
    expect(APP()).toContain("$('sheetPanel').classList.add('g93-sheet-up');");
    expect(APP()).toContain("$('sheetMask').classList.add('g93-scrim-in');");
    expect(HTML()).toContain('var(--md-easing-standard-decelerate, cubic-bezier(0, 0, 0, 1))');
    expect(HTML()).toContain('g93-scrim-in 150ms linear');
  });
  it('openSheet 通用层：自定义按钮行 sheetCustomActions + M3 开关统一初始化', () => {
    expect(APP()).toContain("const actRow = $('sheetCustomActions');");
    expect(APP()).toContain("$('sheetBody').querySelectorAll('.md3-switch').forEach(initM3Switch);");
  });
});

// ================================================================ ⑤ index.html 结构锚
describe('index.html 结构锚（v11.61 全功能）', () => {
  it('Bedtime 引导态 + 主卡群 + 助眠音效卡 DOM（zh 逐字在场）', () => {
    expect(HTML()).toContain('id="bedOnboarding"');
    expect(HTML()).toContain('id="bedMainCards"');
    expect(HTML()).toContain('id="bedIntroStart"');
    expect(HTML()).toContain('设置规律的就寝时间，改善睡眠质量');
    expect(HTML()).toContain('选择规律的就寝时间、放下设备并聆听舒缓的音效');
    expect(HTML()).toContain('开始使用');
    expect(HTML()).toContain('id="bedSummary"');
    expect(HTML()).toContain('id="bedDays"');
    expect(HTML()).toContain('id="bedSoundRow"');
    expect(HTML()).toContain('id="bedSoundLenRow"');
    expect(HTML()).toContain('id="bedSoundPlay"');
    expect(HTML()).toContain('id="bedSoundName"');
    expect(HTML()).toContain('id="bedSoundLen"');
    expect(HTML()).toContain('助眠音效');
    expect(HTML()).toContain('起床时间'); // bedtime_wake zh 逐字
  });
  it('计时器名称行 + sheet 自定义按钮行 DOM', () => {
    expect(HTML()).toContain('id="timerNameRow"');
    expect(HTML()).toContain('id="timerName"');
    expect(HTML()).toContain('id="sheetCustomActions"');
  });
  it('CSS：大钟头/设置组/保存钮/城市 popup/城市行/圈速卡/引导态 全在库', () => {
    for (const cls of ['.g93-sheet-bigclock', '.g93-sheet-setting-group', '.g93-sheet-ok', '.g93-city-popup', '.g93-city-item', '.g93-bed-intro', '.g93-bed-sound-play', '.g93-alarm-note']) {
      expect(HTML()).toContain(cls);
    }
    // 圈速卡方卡化（gastown_stopwatch_lap_view：corner 20）
    expect(HTML()).toMatch(/\.g93-lap-row\s*\{[^}]*border-radius: 20px/);
  });
  it('City.java 比较器真源保留（core 导出 + 添加插入位消费；手动排序随时覆盖）', () => {
    expect(APP()).toContain('C.cityOffsetMinutes(p.tzId, NOW())'); // 插入位 = 偏移序
    expect(typeof C.sortCities).toBe('function');
    expect(C.sortCities([{ name: '乙', tzId: 'Asia/Tokyo' }, { name: '甲', tzId: 'Asia/Tokyo' }], Date.UTC(2026, 0, 2)).map((c) => c.name)).toEqual(['甲', '乙']);
  });
});
