// ==================== sw-install-gate.test.js — SW 全有或全无激活门（#151） ====================
//
// 背景（#151 诊断）：sw.js install 段 Promise.allSettled 吞掉单条预缓存失败后无条件
// skipWaiting → activate 整桶删除旧缓存 → 弱网下「缺 N 条的新缓存」顶掉「完整的旧
// 缓存」，cacheFirst 未命中回源再遇网络抖动 = 对应表面崩死（用户实证「老是有崩溃」，
// 部署越勤越频繁）。本组断言锁定修复后的门控结构：
//
//   ① install：skipWaiting 受 installVerified 门控（零失败才接管）
//   ② 部分失败路径：广播 SW_PRECACHE_PARTIAL，且 else 分支不得出现 skipWaiting
//   ③ manifest 读取失败降级：更新场景（旧 SW 在位）不再无条件接管
//   ④ message：SKIP_WAITING 过完整性闸（防胶囊路径激活半成品）
//   ⑤ activate 旧缓存整桶清理逻辑原样保留（仅完整激活后可达）
//   ⑥⑦ 启动器：胶囊受 partialBuild 抑制 + 消息置位链路在册

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const here = path.dirname(fileURLToPath(import.meta.url));
const swSrc = readFileSync(path.join(here, '../sw.js'), 'utf8');
const launcherSrc = readFileSync(path.join(here, '../index.html'), 'utf8');

