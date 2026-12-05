// ==================== e2e-clock93-v1158.mjs — v11.58 全功能落地 真实浏览器核验 ====================
// 流程（单实例串行，Playwright 390×844）：
//   ① 闹钟编辑 sheet 9.3 化：大钟头+修改钮 / 音效行（值=默认闹钟提示音（X））/ 振动开关 / 底部 删除+保存
//   ② per-alarm 铃声：选 静音 + 开振动 → 保存 → 卡片底行 仅振动；关振动 → 静音
//   ③ per-alarm 响铃消费：forceRing 静音闹钟 → 响铃层在场 → 停止收面（AlarmActivity 语义返回不消音）
//   ④ 计时器名称：输入→启动→卡显名称；1s 到期 → 停止钮（timer_stop）→ RESET 复原
//   ⑤ Bedtime：首访 onboarding（引导卡 zh 逐字）→ 开始使用 → 翻面；摘要行 wakeup_alarm_time_and_sleep_duration
//       → 编辑弹层（周选择器 7 枚 / 提醒通知行 / 起床行）→ 确定 → 存档
//   ⑥ 助眠音效卡：声场选择 → 播放钮启用 → 时长行
//   ⑦ 城市搜索 sheet：placeholder 搜索城市 + 过滤 + 添加；popup 上移/移除 → 存储序变化
//   ⑧ sheet 动效类挂接（g93-sheet-up/scrim-in）+ 返回门闸 canBack 不回归 + 零 pageerror
// 用法：node scripts/e2e-clock93-v1158.mjs [--port 8148]
// 退出码：0 = 全绿；1 = 任何断言失败
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? Number(args[i + 1]) : d; };
const PORT = argOf('--port', 8148);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '/home/z/my-project/e2e-clock93-v1158';
mkdirSync(OUT, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  let fp = path.join(ROOT, url);
  if (!fp.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  if (!existsSync(fp) || fp.endsWith('/')) fp = path.join(fp, 'index.html');
  if (!existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' });
  res.end(readFileSync(fp));
});
await new Promise((r) => server.listen(PORT, r));

const BASE = `http://localhost:${PORT}/aosp-desktop/index.html?nolock=1`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);
let failures = 0;
const check = (name, cond, detail = '') => {
  log(`${cond ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
  if (!cond) failures++;
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
let errors = 0;
page.on('pageerror', (e) => { errors++; log('[pageerror]', e.message.slice(0, 200)); });
await page.goto(BASE, { waitUntil: 'load' }).catch(() => {});
await page.waitForTimeout(1800);

// 打开时钟 9.3
await page.evaluate(() => {
  const icon = document.querySelector('.app-icon[data-id="clock93"]');
  if (icon) icon.dispatchEvent(new PointerEvent('click', { bubbles: true }));
});
await sleep(1800);
const iframeSel = '.app-window iframe[src*="clock-app"]';
const w93ok = await page.evaluate((sel) => {
  const fr = document.querySelector(sel);
  return fr ? !!fr.contentWindow.__clock93 : false;
}, iframeSel);
check('时钟 9.3 iframe + 观测面在场', w93ok);

const run = (fn, arg) => page.evaluate(({ src, arg }) => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const w = fr.contentWindow;
  const d = w.document;
  return (new Function(`return (${src})`)())(w, d, arg);
}, { src: fn.toString(), arg });

// ① 闹钟编辑 sheet 9.3 化
const alarmSheet = await run((w, d) => {
  d.getElementById('g93Nav').querySelector('[data-tab="Alarm"]').click();
  const firstId = d.querySelector('#alarmList [data-alarm]')?.dataset.alarm;
  w.__clock93.openAlarmSheet(firstId ? w.__clock93.state.alarms.find((x) => x.id === firstId) : null);
  const big = d.getElementById('sheetBigClock');
  const edit = d.getElementById('sheetTimeEdit');
  const ringRow = d.getElementById('sheetRingtoneRow');
  const vib = d.getElementById('sheetVibrate');
  const ringName = d.getElementById('sheetRingtoneName');
  const customBtns = Array.from(d.querySelectorAll('#sheetBody [data-alarm-save], #sheetBody [data-alarm-del]')).map((b) => b.textContent);
  const cancelHidden = d.getElementById('sheetActions').hidden;
  const anim = d.getElementById('sheetPanel').classList.contains('g93-sheet-up');
  const scrimAnim = d.getElementById('sheetMask').classList.contains('g93-scrim-in');
  const canBack = w.__clock93.backState().canBack;
  return { big: big?.textContent, editLabel: edit?.textContent, hasRingRow: !!ringRow, ringName: ringName?.textContent, hasVib: !!vib, customBtns, cancelHidden, anim, scrimAnim, canBack };
});
check('① 大钟头在场（TextTime 36sp 语义）', /^\d{2}:\d{2}$/.test(alarmSheet.big || ''), JSON.stringify(alarmSheet.big));
check('① 修改钮（clock_edit_button alarm_edit 逐字）', alarmSheet.editLabel === '修改', alarmSheet.editLabel);
check('① 音效行（ringtone_label 逐字=音效）+ 值=默认闹钟提示音（X）', alarmSheet.hasRingRow && /^默认闹钟提示音（.+）$/.test(alarmSheet.ringName || ''), alarmSheet.ringName);
check('① 振动开关行（alarm_vibrate 逐字）', alarmSheet.hasVib);
check('① 底部 删除+保存（alarm_detail_dialog_fragment）+ 取消钮隐藏', JSON.stringify(alarmSheet.customBtns) === JSON.stringify(['删除', '保存']) && alarmSheet.cancelHidden, JSON.stringify(alarmSheet.customBtns));
check('① sheet 动效类挂接（g93-sheet-up + scrim-in）', alarmSheet.anim && alarmSheet.scrimAnim);
check('① 返回门闸 canBack=true（sheet 在场）', alarmSheet.canBack);

// ② per-alarm 铃声选静音 + 开振动 → 保存 → 卡片底行
const perAlarm = await run((w, d) => {
  // 当前 sheet 已开（第一张卡编辑态）：点音效行 → 选择器
  d.getElementById('sheetRingtoneRow').click();
  const ids = Array.from(d.querySelectorAll('#sheetBody [data-ring-id]')).map((b) => b.dataset.ringId);
  const silentRow = d.querySelector('#sheetBody [data-ring-id="silent"]');
  silentRow.click();
  // 确定（子弹层 取消/确定 actions 在 sheetActions）
  d.getElementById('sheetOk').click();
  // 主表单重渲后：音效行值 = 静音；开振动
  const ringName = d.getElementById('sheetRingtoneName');
  const vib = d.getElementById('sheetVibrate');
  vib.checked = true;
  vib.dispatchEvent(new w.Event('change', { bubbles: true }));
  // 保存（布局内按钮行，子弹层回写重渲后随 body 恢复）
  const saveBtn = d.querySelector('#sheetBody [data-alarm-save]');
  const btnBack = !!saveBtn;
  saveBtn.click();
  const card = d.querySelector('#alarmList [data-alarm]');
  const note = card?.querySelector('.g93-alarm-note')?.textContent || '';
  const saved = w.__clock93.state.alarms.find((a) => a.id === card.dataset.alarm);
  return { ids, ringName: ringName?.textContent || '', note, btnBack, saved: { ringtone: saved?.ringtone, vibrate: saved?.vibrate } };
});
check('② 铃声选择器池 = 默认位+静音位+6 枚（8 行）', JSON.stringify(perAlarm.ids) === JSON.stringify(['', 'silent', 'oxygen', 'argon', 'krypton', 'neon', 'xenon', 'radon']) || perAlarm.ids.length === 8, JSON.stringify(perAlarm.ids));
check('② 子弹层回写重渲后按钮行随 body 恢复（丢失即 bug）', perAlarm.btnBack, String(perAlarm.btnBack));
check('② 主表单音效行回写 = 静音', perAlarm.ringName === '静音', perAlarm.ringName);
check('② 卡片底行 仅振动（静音+振动 alarm_card_vibrate 逐字）', perAlarm.note === '仅振动', perAlarm.note);
check('② 存档 ringtone=silent vibrate=true', perAlarm.saved.ringtone === 'silent' && perAlarm.saved.vibrate === true, JSON.stringify(perAlarm.saved));

// ②b 关振动 → 底行 静音
const perAlarm2 = await run((w, d) => {
  const card = d.querySelector('#alarmList [data-alarm]');
  card.querySelector('[data-edit]').click();
  const vib = d.getElementById('sheetVibrate');
  vib.checked = false;
  vib.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.querySelector('#sheetBody [data-alarm-save]').click();
  const note = d.querySelector('#alarmList [data-alarm] .g93-alarm-note')?.textContent || '';
  const saved = w.__clock93.state.alarms.find((a) => a.id === d.querySelector('#alarmList [data-alarm]').dataset.alarm);
  return { note, vibrate: saved?.vibrate };
});
check('②b 关振动 → 底行 静音（alarm_card_silent 逐字）', perAlarm2.note === '静音' && perAlarm2.vibrate === false, JSON.stringify(perAlarm2));

// ③ per-alarm 响铃消费：静音闹钟 forceRing → 层在场 → 停止
const ringRes = await run((w, d) => {
  const id = d.querySelector('#alarmList [data-alarm]').dataset.alarm;
  w.__clock93.forceRing(id);
  const shown = !d.getElementById('g93RingLayer').hidden;
  const inRing = !!w.__clock93.ringing();
  // AlarmActivity 语义：返回门闸不消费响铃层
  const backTarget = w.__clock93.backState().target;
  d.getElementById('g93RingDismiss').click();
  const closed = d.getElementById('g93RingLayer').hidden;
  return { shown, inRing, backTarget, closed };
});
check('③ 静音闹钟响铃层在场（无声面语义）+ 响铃态在册', ringRes.shown && ringRes.inRing, JSON.stringify(ringRes));
check('③ 响铃层不在返回链（AlarmActivity 语义）', ringRes.backTarget === null, String(ringRes.backTarget));
check('③ 停止收面', ringRes.closed);

// ④ 计时器：名称 + 到期停止
const timerRes = await run((w, d) => {
  d.getElementById('g93Nav').querySelector('[data-tab="Timer"]').click();
  d.getElementById('g93Fab').click();
  const nameRow = d.getElementById('timerNameRow');
  const name = d.getElementById('timerName');
  name.value = '泡面';
  for (const k of ['0', '0', '0', '0', '0', '1']) { // 000001 = 1 秒
    d.querySelector(`#timerKeypad [data-key="${k}"]`).click();
  }
  const startEnabled = !d.getElementById('timerStart').disabled;
  d.getElementById('timerStart').click();
  const card = d.querySelector('#timerCards [data-timer]');
  const label = card?.querySelector('.g93-timer-label')?.textContent || '';
  const savedLabel = w.__clock93.state.timers[0]?.label;
  const nameCleared = name.value === '';
  return { nameRowShown: !nameRow.hidden, startEnabled, label, savedLabel, nameCleared, id: card?.dataset.timer };
});
check('④ 名称行在场（timer_label_setting_title 逐字）', timerRes.nameRowShown);
check('④ 启动 + 卡显名称「泡面」+ 存档 label', timerRes.startEnabled && timerRes.label === '泡面' && timerRes.savedLabel === '泡面', JSON.stringify(timerRes));
check('④ 名称不驻留（下一计时器缺省无名）', timerRes.nameCleared);

