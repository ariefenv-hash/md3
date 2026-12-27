// ==================== word-karaoke.test.js — §7.35 退役 / §7.36 CSS 时间线整合守护 ====================
//
// 原 #173 逐字跟随歌词（均分估算 / 卡拉OK定位 / 逐字 span 渲染）因浏览器端每帧 rAF 预览 +
// 每字 span 扫描开销过大整体退役（§7.35）。§7.36 恢复的只是外部 Enhanced LRC 的**纯函数
// 解析/序列化**：时戳来自离线工具，浏览器零模型、零造词、零每帧扫描，逐字推进交给
// CSS 时间线（background-position 原生动画 + 亮度窗口）。
// 文件名保留（覆盖矩阵 / e2e-inventory 水位零漂移），旧链路阴性防回潮守护全部保留，
// 新增链路阳性锚与「零 rAF/零 span/零模型」约束锚；零断言删除、零阈值放宽。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CORE_SRC = readFileSync(join(ROOT, 'aosp-desktop/apps/music/lyric-core.js'), 'utf-8');
const MUSIC_SRC = readFileSync(join(ROOT, 'aosp-desktop/apps/music/index.html'), 'utf-8');
const VIEWS_SRC = readFileSync(join(ROOT, 'aosp-desktop/apps/music/lyric-views.js'), 'utf-8');

const ctx = { window: {} };
new Function('window', CORE_SRC)(ctx.window);
const core = ctx.window.__lyricCore;

describe('§7.35 核内旧逐字链路撤除 / §7.36 外部时戳纯函数入口', () => {
  it('导出面 = 行级六键真值 + 外部时戳纯函数五键（旧链路零回潮）', () => {
    expect(Object.keys(core).sort()).toEqual([
      'DEMO', 'clampMark', 'fmtTime', 'fmtTime3', 'hasWordTimings', 'lyricsFromLrc',
      'parseEnhancedLrc', 'parseLrc', 'parseTime', 'serializeEnhancedLrc', 'serializeLrc',
    ]);
    for (const k of ['splitWords', 'karaokeAt', 'estimateWords', 'exportJson']) {
      expect(core[k]).toBeUndefined();
    }
  });
  it('核内零旧逐字函数体 / 零自有逐字 JSON 格式 / 零模型与每帧扫描', () => {
    expect(CORE_SRC).not.toMatch(/function (splitWords|karaokeAt|estimateWords|exportJson)/);
    expect(CORE_SRC).not.toContain('md3-lyric');
    expect(CORE_SRC).not.toMatch(/<mm:ss\.xx>/);
    expect(CORE_SRC).not.toMatch(/requestAnimationFrame|innerHTML|classList\.toggle/);
  });
  it('§7.36 纯函数消费外部时戳：解析/序列化/曲目适配逐值同构，零均分造词', () => {
    const rows = core.parseEnhancedLrc('[ti:星轨]\n[00:05.000]<00:05.000>风<00:05.520>翻<00:06.010>过<00:06.500>\n[00:10.00]纯行级');
    expect(rows.map(r => [r.time, r.text])).toEqual([[5000, '风翻过'], [10000, '纯行级']]);
    expect(rows[0].words.map(w => [w.w, w.t])).toEqual([['风', 5000], ['翻', 5520], ['过', 6010]]);
    expect(rows[1].words).toBeNull();               // 无词级标签不造 words
    const out = core.serializeEnhancedLrc(rows, { ti: '星轨' });
    expect(out).toContain('[00:05.000]<00:05.000>风<00:05.520>翻<00:06.010>过<00:10.000>');
    expect(out).toContain('[00:10.000]纯行级');     // 闭合结束标签 + 行级行原样
    expect(core.fmtTime3(5520)).toBe('00:05.520');
    expect(core.hasWordTimings('<00:05.000>风')).toBe(true);
    expect(core.hasWordTimings('[00:05.00]春风起')).toBe(false);
    const tl = core.lyricsFromLrc('[00:05.000]<00:05.000>风<00:05.520>翻');
    expect(tl[0].t).toBe(5);
    expect(tl[0].words.map(w => w.t)).toEqual([5, 5.52]); // 统一秒，零双重除
  });
  it('§7.36 offset 行字同步平移 / 词时戳乱序钳位', () => {
    const r = core.parseEnhancedLrc('[offset:100]\n[00:05.000]<00:05.000>夜<00:04.900>色')[0];
    expect(r.time).toBe(4900);
    expect(r.words.map(w => w.t)).toEqual([4900, 4901]);
  });
  it('行级能力零回归：parseTime / fmtTime / parseLrc / serializeLrc / clampMark / DEMO', () => {
    expect(core.parseTime('01:02.50')).toBe(62500);
    expect(core.fmtTime(62500)).toBe('01:02.50');
    const rows = core.parseLrc('[ti:星轨]\n[00:20.00]副歌\n[00:10.00]主歌\n自由句');
    expect(rows.map(r => [r.time, r.text])).toEqual([[10000, '主歌'], [20000, '副歌'], [null, '自由句']]);
    expect(core.serializeLrc(rows, { ti: '星轨' })).toContain('[00:10.00]主歌');
    expect(core.clampMark(1000, 2000)).toBe(2001);
    expect(core.DEMO.lines.length).toBe(6);
  });
});