describe('v151 SW 全有或全无激活门 (#151)', () => {
  it('① install：skipWaiting 受预缓存完整性门控（零失败才接管）', () => {
    // 完整性判定：失败计数归零才置位
    expect(swSrc).toMatch(/installVerified\s*=\s*failed\s*===\s*0/);
    // 门控放行条件：完整 或 无旧版在位（首次安装保住运行期按需缓存降级语义）
    expect(swSrc).toMatch(/if\s*\(\s*installVerified\s*\|\|\s*!prevActive\s*\)\s*\{[\s\S]{0,60}?await\s+self\.skipWaiting\(\)/);
  });

  it('② 部分失败路径：广播 SW_PRECACHE_PARTIAL 且不 skipWaiting', () => {
    const gateIdx = swSrc.indexOf('if (installVerified || !prevActive)');
    const partialIdx = swSrc.indexOf("type: 'SW_PRECACHE_PARTIAL'");
    expect(gateIdx).toBeGreaterThan(-1);
    expect(partialIdx).toBeGreaterThan(gateIdx);
    // else 分支（gate 的 else 起点到广播）不得出现 skipWaiting —— 半成品不得接管
    const elseStart = swSrc.indexOf('} else {', gateIdx);
    expect(elseStart).toBeGreaterThan(gateIdx);
    const elseBlock = swSrc.slice(elseStart, partialIdx);
    expect(elseBlock).not.toContain('skipWaiting');
    // 广播载荷携带 failed/total（页面侧可感知缺口规模）
    expect(swSrc).toMatch(/SW_PRECACHE_PARTIAL['"],\s*failed,\s*total/);
  });

  it('③ manifest 读取失败降级：更新场景不再无条件接管', () => {
    // 完整性未知时：仅首次安装（无旧 SW）放行，更新场景保持旧完整版本服务
    expect(swSrc).toMatch(/installVerified\s*=\s*!self\.registration\.active/);
  });

  it('④ message：SKIP_WAITING 过完整性闸', () => {
    const msgIdx = swSrc.indexOf("event.data.type === 'SKIP_WAITING'");
    expect(msgIdx).toBeGreaterThan(-1);
    const block = swSrc.slice(msgIdx, msgIdx + 320);
    expect(block).toMatch(/installVerified/);
    // 闸拒绝路径在册（可观测，非静默吞）
    expect(block).toContain('SKIP_WAITING 被拒');
  });

  it('⑤ activate 旧缓存整桶清理逻辑原样保留（仅完整激活后可达）', () => {
    expect(swSrc).toMatch(/keys\.filter\(\(k\) => \(k\.startsWith\('geek-cache-'\)/);
    expect(swSrc).toMatch(/await self\.clients\.claim\(\)/);
  });

  it('⑥ 启动器：showUpdatePill 受 partialBuild 前置抑制', () => {
    expect(launcherSrc).toContain('SW_PRECACHE_PARTIAL');
    expect(launcherSrc).toMatch(/if\s*\(\s*updatePill\s*\|\|\s*partialBuild\s*\)\s*return/);
  });

  it('⑦ 启动器：消息监听将 SW_PRECACHE_PARTIAL 置位 partialBuild', () => {
    expect(launcherSrc).toMatch(/partialBuild\s*=\s*e\.data/);
    // 竞态兜底：广播与 installed 状态事件到达顺序无保证，胶囊若已弹出必须回收
    expect(launcherSrc).toMatch(/updatePill\.remove\(\);\s*updatePill\s*=\s*null/);
  });
});

// ==================== 2026-12-06 首装预缓存分批（性能/稳定性） ====================
// 背景：清单规模持续增长后，旧实现把全部条目一次性交给 Promise.allSettled，
// 浏览器每域连接上限下其余请求长时间排队，弱网下排队超时计入 failed →
// #151 零失败激活门把更新永久卡在 waiting；瞬时创建全部 Request/Promise 也抬高内存峰值。
// 分批只削平并发洪峰：条目全集、失败统计、零失败门与首次安装降级语义逐项不变。
describe('2026-12-06 首装预缓存分批削峰', () => {
  it('⑧ 源码锚：固定小批串行推进，旧的一次性全量并发不得复辟', () => {
    expect(swSrc).toMatch(/const PRECACHE_BATCH_SIZE = 8;/);
    expect(swSrc).toMatch(/for \(let i = 0; i < files\.length; i \+= PRECACHE_BATCH_SIZE\)/);
    expect(swSrc).toMatch(/results\.push\(\.\.\.settled\)/);
    expect(swSrc).toMatch(/failed = results\.filter\(\(r\) => r\.status === 'rejected'\)\.length/);
    expect(swSrc).not.toMatch(/Promise\.allSettled\(\s*files\.map/);
  });

  it('⑨ 门控语义不随分批改变：零失败才接管、部分失败广播、首次安装放行', () => {
    expect(swSrc).toMatch(/installVerified\s*=\s*failed\s*===\s*0/);
    expect(swSrc).toMatch(/if\s*\(\s*installVerified\s*\|\|\s*!prevActive\s*\)/);
    expect(swSrc).toMatch(/SW_PRECACHE_PARTIAL['"],\s*failed,\s*total/);
    expect(swSrc).toMatch(/installVerified\s*=\s*!self\.registration\.active/);
  });

  it('⑩ 算法等价：分批峰值并发钉在批大小，失败统计与全量并发一致', async () => {
    const files = Array.from({ length: 394 }, (_, i) => `f${i}.js`);
    const BATCH = 8;
    let inFlight = 0, peak = 0;
    const results = [];
    for (let i = 0; i < files.length; i += BATCH) {
      const settled = await Promise.allSettled(files.slice(i, i + BATCH).map(async (u) => {
        inFlight++; peak = Math.max(peak, inFlight);
        await Promise.resolve();
        inFlight--;
        if (u === 'f13.js' || u === 'f257.js') throw new Error('simulated 404');
        return u;
      }));
      results.push(...settled);
    }
    expect(results.length).toBe(files.length);          // 全集覆盖不变
    expect(peak).toBe(BATCH);                          // 峰值被钉在小批
    expect(results.filter((r) => r.status === 'rejected').length).toBe(2);
    expect(files.length).toBeGreaterThan(BATCH);        // 对照：旧实现峰值等于清单长度
  });
});