const timerStop = await run((w, d, id) => {
  // 等 1 秒到期
  return new Promise((res) => {
    setTimeout(() => {
      const card = d.querySelector(`#timerCards [data-timer="${id}"]`);
      const stopBtn = card?.querySelector('[data-timer-stop]');
      const stopLabel = stopBtn ? stopBtn.textContent.trim() : '';
      const cardHtml = card ? card.innerHTML.slice(0, 300) : 'NO CARD';
      const stateBefore = w.__clock93.state.timers.find((x) => x.id === id)?.state;
      stopBtn?.click();
      const t = w.__clock93.state.timers.find((x) => x.id === id);
      res({ stopLabel, stateBefore, state: t?.state, remaining: t?.remainingTime, cardHtml });
    }, 1600);
  });
}, timerRes.id);
check('④ 到期停止钮（timer_stop 逐字=停止）', timerStop.stateBefore === 3 && timerStop.stopLabel === '停止', JSON.stringify(timerStop));
check('④ 停止 → RESET 复原（Timer.java 语义）', timerStop.state === 4 && timerStop.remaining > 0, JSON.stringify(timerStop));

// ⑤ Bedtime：onboarding → 主卡群 → 编辑弹层
const bedRes = await run((w, d) => {
  d.getElementById('g93Nav').querySelector('[data-tab="Bedtime"]').click();
  const intro = d.getElementById('bedOnboarding');
  const introShown = !intro.hidden;
  const introTitle = intro.querySelector('.g93-bed-intro-title')?.textContent || '';
  const introBtn = d.getElementById('bedIntroStart')?.textContent || '';
  d.getElementById('bedIntroStart').click();
  const mainShown = !d.getElementById('bedMainCards').hidden;
  const onboarded = w.__clock93.bed().onboarded;
  const summary = d.getElementById('bedSummary')?.textContent || '';
  const days = d.getElementById('bedDays')?.textContent || '';
  return { introShown, introTitle, introBtn, mainShown, onboarded, summary, days };
});
check('⑤ 首访引导卡（bedtime_onboarding_intro_title 逐字）', bedRes.introShown && bedRes.introTitle === '设置规律的就寝时间，改善睡眠质量', bedRes.introTitle);
check('⑤ 开始使用（intro_button 逐字）→ 翻面主卡群', bedRes.introBtn === '开始使用' && bedRes.mainShown && bedRes.onboarded, JSON.stringify(bedRes));
check('⑤ 摘要行（wakeup_alarm_time_and_sleep_duration 语义）', /您设定了在\d{2}:\d{2} 起床，睡眠时长 \d+ 小时 \d+ 分钟。/.test(bedRes.summary), bedRes.summary);
check('⑤ 重复日行（缺省每天）', bedRes.days === '每天', bedRes.days);

