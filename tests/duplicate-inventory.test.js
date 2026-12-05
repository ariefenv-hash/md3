// ==================== duplicate-inventory.test.js — #269 同内容多副本守护（R156 窗 · v11.50 零滚版卷） ====================
// 常青命名（#291 §1 裁决 · 2026-11-13 改名批）：本文件测的是「新增同内容组即拦截」的**活行为闸**
// （B1 组清单守恒 / B2 生成器 --check / C1 零时间戳），不是交付时点快照 → 去 vNNN- 前缀、**不标 @snapshot**。
// 旧名 v269-duplicates.test.js 见 docs/HANDOFF.md / docs/worklog.md 史实注记（#205 注释即锚，不原地改写）。
//
// 承 #269 处置①「CI 加同 md5 多副本检测（超出 N 份同名同内容文件即警告清单化）」+③「若已有更多此类副本一并清单化」：
// 历史：v11.50 盘面唯一多副本组 m3e-mini.js×3（apps/_shared + messages + translate，21,411B 逐字节相同）。
// #268 组件统一化（v11.61 窗）：处置②落定路线 a —— messages/translate 本地副本退役改 ../_shared 相对引用
// （与其余 _shared 脚本同路径范式），组清单归零；本文件守护「副本不复活 + 新增组先登记」两闸。
// 本文件即「清单化+增量拦截」闸：新增同内容组必须先在 #269 登记、扩 KNOWN_GROUPS 白名单、
// 随卷再生生成件后放行（#272 F2 终态值锚演进先例同律）。

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const INV = JSON.parse(readFileSync(join(ROOT, 'docs/audits/duplicate-inventory.json'), 'utf-8'));

// 已知同内容组白名单（sha256）：新增组即红——红=提醒先登记 #269 再扩此清单（增量拦截语义）
// #268 副本收敛后现值 = 空组清单（历史 m3e-mini×3 组已退役，见上头注）
const KNOWN_GROUPS = [];
// #268 负向锚：退役副本路径不复活（双写不复活先例 chess-a11y-core 同律）
const RETIRED_COPIES = [
  'aosp-desktop/apps/messages/m3e-mini.js',
  'aosp-desktop/apps/translate/m3e-mini.js',
];

const readOrThrow = (p) => readFileSync(join(ROOT, p), 'utf-8');

describe('#269 同内容多副本清单（duplicate-inventory 单真源 · #268 收敛后空盘守护）', () => {
  it('A1 副本不复活：messages/translate 本地 m3e-mini 退役路径零残留', () => {
    for (const p of RETIRED_COPIES) {
      expect(() => readOrThrow(p), `${p} 副本不复活（单源 _shared）`).toThrow();
    }
  });

  it('A2 单源在位：_shared/m3e-mini.js 引擎真身 + 双应用 ../_shared 相对引用', () => {
    expect(readOrThrow('aosp-desktop/apps/_shared/m3e-mini.js')).toContain('__m3eMini');
    expect(readOrThrow('aosp-desktop/apps/messages/index.html')).toContain('<script src="../_shared/m3e-mini.js"></script>');
    expect(readOrThrow('aosp-desktop/apps/translate/index.html')).toContain('<script src="../_shared/m3e-mini.js"></script>');
  });

  it('B1 组清单守恒：全库同内容组 sha256 集合 === KNOWN_GROUPS（新增组即红=先登记后放行）', () => {
    expect(INV.groups.map((x) => x.hash).sort()).toEqual([...KNOWN_GROUPS].sort());
  });

  it('B2 生成器 --check 闸零失配（逐字节可重现，单真源禁手改）', () => {
    const res = execFileSync('node', ['scripts/gen-duplicate-inventory.mjs'], { cwd: ROOT, encoding: 'utf-8', timeout: 60000 });
    expect(res).toContain('--check OK');
  });

  it('C1 逐字节可重现负向锚：登记件零时间戳字段（R155 vendor-audit 先例同律）', () => {
    expect(JSON.stringify(INV)).not.toMatch(/generatedAt|createdAt|timestamp/i);
  });
});
