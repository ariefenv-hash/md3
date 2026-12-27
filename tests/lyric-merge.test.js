// ==================== lyric-merge.test.js — #180 lyricmaker 并入 music v9.13 ====================
//
// 覆盖（#180 整改验收：不删代码、只改挂载位；生产端→消费端同应用闭环）：
//   · core 全量语义保留（原 v9.10 #121 一期断言逐条继承，源路径 apps/music/lyric-core.js）
//   · 挂载位：music 内 lyricMakerView 二级界面 / 入口 / 打轴核脚本 / 存入曲库闭环 / 草稿落 VFS
//   · 撤号：apps-data / 终端 / 图标 / 包装器 / 独立应用目录 全部不在册；旧 localStorage 键不再新增
//   · 注册链：apps-data 聚合恰 48 项 / 版本真源 9.13.0

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CORE_SRC = readFileSync(join(ROOT, 'aosp-desktop/apps/music/lyric-core.js'), 'utf-8');
const MUSIC_SRC = readFileSync(join(ROOT, 'aosp-desktop/apps/music/index.html'), 'utf-8');
// #284 批16（v11.50）：歌词双簇单源搬迁 —— 簇体断言随簇切源 apps/music/lyric-views.js（F4 归源分流范式）
const VIEWS_SRC = readFileSync(join(ROOT, 'aosp-desktop/apps/music/lyric-views.js'), 'utf-8');

// ---------- 沙箱提取（经典脚本 IIFE → window.__lyricCore，v122/v123/v124 同范式） ----------
const ctx = { window: {} };
new Function('window', CORE_SRC)(ctx.window);
const core = ctx.window.__lyricCore;

describe('v9.13 #180 core：时间解析与格式化（v9.10 一期语义原样继承）', () => {
  it('parseTime 全形态：2 位百分秒 / 3 位毫秒 / 无小数 / 非法 null', () => {
    expect(core.parseTime('01:23.45')).toBe(83450);
    expect(core.parseTime('1:23.456')).toBe(83456);
    expect(core.parseTime('1:23')).toBe(83000);
    expect(core.parseTime('00:00.00')).toBe(0);
    expect(core.parseTime('01:75')).toBe(null);   // 秒 >59 非法
    expect(core.parseTime('abc')).toBe(null);
    expect(core.parseTime(null)).toBe(null);
  });
  it('fmtTime：补零 / 百分秒截断 / 负值钳 0 / 与 parseTime 往返一致', () => {
    expect(core.fmtTime(83450)).toBe('01:23.45');
    expect(core.fmtTime(60000)).toBe('01:00.00');
    expect(core.fmtTime(-5)).toBe('00:00.00');
    for (const ms of [0, 1250, 61234, 754321]) {
      expect(core.parseTime(core.fmtTime(ms))).toBe(Math.floor(ms / 10) * 10);
    }
  });
});

describe('v9.13 #180 core：parseLrc 解析语义', () => {
  it('行级解析 + 一行多时间标签展开 + 稳定升序', () => {
    const rows = core.parseLrc('[00:20.00]副歌\n[00:10.00]主歌');
    expect(rows.map((r) => r.time)).toEqual([10000, 20000]);
    expect(rows.map((r) => r.text)).toEqual(['主歌', '副歌']);
    const multi = core.parseLrc('[00:30]合[00:12]合');
    expect(multi.length).toBe(2);
    expect(multi[0].time).toBe(12000);
    expect(multi[1].time).toBe(30000);
  });
  it('元标签消费：[ti:] 不入行；[offset:500] 整体提前 500ms（LRC 社区惯例）且钳 0', () => {
    const rows = core.parseLrc('[ti:星轨]\n[offset:500]\n[00:10.00]句一\n[00:00.20]句二');
    expect(rows.every((r) => !/星轨/.test(r.text))).toBe(true);
    expect(rows.map((r) => r.time)).toEqual([0, 9500]); // 200-500 钳 0；10000-500=9500
  });
  it('未定时行保留（time=null）并沉底保持原序；空文本防御', () => {
    const rows = core.parseLrc('自由句\n[00:05]定时句\n另一句');
    expect(rows[0]).toEqual({ time: 5000, text: '定时句' });
    expect(rows[1]).toEqual({ time: null, text: '自由句' });
    expect(rows[2]).toEqual({ time: null, text: '另一句' });
    expect(core.parseLrc('')).toEqual([]);
    expect(core.parseLrc(null)).toEqual([]);
  });
});

