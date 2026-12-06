// ==================== md3-tokens.test.js — v7.26 MD3 统一令牌层一致性 ====================
//
// 校验「单一真源」三方一致：
//   1. apps/_shared/md3-tokens.css 暗色基线公式 ≡ theme-engine.generateMD3CssTokens(hue,'dark')
//   2. 共享层 [data-theme-mode="light"] ≡ generateMD3CssTokens(hue,'light')
//      ≡ css/theme-mode.css body.light-theme（宿主浅色公式逐字一致）
//   3. --md-sys-color-* 别名一一对应规范名
//   4. 全部 21 个 iframe 应用挂载共享层，且不再以自建定义遮蔽规范令牌名
//   5. 独立打开跟随系统外观分支存在且被 :not([data-theme-mode]) 防双重生效

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateMD3CssTokens } from '../aosp-desktop/js/theme-engine.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sharedCss = readFileSync(join(root, 'aosp-desktop/apps/_shared/md3-tokens.css'), 'utf-8');
const modeCss = readFileSync(join(root, 'aosp-desktop/css/theme-mode.css'), 'utf-8');

/** 从 CSS 文本中提取某块内的令牌映射 */
function extractTokens(blockCss) {
  const map = {};
  const re = /(--[a-z0-9-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = re.exec(blockCss))) map[m[1].trim()] = m[2].trim();
  return map;
}

/**
 * 公式归一化：语法形式不同（引擎=代入色相的逗号旧语法 hsl(215, 82%, 36%)；
 * 共享层=var 引用的空格新语法 hsl(var(--md-h) 82% 36%)），语义一致才算一致。
 * 归一：代入 hue → 求值 calc(N + 60) → 逗号转空格。
 */
function normalize(value, hue) {
  return value
    .replace(/var\(--md-h\)/g, String(hue))
    .replace(/calc\((\d+)\s*\+\s*(\d+)\)/g, (_, a, b) => String((Number(a) + Number(b)) % 360))
    .replace(/hsl\(([^)]*)\)/g, (_, inner) => `hsl(${inner.replace(/,/g, ' ').replace(/\s+/g, ' ').trim()})`)
    .replace(/\s+/g, ' ')
    .trim();
}

/** generateMD3CssTokens 输出 → 令牌映射 */
function engineTokens(hue, mode) {
  return extractTokens(generateMD3CssTokens(hue, mode));
}

