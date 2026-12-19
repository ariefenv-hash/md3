// ==================== tests/helpers/settings-cluster.js — 设置簇聚合读取（P2′ 等价搬迁配套） ====================
// 背景：settings-pages/ 单源搬迁后，页内联脚本文本不再位于 settings.js 本体；既有「源码静态锚」
//   测试原读 settings.js 全文，需改读「设置簇聚合文本」才能保持同一验收语义（内容存在性锚
//   不因文件搬迁而失效，也不是降级断言）。与 gen-settings-structure.mjs 同款全量 readdir，
//   零硬编码文件清单，落盘即被聚合。
// 纪律：只供测试静态锚使用；运行真身仍是 settings.js + settings-pages/*.js 的 ESM 拼接面，
//   本 helper 不参与构建、不注入运行时、不复制任何真值文本。

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @returns {string} settings.js + settings-pages/*.js 全量拼接（顺序稳定：目录名排序） */
export function readSettingsCluster() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const base = join(root, 'aosp-desktop/js/apps');
  const parts = [readFileSync(join(base, 'settings.js'), 'utf8')];
  const dir = join(base, 'settings-pages');
  for (const f of readdirSync(dir).sort()) {
    if (f.endsWith('.js')) parts.push(readFileSync(join(dir, f), 'utf8'));
  }
  return parts.join('\n');
}

/** @returns {string[]} 簇内所有文件相对仓库根的路径（供清单型断言消费） */
export function settingsClusterPaths() {
  const base = 'aosp-desktop/js/apps';
  const out = [`${base}/settings.js`];
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', base, 'settings-pages');
  for (const f of readdirSync(dir).sort()) if (f.endsWith('.js')) out.push(`${base}/settings-pages/${f}`);
  return out;
}
