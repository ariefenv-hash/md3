// ==================== e2e-v173-word-karaoke.mjs — §7.35 行级歌词 + 逐字链路零残留真跑 ====================
// 文件名保留（e2e-inventory / test-prefix-inventory 水位零漂移）。
// 原 #173 逐字跟随歌词因浏览器端每帧 rAF 预览 + 每字 span 扫描开销过大整体退役，
// 改验：同批 .wav+.lrc pairing → 行级 LRC 生效 → 整行文本直出 → active 切换/点击跳转幂等
//       → 核内零逐字出口、DOM 零词级 span、全程零 pageerror。
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8945;
const BASE = `http://127.0.0.1:${PORT}/aosp-desktop/apps`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- node 侧生成 2s 440Hz 正弦 WAV（16bit mono 8000Hz） ----------
function makeWav() {
  const rate = 8000, secs = 2, n = rate * secs;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(12000 * Math.sin(2 * Math.PI * 440 * i / rate)), 44 + i * 2);
  return buf;
}
const WAV = makeWav();
const LRC = '[00:00.20]春风起\n[00:01.00]夜色慢\n[03:00.00]尾段';

const results = [];
const A = (name, cond, extra = '') => {
  results.push([cond, name, extra]);
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
};

const server = spawn('node', [join(root, 'scripts/serve.mjs'), '--no-open', '--port', String(PORT)], { cwd: root, stdio: 'ignore' });
await sleep(1200);
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_EXE || '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome' });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());   // 外域断网（e2e 惯例）

try {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto(`${BASE}/music/index.html`, { waitUntil: 'load', timeout: 30000 });
  await sleep(1200);

  // Q1 同批散选 .wav + .lrc（basename pairing → parseTrackMeta → 行级 parseLrc）
  await page.setInputFiles('#audioFileInput', [
    { name: 'test.wav', mimeType: 'audio/wav', buffer: WAV },
    { name: 'test.lrc', mimeType: 'text/plain', buffer: Buffer.from(LRC, 'utf-8') },
  ]);
  await sleep(2000);
  const q1 = await page.evaluate(() => {
    const btn = document.getElementById('btnLyrics');
    const list = document.getElementById('trackListContainer');
    return {
      btnVisible: btn && btn.style.display !== 'none',
      playlistItems: list ? list.children.length : -1,
      title: document.getElementById('nowTitle') ? document.getElementById('nowTitle').textContent : '',
    };
  });
  A('Q1 同批 .wav+.lrc 导入 → 曲目装载 + 行级歌词生效（按钮可见）',
    q1.btnVisible && q1.playlistItems === 1, `pl=${q1.playlistItems} title=${q1.title}`);

  // Q2 开面板 → 三行整行文本，零逐字 span
  await page.click('#btnLyrics');
  await sleep(600);
  const q2 = await page.evaluate(() => {
    const rows = document.querySelectorAll('#lyricsList li');
    return {
      panelOn: document.getElementById('lyricsPanel').style.display !== 'none',
      states: Array.from(rows).slice(0, 3).map(li => ({
        text: li.textContent,
        spans: li.querySelectorAll('.lw').length,
        wkw: li.classList.contains('wkw'),
        children: li.children.length,
      })),
    };
  });
  A('Q2 行级面板展开：三行整行文本直出（零 .lw / 零 .wkw / 零子节点）',
    q2.panelOn && q2.states.length === 3 &&
    q2.states.every(s => s.spans === 0 && !s.wkw && s.children === 0) &&
    q2.states.map(s => s.text).join('|') === '春风起|夜色慢|尾段',
    `states=${JSON.stringify(q2.states)}`);

  // Q3 §7.35 旧逐字链路阴性防回潮 + §7.36 外部时戳纯函数入口阳性锚
  const q3 = await page.evaluate(() => {
    const c = window.__lyricCore || {};
    const rows = c.parseEnhancedLrc ? c.parseEnhancedLrc('[00:05.000]<00:05.000>风<00:05.520>翻') : [];
    return {
      keys: Object.keys(c).sort(),
      gone: ['splitWords', 'karaokeAt', 'estimateWords', 'exportJson'].filter(k => c[k] !== undefined),
      pure: typeof c.parseEnhancedLrc === 'function' && typeof c.serializeEnhancedLrc === 'function',
      words: rows[0] && rows[0].words ? rows[0].words.map(w => [w.w, w.t]) : [],
    };
  });
  A('Q3 打轴核 = 行级六键 + 外部时戳纯函数五键，旧逐字链路零回潮',
    q3.keys.length === 11 && q3.gone.length === 0 && q3.pure &&
    JSON.stringify(q3.words) === JSON.stringify([['风', 5000], ['翻', 5520]]),
    `keys=${q3.keys.join(',')} gone=${q3.gone.join(',')} words=${JSON.stringify(q3.words)}`);

  // Q4 点击行1 → 时间跳转 + active 切换
  await page.evaluate(() => { document.querySelectorAll('#lyricsList li')[0].click(); });
  await sleep(700);
  const q4 = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('#lyricsList li'));
    return { active: rows.filter(li => li.classList.contains('active')).map(li => li.textContent) };
  });
  A('Q4 点击行级 li 跳转 → active 切换（零逐字着色）',
    q4.active.length === 1 && q4.active[0] === '春风起', `active=${JSON.stringify(q4.active)}`);

  // Q5 前进/回退幂等（行级 active 唯一）
  await page.evaluate(() => { document.querySelectorAll('#lyricsList li')[1].click(); });
  await sleep(700);
  const q5a = await page.evaluate(() => Array.from(document.querySelectorAll('#lyricsList li'))
    .filter(li => li.classList.contains('active')).map(li => li.textContent));
  await page.evaluate(() => { document.querySelectorAll('#lyricsList li')[0].click(); });
  await sleep(700);
  const q5b = await page.evaluate(() => Array.from(document.querySelectorAll('#lyricsList li'))
    .filter(li => li.classList.contains('active')).map(li => li.textContent));
  A('Q5 行级 active 前进/回退幂等（旧行态清理，零 sung 残留）',
    q5a.length === 1 && q5a[0] === '夜色慢' && q5b.length === 1 && q5b[0] === '春风起',
    `fwd=${JSON.stringify(q5a)} back=${JSON.stringify(q5b)}`);

  // Q6 零 pageerror
  A('Q6 全程零 pageerror', errors.length === 0, errors.slice(0, 2).join(' | '));
} catch (e) {
  A('e2e 异常中断', false, String(e).slice(0, 200));
} finally {
  await browser.close();
  server.kill();
}
const fails = results.filter((r) => !r[0]).length;
console.log(`\n=== e2e-v173: ${results.length - fails}/${results.length} ===`);
process.exit(fails ? 1 : 0);