describe('§7.35 渲染层零逐字计算', () => {
  it('lyric-views：零词级 span 化 / 零每 tick 已唱态扫描 / 零卡拉OK定位 / 零逐字 JSON 导出', () => {
    // 按 §7.29 独立车道口径精确化：阴性锚只钉旧 #173 渲染链路字面；
    // §7.36 复用的纯函数名由下方阳性守护单独确认为「外部时戳消费」而非旧接线
    for (const frag of ['wkw', "'lw'", '.lw.sung', '_lyricWordLine', 'lmRenderKaraoke',
      'lmGenWords', 'lmJsonText', 'karaokeAt', 'estimateWords', 'function parseEnhancedLrc', 'exportJson']) {
      expect(VIEWS_SRC, `残留 ${frag}`).not.toContain(frag);
    }
    expect(VIEWS_SRC).toContain('core.parseEnhancedLrc(src)');            // §7.36 纯函数消费外部时戳
    expect(VIEWS_SRC).toContain('core.serializeEnhancedLrc');
    expect(VIEWS_SRC).toContain('li.textContent = l.text;');           // 整行文本直出（§7.36 仍成立）
    expect(VIEWS_SRC).toContain('app.updateLyricsHighlight(true);');     // 行级高亮链路在盘
    expect(VIEWS_SRC).toContain('core.lyricsFromLrc(text)');             // 存曲库走统一单源
    expect(VIEWS_SRC).toContain('export function alignLyricTimelines(app)');
    expect(VIEWS_SRC).toContain('backgroundPosition');                   // 原生属性时间线
    expect(VIEWS_SRC).not.toMatch(/<span|\.lw\.sung|requestAnimationFrame\(align/); // 零词级 span / 零常驻对齐 rAF
  });
  it('rAF 只留轻量模拟时钟：零 innerHTML 逐字重建', () => {
    expect(VIEWS_SRC).toContain('requestAnimationFrame(lmTick)');
    expect(VIEWS_SRC).toContain('app.dom.lmClock.textContent = core.fmtTime(app.lmNow())');
    expect(VIEWS_SRC).not.toMatch(/cur\.innerHTML|k\.words\.forEach/);
  });
  it('music/index.html：零词级 CSS / 零预览面板 / 零逐字控件与下载 / 零增强标签接线', () => {
    for (const frag of ['li.wkw', '.lw.sung', 'lmWordsBtn', 'lmDlJson', 'lmKCur', 'lmKNext',
      'lmKaraoke', 'md3-lyric', 'function parseEnhancedLrc', 'parseEnhancedLrc(lrcText || embedded)',
      '生成逐字对齐', '下载逐字 JSON']) {
      expect(MUSIC_SRC, `残留 ${frag}`).not.toContain(frag);
    }
    expect(MUSIC_SRC).toContain('core.parseEnhancedLrc(text)');           // §7.36 按曲缓存规范化
    expect(MUSIC_SRC).toContain('下载逐字 LRC');                          // 新导出按钮（旧 JSON 按钮已撤）
    expect(MUSIC_SRC).toContain('lyricsFromLrc(lyricsText)');
    expect(MUSIC_SRC).toContain('id="btnLyricMaker"');
    expect(MUSIC_SRC).toContain('id="lmDlLrc"');
    expect(MUSIC_SRC).toContain('id="lmDlEnhanced"');                  // §7.36 升级后文件导出
    expect(MUSIC_SRC).toContain('li.word-line');                        // 连续扫光样式面
    expect(MUSIC_SRC).toContain('cacheEnhancedLyrics(track, lyricsText)'); // 按曲 VFS 缓存
    expect(MUSIC_SRC).not.toContain('indexedDB');                       // 零新孤岛
  });
});

describe('§7.35 归属与版本', () => {
  it('打轴核仍是单一真源（lyric-core.js 同步加载）', () => {
    expect(MUSIC_SRC).toContain('<script src="lyric-core.js">');
    expect(MUSIC_SRC).toContain('window.__lyricCore');
  });
  it('版本真源 11.61.0（package.json）', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8'));
    expect(pkg.version).toBe('11.61.0');
  });
});