const bedEdit = await run((w, d) => {
  d.getElementById('bedEdit').click();
  const wakeRow = d.getElementById('bedWakeEdit');
  const daysEdit = d.getElementById('bedDaysEdit');
  const dayCount = daysEdit.querySelectorAll('.g93-day').length;
  const reminderRow = d.getElementById('bedReminderRow');
  const reminderVal = d.getElementById('bedReminderVal')?.textContent || '';
  // 提醒通知 → 选 45 分钟 → 确定（子弹层回写主表单）
  d.getElementById('bedReminderRow').click();
  const title = d.getElementById('sheetTitle').textContent;
  const choices = Array.from(d.querySelectorAll('#sheetBody [data-choice-value]')).map((b) => b.textContent);
  d.querySelector('#sheetBody [data-choice-value="45"]')?.click();
  d.getElementById('sheetOk').click();
  const valAfter = d.getElementById('bedReminderVal')?.textContent || '';
  // 改起床 08:30 → 布局内确定（主表单自有按钮：sheetOk 已被子弹层覆盖）
  const wake = d.getElementById('bedWakeEdit');
  wake.value = '08:30';
  wake.dispatchEvent(new w.Event('input', { bubbles: true }));
  d.querySelector('#sheetBody [data-bed-save]').click();
  const saved = w.__clock93.bed();
  const summaryAfter = d.getElementById('bedSummary')?.textContent || '';
  return { wakeRow: !!wakeRow, dayCount, reminderVal, title, choices, valAfter, saved: { wakeH: saved.wakeH, wakeM: saved.wakeM, reminderMin: saved.reminderMin }, summaryAfter };
});
check('⑤ 编辑弹层：起床行 + 周选择器 7 枚 + 提醒行', bedEdit.wakeRow && bedEdit.dayCount === 7, JSON.stringify({ wakeRow: bedEdit.wakeRow, dayCount: bedEdit.dayCount }));
check('⑤ 提醒子弹层标题 + 条目（15/30/45/1 小时/关闭）', bedEdit.title === '提醒通知' && JSON.stringify(bedEdit.choices.map((x) => x.trim())) === JSON.stringify(['15 分钟', '30 分钟', '45 分钟', '1 小时', '关闭']), JSON.stringify({ t: bedEdit.title, c: bedEdit.choices.map((x) => x.trim()) }));
check('⑤ 提醒选 45 确定 → 主表单行值 + 存档（主弹层保持开）', bedEdit.valAfter === '45 分钟' && bedEdit.saved.reminderMin === 45, JSON.stringify(bedEdit));
check('⑤ 起床改 08:30 存档 + 摘要行跟随', bedEdit.saved.wakeH === 8 && bedEdit.saved.wakeM === 30 && bedEdit.summaryAfter.includes('08:30'), JSON.stringify(bedEdit.saved));

