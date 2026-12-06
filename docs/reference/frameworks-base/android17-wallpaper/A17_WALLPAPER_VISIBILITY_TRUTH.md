# AOSP17 壁纸可见性真值（逐字原文，零改写）

- 版本：`android-17.0.0_r1`，tag peeled commit `94b4c163`
- 路径：`platform/frameworks/base/core/java/android/service/wallpaper/WallpaperService.java`
- 取证：BFSU / TUNA / USTC 三家 manifest + frameworks/base `git ls-remote` SHA 一致；本侧本地 partial clone `git show 94b4c163:<path>`
- 用途：2026-12-06 性能/稳定性轮「视频壁纸页签隐藏时仍继续解码播放」的设计依据。**属语义对齐，非 UI 真值迁移**；Web 侧以 Page Visibility API 适配，AOSP 无 DOM。
- **边界标注：Web 平台适配** —— 本页是 AOSP17 官方原文（A 层真值），Web 侧的 `document.hidden` 映射、visibilitychange 事件桥与媒体 pause/play 均为浏览器平台适配，不是 AOSP 源码里的代码，不得反向当成官方实现。

## ① Engine.onVisibilityChanged 契约（L793-800）

```
  793:         /**
  794:          * Called to inform you of the wallpaper becoming visible or
  795:          * hidden.  <em>It is very important that a wallpaper only use
  796:          * CPU while it is visible.</em>.
  797:          */
  798:         @MainThread
  799:         public void onVisibilityChanged(boolean visible) {
  800:         }
```

## ② 可见性派发链（L1798-1801）

```
 1798:         void doVisibilityChanged(boolean visible) {
 1799:             if (!mDestroyed) {
 1800:                 mVisible = visible;
 1801:                 reportVisibility();
```

## ③ reportVisibility：可见 = mVisible ∧ 屏幕点亮（L1808-1846）

```
 1808:         void reportVisibility() {
 1809:             if (mScreenshotSurfaceControl != null && mVisible) {
 1810:                 if (DEBUG) Log.v(TAG, "Frozen so don't report visibility change");
 1811:                 return;
 1812:             }
 1813:             if (!mDestroyed) {
 1814:                 mDisplayState =
 1815:                         mDisplay == null ? Display.STATE_UNKNOWN : mDisplay.getCommittedState();
 1816:                 boolean displayFullyOn = Display.isOnState(mDisplayState) && !mIsScreenTurningOn;
 1817:                 boolean supportsAmbientMode =
 1818:                         mIWallpaperEngine.mInfo == null
 1819:                                 ? false
 1820:                                 : mIWallpaperEngine.mInfo.supportsAmbientMode();
 1821:                 // Report visibility only if display is fully on or wallpaper supports ambient mode.
 1822:                 final boolean visible = mVisible && (displayFullyOn || supportsAmbientMode);
 1823:                 if (DEBUG) {
 1824:                     Log.v(
 1825:                             TAG,
 1826:                             "reportVisibility"
 1827:                                     + " mReportedVisible="
 1828:                                     + mReportedVisible
 1829:                                     + " mVisible="
 1830:                                     + mVisible
 1831:                                     + " mDisplayState="
 1832:                                     + mDisplayState);
 1833:                 }
 1834:                 if (mReportedVisible != visible) {
 1835:                     mReportedVisible = visible;
 1836:                     Log.d(TAG, "onVisibilityChanged(" + visible + "): " + this);
 1837:                     if (visible) {
 1838:                         // If becoming visible, in preview mode the surface
 1839:                         // may have been destroyed so now we need to make
 1840:                         // sure it is re-created.
 1841:                         doOffsetsChanged(false);
 1842:                         // It will check mSurfaceCreated so no need to force relayout.
 1843:                         updateSurface(false /* forceRelayout */, mVisSeqId,
 1844:                                 false /* redrawNeeded */);
 1845:                     }
 1846:                     onVisibilityChanged(visible);
```

## ④  detach / destroy 时强制置不可见（L2443-2448）

```
 2443:             }
 2444: 
 2445:             if (mVisible) {
 2446:                 mVisible = false;
 2447:                 if (DEBUG) Log.v(TAG, "onVisibilityChanged(false): " + this);
 2448:                 onVisibilityChanged(false);
```

## 结论（供 Web 移植对照）

1. framework 用 `mVisible` 记录壁纸是否可见，`doVisibilityChanged` 是唯一入口；不可见时 `mVisible=false` 并回调 `onVisibilityChanged(false)`。
2. `reportVisibility()` 进一步要求 `displayFullyOn || supportsAmbientMode` —— **屏幕未完全点亮也视为不可见**，比单纯的 View visibility 更严格。
3. `detach` 路径先判 `if (mVisible)` 再置 false 并回调 false，避免重复派发。
4. Web 移植映射：`mVisible ↔ !document.hidden`，`displayFullyOn ↔ document.visibilityState === 'visible'`（浏览器 hidden 已含屏幕/后台语义）；可见性变化必须**立即**停止/恢复渲染，不能依赖被浏览器钳制的定时器下一拍。