describe('v9.13 #180 core：serializeLrc 行级导出（§7.35 逐字 JSON 退役）', () => {
  it('parse → serialize → parse 往返一致；[ti:] 元标签头在册', () => {
    const src = '[00:20]B句\n[00:10]A句\n[00:30]C句';
    const out = core.serializeLrc(core.parseLrc(src), { ti: '星轨', ar: 'md3' });
    expect(out.split('\n')[0]).toBe('[ti:星轨]');
    expect(out).toContain('[ar:md3]');
    const back = core.parseLrc(out);
    expect(back.map((r) => [r.time, r.text])).toEqual([[10000, 'A句'], [20000, 'B句'], [30000, 'C句']]);
  });
  it('未定时行按原序附尾（不丢内容）', () => {
    const out = core.serializeLrc([
      { time: null, text: '尾巴一' }, { time: 5000, text: '定时' }, { time: null, text: '尾巴二' },
    ]);
    expect(out.split('\n')).toEqual(['[00:05.00]定时', '尾巴一', '尾巴二']);
  });
  it('§7.35 逐字 JSON 退役：无 exportJson 出口、无自有格式字面；LRC 往返仍完整', () => {
    expect(core.exportJson).toBeUndefined();
    expect(CORE_SRC).not.toContain('md3-lyric');
    const src = '[00:10]一二三四五\n[00:20]你好';
    expect(core.serializeLrc(core.parseLrc(src), { ti: '星轨' })).toContain('[00:10.00]一二三四五');
  });
});

describe('v9.13 #180 core：打点单调化（§7.35 逐字对齐与卡拉OK定位退役）', () => {
  it('§7.35 逐字对齐/卡拉OK定位/均分估算整体退役（阴性防回潮；§7.36 纯函数解析另行准入）', () => {
    for (const k of ['splitWords', 'karaokeAt', 'estimateWords']) {
      expect(core[k]).toBeUndefined();
      expect(CORE_SRC).not.toContain('function ' + k);
    }
    expect(CORE_SRC).not.toContain('alignSyllables');
    // §7.36：恢复的入口必须只是外部时戳纯函数，不得夹带任何旧渲染/模型语义
    expect(core.parseEnhancedLrc).toBeTypeOf('function');
    expect(core.serializeEnhancedLrc).toBeTypeOf('function');
    expect(CORE_SRC).not.toMatch(/function (lmRenderKaraoke|alignSyllables|karaokeAt)/);
  });
  it('clampMark 打点单调化：快打钳 prev+1，负值钳 0', () => {
    expect(core.clampMark(3000, 5000)).toBe(5001);
    expect(core.clampMark(8000, 5000)).toBe(8000);
    expect(core.clampMark(-1, null)).toBe(0);
    expect(core.clampMark(250.6, null)).toBe(251);
  });
  it('内置演示歌词：6 行预打轴、时间严格递增、文本非空', () => {
    expect(core.DEMO.lines.length).toBe(6);
    for (let i = 0; i < 6; i++) {
      expect(core.DEMO.lines[i].text.length).toBeGreaterThan(3);
      if (i) expect(core.DEMO.lines[i].time).toBeGreaterThan(core.DEMO.lines[i - 1].time);
    }
  });
});

