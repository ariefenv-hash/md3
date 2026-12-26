// ==================== word-karaoke.test.js — §7.35 逐字/词级歌词链路退役守护 ====================
//
// 原 #173 逐字跟随歌词（词级标签解析 / 均分估算 / 卡拉OK定位 / 逐字 span 渲染）因浏览器端
// 每帧 rAF 预览 + 每字 span 扫描开销过大整体退役，改为行级 LRC 歌词。
// 文件名保留（覆盖矩阵 / e2e-inventory 水位零漂移），断言组全部换成阴性防回潮守护 +
// 行级能力阳性替代锚；零断言删除、零阈值放宽。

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

describe('§7.35 核内逐字五出口整体撤除', () => {
  it('导出面恰为六键行级真值（零逐字出口）', () => {
    expect(Object.keys(core).sort()).toEqual([
      'DEMO', 'clampMark', 'fmtTime', 'parseLrc', 'parseTime', 'serializeLrc',
    ]);
    for (const k of ['splitWords', 'karaokeAt', 'parseEnhancedLrc', 'estimateWords', 'exportJson']) {
      expect(core[k]).toBeUndefined();
    }
  });
  it('核内零逐字函数体 / 零自有逐字 JSON 格式 / 零词级时戳标签解析', () => {
    expect(CORE_SRC).not.toMatch(/function (splitWords|karaokeAt|parseEnhancedLrc|estimateWords|exportJson)/);
    expect(CORE_SRC).not.toContain('md3-lyric');
    expect(CORE_SRC).not.toMatch(/<mm:ss\.xx>/);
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
    for (const frag of ['wkw', "'lw'", '.lw.sung', '_lyricWordLine', 'lmRenderKaraoke',
      'lmGenWords', 'lmJsonText', 'karaokeAt', 'estimateWords', 'parseEnhancedLrc', 'exportJson']) {
      expect(VIEWS_SRC, `残留 ${frag}`).not.toContain(frag);
    }
    expect(VIEWS_SRC).toContain('li.textContent = l.text;');           // 整行文本直出
    expect(VIEWS_SRC).toContain('app.updateLyricsHighlight(true);');     // 行级高亮链路在盘
    expect(VIEWS_SRC).toContain('core.parseLrc(text)');                  // 存曲库走行级
  });
  it('rAF 只留轻量模拟时钟：零 innerHTML 逐字重建', () => {
    expect(VIEWS_SRC).toContain('requestAnimationFrame(lmTick)');
    expect(VIEWS_SRC).toContain('app.dom.lmClock.textContent = core.fmtTime(app.lmNow())');
    expect(VIEWS_SRC).not.toMatch(/cur\.innerHTML|k\.words\.forEach/);
  });
  it('music/index.html：零词级 CSS / 零预览面板 / 零逐字控件与下载 / 零增强标签接线', () => {
    for (const frag of ['li.wkw', '.lw.sung', 'lmWordsBtn', 'lmDlJson', 'lmKCur', 'lmKNext',
      'lmKaraoke', 'md3-lyric', 'parseEnhancedLrc', '生成逐字对齐', '下载逐字']) {
      expect(MUSIC_SRC, `残留 ${frag}`).not.toContain(frag);
    }
    expect(MUSIC_SRC).toContain('parseLrc(lrcText || embedded)');
    expect(MUSIC_SRC).toContain('id="btnLyricMaker"');
    expect(MUSIC_SRC).toContain('id="lmDlLrc"');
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