// ⑥ 助眠音效卡
const soundRes = await run((w, d) => {
  d.getElementById('bedSoundRow').click();
  const names = Array.from(d.querySelectorAll('#sheetBody [data-choice-value]')).map((b) => b.textContent);
  const waves = d.querySelector('#sheetBody [data-choice-value="waves"]');
  waves?.click();
  const soundName = d.getElementById('bedSoundName')?.textContent || '';
  const playDisabled = d.getElementById('bedSoundPlay').disabled;
  d.getElementById('bedSoundLenRow').click();
  const lens = Array.from(d.querySelectorAll('#sheetBody [data-choice-value]')).map((b) => b.textContent);
  const c30 = d.querySelector('#sheetBody [data-choice-value="30"]');
  c30?.click();
  const lenText = d.getElementById('bedSoundLen')?.textContent || '';
  const saved = w.__clock93.bed();
  return { names, soundName, playDisabled, lens, lenText, saved: { soundId: saved.soundId, soundMin: saved.soundMin } };
});
check('⑥ 三声场（sleep_sound_title_* zh 逐字）', JSON.stringify(soundRes.names.map((x) => x.trim())) === JSON.stringify(['沉思', '深邃的太空', '海浪']), JSON.stringify(soundRes.names.map((x) => x.trim())));
check('⑥ 选海浪 → 行值/播放钮启用 + 存档', soundRes.soundName === '海浪' && !soundRes.playDisabled && soundRes.saved.soundId === 'waves', JSON.stringify(soundRes));
check('⑥ 时长条目（sleep_sound_length_entries 10/20/30/40/50 分钟/1 小时）', JSON.stringify(soundRes.lens.map((x) => x.trim())) === JSON.stringify(['10 分钟', '20 分钟', '30 分钟', '40 分钟', '50 分钟', '1 小时']), JSON.stringify(soundRes.lens.map((x) => x.trim())));
check('⑥ 时长选 30 → 存档 + 行值', soundRes.lenText === '30 分钟' && soundRes.saved.soundMin === 30, JSON.stringify(soundRes));