describe('v9.13 #180 挂载位：music 二级界面（AOSP 语义：歌词从属于播放器）', () => {
  it('打轴核整体迁入 music：lyric-core.js 在册 + IIFE 双挂载范式不变', () => {
    expect(existsSync(join(ROOT, 'aosp-desktop/apps/music/lyric-core.js'))).toBe(true);
    expect(CORE_SRC).toContain('window.__lyricCore');
    expect(CORE_SRC).toContain('#180 v9.13 并入 music'); // 挂载位变更留痕
    expect(MUSIC_SRC).toContain('<script src="lyric-core.js"></script>');
  });
  it('二级界面 UI 面：视图/入口/返回/曲目下拉/打点/存入曲库/导出 在册（§7.35 逐字控件退役）', () => {
    for (const id of ['id="lyricMakerView"', 'id="btnLyricMaker"', 'id="btnLmBack"', 'id="lmTrackSel"',
      'id="lmSrc"', 'id="lmLoadBtn"', 'id="lmDemoBtn"', 'id="lmMarkBtn"', 'id="lmRemarkBtn"',
      'id="lmList"', 'id="lmSaveBtn"', 'id="lmDlLrc"',
      'id="lmCpLrc"', 'id="lmToast"',
      'openLyricMaker', 'closeLyricMaker', 'initLyricMaker']) {
      expect(MUSIC_SRC).toContain(id);
    }
    for (const gone of ['id="lmWordsBtn"', 'id="lmDlJson"', 'id="lmKaraoke"', 'id="lmKCur"', 'id="lmKNext"']) {
      expect(MUSIC_SRC, `残留 ${gone}`).not.toContain(gone);
    }
    // #284 批16 归源分流：e2e 桥与快捷键随簇迁 lyric-views.js（宿主 HTML 结构零触碰）
    expect(VIEWS_SRC).toContain('__lyricMakerUI');
    expect(VIEWS_SRC).toContain("code === 'Space'"); // 空格打点快捷键（仅二级界面打开时）
    expect(MUSIC_SRC).toContain('initLyricMaker(); // v9.13 #180');
  });
  it('连续连接性：共用曲库/真实播放进度/存入曲库即入歌词面板/草稿落 VFS', () => {
    // #284 批16 归源分流：装载/草稿/入曲库三锚随簇迁 lyric-views.js（this→app 唯一差异）
    expect(VIEWS_SRC).toContain('app.loadTrack(idx, false)'); // 曲目下拉与播放器同源装载
    expect(VIEWS_SRC).toContain("'/music/.lyric-draft.json'"); // 草稿落 VFS（#178 自查第 1 条）
    expect(VIEWS_SRC).toContain("'/music/' + base + '.lrc'");  // 歌词入曲库 VFS
    expect(MUSIC_SRC).toContain('this.prepareLyricsUI(track)'); // 存入曲库 → v7.61 歌词面板即用（闭环；宿主调用点）
    expect(VIEWS_SRC).toContain('app.prepareLyricsUI(track)'); // 簇内消费端随簇走（同应用闭环不变）
    expect(MUSIC_SRC).toContain("fsReadTextSafe('/music/' + meta.name.replace(/\\.[^/.]+$/, '') + '.lrc')"); // 曲库恢复 pairing（桥无 readText，双引擎兼容）
    // 不再新建 localStorage 键（旧独立应用的 lyricmaker.draft.v1 不得回流 music）
    expect(MUSIC_SRC).not.toContain('lyricmaker.draft.v1');
    expect(MUSIC_SRC).not.toContain("localStorage.setItem('lyricmaker");
  });
  it('撤号：独立应用目录/包装器/终端映射/图标全不在册；apps-data 聚合恰 49 项（v9.16 #165 markdown 上户）', () => {
    expect(existsSync(join(ROOT, 'aosp-desktop/apps/lyricmaker'))).toBe(false);
    expect(existsSync(join(ROOT, 'aosp-desktop/js/apps/lyricmaker.js'))).toBe(false);
    const appsDataSrc = readFileSync(join(ROOT, 'aosp-desktop/js/apps-data.js'), 'utf-8');
    const importCount = (appsDataSrc.match(/from '\.\/apps\/[\w-]+\.js'/g) || []).length;
    expect(importCount).toBe(43); // v11.50 #132：chess 上户 51 → 52
    expect(appsDataSrc).not.toContain('lyricmaker');
    const terminal = readFileSync(join(ROOT, 'aosp-desktop/js/terminal-core.js'), 'utf-8');
    expect(terminal).not.toContain('lyricmaker');
    const icons = readFileSync(join(ROOT, 'aosp-desktop/js/app-icons.js'), 'utf-8');
    expect(icons).not.toContain('lyricmaker:');
    // 撤号注释留痕（挂载位去向）
    expect(appsDataSrc).toContain('v9.13 #180：歌词制作（原 49 号）撤独立应用户口');
  });
  it('版本真源与 README 同步（v150 同口径）', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8'));
    expect(pkg.version).toBe('11.61.0'); // v9.19 #176 二期（版本链滚动）
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf-8');
    expect(readme).toContain('43 个内置应用');
    expect(readme).toContain('36 个 iframe 子应用');
    expect(readme).toContain('v11.61');
  });
});
