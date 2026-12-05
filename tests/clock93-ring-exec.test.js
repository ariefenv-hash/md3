// ==================== clock93-ring-exec.test.js — v11.61 响铃执行层（AOSP 逐值移植） ====================
// 验收三层（沿 clock93-ui-core.test.js 惯例）：
//   ① 纯函数逻辑核 —— computeCrescendoVolume 与 AsyncRingtonePlayer.java L194-206 逐点相等；
//      isAlarmDueAt 当秒单次触发；snoozeUntilMs += snooze 分钟；常量逐值（SettingsDAO L275/L284/L343）
//   ② 9.3 结构锚 —— 响铃层文案 zh-strings.tsv 逐字（延后/停止）+ AlarmActivity 深底 + 层级
//   ③ 接线锚 —— app.mjs 触发判定进 sec 门 / 计时器到期音 / 贪睡再响 / 自动静默 / 资产真源消费
// 证据源：docs/reference/deskclock/AsyncRingtonePlayer.java、SettingsDAO.java、
//         AlarmStateManager.java、AlarmKlaxon.java + gastown93/zh-strings.tsv
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as C from '../aosp-desktop/apps/clock-app/clock93-core.mjs';

const ROOT = process.cwd();
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const HTML = () => read('aosp-desktop/apps/clock-app/index.html');
const APP = () => read('aosp-desktop/apps/clock-app/app.mjs');
const CORE = () => read('aosp-desktop/apps/clock-app/clock93-core.mjs');
const RING_MOD = () => read('aosp-desktop/js/aosp/alarm-ringtone.js');

// ================================================================ ① 纯函数逻辑核
describe('响铃执行核 · computeCrescendoVolume（AsyncRingtonePlayer.java L194-206）', () => {
  it('与 AOSP 原式逐点相等：起点 0.01 / 中点 0.1 / 终点 1', () => {
    // gain dB = (fractionComplete*40) - 40；volume = 10^(gain/20)
    expect(C.computeCrescendoVolume(0, 60000)).toBeCloseTo(Math.pow(10, -40 / 20), 12);
    expect(C.computeCrescendoVolume(30000, 60000)).toBeCloseTo(Math.pow(10, -20 / 20), 12);
    expect(C.computeCrescendoVolume(60000, 60000)).toBeCloseTo(1, 12);
  });
  it('渐强关闭（duration<=0）→ 恒 1 不缩放（SettingsDAO KEY_*_CRESCENDO 缺省 "0"）', () => {
    expect(C.computeCrescendoVolume(0, 0)).toBe(1);
    expect(C.computeCrescendoVolume(12345, -1)).toBe(1);
  });
  it('出处锚：L194-206 逐式注释在库', () => {
    expect(CORE()).toContain('AsyncRingtonePlayer.java L194-206');
    expect(CORE()).toContain('fractionComplete * 40) - 40');
    expect(CORE()).toContain('Math.pow(10, gain / 20)');
  });
});

describe('响铃执行核 · 常量（SettingsDAO.java 逐值）', () => {
  it('自动静默缺省 10 分（L343 getString(KEY_AUTO_SILENCE, "10")）', () => {
    expect(C.AUTO_SILENCE_DEFAULT_MIN).toBe(10);
    expect(CORE()).toContain('SettingsDAO.java L343');
  });
  it('闹钟/计时器渐强缺省 0=关（L275/L284 getString(KEY_*_CRESCENDO, "0")）', () => {
    expect(C.ALARM_CRESCENDO_DEFAULT_SEC).toBe(0);
    expect(C.TIMER_CRESCENDO_DEFAULT_SEC).toBe(0);
    expect(CORE()).toContain('SettingsDAO.java L275');
    expect(CORE()).toContain('SettingsDAO.java L284');
  });
  it('渐强可选项 0 关 + 5..60 秒步进 5（crescendo_values 逐值）', () => {
    expect(C.CRESCENDO_CHOICES).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
  });
});

