// ==================== settings-structure.test.js — P0′/P1′ 边界与结构标尺守护 ====================
// 背景：设置重构前先立「真源边界」与「结构收敛验收口径」，避免 53 个测试 / 2647 条字符串锚
//   与 4 个生成脚本的水位在动工后连环红灯。本件只钉口径本身，不动任何设置真值。

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import {
  STRUCTURE_KEYS, STRUCTURE_META, measure, statusOf, buildReport,
} from '../scripts/gen-settings-structure.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(ROOT, p), 'utf8');
const SCRIPT = src('scripts/gen-settings-structure.mjs');
const BOUNDARY = src('docs/reference/packages-apps-settings/BOUNDARY.md');
const MAIN = src('aosp-desktop/js/apps/settings.js');

describe('P1′ 结构标尺定义（6 维，方向与目标守恒）', () => {
  it('维度键固定且元信息完整', () => {
    expect(STRUCTURE_KEYS).toEqual(['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
    for (const k of STRUCTURE_KEYS) {
      expect(STRUCTURE_META[k].label).toBeTruthy();
      expect(['up', 'down']).toContain(STRUCTURE_META[k].direction);
      expect(STRUCTURE_META[k].source).toContain('aosp-desktop');
    }
  });
  it('目标只给有真值依据的维度，其余由基线闸单调守护', () => {
    expect(STRUCTURE_META.S1.target).toBe(3000); // gen-monolith-inventory 既有阈值
    for (const k of ['S3', 'S6']) expect(STRUCTURE_META[k].target).toBe(0);
    // P4′：S2 的页模板内联 style= 迁 CSS 需改 DOM 契约（违反 BOUNDARY §4），
    // 由清零目标精确化为单调守护；自造样式交 S6 独立量，判定更准而非放宽。
    expect(STRUCTURE_META.S2.target).toBeNull();
    expect(STRUCTURE_META.S4.target).toBeNull();
    expect(STRUCTURE_META.S5.target).toBeNull();
  });
  it('状态判定与方向一致（不硬编码「还有未达标」，全达标后可平滑过渡）', () => {
    expect(statusOf('S1', 2999)).toBe('达标');
    expect(statusOf('S1', 3000)).toBe('达标');
    expect(statusOf('S1', 3001)).toBe('收敛中');
    expect(statusOf('S2', 0)).toBe('单调守护'); // P4′ 改单调守护
    expect(statusOf('S4', 99)).toBe('单调守护');
  });
  it('实测值与生成件逐字一致（单真源，禁手改）', () => {
    const { report, values } = buildReport();
    const onDisk = JSON.parse(src('docs/audits/settings-structure.json'));
    expect(onDisk.generator).toBe('scripts/gen-settings-structure.mjs');
    expect(onDisk.dimensions.map((d) => d.value)).toEqual(STRUCTURE_KEYS.map((k) => values[k]));
    expect(onDisk.dimensions.map((d) => d.key)).toEqual(report.dimensions.map((d) => d.key));
    expect(onDisk.totals.dimensions).toBe(STRUCTURE_KEYS.length);
  });
  it('基线文件存在且记录开卡值（只由 --write-baseline 写入）', () => {
    expect(existsSync(join(ROOT, 'scripts/settings-structure-baseline.json'))).toBe(true);
    const b = JSON.parse(src('scripts/settings-structure-baseline.json'));
    const { values } = measure();
    // 基线是「开卡/显式更新水位」，收敛后实测值应只许朝目标方向优于基线（含相等）。
    for (const k of STRUCTURE_KEYS) {
      const dir = STRUCTURE_META[k].direction;
      if (dir === 'down') expect(values[k]).toBeLessThanOrEqual(b.values[k]);
      else expect(values[k]).toBeGreaterThanOrEqual(b.values[k]);
    }
    expect(b.boundary).toContain('BOUNDARY.md');
  });
  it('脚本含 --check 逐字节对账 + 基线回退闸（唯验收）', () => {
    expect(SCRIPT).toContain("process.argv.includes('--check')");
    expect(SCRIPT).toContain('基线回退');
    expect(SCRIPT).toContain('regress.push(');
    expect(SCRIPT).toContain("process.exit(ok ? 0 : 1)");
  });
  it('--check 实跑通过（与 v1162-content-density 同款，CI 的 npx vitest run 即验收）', () => {
    const out = execSync('node scripts/gen-settings-structure.mjs --check', { cwd: ROOT, stdio: 'pipe' }).toString();
    expect(out).toContain('生成件逐字节一致；6 维基线无回退');
  });
  it('自造样式判据不误伤令牌 fallback 与 AOSP17 真值曲线', () => {
    expect(SCRIPT).toContain('TRUTH_EASING');
    expect(SCRIPT).toContain("cubic-bezier\\(\\s*0?\\.05");
    // 主文件的 #9a9b9e / #0b57d0 是 var(--md-*) fallback，判据只数 gradient/shadow/bezier
    expect(SCRIPT).not.toContain('#9a9b9e');
  });
});

describe('P0′ 真源边界（只读通道实证 + 施工硬约束）', () => {
  it('AOSP17 r1/r2 tag SHA 与 commit 元信息在案', () => {
    expect(BOUNDARY).toContain('213829fb67f5e070029e0513a088f31bc8f5c1ed');
    expect(BOUNDARY).toContain('98d97c43ec22');
    expect(BOUNDARY).toContain('b4105a769c098f3a9e80f4f97487cde1118c9ffd');
    expect(BOUNDARY).toContain('f41bf360ab496bb4c018a33f93b74858b8ed223c');
  });
  it('三家镜像与通道限制如实登记（不把通道失败当源端停更）', () => {
    expect(BOUNDARY).toContain('mirrors.bfsu.edu.cn/git/AOSP/platform/packages/apps/Settings.git');
    expect(BOUNDARY).toContain('mirrors.tuna.tsinghua.edu.cn');
    expect(BOUNDARY).toContain('三家都同步了 A17');
    expect(BOUNDARY).toContain('cannot pread pack file');
    expect(BOUNDARY).toContain('early EOF');
  });
  it('四条施工边界：等价搬迁 / 无真源不改真值 / 勾叉保持 / 封存不变', () => {
    expect(BOUNDARY).toContain('只允许等价搬迁');
    expect(BOUNDARY).toContain('无真源不改真值');
    expect(BOUNDARY).toContain('勾叉保持');
    expect(BOUNDARY).toContain('字体/组件封存不变');
    expect(BOUNDARY).toContain('待补真源再解禁');
  });
  it('P1′ 标尺明确不量页面真值（与边界一致）', () => {
    expect(BOUNDARY).toContain('不量页面真值');
    const md = src('docs/audits/settings-structure.md');
    expect(md).toContain('不列入判据的登记项');
    expect(md).toContain('无完整 AOSP17 真源可依');
  });
});

describe('开工前真值零改动守恒', () => {
  it('主文件仍是单一 default 导出，页面数与锚面未变', () => {
    expect(MAIN).toContain('export default settingsApp;');
    expect(MAIN).toContain('const settingsApp = {');
    // 页面 title 数守恒（拆分后允许文件迁移，但总页面数不得凭空增减）
    const titles = (MAIN.match(/^\s*title: '/gm) || []).length;
    expect(titles).toBeGreaterThanOrEqual(37);
  });
  it('双栏导航链与 window 桥等不动清单仍在', () => {
    const two = src('aosp-desktop/js/apps/settings-two-pane.js');
    expect(two).toContain('__settingsTwoPaneMount');
    expect(two).toContain('export function applySearch');
    expect(MAIN).toContain('window.__setSwitchChecked = setSwitchChecked;');
  });
});
