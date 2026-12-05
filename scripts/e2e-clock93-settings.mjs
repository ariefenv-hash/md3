// ==================== e2e-clock93-settings.mjs — v11.56 设置页 真实浏览器核验 ====================
// 流程（单实例串行，Playwright 390×844）：
//   ① ⋮ 菜单「设置」→ SettingsActivity 语义全屏页在场（标题/三区段）
//   ② 行清单：默认闹钟提示音/闹钟音量/逐步增大音量/闹铃时长/延后时长/音量按钮/
//      一周的第一天/定时器提示音/定时器振动/显示含秒数的时间 逐行在场
//   ③ display_clock_seconds 开关 → 主钟含秒数 → 复原
//   ④ 铃声选择器：行池 7 枚（静音+6）→ 选 Osmium → 确定 → 行摘要/设置面/存档三面一致 → 重开核选中态 → 取消
//   ⑤ 延后时长 ListPreference：选 15 → 行值/设置面/存档一致
//   ⑥ 闹铃时长：选 永不（-1）→ 行值 一致
//   ⑦ week_start：选 星期六 → 闹钟表单日序 周六先行
//   ⑧ 闹钟音量滑杆：M3 竖柄根在场 + 预听钮 播放声音→停止声音测试→复原
//   ⑨ 计时器铃声选择器：池含 计时结束 缺省名 → 渐强行 一律不 缺省
//   ⑩ 返回钮收页 + Escape 收页 + 零 pageerror
// 用法：node scripts/e2e-clock93-settings.mjs [--port 8126]
// 退出码：0 = 全绿；1 = 任何断言失败
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? Number(args[i + 1]) : d; };
const PORT = argOf('--port', 8126);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '/home/z/my-project/e2e-clock93-settings';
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
const w93 = () => page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  return fr ? !!fr.contentWindow.__clock93 : false;
});
check('时钟 9.3 iframe + 观测面在场', await w93());

const frame = () => page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  return { w: true, d: fr.contentWindow.document };
}).then(() => null).catch(() => null);

// ① ⋮ 菜单「设置」→ 全屏设置页
const openRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  d.getElementById('g93MenuBtn').click();
  d.querySelector('#g93Menu [data-menu-item="settings"]').click();
  return {
    pageOpen: !d.getElementById('g93Settings').hidden,
    title: d.getElementById('g93SettingsTitle').textContent,
    cats: Array.from(d.querySelectorAll('#g93SettingsBody .g93-set-cat')).map((x) => x.textContent),
  };
});
check('① 菜单「设置」→ 全屏设置页（标题=设置）', openRes.pageOpen && openRes.title === '设置', JSON.stringify(openRes));
check('① 三区段序 = 时钟→闹钟→定时器（AOSP settings.xml）',
  JSON.stringify(openRes.cats) === JSON.stringify(['时钟', '闹钟', '定时器']), JSON.stringify(openRes.cats));

// ② 行清单逐字在场
const rows = await page.evaluate(() => {
  const d = document.querySelector('.app-window iframe[src*="clock-app"]').contentWindow.document;
  return Array.from(d.querySelectorAll('#g93SettingsBody .g93-set-title')).map((x) => x.textContent);
});
for (const t of ['显示含秒数的时间', '默认闹钟提示音', '闹钟音量', '逐步增大音量', '闹铃时长', '延后时长', '闹钟振铃期间，音量按钮的功能', '一周的第一天', '定时器提示音', '定时器振动']) {
  check(`② 行在场：${t}`, rows.includes(t), rows.join('/').slice(0, 120));
}

