# AOSP17 Settings 真源边界（P0′ 开工口径）

本件只登记**可复核的取证结果与施工边界**，不改写任何页面真值。设立原因：设置重构前
需先回答「结构可以拆到什么程度、哪些东西没有真值不许动」。

## 一、真源坐标（只读通道实证，2026-12-19）

镜像主通道 BFSU、备选 TUNA 的 `git ls-remote` 均 200（USTC 本侧 403，非源端停更）：

```
https://mirrors.bfsu.edu.cn/git/AOSP/platform/packages/apps/Settings.git
https://mirrors.tuna.tsinghua.edu.cn/git/AOSP/platform/packages/apps/Settings.git
git ls-remote --tags <url>
```

命中（BFSU，与 TUNA 同值）：

| tag | annotated | peeled commit |
|---|---|---|
| `android-17.0.0_r1` | `98d97c43ec22…` | `213829fb67f5e070029e0513a088f31bc8f5c1ed` |
| `android-17.0.0_r2` | `4fb53f237a03…` | `b4105a769c098f3a9e80f4f97487cde1118c9ffd` |

commit object 可通，`cat-file -p 213829fb…` 返回：
`tree f41bf360ab496bb4c018a33f93b74858b8ed223c`、
`author Android Build Coastguard Worker … 1778818829 -0700`、
`Merge cherrypicks of ['googleplex-android-review.googlesource.com/39892028'] into 26Q2-release.`、
`Change-Id: Icfcf4010fa82e60a6562431f3102e0c3d94b8a2b`。

> 注：`213829fb…` 是 **packages/apps/Settings** 的 r1 peeled commit；与 `94b4c163`
> （platform/frameworks/base）不是同一仓库，勿混用。

## 二、已入库真源（4 件）

`color-and-motion/` 下 4 个 XML，AOSP Apache-2.0 头注完整：

- `accessibility_color_and_motion.xml`
- `accessibility_color_inversion_settings.xml`
- `accessibility_daltonizer_settings.xml`
- `accessibility_text_reading_options.xml`

覆盖车道仅为「无障碍 · 色彩与动效」，**不足以**支撑 37 个设置页的结构真值判定。

## 三、通道限制（本侧实证，非源端问题）

三家都同步了 A17（ref 广告逐字一致），但本侧出口在 **pack 阶段**取不回大对象集：

- `--filter=blob:none --no-checkout` clone：`cannot pread pack file: Input/output error` /
  `fetch-pack: invalid index-pack output`
- `--filter=tree:0 --depth=1` 单 commit fetch 成功（pack 334 B）；随后 `ls-tree`
  按需拉 tree 时同样失败
- 残留临时 pack 两例：`419369 B`（1530 objects，`index-pack` 报 `early EOF`）、
  `180292181 B`（`PACK v2 / 1008275 objects`，末 20 B trailer `d7bc65…` 与
  `sha1(pack[:-20]) = c52bd6…` 不符，即数据流被截断）
- `mirrors.bfsu.edu.cn/.../plain/...` cgit 风格原文件 404，TUNA 同路径 403

结论：**ref 广告 / commit 元信息可复核，tree 与 blob 逐字取回不可达**。此前把此类
失败记成「源端没同步 A16」是误判，已在纪律文档更正，本件不再重复。

## 四、施工边界（P2′ 起生效，硬约束）

1. **只允许等价搬迁**：文件拆分、常量单源化、类名替换、样式令牌化、生成件重锚。
   搬迁前后 DOM 结构、文案、页面顺序、交互契约必须逐字等价。
2. **无真源不改真值**：37 页的分组、条目文字、顺序、href/深链、id/data-* 一律不动；
   `settings.js` 头部既有「`AppDashboardFragment apps.xml 1:1`」等登记属历史声称，
   本轮既不复核也不翻新，不拿它当施工依据。
3. **勾叉保持**：开关统一层的官方 Check/X path 与 `m3e-controls.css` 唯一实现线不动。
4. **字体/组件封存不变**：试验田 26 组件、在线字体馆、`lib/publicPath.ts` 仍按 §7 封存。
5. **待补真源再解禁**：将来若通道打通，按 `android-17.0.0_r1` 逐字导出目标 XML 入库后，
   才允许以真值驱动页面结构对齐；在此之前任何「看起来更顺手」的页面改动都属改良，不做。

## 五、验收衔接

P1′ 的 `gen-settings-structure.mjs` 只量**结构收敛维度**（行数 / 内联样式 / 内联脚本 /
页面单源化 / 控件类名 / 自造样式残留），不量页面真值是否符合 AOSP —— 因为本件已判定
当前无完整真源可依。生成件 `--check` 与基线回退闸是 P2′ 改完即验的唯依据。
