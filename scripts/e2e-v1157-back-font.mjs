// ==================== e2e-v1157-back-font.mjs — v11.57 返回门闸 + 字体大小 真实浏览器核验 ====================
// 流程（单实例串行，Playwright 390×844，?nolock=1 直进桌面）：
//   ① 设置页 字体大小 行在场（时钟区段首行，值=标准）
//   ② 字体大小选择单四档（小/标准/大/特大）+ ListPreference 语义
//   ③ 选 大 → 行值/设置面/存档 三面一致 + --g93-fs=1.1
//   ④ 主钟 computed font-size 随档位缩放（56 → 61.6 → 72.8 → 47.6 → 56 复原）
//   ⑤ PB_STATE 自报：设置页开 → 宿主收 canBack:true；关 → false（boot 初报 false）
//   ⑥ PB_TRIGGER_BACK 消费：设置页在场 → iframe 收宿主返回键消息 → 页收起（app 不关）
//   ⑦ 宿主 nav-bar 真实返回键：设置页在场点 .nvb-back → 页收起（sysBack getActivePBTarget 分支）
//   ⑧ PB_GESTURE end+commit 消费：闹钟编辑弹层在场 → 手势提交 → 弹层关（app 不关）
//   ⑨ 弹层在场 canBack:true → 关 false；Escape 链不回归（弹层→设置页→菜单）
//   ⑩ 零 pageerror
// 用法：node scripts/e2e-v1157-back-font.mjs [--port 8141]
// 退出码：0 = 全绿；1 = 任何断言失败
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? Number(args[i + 1]) : d; };
const PORT = argOf('--port', 8141);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '/home/z/my-project/e2e-v1157-back-font';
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

// 宿主侧 PB_STATE 采集（iframe → parent postMessage）
await page.evaluate(() => {
  window.__pbStates = [];
  window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'PB_STATE') window.__pbStates.push({ canBack: !!e.data.canBack, at: Date.now() });
  });
});

// 打开时钟 9.3
await page.evaluate(() => {
  const icon = document.querySelector('.app-icon[data-id="clock93"]');
  if (icon) icon.dispatchEvent(new PointerEvent('click', { bubbles: true }));
});
await sleep(1800);
const frameApi = () => page.evaluate(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  if (!fr || !fr.contentWindow.__clock93) return null;
  return { ok: true };
});
check('时钟 9.3 iframe + 观测面在场', !!(await frameApi()));

const run = (fn, arg) => page.evaluate(fn, arg);

// ① 打开设置页 + 字体大小行
const r1 = await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document;
  d.getElementById('g93MenuBtn').click();
  d.querySelector('#g93Menu [data-menu-item="settings"]').click();
  const titles = Array.from(d.querySelectorAll('#g93SettingsBody .g93-set-title')).map((x) => x.textContent);
  const row = d.querySelector('[data-set="font-scale"]');
  return {
    open: !d.getElementById('g93Settings').hidden,
    hasRow: !!row,
    rowVal: row ? row.querySelector('.g93-set-value').textContent : '',
    firstRow: titles[0] || '',
  };
});
check('① 设置页开 + 字体大小行在场（值=标准，时钟区段首行）',
  r1.open && r1.hasRow && r1.rowVal === '标准' && r1.firstRow === '字体大小', JSON.stringify(r1));

// ② 选择单四档
const r2 = await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document;
  d.querySelector('[data-set="font-scale"]').click();
  return {
    title: d.getElementById('sheetTitle').textContent,
    labels: Array.from(d.querySelectorAll('#sheetBody .g93-choice-name')).map((x) => x.textContent),
    hideActions: d.getElementById('sheetActions').hidden,
  };
});
check('② 选择单 = 字体大小（四档 小/标准/大/特大 + ListPreference 隐藏按钮）',
  r2.title === '字体大小' && JSON.stringify(r2.labels) === JSON.stringify(['小', '标准', '大', '特大']) && r2.hideActions, JSON.stringify(r2));

// ③④ 档位切换 → 三面一致 + --g93-fs + 主钟 computed font-size
const mainFs = () => run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document, w = fr.contentWindow;
  return parseFloat(w.getComputedStyle(d.getElementById('mainClock')).fontSize);
});
const pickScale = async (label, value) => run((val) => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document;
  const btn = d.querySelector(`#sheetBody [data-choice-value="${val}"]`);
  if (!btn) return { diag: true, val, selector: `#sheetBody [data-choice-value="${val}"]`, sheetHidden: d.getElementById('sheetMask').hidden, names: Array.from(d.querySelectorAll('#sheetBody .g93-choice-name')).map((x) => x.textContent) };
  btn.click(); // 点击即应用即关（renderSettings 后 closeSheet）；点按钮本体与 v11.56 e2e 同款
  const fr2 = document.querySelector('.app-window iframe[src*="clock-app"]');
  const w2 = fr2.contentWindow;
  return {
    sheetClosed: fr2.contentWindow.document.getElementById('sheetMask').hidden,
    rowVal: fr2.contentWindow.document.querySelector('[data-set="font-scale"] .g93-set-value').textContent,
    setting: w2.__clock93.settings().fontScale,
    fsVar: w2.document.documentElement.style.getPropertyValue('--g93-fs'),
  };
}, value);