// ③ display_clock_seconds → 主钟含秒数
const secRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  const before = d.getElementById('mainClock').textContent;
  const sw = d.getElementById('setClockSeconds');
  sw.checked = true;
  sw.dispatchEvent(new w.Event('change', { bubbles: true }));
  const after = d.getElementById('mainClock').textContent;
  return { before, after, secOn: w.__clock93.settings().displaySeconds, fmt: /^\d{2}:\d{2}:\d{2}$/.test(after) };
});
check('③ 含秒数开关 → 主钟 HH:MM:SS', secRes.secOn && secRes.fmt, JSON.stringify(secRes));
await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  const sw = d.getElementById('setClockSeconds');
  sw.checked = false;
  sw.dispatchEvent(new w.Event('change', { bubbles: true }));
});

// ④ 默认铃声选择器：选 Osmium → 三面一致
const pickRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  d.querySelector('[data-set="alarm-ringtone"]').click();
  const title = d.getElementById('sheetTitle').textContent;
  const names = Array.from(d.querySelectorAll('#sheetBody .g93-choice-name')).map((x) => x.textContent);
  const target = Array.from(d.querySelectorAll('#sheetBody [data-ring-id]')).find((b) => b.dataset.ringId === 'osmium');
  target.click();
  d.getElementById('sheetOk').click();
  const rowVal = d.querySelector('[data-set="alarm-ringtone"] .g93-set-value').textContent;
  return {
    title, names,
    set: w.__clock93.settings().alarmRingtone,
    rowVal,
    stored: (w.localStorage.getItem('aosp-desktop:clock93-v1') || '').includes('"alarmRingtone":"osmium"'),
  };
});
check('④ 选择器弹层标题=默认闹钟提示音 + 池 7 枚（静音+6）+ Osmium 三面一致',
  pickRes.title === '默认闹钟提示音' && pickRes.names.length === 7
  && pickRes.set === 'osmium' && pickRes.rowVal === 'Osmium' && pickRes.stored,
  JSON.stringify(pickRes));
// ④b 重开核选中态 → 取消不改值
const pickRe = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  d.querySelector('[data-set="alarm-ringtone"]').click();
  const on = d.querySelector('#sheetBody .g93-choice.on[data-ring-id="osmium"]') ? 'osmium' : '';
  d.getElementById('sheetCancel').click();
  return { on, set: w.__clock93.settings().alarmRingtone, sheetHidden: d.getElementById('sheetMask').hidden };
});
check('④b 重开选中态=Osmium + 取消不改值', pickRe.on === 'osmium' && pickRe.set === 'osmium' && pickRe.sheetHidden, JSON.stringify(pickRe));

// ⑤ 延后时长 → 15
const snoozeRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  d.querySelector('[data-set="snooze-min"]').click();
  const title = d.getElementById('sheetTitle').textContent;
  const footerHidden = d.getElementById('sheetActions').hidden; // ListPreference 语义无底部按钮
  const n15 = Array.from(d.querySelectorAll('#sheetBody [data-choice-value]')).find((b) => b.dataset.choiceValue === '15');
  n15.click();
  return {
    title, footerHidden,
    rowVal: d.querySelector('[data-set="snooze-min"] .g93-set-value').textContent,
    set: w.__clock93.settings().snoozeMin,
    sheetHidden: d.getElementById('sheetMask').hidden,
  };
});
check('⑤ 延后时长 ListPreference：选 15 即应用即关（无底部钮）',
  snoozeRes.title === '延后时长' && snoozeRes.footerHidden && snoozeRes.set === 15 && snoozeRes.rowVal === '15 分钟' && snoozeRes.sheetHidden,
  JSON.stringify(snoozeRes));

// ⑥ 闹铃时长 → 永不（-1）
const asRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  d.querySelector('[data-set="auto-silence"]').click();
  const never = Array.from(d.querySelectorAll('#sheetBody [data-choice-value]')).find((b) => b.dataset.choiceValue === '-1');
  const label = never ? never.querySelector('.g93-choice-name').textContent : '';
  never.click();
  return { label, rowVal: d.querySelector('[data-set="auto-silence"] .g93-set-value').textContent, set: w.__clock93.settings().autoSilenceMin };
});
check('⑥ 闹铃时长：永不 条目逐字 + 落值 -1', asRes.label === '永不' && asRes.set === -1 && asRes.rowVal === '永不', JSON.stringify(asRes));

