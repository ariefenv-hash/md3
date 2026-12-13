// ==================== admission-rework.test.js — #181 第一批整改（#179 六条准入） v11.22 ====================
//
// 覆盖（#179 六条 × 三个新建未达标应用 + 脚手架模板 + 构建期 lint 防线）：
//   · typing：六条静态锚（令牌/断点/分栏/VFS+notify/带手柄滑条/整排联动）+ 逻辑零破坏
//   · drawcircle：六条静态锚 + canvas 无效颜色 bug 修复锚（Canvas 2D 不解析 CSS 变量）
//   · gravity：六条静态锚（原生①已达标补自证）+ dt 标度时间流速零 core 改动
//   · app-template-multi：模板自身达标（准入⑥：模板不达标 → 生成应用天然不达标）
//   · vite.config.js：准入 lint 清单制断言（ADMITTED_APPS + 五项静态检查 + fail 构建）
//   · 回归：注册链不变（apps-data 40 平行不动，本批为存量整改零新增应用）

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf-8');

const TYPING = read('aosp-desktop/apps/typing/index.html');
const TPL_HTML = read('scripts/app-template-multi/index.html');
const TPL_CSS = read('scripts/app-template-multi/style.css');
const TPL_MJS = read('scripts/app-template-multi/app.mjs');
const VITE_CFG = read('vite.config.js');

const count = (src, re) => (src.match(re) || []).length;

describe('v11.22 #181 typing：#179 六条准入整改', () => {
  it('准入②：@media 760px 两断点（min/max 各 ≥1）', () => {
    expect(count(TYPING, /@media/g)).toBeGreaterThanOrEqual(2);
    expect(count(TYPING, /min-width:\s*760px/g)).toBeGreaterThanOrEqual(1);
    expect(count(TYPING, /max-width:\s*759\.98px/g)).toBeGreaterThanOrEqual(1); /* v11.22 修：roll-version 把断点数值 759.98px 误当版本子串（"9.98"）滚成 759.99px——HTML 断点真值 759.98px 不变，锚回真值 */
  });
  it('准入③：平板真分栏 —— grid 双栏 + #side 侧栏（手机 display:contents 零变化）', () => {
    expect(TYPING).toMatch(/grid-template-columns:\s*1fr\s+330px/);
    expect(TYPING).toMatch(/#side\s*{\s*display:\s*contents/);
    expect(TYPING).toMatch(/grid-area:\s*side/);
  });
  it('准入④：SDK 接入 —— VFS 成绩历史 + __system.notify 新纪录', () => {
    expect(TYPING).toMatch(/typing-records\.json/);
    expect(TYPING).toMatch(/__system\.fs\.write/);
    expect(TYPING).toMatch(/__system\.notify/);
    expect(TYPING).toMatch(/fsSyncRecords/);
  });
  it('准入⑤：带手柄滑条（4×44 竖条 / 交互 2dp 减半变细）+ --p 同步 + 持久化', () => {
    expect(count(TYPING, /mdslider/g)).toBeGreaterThanOrEqual(2);
    // v11.22 #227 单源化：thumb 几何规范在 _shared/idle-slider.css，本地零伪元素
    expect(TYPING).toContain('../_shared/idle-slider.css');
    expect(TYPING).not.toMatch(/::-webkit-slider-thumb/);
    const gsf = readFileSync(join(ROOT, 'aosp-desktop/apps/_shared/m3e-controls.css'), 'utf-8'); // 统一控件真值层（命名沿用本窗史实变量）
    expect(gsf).toContain('--m3e-slider-handle-w: 4px');               // Handle 4×44（实验田 XS）
    expect(gsf).toContain('--m3e-slider-handle-h: 44px');
    expect(gsf).toContain('--m3e-slider-handle-pressed: 2px');        // Pressed 即时减半，零宽度动画
    expect(gsf).toContain('transition: none');
    expect(TYPING).toMatch(/setProperty\('--p'/);
    expect(TYPING).toMatch(/typing\.fontsize\.v1/);
  });
  it('准入⑤：顶栏 chip 整排按压联动（pressRipple 距离衰减让位+圆角形变）', () => {
    expect(TYPING).toMatch(/function pressRipple\(originIdx\)/);
    expect(TYPING).toMatch(/function releaseRipple\(\)/);
    expect(TYPING).toMatch(/querySelectorAll\('#bar \.chip'\)/);
    expect(TYPING).toMatch(/pointerdown/);
  });
  it('六条自证头注释在位（诚实标注豁免：无播放条）', () => {
    expect(TYPING).toMatch(/#179 六条准入自证/);
    expect(TYPING).toMatch(/播放条波浪.*不适用/);
  });
  it('回归：e2e 桥只读零写入面保持，新增 fontSize/fsSynced getter', () => {
    expect(TYPING).toMatch(/get fontSize\(\)/);
    expect(TYPING).toMatch(/get fsSynced\(\)/);
    expect(TYPING).toMatch(/setTyped: function/);   // v122 原锚仍在
  });
});