describe('响铃执行核 · isAlarmDueAt 当秒单次触发', () => {
  const mk = (over) => C.makeAlarm({ id: 't', h: 7, m: 30, days: 0x1f, ...over });
  it('到期秒内 true，秒前/次秒不重复触发（tick 门时刻语义）', () => {
    const a = mk({});
    // tick 调用时刻 = 整秒翻转后 ~0-16ms：闹钟目标 07:30:00.000，
    // tick@07:30:01.005 → 命中窗（now-atBack ≈ 1005ms ≤ 1100）→ true
    const S = new Date(2025, 5, 5, 7, 30, 0, 0).getTime();
    expect(C.isAlarmDueAt(a, S + 1005)).toBe(true);
    expect(C.isAlarmDueAt(a, S + 2005)).toBe(false); // 下一 tick：目标已出窗（单次触发）
    expect(C.isAlarmDueAt(a, S - 95)).toBe(false);   // 未到（now-atBack < 0）
    expect(C.isAlarmDueAt(a, S + 1015)).toBe(true);  // 正常 tick 抖动带宽内
  });
  it('禁用闹钟不触发（enabled=false → false）', () => {
    const a = mk({ enabled: false });
    const at = new Date(2025, 5, 5, 7, 30, 1, 5).getTime();
    expect(C.isAlarmDueAt(a, at)).toBe(false);
  });
  it('星期掩码过滤：周三闹钟周六不响（Weekdays.java 位掩码）', () => {
    const a = mk({ days: 0x04 }); // 仅周三
    const wed = new Date(2025, 5, 4, 7, 30, 1, 5).getTime();  // 2025-06-04 周三 tick 时刻
    const sat = new Date(2025, 5, 7, 7, 30, 1, 5).getTime();  // 2025-06-07 周六 tick 时刻
    expect(C.isAlarmDueAt(a, wed)).toBe(true);
    expect(C.isAlarmDueAt(a, sat)).toBe(false);
  });
  it('贪睡再响时刻 = now + snooze 分钟（AlarmStateManager.setSnoozeState L438-444）', () => {
    expect(C.snoozeUntilMs(1000000, 10)).toBe(1000000 + 10 * 60000);
    expect(C.snoozeUntilMs(0, 5)).toBe(300000);
    expect(CORE()).toContain('AlarmStateManager.setSnoozeState L438-444');
  });
});

// ================================================================ ② 9.3 结构锚
describe('响铃层结构（AlarmActivity 全屏告警 + zh-strings.tsv 逐字）', () => {
  it('文案逐字：延后 / 停止（alarm_alert_snooze_text / alarm_alert_dismiss_text）', () => {
    expect(C.RING_STRINGS.snooze).toBe('延后');
    expect(C.RING_STRINGS.dismiss).toBe('停止');
    expect(C.RING_STRINGS.snoozed).toBe('已延后');
    const zh = read('docs/reference/deskclock/gastown93/zh-strings.tsv');
    expect(zh).toContain('alarm_alert_snooze_text\t延后');
    expect(zh).toContain('alarm_alert_dismiss_text\t停止');
    expect(HTML()).toContain('<button type="button" id="g93RingSnooze">延后</button>');
    expect(HTML()).toContain('<button type="button" id="g93RingDismiss">停止</button>');
  });
  it('结构锚：alertdialog 语义 + 大时间复用 g93-time + 深底 #18181B + z-index 60 压 sheet(40)', () => {
    const html = HTML();
    expect(html).toContain('<section id="g93RingLayer" hidden aria-label="闹钟响铃" role="alertdialog" aria-modal="true">');
    expect(html).toContain('<div id="g93RingTime" class="g93-time">00:00</div>');
    expect(html).toContain('background: #18181B');
    expect(html).toContain('z-index: 60');
    expect(html).toContain('#g93RingLayer[hidden] { display: none; }');
  });
});

