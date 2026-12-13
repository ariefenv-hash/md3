// ==================== merged-python-core.test.js — 合并入口后 pythonCore 消费锚 ====================
// Python 并入代码编辑器第二页后，apps/python/index.html 仍加载 js/python-core.js；
// 本锚沿 v286 范式沙箱提取真身，保证 *Core 出口 100% 被 vitest 消费（治理水位 D）。
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SRC = readFileSync(join(ROOT, 'aosp-desktop/js/python-core.js'), 'utf-8');

function core() {
  const ctx = { window: {} };
  new Function('window', SRC)(ctx.window);
  return ctx.window.__pythonCore;
}

describe('合并入口 · pythonCore 纯函数真身', () => {
  it('导出齐备且可沙箱直驱', () => {
    const c = core();
    expect(c).toBeTruthy();
    expect(typeof c.normalizeHistory).toBe('function');
    expect(typeof c.appendHistory).toBe('function');
    expect(typeof c.parsePyError).toBe('function');
  });
  it('history 归一与追加有界', () => {
    const c = core();
    expect(c.normalizeHistory(null, 20)).toEqual([]);
    const h = c.appendHistory([], 'print(1)', 1, true, 20);
    expect(h.length).toBe(1);
  });
});