// ⑦ week_start → 星期六 → 闹钟表单日序 周六先行
const wkRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  d.querySelector('[data-set="week-start"]').click();
  const sat = Array.from(d.querySelectorAll('#sheetBody [data-choice-value]')).find((b) => b.dataset.choiceValue === '7');
  const label = sat ? sat.querySelector('.g93-choice-name').textContent : '';
  sat.click();
  const set = w.__clock93.settings().weekStart;
  w.__clock93.openAlarmSheet(null);
  const firstDay = d.querySelector('#sheetBody .g93-day')?.textContent;
  const sheetTitle = d.getElementById('sheetTitle').textContent;
  d.getElementById('sheetCancel').click();
  return { label, set, firstDay, sheetTitle };
});
check('⑦ 一周的第一天：星期六 → 新闹钟表单 周六先行', wkRes.label === '星期六' && wkRes.set === 7 && wkRes.firstDay === '周六' && wkRes.sheetTitle === '添加闹钟', JSON.stringify(wkRes));

// ⑧ 闹钟音量滑杆 + 预听钮态翻转
const volRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document;
  const root = d.querySelector('#alarmVolSlider .m3-slider-root');
  const before = d.getElementById('alarmVolPreview').getAttribute('aria-label');
  d.getElementById('alarmVolPreview').click();
  const mid = d.getElementById('alarmVolPreview').getAttribute('aria-label');
  d.getElementById('alarmVolPreview').click();
  const after = d.getElementById('alarmVolPreview').getAttribute('aria-label');
  return { hasRoot: !!root, before, mid, after, pct: d.getElementById('alarmVolPct').textContent };
});
check('⑧ 音量滑杆根在场 + 预听 播放声音→停止声音测试→播放声音',
  volRes.hasRoot && volRes.before === '播放声音' && volRes.mid === '停止声音测试' && volRes.after === '播放声音' && volRes.pct === '100%',
  JSON.stringify(volRes));

// ⑨ 计时器铃声：池含缺省名「计时结束」+ 渐强行缺省 一律不
const timerRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  d.querySelector('[data-set="timer-ringtone"]').click();
  const title = d.getElementById('sheetTitle').textContent;
  const names = Array.from(d.querySelectorAll('#sheetBody .g93-choice-name')).map((x) => x.textContent);
  d.getElementById('sheetCancel').click();
  return {
    title, names,
    timerRingtone: w.__clock93.settings().timerRingtone,
    timerCresRow: d.querySelector('[data-set="timer-crescendo"] .g93-set-value').textContent,
  };
});
check('⑨ 计时器铃声选择器：计时结束 在池 + 渐强缺省 一律不',
  timerRes.title === '定时器提示音' && timerRes.names.includes('计时结束') && timerRes.names.includes('静音')
  && timerRes.timerRingtone === 'timer_expire' && timerRes.timerCresRow === '一律不',
  JSON.stringify(timerRes));

// ⑩ 返回钮收页 + Escape 收页
const closeRes = await page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  d.getElementById('g93SettingsBack').click();
  const closedByBack = d.getElementById('g93Settings').hidden;
  w.__clock93.openSettings();
  const reopened = !d.getElementById('g93Settings').hidden;
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return { closedByBack, reopened, closedByEsc: d.getElementById('g93Settings').hidden };
});
check('⑩ 返回钮/Escape 双路径收页', closeRes.closedByBack && closeRes.reopened && closeRes.closedByEsc, JSON.stringify(closeRes));

await page.screenshot({ path: `${OUT}/settings-page.png` }).catch(() => {});
check('零 pageerror', errors === 0, `errors=${errors}`);

await browser.close();
server.close();
log(failures === 0 ? 'ALL PASS' : `FAILURES=${failures}`);
process.exit(failures === 0 ? 0 : 1);