const sharedDark = extractTokens(sharedCss.match(/:root\s*\{([\s\S]*?)\}/)[1].replace(/\/\*[\s\S]*?\*\//g, ''));
const sharedLightMatch = sharedCss.match(/:root\[data-theme-mode="light"\]\s*\{([\s\S]*?)\}/);
const sharedLight = extractTokens(sharedLightMatch[1]);
const hostLight = extractTokens(modeCss.match(/body\.light-theme\s*\{([\s\S]*?)\}/)[1]);

describe('v7.26 共享令牌层 ↔ 主题引擎（暗色基线）', () => {
  it('暗色公式与 generateMD3CssTokens(hue, dark) 语义一致（归一化后逐字对照）', () => {
    const HUE = 215;
    const eng = engineTokens(HUE, 'dark');
    for (const [k, v] of Object.entries(eng)) {
      expect(normalize(sharedDark[k], HUE), `令牌 ${k}`).toBe(normalize(v, HUE));
    }
    expect(Object.keys(eng).length).toBeGreaterThan(20);
  });

  it('引擎暗色输出随色相变化（Material You 动态取色）', () => {
    const a = engineTokens(120, 'dark');
    const b = engineTokens(300, 'dark');
    expect(a['--md-primary']).not.toBe(b['--md-primary']);
    expect(a['--md-surface']).not.toBe(b['--md-surface']);
  });
});

describe('v7.26 浅色方案三方一致', () => {
  it('共享层浅色 ≡ generateMD3CssTokens(hue, light)', () => {
    const HUE = 215;
    const eng = engineTokens(HUE, 'light');
    for (const [k, v] of Object.entries(eng)) {
      if (!(k in sharedLight)) continue; // 浅色块合法地不重复定义 --md-h 等继承令牌
      expect(normalize(sharedLight[k], HUE), `令牌 ${k}`).toBe(normalize(v, HUE));
    }
  });

  it('共享层浅色 ≡ 宿主 theme-mode.css body.light-theme（共同维护的公式不漂移）', () => {
    // 宿主侧浅色块未覆盖的令牌（如 --md-tertiary 基色）跳过，只比对两边都定义的
    let compared = 0;
    for (const [k, v] of Object.entries(hostLight)) {
      if (k in sharedLight) {
        expect(normalize(sharedLight[k], 215), `令牌 ${k}`).toBe(normalize(v, 215));
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(10);
  });
});

describe('v7.26 官方全名别名（--md-sys-color-* → 规范名）', () => {
  it('别名一一映射到对应规范角色', () => {
    const aliases = {
      '--md-sys-color-primary': '--md-primary',
      '--md-sys-color-on-primary': '--md-on-primary',
      '--md-sys-color-primary-container': '--md-primary-container',
      '--md-sys-color-on-primary-container': '--md-on-primary-container',
      '--md-sys-color-secondary': '--md-secondary',
      '--md-sys-color-secondary-container': '--md-secondary-container',
      '--md-sys-color-tertiary': '--md-tertiary',
      '--md-sys-color-tertiary-container': '--md-tertiary-container',
      '--md-sys-color-surface': '--md-surface',
      '--md-sys-color-on-surface': '--md-on-surface',
      '--md-sys-color-surface-container': '--md-surface-container',
      '--md-sys-color-surface-container-high': '--md-surface-container-high',
      '--md-sys-color-surface-container-highest': '--md-surface-container-highest',
      '--md-sys-color-on-surface-variant': '--md-on-surface-variant',
      '--md-sys-color-outline': '--md-outline',
      '--md-sys-color-outline-variant': '--md-outline-variant',
      '--md-sys-color-error': '--md-error',
      '--md-sys-color-on-error': '--md-on-error',
      // 规范已弃用角色（Flutter ColorScheme 3.18 起废弃 background → surface）
      '--md-sys-color-background': '--md-surface',
      '--md-sys-color-on-background': '--md-on-surface',
    };
    for (const [alias, canon] of Object.entries(aliases)) {
      expect(sharedDark[alias], `别名 ${alias}`).toBe(`var(${canon})`);
    }
  });
});

describe('v7.26 全部 iframe 应用接入共享令牌层', () => {
  const appsDir = join(root, 'aosp-desktop/apps');

  function iframeApps() {
    return readdirSync(appsDir, { withFileTypes: true })
      .filter(d => d.isDirectory() && d.name !== '_shared' && existsSync(join(appsDir, d.name, 'index.html')))
      .map(d => d.name)
      .sort();
  }

  it('全部 iframe 应用挂载 _shared/md3-tokens.css（v8.55 #62 driving 入列）', () => {
    const apps = iframeApps();
    expect(apps.length).toBe(41); // v11.50 #132：40 → 41（chess 上户）
    for (const app of apps) {
      const html = readFileSync(join(appsDir, app, 'index.html'), 'utf-8');
      expect(html.includes('../_shared/md3-tokens.css'), `${app} 未挂载共享令牌层`).toBe(true);
    }
  });

  it('无应用以自建定义遮蔽规范令牌名（单一真源）', () => {
    const CANON = /^\s*--md-(primary|on-primary|primary-container|on-primary-container|secondary|on-secondary|secondary-container|on-secondary-container|tertiary|on-tertiary|tertiary-container|on-tertiary-container|surface|surface-dim|surface-bright|surface-container-lowest|surface-container-low|surface-container|surface-container-high|surface-container-highest|on-surface|on-surface-variant|outline|outline-variant|scrim|accent|accent-container|error|on-error|error-container|on-error-container|success|on-success|warning)\s*:\s*(?!var\()/;
    for (const app of iframeApps()) {
      const html = readFileSync(join(appsDir, app, 'index.html'), 'utf-8');
      for (const rb of html.matchAll(/:root\s*\{([^}]*)\}/g)) {
        for (const ln of rb[1].split('\n')) {
          if (CANON.test(ln)) {
            throw new Error(`${app} 遮蔽规范令牌: ${ln.trim().slice(0, 60)}`);
          }
        }
      }
    }
  });

  it('浅色跟随分支存在且被 :not([data-theme-mode]) 守卫（宿主接管后不双重生效）', () => {
    expect(sharedCss.includes('@media (prefers-color-scheme: light)')).toBe(true);
    expect(sharedCss.includes(':root:not([data-theme-mode])')).toBe(true);
  });
});

// ==================== 2026-12-06 视觉样式来源统一（用户指令） ====================
// 此前「三方一致」只校验了 共享层 / theme-engine / theme-mode，漏掉第四方
// css/md3-theme.css :root —— 实测 27 个 --md-* 角色与共享层逐值漂移（如 primary
// 80%32% vs 82%36%），宿主外壳与 iframe 子应用颜色割裂。本组把第四方钉死。

describe('v12.06 视觉样式唯一真源（AOSP17 · drop-in 关键文件接入）', () => {
  const R = (f) => readFileSync(join(root, f), 'utf-8');
  const rootMap = (css) => {
    const i = css.indexOf(':root');
    const j = css.indexOf('{', i);
    const k = css.indexOf('\n}', j);
    const out = {};
    for (const m of css.slice(j + 1, k).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      out[m[1]] = m[2].trim();
    }
    return out;
  };

  it('宿主 css/md3-theme.css :root 与共享层逐字同值（27 个漂移角色已对齐）', () => {
    const host = rootMap(R('aosp-desktop/css/md3-theme.css'));
    const shared = rootMap(R('aosp-desktop/apps/_shared/md3-tokens.css'));
    const drift = Object.keys(host).filter((k) => shared[k] !== undefined && host[k] !== shared[k]);
    expect(drift).toEqual([]);
    // 抽样钉死最关键的四个角色（防止整组断言被空对象绕过）
    expect(host['--md-primary']).toBe('hsl(var(--md-h) 82% 36%)');
    expect(host['--md-surface']).toBe('hsl(var(--md-h) 18% 8%)');
    expect(host['--md-outline']).toBe('hsl(var(--md-h) 10% 48%)');
  });

  it('aosp/visual-tokens.js 是唯一出口：只转出 6 条既有实现线，不自造数值', () => {
    const vt = R('aosp-desktop/js/aosp/visual-tokens.js');
    expect(vt).toContain("export const CSS_TOKEN_SOURCE = 'apps/_shared/md3-tokens.css'");
    expect(vt).toContain("export const AOSP17_BASELINE = 'android-17.0.0_r1@94b4c163'");
    // 2026-12-06 二次收紧：「只选取必要的」→ 出口只保留 UI 真正消费的既有唯一实现线
    for (const mod of ['monet.js', 'theme-color.js', 'interpolators.js', 'ripple-engine.js']) {
      expect(vt).toContain(`from './${mod}'`);
    }
    expect(vt).toContain("from '../spring.js'"); // 首版出口漏登记的弹簧物理实现线
    // 头注会记录「已退役」的历史（必要的可追溯性），只核代码面不得再引用
    const vtCode = vt.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    for (const dead of ['monet-style-spec', 'material-shapes', 'spring-presets', 'm3-spring-spec']) {
      expect(vtCode, dead).not.toContain(dead);
    }
    // 出口只 re-export 真值，不定义新色板（hsl/hex）或新时长（≥4 位 ms）常量；
    // DEFAULT_SEED_HUE = 215 是 CSS :root --md-h 的登记转出，不是自造值。
    expect(vt).not.toMatch(/export const [A-Z_]+\s*=\s*(?:hsl|#[0-9a-f]{3,}|\d{4,})/i);
    expect(vt).toContain('export const DEFAULT_SEED_HUE = 215');
    expect(rootMap(R('aosp-desktop/apps/_shared/md3-tokens.css'))['--md-h']).toBe('215');
  });

  it('全站 sparkle 统一 AOSP17 0x8dffffff；旧 0xE6FFFFFF(0.9) 代码面零残留', () => {
    const files = [
      'aosp-desktop/js/ripple-fx.js',
      'aosp-desktop/js/aosp/expressive-ripple.js',
      'aosp-desktop/js/m3-controls.js',
      'aosp-desktop/apps/_shared/m3e-ripple.js',
    ];
    for (const f of files) {
      const src = R(f);
      // 注释里「已退役」的说明允许出现旧值字面，代码面（非 // 或 * 开头）不得出现
      const codeLines = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l));
      expect(codeLines.join('\n'), f).not.toContain('0xE6FFFFFF');
      expect(codeLines.join('\n'), f).not.toContain('[1, 1, 1, 0.90]');
    }
    expect(R('aosp-desktop/js/ripple-fx.js')).toContain('AOSP_SPARKLE_ALPHA');
    expect(R('aosp-desktop/js/aosp/expressive-ripple.js')).toContain('sparkleColor = AOSP_SPARKLE_COLOR');
  });

  it('字体本轮未接入（用户「字体后续再说」）：无字体组件、字体 @import 未动', () => {
    for (const f of ['OnlineFontLibrary.tsx', 'VariableFontPlayground.tsx']) {
      expect(existsSync(join(root, 'aosp-desktop/js/aosp', f))).toBe(false);
    }
    expect(R('aosp-desktop/apps/_shared/md3-tokens.css')).toContain('@import url');
    expect(R('aosp-desktop/js/aosp/visual-tokens.js')).toContain('字体不在本轮范围');
  });

  it('「只选取必要的」：4 组 UI 零消费的 drop-in 接入件全仓零残留', () => {
    const dead = ['material-shapes', 'monet-style-spec', 'spring-presets', 'm3-spring-spec'];
    for (const n of dead) {
      expect(existsSync(join(root, 'aosp-desktop/js/aosp', n + '.js')), n + ' 源码').toBe(false);
      expect(existsSync(join(root, 'dist/aosp-desktop/js/aosp', n + '.js')), n + ' dist').toBe(false);
      expect(R('dist/precache-manifest.json'), n + ' precache').not.toContain(n);
      const vtCode = R('aosp-desktop/js/aosp/visual-tokens.js')
        .split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
      expect(vtCode, n + ' 出口代码面').not.toContain(n);
    }
    // 为已退役接入件补的两条零消费别名也一并退役
    const itp = R('aosp-desktop/js/aosp/interpolators.js');
    expect(itp).not.toContain('BACK_PROGRESS_INTERPOLATOR');
    expect(itp).not.toContain('EMPHASIZED_INTERPOLATOR');
  });

  it('UI 样式来源地图逐类登记完整，组件级场景值显式豁免（不假装不存在）', () => {
    const vt = R('aosp-desktop/js/aosp/visual-tokens.js');
    for (const k of ['色板', '形状 / 圆角', 'JS 动效曲线', '弹簧物理', '涟漪',
      '状态层', '字体', '组件级场景值', '唯一来源逐类登记']) {
      expect(vt, k).toContain(k);
    }
    // CSS 令牌层确实持有地图里登记的各类令牌组
    const css = R('aosp-desktop/apps/_shared/md3-tokens.css');
    for (const t of ['--md-r-sm', '--md-duration-short', '--md-easing-emphasized',
      '--md-state-hover', '--md-shadow-1']) {
      expect(css, t).toContain(t);
    }
  });
});