// ⑦ 城市搜索 + popup 排序（莫斯科为种子外未添加城市；搜索词含单字验证过滤）
const cityRes = await run((w, d) => {
  d.getElementById('g93Nav').querySelector('[data-tab="World"]').click();
  d.getElementById('g93Fab').click();
  const search = d.getElementById('citySearch');
  const ph = search?.placeholder || '';
  search.value = '莫斯';
  search.dispatchEvent(new w.Event('input', { bubbles: true }));
  const rows1 = Array.from(d.querySelectorAll('#cityPickList [data-city-pick] .g93-city-item-name')).map((b) => b.textContent.trim());
  const moscow = d.querySelector('#cityPickList [data-city-pick="moscow"]');
  moscow?.click();
  const order1 = w.__clock93.cityOrder();
  // popup：移除莫斯科
  const card = d.querySelector('#cityList [data-city="moscow"]');
  card.querySelector('[data-city-more]').click();
  const popupShown = !card.querySelector('[data-city-popup]').hidden;
  const labels = Array.from(card.querySelectorAll('[data-city-popup] button')).map((b) => b.textContent.trim());
  card.querySelector('[data-city-del]').click();
  const order2 = w.__clock93.cityOrder();
  return { ph, rows1, order1, popupShown, labels, order2 };
});
check('⑦ 搜索框 placeholder = 搜索城市（city_search_empty 逐字）', cityRes.ph === '搜索城市', cityRes.ph);
check('⑦ 过滤「莫斯」→ 莫斯科行', JSON.stringify(cityRes.rows1) === JSON.stringify(['莫斯科']), JSON.stringify(cityRes.rows1));
check('⑦ 点行即添加（插入位=偏移序）', cityRes.order1.includes('莫斯科'), JSON.stringify(cityRes.order1));
check('⑦ popup 三项（上移/下移/移除城市 zh 逐字）', cityRes.popupShown && JSON.stringify(cityRes.labels) === JSON.stringify(['上移', '下移', '移除城市']), JSON.stringify(cityRes.labels));
check('⑦ 移除 → 存储序更新', !cityRes.order2.includes('莫斯科'), JSON.stringify(cityRes.order2));