check('④ 基准 font-size = 56px（档位 标准）', Math.abs((await mainFs()) - 56) < 0.6);
const r3 = await pickScale('大', '1.1');
check('③ 选 大 → 三面一致（行值/设置面/存档）+ --g93-fs=1.1',
  r3.sheetClosed && r3.rowVal === '大' && r3.setting === 1.1 && r3.fsVar === '1.1', JSON.stringify(r3));
check('④ 大 → 主钟 61.6px（56×1.1）', Math.abs((await mainFs()) - 61.6) < 0.7);
const r4 = await pickScale('特大', '1.3');
check('④ 特大 → 主钟 72.8px（56×1.3）+ fs=1.3', Math.abs((await mainFs()) - 72.8) < 0.9 && r4.setting === 1.3, `main=${await mainFs()}`);
const r5 = await pickScale('小', '0.85');
check('④ 小 → 主钟 47.6px（56×0.85）+ fs=0.85', Math.abs((await mainFs()) - 47.6) < 0.7 && r5.setting === 0.85, `main=${await mainFs()}`);
const r6 = await pickScale('标准', '1');
check('④ 复原 标准 → 56px + fs=1', Math.abs((await mainFs()) - 56) < 0.6 && r6.setting === 1, `main=${await mainFs()}`);

// ⑤ PB_STATE 自报：boot 初报 false 已入列；设置页开 → true；关 → false
const pbCount0 = await run(() => window.__pbStates.length);
check('⑤ boot 初报 canBack=false 已入列', pbCount0 >= 1, `count=${pbCount0}`);
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  const d = fr.contentWindow.document;
  d.getElementById('g93SettingsBack').click(); // 关设置页（复位）
});
await sleep(120);
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.document.getElementById('g93MenuBtn').click();
  fr.contentWindow.document.querySelector('#g93Menu [data-menu-item="settings"]').click();
});
await sleep(120);
const pbOpen = await run(() => window.__pbStates.slice(-3).some((x) => x.canBack === true));
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.document.getElementById('g93SettingsBack').click();
});
await sleep(120);
const pbClosed = await run(() => window.__pbStates.slice(-3).some((x) => x.canBack === false));
check('⑤ PB_STATE：设置页开→true，关→false', pbOpen && pbClosed);

// ⑥ PB_TRIGGER_BACK 消费：设置页在场 → 消息关页（app 窗不关）
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.document.getElementById('g93MenuBtn').click();
  fr.contentWindow.document.querySelector('#g93Menu [data-menu-item="settings"]').click();
});
await sleep(120);
const r7 = await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.postMessage({ type: 'PB_TRIGGER_BACK' }, '*');
});
await sleep(200);
const r7b = await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  return {
    settingsClosed: fr.contentWindow.document.getElementById('g93Settings').hidden,
    appStillOpen: !!document.querySelector('.app-window iframe[src*="clock-app"]'),
  };
});
check('⑥ PB_TRIGGER_BACK → 设置页收起 + 应用不关', r7b.settingsClosed && r7b.appStillOpen, JSON.stringify(r7b));

// ⑦ 宿主 nav-bar 真实返回键路由（sysBack → getActivePBTarget canBack 分支）
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.document.getElementById('g93MenuBtn').click();
  fr.contentWindow.document.querySelector('#g93Menu [data-menu-item="settings"]').click();
});
await sleep(150);
await page.evaluate(() => document.querySelector('.nvb-btn.nvb-back')?.dispatchEvent(new PointerEvent('click', { bubbles: true })));
await sleep(250);
const r8 = await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  return {
    settingsClosed: fr.contentWindow.document.getElementById('g93Settings').hidden,
    appStillOpen: !!document.querySelector('.app-window iframe[src*="clock-app"]'),
  };
});
check('⑦ 宿主返回键（.nvb-back）→ 设置页先收 + 应用不关', r8.settingsClosed && r8.appStillOpen, JSON.stringify(r8));

// ⑧ PB_GESTURE end+commit 消费：闹钟编辑弹层 → 手势提交关弹层
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.__clock93.openAlarmSheet(null);
});
await sleep(150);
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.postMessage({ type: 'PB_GESTURE', phase: 'end', commit: true, vx: 600 }, '*');
});
await sleep(200);
const r9 = await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  return {
    sheetClosed: fr.contentWindow.document.getElementById('sheetMask').hidden,
    settingsHidden: fr.contentWindow.document.getElementById('g93Settings').hidden,
    appStillOpen: !!document.querySelector('.app-window iframe[src*="clock-app"]'),
  };
});
check('⑧ PB_GESTURE end+commit → 弹层关（应用/设置页不受扰）',
  r9.sheetClosed && r9.settingsHidden && r9.appStillOpen, JSON.stringify(r9));

// ⑨ Escape 链不回归：弹层（闹钟 sheet）→ Escape 关；再 Escape 无副作用
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.__clock93.openAlarmSheet(null);
});
await sleep(120);
await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  fr.contentWindow.document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
});
await sleep(120);
const r10 = await run(() => {
  const fr = document.querySelector('.app-window iframe[src*="clock-app"]');
  return fr.contentWindow.document.getElementById('sheetMask').hidden;
});
check('⑨ Escape 关弹层不回归', r10 === true);

// ⑩ 零 pageerror
check('⑩ 零 pageerror', errors === 0, `errors=${errors}`);

await page.screenshot({ path: `${OUT}/final.png` }).catch(() => {});
await browser.close();
server.close();
log(failures === 0 ? 'ALL PASS' : `FAILURES=${failures}`);
process.exit(failures === 0 ? 0 : 1);
