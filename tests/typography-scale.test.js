// ==================== typography-scale.test.js — T0 排版四轴 + 断点标尺守护 ====================
// A 生成器结构锚 / B 生成件 --check 实跑 / C 开卡自洽与纯函数 / D 基线回退闸负向钩子 / E package 闸
// 本测试刻意不写死开卡水位，全部由生成件读取并做自洽断言（水位动态算术锚范式）。
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { clusterBreakpoints, breakpointGroup, SCALE_KEYS, SCALE_META, ALLOWED_WEIGHTS } from '../scripts/gen-typography-scale.mjs';

const ROOT = join(import.meta.dirname, '..');
const GEN = join(ROOT, 'scripts/gen-typography-scale.mjs');
const JSON_PATH = join(ROOT, 'docs/audits/typography-scale.json');
const MD_PATH = join(ROOT, 'docs/audits/typography-scale.md');
const BASELINE = join(ROOT, 'scripts/typography-scale-baseline.json');
const gen = readFileSync(GEN, 'utf8');
const data = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
const val = (k) => data.dimensions.find((d) => d.key === k)?.value;
const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'));

describe('T0 · A 生成器单真源结构锚', () => {
  it('声明 --check 逐字节对账、基线回退闸与报告级并行段', () => {
    expect(gen).toContain("process.argv.includes('--check')");
    expect(gen).toContain('逐字节一致');
    expect(gen).toContain('基线回退');
    expect(gen).toContain('不进 ITEM_KEYS');
  });
  it('零硬编码清单：全量 readdir + 注释剥离，不读运行时', () => {
    expect(gen).toContain('function listFiles(dir)');
    expect(gen).toContain('function stripComments(text)');
    expect(gen).toContain('静态文本判据不读运行时');
  });
  it('权威口径与四项裁决在场', () => {
    expect(gen).toContain('AUTHORITATIVE_BREAKPOINTS = [600, 840, 1200, 1600]');
    expect(gen).toContain('TRUTH_BREAKPOINT_EXEMPT = 760');
    expect(gen).toContain('ALLOWED_WEIGHTS');
    expect(data.verdicts.emphasized).toContain('不启用');
    expect(data.verdicts.variableAxes).toContain('不接入');
    expect(data.verdicts.breakpoints).toContain('760');
  });
});

describe('T0 · B 生成件对账', () => {
  it('JSON/MD/基线在场且 --check 实跑 rc=0', () => {
    expect(existsSync(JSON_PATH)).toBe(true);
    expect(existsSync(MD_PATH)).toBe(true);
    expect(existsSync(BASELINE)).toBe(true);
    execSync('node scripts/gen-typography-scale.mjs --check', { cwd: ROOT, stdio: 'pipe' });
  });
  it('六维齐全、方向与基线维度一致、状态由目标推导', () => {
    expect(data.dimensions.map((d) => d.key)).toEqual(SCALE_KEYS);
    for (const d of data.dimensions) {
      expect(d.direction).toBe(SCALE_META[d.key].direction);
      expect(d.target).toBe(SCALE_META[d.key].target);
      expect(d.baseline).toBeUndefined(); // 基线不参与生成件，闸可被独立负向验证
      expect(['达标', '收敛中', '单调守护']).toContain(d.status);
      if (d.target !== null) {
        const reached = d.direction === 'down' ? d.value <= d.target : d.value >= d.target;
        expect(d.status).toBe(reached ? '达标' : '收敛中');
      } else expect(d.status).toBe('单调守护');
    }
    expect(data.totals.reached).toBe(data.dimensions.filter((d) => d.status === '达标').length);
  });
  it('基线文件维度与生成器方向表一致', () => {
    expect(Object.keys(baseline.values).sort()).toEqual([...SCALE_KEYS].sort());
    for (const k of SCALE_KEYS) expect(baseline.dimensions[k]).toBe(SCALE_META[k].direction);
  });
  it('拆解量与维度自洽（动态算术锚，不写死开卡数）', () => {    const b = data.breakdown;
    expect(b.files).toBeGreaterThan(0);
    expect(b.sizeUnique).toBe(val('T1'));
    expect(b.strayWeightKinds.reduce((a, x) => a + x.count, 0)).toBe(val('T2'));
    expect(b.tokenDefinitions.length).toBe(val('T3'));
    expect(b.breakpointGroups.length).toBe(val('T4'));
    expect(b.breakpointGroups).toEqual(b.rawBreakpoints.map((x) => x.group));
    expect(val('T6')).toBe(Math.round(b.consumption / b.axisDecl * 100) || 0);
    expect(b.sizeTop.reduce((a, x) => a + x.count, 0)).toBeLessThanOrEqual(b.axisDecl);
  });
});

describe('T0 · C 等效断点聚类纯函数', () => {
  it('max-width 两面归并到 min-width 侧整数代表', () => {
    const { groups, map } = clusterBreakpoints(['599', '600', '759', '759.98', '760', '1023', '1024', '840']);
    expect(groups).toEqual([600, 760, 840, 1024]);
    expect(map.get(breakpointGroup('599'))).toBe(600);
    expect(map.get(breakpointGroup('759.98'))).toBe(760);
    expect(map.get(breakpointGroup('1023'))).toBe(1024);
  });
  it('字重允许集恰为 400/500/700，且开卡越界全部来自数值写法', () => {
    expect([...ALLOWED_WEIGHTS].sort()).toEqual(['400', '500', '700']);
    for (const x of data.breakdown.strayWeightKinds) {
      expect(/^\d+$/.test(x.value)).toBe(true);
      expect(ALLOWED_WEIGHTS.has(x.value)).toBe(false);
    }
  });
  it('不把 760 真值豁免与权威四档混为一谈', () => {
    expect(data.breakdown.authoritative).toEqual([600, 840, 1200, 1600]);
    expect(data.breakdown.truthExempt).toBe(760);
    expect(data.breakdown.breakpointGroups).toContain(760);
  });
});

describe('T0 · D 基线回退闸负向钩子', () => {
  it('注入 down 维更小 / up 维更大的假基线不改变 rc=0，注入回退基线即非零', () => {
    const raw = readFileSync(BASELINE, 'utf8');
    const b = JSON.parse(raw);
    let failed = false;
    try {
      // 朝目标方向的假基线（down 更小 / up 更大）应放行
      for (const k of SCALE_KEYS) {
        const dir = SCALE_META[k].direction;
        b.values[k] = val(k) + (dir === 'down' ? 10 : -10);
      }
      writeFileSync(BASELINE, JSON.stringify(b, null, 2) + '\n');
      execSync('node scripts/gen-typography-scale.mjs --check', { cwd: ROOT, stdio: 'pipe' });
      // 反向：down 维回退（基线小于当前）应判红
      b.values.T1 = val('T1') - 1;
      writeFileSync(BASELINE, JSON.stringify(b, null, 2) + '\n');
      try { execSync('node scripts/gen-typography-scale.mjs --check', { cwd: ROOT, stdio: 'pipe' }); }
      catch { failed = true; }
    } finally { writeFileSync(BASELINE, raw); }
    expect(failed).toBe(true);
    execSync('node scripts/gen-typography-scale.mjs --check', { cwd: ROOT, stdio: 'pipe' });
  }, 60000);
});

describe('T0 · E package 挂闸', () => {
  it('check:typography 指向生成器 --check', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.scripts['check:typography']).toBe('node scripts/gen-typography-scale.mjs --check');
  });
});