// ⑦b 下移/上移双向排序（巴黎插入位在首（偏移序），先下移再上移验证双向）
const cityUp = await run((w, d) => {
  d.getElementById('g93Fab').click();
  const search = d.getElementById('citySearch');
  search.value = '巴黎';
  search.dispatchEvent(new w.Event('input', { bubbles: true }));
  const paris = d.querySelector('#cityPickList [data-city-pick="paris"]');
  if (!paris) return { err: 'paris row missing', order: w.__clock93.cityOrder() };
  paris.click();
  const before = w.__clock93.cityOrder();
  const card = d.querySelector('#cityList [data-city="paris"]');
  card.querySelector('[data-city-more]').click();
  card.querySelector('[data-city-down]').click();
  const afterDown = w.__clock93.cityOrder();
  const card2 = d.querySelector('#cityList [data-city="paris"]');
  card2.querySelector('[data-city-more]').click();
  card2.querySelector('[data-city-up]').click();
  const afterUp = w.__clock93.cityOrder();
  return { before, afterDown, afterUp };
});
check('⑦b 下移 → 后移一位；上移 → 复原（popup_window_move_down/up_city 双向）',
  cityUp.afterDown && cityUp.afterUp
  && cityUp.afterDown.indexOf('巴黎') === cityUp.before.indexOf('巴黎') + 1
  && cityUp.afterUp.indexOf('巴黎') === cityUp.before.indexOf('巴黎'),
  JSON.stringify(cityUp));

await page.screenshot({ path: `${OUT}/v1158-bedtime.png` }).catch(() => {});
check('零 pageerror', errors === 0, `errors=${errors}`);

await browser.close();
server.close();
log(failures === 0 ? 'ALL PASS' : `FAILURES=${failures}`);
process.exit(failures === 0 ? 0 : 1);
