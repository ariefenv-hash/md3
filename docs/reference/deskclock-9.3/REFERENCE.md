# deskclock 9.3（1003616371）真值挖掘考证（#330 · 2026-11-29）

> 包：com.google.android.deskclock_9.3 APKMirror apkm（base md5 `9865654b1fbfd19386cf398fc1331f7e`，
> split hdpi/xxhdpi/xxxhdpi；base 1625 条目，resources.arsc 8,867,068 B）。
> 解析链：自制 arsc-dump2（109,910 条资源映射 + 全局池解引用）+ arsc-bag（1,874 style bag
> 展开 10,126 行）+ axml-dump（119 关键实体文本化）。旧版（10.5/9bdbc8f5）对照留存 apk-mining/。

## 发现一：可变字体 = GMS Provider 拉取 + 轴预设 profile（非内置字体文件）

font-family XML（res/font/ 42 实体）形态：

```xml
<font-family fontProviderAuthority="com.google.android.gms.fonts"
             fontProviderPackage="com.google.android.gms"
             fontProviderSystemFontFamily="variable-display-large">
  <fallback fontProviderQuery="Google Sans Flex"
            fontProviderSystemFontFamily="google-sans-flex"
            fontVariationSettings="'CRSV' 0,'FILL' 0,'GRAD' 0,'HEXP' 0,'ROND' 0,'opsz' 57,'slnt' 0,'wdth' 100,'wght' 400"/>
  <fallback fontProviderQuery="Google Sans" fontProviderSystemFontFamily="google-sans"/>
</font-family>
```

- 字体文件**不在 APK 内**（Google Sans Flex 经 GMS fonts provider 按需拉取）；
  APK 内只有**每级 typescale 的轴预设**（fontVariationSettings）。
- gm3_variable_* 30 style = 五级（display/headline/title/body/label）× 三尺寸 ×
  ±emphasized；emphasized 变体 = wght 500（非 emphasized 400）。

## 发现二：时钟「瘦长体」轴预设真值（六维清单 #6 的源码答案）

style bag 展开（style-bag-9.3.tsv，72 条 fontVariationSettings）关键表：

| style | 轴预设 |
|---|---|
| **TextAppearance.Legacy.Time.DisplayLarge**（主时钟） | `'wght' 450, 'ROND' 100, 'wdth' 70` |
| TimerCountdownTextPausedStyle | `'wght' 300, 'ROND' 100, 'wdth' 70` |
| AlarmCardDigitalClockEnabledStyle | `'wght' 500, 'ROND' 100, 'wdth' 100` |
| AlarmCardDigitalClockDisabledStyle | `'wght' 200` |
| CityDigitalClockTextStyle | `'wght' 500, 'ROND' 100, 'wdth' 100` |
| GastownTimerCountdownText（多计时器） | `'wght' 500, 'ROND' 100, 'wdth' 80` |
| PredismissButtonTextStyle | `'wght' 600, 'ROND' 100, 'wdth' 100` |

**wdth 70 = 主时钟窄体（瘦长感）的唯一来源**；ROND 100 全线恒定。
Gm3 全 typescale 八轴表（TextAppearance.Gm3.Sys.Typescale.Emphasized.Variable.*）：
`'CRSV' 0,'FILL' 0,'GRAD' 0,'HEXP' 0,'ROND' 100,'opsz' 级差(12/14/16…57),'slnt' 0,'wdth' 100,'wght' 500`。

**超越源码的落地路径**（用户已定）：五轴（ROND/opsz/slnt/wdth/wght）自由调节入口放
「设置」应用内，控制锁屏大时钟 + 时钟应用全局同步；预设档直接引用上表真值。

## 发现三：动画机制 = 非 AVD 主导

全包 **animated-vector 仅 1 个**（ic_equalizer_animated）——deskclock 的动画主体是
MotionLayout/Transition + 属性动画（anim 30 非库内 + 53 全量），**当时「矢量图动画烂」
的对标方向应从 AVD 修正为 MotionScene 过渡编排**（六维清单 #1 修正项）。

## 发现四：bedtime 睡眠体系（六维 #4/5 素材）

13 个 layout：fragment_bedtime（主面）/ bedtime_night_settings / bedtime_morning_settings /
bedtime_cough_snore（咳音检测）/ bedtime_consent_view（授权页）/ bedtime_schedule_card_view /
bedtime_card_guidelines 等——睡眠时间体系完整形态素材已文本化入库。

## 发现五：屏保与开关样式

- screensaver 5 名（layout/screensaver_settings + drawable/screensaver_icon/preview/shortcut）；
- MaterialSwitch 色值链 27 名（m3_switch_thumb_tint / gm3_legacy_switch_thumb_icon_tint 等
  color + thumb/track drawable 28 实体）。

## 资产索引（deskclock-9.3-mining/）

| 目录 | 内容 | 数量 |
|---|---|---|
| font/ | gm3_variable_* + google_sans_flex font XML | 42 |
| bedtime-layout/ | 睡眠体系 layout | 13 |
| screensaver/ | 屏保 layout/drawable/xml | 6 |
| switch-drawable/ | MaterialSwitch thumb/track/tint | 28 |
| anim-all/ | 非库内 anim | 30 |
| axml-text/ | 以上全部 AXML 文本化 | 119 |

解析工具（可复用）：arsc-dump2.py（arsc 全映射+全局池解引用）/ arsc-bag.py（style bag
展开，package headerSize 子 chunk 起点修正）/ axml-dump.py（AXML 文本化）。
