// ==================== clock93-aosp17-truth.test.js — 9.3 真值形态守护（AOSP17 基准） ====================
// 真值：gastown93 arsc93-full.tsv / axml-all93.txt（material_timepicker_dialog res/cv.xml、
// material_timepicker res/A0.xml、material_clock_display res/611.xml、
// material_clock_period_toggle res/2n.xml、CitiesActivity cities_activity_title）。
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = process.cwd();
const read = (p) => readFileSync(join(ROOT, p), 'utf-8');
const APP = () => read('aosp-desktop/apps/clock-app/app.mjs');
const HTML = () => read('aosp-desktop/apps/clock-app/index.html');
const CORE = () => read('aosp-desktop/apps/clock-app/clock93-core.mjs');

describe('9.3 时间选择器：逐值真源形态', () => {
  it('标题 = material_timepicker_select_time zhCN「选择时间」，非自造「设置时间」', () => {
    expect(CORE()).toContain("pickerTitle: '选择时间'");
    expect(CORE()).not.toContain("pickerTitle: '设置时间'");
  });
  it('AM/PM = material_timepicker_am/pm zhCN，竖向 52×98dp toggle', () => {
    expect(CORE()).toContain("am: '上午'");
    expect(CORE()).toContain("pm: '下午'");
    const css = HTML();
    expect(css).toContain('flex: 0 0 52px');
    expect(css).toContain('height: 98px');
    expect(css).toContain('flex-direction: column');
  });
  it('clock_size 256dp / hand 2dp / 中心点 4dp / 双字段 96×80dp', () => {
    expect(HTML()).toContain('min(256px, 70vw)');
    expect(HTML()).toContain('stroke-width: 2;');
    expect(HTML()).toContain('width: 96px; height: 80px;');
    expect(APP()).toContain('r="4" class="g93-tp-pin"');
    expect(APP()).toContain('viewBox="0 0 256 256"');
    expect(HTML()).toContain('stroke-width: 2;');
  });
  it('时/分 pill 退役，改点 display 字段；选择器走居中 dialog', () => {
    expect(APP()).not.toContain('g93-tp-units');
    expect(APP()).toContain('id="tpHourField"');
    expect(APP()).toContain("{ variant: 'dialog' }");
  });
  it('城市页 = cities_activity_title「城市」+ 全屏 Activity，菜单补 [hidden]', () => {
    expect(APP()).toContain('openSheet(C.CITY_STRINGS.citiesTitle');
    expect(APP()).toContain("variant: 'fullscreen'");
    expect(HTML()).toContain('.g93-city-popup[hidden] { display: none; }');
  });
});