// ================================================================ ③ 接线锚（app.mjs 运行时）
describe('响铃执行层接线（app.mjs）', () => {
  it('触发判定进主循环 sec 门（每秒一次，含贪睡再响）', () => {
    expect(APP()).toContain('checkAlarmFiring(now); // v11.61 响铃执行层：当秒触发判定（含贪睡再响）');
    expect(APP()).toContain('const idx = snoozedAlarms.findIndex((s) => now >= s.atMs);');
    expect(APP()).toContain('if (ring.alarmId) return;'); // 响铃中不叠铃
  });
  it('自动静默 armed：autoSilenceMin 分钟超时 → stopRinging(true)；-1 永不不武装（KEY_AUTO_SILENCE 消费面）', () => {
    expect(APP()).toContain('ring.silenceTimer = setTimeout(() => stopRinging(true), state.settings.autoSilenceMin * 60000);');
    expect(APP()).toContain('if (state.settings.autoSilenceMin > 0) {');
    expect(APP()).toContain('AlarmStateManager L622-635 超时 → MISSED 态语义');
  });
  it('关闭语义：单次闹钟（days===0）停用（AlarmStateManager DISMISS L96-97 删除实例）', () => {
    expect(APP()).toContain('if (a && a.days === 0) { a.enabled = false; save(); renderAlarms(); }');
    expect(APP()).toContain('AlarmStateManager DISMISS/超时语义停用');
  });
  it('贪睡执行：快照入册（AlarmInstance 实例语义）+ 响铃层收起', () => {
    expect(APP()).toContain('C.snoozeUntilMs(NOW(), snap.snoozeMinutes || C.GASTOWN93_SPEC.defaultSnoozeMinutes)');
    expect(APP()).toContain("snoozeCount: ring.snoozeCount + 1");
    expect(APP()).toContain('alarm: snap,');
    expect(APP()).toContain('if (live && !live.enabled) return;'); // 贪睡后闹钟被禁用 → 本次再响取消
  });
  it('音频真源消费：aosp/alarm-ringtone.js（auto=OGG 优先失败回落合成 / asset / synth）', () => {
    expect(APP()).toContain("import { ALARM_RINGTONES, ALARM_ASSET_POOL, alarmRingtoneUrl, readAudioResourceMode } from '../../js/aosp/alarm-ringtone.js';");
    expect(APP()).toContain("readAudioResourceMode(window.localStorage)");
    expect(APP()).toContain('const sel = C.resolveAlarmRingtone(alarm, state.settings);'); // v11.61 per-alarm 优先回落全局（DefaultRingtonePreference 链）
    expect(APP()).toContain('const url = alarmRingtoneUrl(sel) || alarmRingtoneUrl(ALARM_RINGTONES[0].id);'); // 缺省位=池首位
    expect(APP()).toContain('startSynthRing(crescendoSec); return;'); // synth 强制路径
    expect(RING_MOD()).toContain('export const ALARM_RINGTONES');
  });
  it('渐强包络双路径：synth=WebAudio scheduled / asset=250ms 步进 volume', () => {
    expect(APP()).toContain('scheduleCrescendoGain(master.gain, ctx.currentTime, crescendoSec)');
    expect(APP()).toContain('C.computeCrescendoVolume(elapsed, ring.cresDurMs)');
    expect(APP()).toContain('for (let ts = 0; ts <= durMs; ts += 250)');
  });
  it('计时器到期音：EXPIRED 翻转帧触发 + timer_expire.ogg 真源 + 1200ms 同批守卫', () => {
    expect(APP()).toContain('if (flipped) { renderTimerCards(); playTimerExpireTone(); }');
    expect(APP()).toContain("alarmRingtoneUrl('timer_expire')");
    expect(APP()).toContain('if (now - timerToneGuard < 1200) return;');
    expect(C.TIMER_CRESCENDO_DEFAULT_SEC).toBe(0);
  });
  it('观测面：ringing/snoozed 只读 + forceRing 测试钩', () => {
    expect(APP()).toContain("ringing: () => (ring.alarmId ? { alarmId: ring.alarmId, snoozeCount: ring.snoozeCount } : null)");
    expect(APP()).toContain('snoozed: () => snoozedAlarms.map((x) => ({ ...x }))');
    expect(APP()).toContain('forceRing: (id, h = 0, m = 0)');
  });
});
