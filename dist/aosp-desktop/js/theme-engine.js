import{dom as $e}from"./dom.js";import{ICONS as S}from"./icons.js";import{AOSP_ICONS as et}from"./icons-aosp.js";import{triggerWallpaperSelect as ze,triggerFontSelect as tt,clearCustomWallpaper as K,clearSavedPalette as _e,clearCustomFont as at,getFontName as X,getFontWeights as rt}from"./wallpaper.js";import{clearVideoWallpaper as J}from"./video-wallpaper.js";import{getThemeModePref as Le,setThemeMode as Ae,getResolvedTheme as ce}from"./theme-mode.js";import{Spring as me,Spring2D as st}from"./spring.js";import{setSwitchChecked as Q}from"./m3-controls.js";import{curOpenParams as ot,curCloseParams as pe}from"./animation-presets.js";import{registerOverlayBack as nt}from"./overlay-registry.js";import{state as ue}from"./state.js";import{initialApps as it}from"./apps-data.js";import{openApp as lt}from"./app-window.js";import{pushSubPage as Pe}from"./page-stack.js";import{CLOCK_FACES as Ie,CLOCK_FONT_SOURCES as Me,LOCK_CLOCK_FACE_KEY as dt,CLOCK_FONT_KEY as ct,buildFaceHTML as mt}from"./aosp/clock-faces.js";import{CLOCK_AXIS_RANGES as pt,CLOCK_AXIS_ORDER as D,CLOCK_AXES_DEFAULT as ut,CLOCK_AXES_PRESETS as Be,loadClockAxes as Z,saveClockAxes as fe,axesToCssString as ft,CLOCK_AXES_CHANGED_EVENT as vt,axesFromStorageEvent as yt}from"./aosp/clock-axes.js";import{watchfaceGenStore as _,GEN_DIMENSIONS as ht,dimensionValueLabel as gt}from"./aosp/watchface-generator.js";import{ensureClockFontLoaded as xt}from"./clock-font-loader.js";import{PROCEDURAL_PRESETS as N,applyProceduralWallpaper as We,clearProceduralWallpaper as qe,getActiveProceduralId as L,renderProceduralThumbnail as Fe,getProceduralSnapshotURL as Oe}from"./procedural-wallpaper.js";import{createColorScheme as ve,schemeToCssVars as Ne,argbToHex as Re}from"./aosp/monet.js";import{buildCustomScheme as Ge,parseCommunityTheme as De,blendSeeds as je,PRESET_COLORS as bt,MONET_STYLES as wt}from"./aosp/theme-color.js";import{isWallpaperBlurEnabled as St,setWallpaperBlurEnabled as kt}from"./desktop-blur.js";let A=215;try{const e=localStorage.getItem("aosp-desktop:theme-hue");e&&(A=parseInt(e,10)||215)}catch{}export const PRESET_WALLPAPERS=[{name:"Pixel 10 \u6781\u5149\u6D41\u5149",url:"https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",hue:215},{name:"Material You \u62BD\u8C61\u51E0\u4F55",url:"https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1200&q=80",hue:165},{name:"\u6DF1\u9083\u6697\u591C\u661F\u4E91",url:"https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1200&q=80",hue:275},{name:"\u8D5B\u535A\u843D\u65E5\u4F59\u6656",url:"https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80",hue:35}];export function getCurrentThemeHue(){return A}export function generateMD3CssTokens(e,t="dark"){return t==="light"?`
    --md-h: ${e};
    --md-primary: hsl(${e}, 78%, 38%);
    --md-on-primary: #ffffff;
    --md-primary-container: hsl(${e}, 88%, 90%);
    --md-on-primary-container: hsl(${e}, 60%, 16%);
    --md-secondary: hsl(${e}, 32%, 38%);
    --md-on-secondary: #ffffff;
    --md-secondary-container: hsl(${e}, 30%, 90%);
    --md-on-secondary-container: hsl(${e}, 30%, 18%);
    --md-tertiary: hsl(${(e+60)%360}, 65%, 40%);
    --md-on-tertiary: #ffffff;
    --md-tertiary-container: hsl(${(e+60)%360}, 55%, 88%);
    --md-on-tertiary-container: hsl(${(e+60)%360}, 50%, 16%);
    --md-surface: hsl(${e}, 40%, 98%);
    --md-surface-dim: hsl(${e}, 18%, 88%);
    --md-surface-bright: hsl(${e}, 40%, 100%);
    --md-surface-container-lowest: hsl(${e}, 40%, 100%);
    --md-surface-container-low: hsl(${e}, 36%, 96%);
    --md-surface-container: hsl(${e}, 32%, 93%);
    --md-surface-container-high: hsl(${e}, 30%, 90%);
    --md-surface-container-highest: hsl(${e}, 28%, 87%);
    --md-on-surface: hsl(${e}, 22%, 12%);
    --md-on-surface-variant: hsl(${e}, 14%, 32%);
    --md-outline: hsl(${e}, 10%, 58%);
    /* #325 \u5F00\u5173\u672A\u9009\u4E2D\u7403\u7EC4\u4EF6\u7EA7 AOSP \u57FA\u7EBF\uFF08\u6D45\uFF09\uFF1ASwitchTokens.UnselectedHandleColor \u5B57\u9762 #74777F\u3002
     * \u6CE8\u5165 iframe \u94FE\u4E0E\u58F3\u5C42 css\uFF08md3-theme.css/theme-mode.css\uFF09\u540C\u952E\u540C\u503C\uFF0C\u56DB\u6E90\u5355\u4EE4\u724C\u3002 */
    --md-switch-unselected-handle: #74777f;
    --md-outline-variant: hsl(${e}, 18%, 82%);
    /* \u53CD\u8272\u7EC4\uFF08M3 \u53CD\u8F6C\u9762\u89D2\u8272\uFF0CSnackbar/Toast \u8BED\u4E49\uFF09\uFF1A\u6D45\u8272 IS=N20 / IOS=N95\uFF08m3.material.io
     * styles/color/roles \u57FA\u51C6\u8C31 #313033/#F4EFF4 \u7684\u4E2D\u6027 tone \u6620\u5C04\uFF0C\u9971\u548C\u5EA6\u968F\u6D45\u8272 on-surface \u65CF\uFF09\uFF1B
     * IP = \u4E3B\u8272 80\uFF08\u53CD\u8F6C\u4E3B\u8272 = \u6697\u8272\u4E3B\u8272\u516C\u5F0F\uFF09\u3002 */
    --md-inverse-surface: hsl(${e}, 22%, 20%);
    --md-inverse-on-surface: hsl(${e}, 22%, 95%);
    --md-inverse-primary: hsl(${e}, 82%, 36%);
    --md-accent: hsl(${e}, 85%, 40%);
    --md-accent-container: hsl(${e}, 88%, 90%);
  `:`
    --md-h: ${e};
    --md-primary: hsl(${e}, 82%, 36%);
    --md-on-primary: #ffffff;
    --md-primary-container: hsl(${e}, 85%, 22%);
    --md-on-primary-container: hsl(${e}, 92%, 92%);
    --md-secondary: hsl(${e}, 28%, 46%);
    --md-on-secondary: #ffffff;
    --md-secondary-container: hsl(${e}, 24%, 20%);
    --md-on-secondary-container: hsl(${e}, 30%, 90%);
    --md-tertiary: hsl(${(e+60)%360}, 65%, 40%);
    --md-on-tertiary: #ffffff;
    --md-tertiary-container: hsl(${(e+60)%360}, 60%, 20%);
    --md-on-tertiary-container: hsl(${(e+60)%360}, 85%, 92%);
    --md-surface: hsl(${e}, 18%, 8%);
    --md-surface-dim: hsl(${e}, 20%, 6%);
    --md-surface-bright: hsl(${e}, 16%, 14%);
    --md-surface-container-lowest: hsl(${e}, 22%, 5%);
    --md-surface-container-low: hsl(${e}, 18%, 10%);
    --md-surface-container: hsl(${e}, 16%, 14%);
    --md-surface-container-high: hsl(${e}, 14%, 18%);
    --md-surface-container-highest: hsl(${e}, 13%, 24%);
    --md-on-surface: hsl(${e}, 10%, 94%);
    --md-on-surface-variant: hsl(${e}, 12%, 72%);
    --md-outline: hsl(${e}, 10%, 48%);
    /* #325 \u5F00\u5173\u672A\u9009\u4E2D\u7403\u7EC4\u4EF6\u7EA7 AOSP \u57FA\u7EBF\uFF08\u6697\uFF09\uFF1ASwitchTokens.UnselectedHandleColor \u5B57\u9762 #938F99\u3002 */
    --md-switch-unselected-handle: #938f99;
    --md-outline-variant: hsl(${e}, 12%, 24%);
    /* \u53CD\u8272\u7EC4\uFF08M3 \u53CD\u8F6C\u9762\u89D2\u8272\uFF0CSnackbar/Toast \u8BED\u4E49\uFF09\uFF1A\u6697\u8272 IS=N90 / IOS=N20\uFF08m3.material.io
     * styles/color/roles \u57FA\u51C6\u8C31 #E6E1E5/#313033 \u7684\u4E2D\u6027 tone \u6620\u5C04\uFF0C\u9971\u548C\u5EA6\u968F\u6697\u8272 on-surface \u65CF\uFF09\uFF1B
     * IP = \u4E3B\u8272 40\uFF08\u53CD\u8F6C\u4E3B\u8272 = \u6D45\u8272\u4E3B\u8272\u516C\u5F0F\uFF09\u3002 */
    --md-inverse-surface: hsl(${e}, 10%, 90%);
    --md-inverse-on-surface: hsl(${e}, 10%, 20%);
    --md-inverse-primary: hsl(${e}, 78%, 38%);
    --md-accent: hsl(${e}, 92%, 68%);
    --md-accent-container: hsl(${e}, 85%, 20%);
  `}export function generateMD3InjectedStylesheet(e,t="dark"){return`
    :root {
      ${generateMD3CssTokens(e,t)}
    }
    .md3-dynamic-accent { color: var(--md-accent) !important; }
    .md3-dynamic-bg { background-color: var(--md-surface) !important; }
    .md3-dynamic-card { background-color: var(--md-surface-container) !important; border-color: var(--md-outline-variant) !important; }
  `}export function initThemeEngine(){$t(),window.openThemePicker=openThemePicker,window.__themeHueTest={get:()=>A,set:e=>applyThemeHue(e,!1)},window.__closeThemePicker=closeThemePicker,window.__closeThemePickerAnimated=Ue,Ct(),nt({id:"themePicker",isActive:()=>{const e=P();return!!(e&&e.classList.contains("active")&&!o.dragging&&!o.x)},beginGesture:e=>window.__themePickerGesture.begin(e),progressGesture:e=>window.__themePickerGesture.progress(e),commitGesture:e=>window.__themePickerGesture.commit(e),cancelGesture:e=>window.__themePickerGesture.cancel(e)}),applyThemeHue(A,!1),I(!1),window.__monetReroll=()=>I(!1),window.__monetTest={get enabled(){return isMonetEnabled()},get seed(){return getMonetSeed()},apply:e=>applyMonetSeed(e,!1),setEnabled:e=>setMonetEnabled(e,!1)},window.__themeColorTest={get cfg(){return getCustomThemeColor()},apply:e=>applyCustomThemeColor(e,!1),clear:()=>clearCustomThemeColor(!1),scheme:e=>Ge(e),parse:e=>De(e)}}const Et=.35,ee=4e3,o={loop:0,pos2:null,x:null,dragging:!1,dir:1,cleanupTimer:0,closeDone:null};function P(){return document.getElementById("themePickerOverlay")}function C(){return document.getElementById("themePickerCard")}function te(){o.loop&&(cancelAnimationFrame(o.loop),o.loop=0)}function He(){te(),o.pos2=null,o.x=null,o.dragging=!1,o.closeDone=null;const e=P(),t=C();t&&(t.style.transition="",t.style.willChange="",t.style.transform=""),e&&(e.style.transition="",e.style.willChange="",e.style.opacity="",delete e.dataset.gesturing)}function ae(){te();const e=C();if(!e)return;let t=performance.now();const s=i=>{const l=Math.min((i-t)/1e3,.03333333333333333)||.016666666666666666;t=i;let v=!1,f=0,w=0,T=1;o.pos2&&(o.pos2.update(l),f=o.pos2.px,w=o.pos2.py,Math.abs(o.pos2.x.v)<20&&Math.abs(o.pos2.y.v)<20&&Math.abs(f-o.pos2.x.target)<.5&&Math.abs(w-o.pos2.y.target)<.5?o.pos2=null:v=!0);let M=!1;if(o.x&&(o.x.update(l),f=o.x.x,w=0,T=1,M=!0,Math.abs(o.x.v)<20&&Math.abs(f-o.x.target)<.5?(o.x=null,M=!1,f=0):v=!0),o.pos2||M)e.style.transform=`translate3d(${f.toFixed(2)}px, ${w.toFixed(2)}px, 0) scale(${T.toFixed(4)})`;else{e.style.transform="",e.style.willChange="";const k=o.closeDone;o.closeDone=null,k&&k()}o.loop=v||o.closeDone?requestAnimationFrame(s):0};o.loop=requestAnimationFrame(s)}function Tt(){const e=C();if(!e)return;const t=window.innerWidth,s=ot();o.pos2=new st(s,t+80,0,0,0),o.pos2.setTarget(0,0,0,0),o.x=null,e.style.willChange="transform",e.style.transform=`translate3d(${(t+80).toFixed(2)}px, 0, 0)`,ae()}function Ue(){const e=P(),t=C();!e||!t||!e.classList.contains("active")||o.dragging||o.x||o.closeDone||(o.pos2&&(te(),o.pos2=null,o.closeDone=null,t.style.transform="",t.style.willChange=""),e.style.transition="opacity 0.22s ease",e.style.opacity="0",o.x=new me({...pe(),initialValue:0}),o.x.setTarget(window.innerWidth+80,null),o.closeDone=()=>{closeThemePicker(),e.style.transition="",e.style.opacity=""},ae())}function Ct(){window.__themePickerGesture={isActive:()=>{const e=P();return!!(e&&e.classList.contains("active")&&!o.dragging&&!o.x)},begin(e){const t=P(),s=C();!t||!s||!t.classList.contains("active")||(o.pos2&&(te(),o.pos2=null,s.style.transform="",s.style.willChange=""),clearTimeout(o.cleanupTimer),o.dragging=!0,o.dir=e>=0?1:-1,s.style.willChange="transform",t.dataset.gesturing="1",o.cleanupTimer=setTimeout(()=>{delete P()?.dataset.gesturing},1200))},progress(e){if(!o.dragging)return;const t=C();if(!t)return;const s=(e>0?e:e*Et)*o.dir;t.style.transform=`translate3d(${s.toFixed(2)}px, 0, 0)`},commit(e){if(!o.dragging)return;o.dragging=!1;const t=C();if(!t)return;const s=/translate3d\(([-\d.]+)px/.exec(t.style.transform||""),i=s?parseFloat(s[1]):0,l=window.innerWidth;o.x=new me({...pe(),initialValue:i,initialVelocity:Math.max(-ee,Math.min(ee,(e||0)*o.dir))}),o.x.setTarget(o.dir*(l+80),null),o.closeDone=()=>closeThemePicker(),ae()},cancel(e){if(!o.dragging)return;o.dragging=!1;const t=C();if(!t)return;const s=/translate3d\(([-\d.]+)px/.exec(t.style.transform||""),i=s?parseFloat(s[1]):0;o.x=new me({...pe(),initialValue:i,initialVelocity:Math.max(-ee,Math.min(ee,(e||0)*o.dir))}),o.x.setTarget(0,null),o.closeDone=()=>{const l=P();l&&delete l.dataset.gesturing},ae()}}}function $t(){let e=document.getElementById("themePickerOverlay");if(e)return;e=document.createElement("div"),e.id="themePickerOverlay",e.className="theme-picker-overlay",e.innerHTML=`
    <div class="theme-picker-card" id="themePickerCard">
      <div class="theme-picker-header">
        <div class="theme-picker-title" id="themePickerTitle">${S.image} \u58C1\u7EB8\u4E0E\u52A8\u6001\u58C1\u7EB8</div>
        <span class="theme-picker-header-space"></span>
      </div>

      <!-- \u5355\u5C42\u9875\u9762\uFF1A\u6240\u6709\u8BBE\u7F6E\u4E00\u5C4F\u76F4\u8FBE\uFF1B\u8FD4\u56DE = \u8FB9\u7F18\u6ED1\u51FA\uFF08\u6574\u9875\u8DDF\u624B\uFF0C\u900F\u51FA\u684C\u9762\uFF09\u6216 Esc -->
      <div class="theme-body" id="themeWallpaperView">
        <!-- \u5F53\u524D\u58C1\u7EB8\u72B6\u6001\u884C\uFF08\u5B9E\u65F6\u7F29\u7565\u56FE + \u6458\u8981\uFF0C\u4E0D\u53EF\u70B9\u51FB\uFF09 -->
        <div class="theme-section">
          <div class="theme-nav-row static" id="themeWallpaperNav">
            <div class="theme-nav-preview" id="themeNavWallpaperThumb"></div>
            <div class="theme-nav-texts">
              <div class="theme-nav-title">\u5F53\u524D\u58C1\u7EB8</div>
              <div class="theme-nav-sub" id="themeNavWallpaperSub">\u9759\u6001 / \u52A8\u6001 / \u89C6\u9891</div>
            </div>
          </div>
        </div>

        <!-- \u5916\u89C2\u6A21\u5F0F\uFF1A\u8DDF\u968F\u7CFB\u7EDF / \u6D45\u8272 / \u6DF1\u8272 -->
        <div class="theme-section theme-mode-section">
          <div class="theme-section-label">\u5916\u89C2\u6A21\u5F0F</div>
          <div class="theme-mode-row" id="themeModeRow">
            <div class="theme-mode-opt" data-mode="auto">\u8DDF\u968F\u7CFB\u7EDF</div>
            <div class="theme-mode-opt" data-mode="light">\u6D45\u8272</div>
            <div class="theme-mode-opt" data-mode="dark">\u6DF1\u8272</div>
          </div>
        </div>

        <!-- \u7A0B\u5E8F\u5316\u52A8\u6001\u58C1\u7EB8\uFF08\u5927\u5361\u4F4D\uFF09 -->
        <div class="theme-section">
          <div class="theme-section-label">\u7A0B\u5E8F\u5316\u52A8\u6001\u58C1\u7EB8<span class="theme-live-badge">\u5B9E\u65F6\u6E32\u67D3 \xB7 \u9AD8\u6E05</span></div>
          <div class="proc-grid" id="themeDynamicGrid"></div>
          <div class="theme-section-hint">\u4EE3\u7801\u5B9E\u65F6\u7ED8\u5236\uFF0C\u4E0D\u5360\u5B58\u50A8\u7A7A\u95F4\uFF1B\u52A8\u6001\u58C1\u7EB8\u4E0E\u9759\u6001/\u89C6\u9891\u58C1\u7EB8\u4E8C\u9009\u4E00\uFF0C\u540E\u9009\u8005\u4F18\u5148</div>
        </div>

        <!-- \u9759\u6001\u58C1\u7EB8\u7CBE\u9009\u5E93 -->
        <div class="theme-section">
          <div class="theme-section-label">\u9759\u6001\u58C1\u7EB8 \xB7 \u7CBE\u9009\u5E93</div>
          <div class="theme-wallpapers-grid compact" id="themeWallpapersGrid"></div>
        </div>

        <!-- \u81EA\u5B9A\u4E49\u4E0A\u4F20\uFF08\u9759\u6001/\u52A8\u6001\u81EA\u52A8\u8BC6\u522B\uFF09 -->
        <div class="theme-section">
          <div class="theme-section-label">\u81EA\u5B9A\u4E49\u58C1\u7EB8</div>
          <button class="theme-upload-zone" id="themeUploadAnyBtn">
            ${S.folder}
            <span class="theme-upload-zone-texts">
              <span class="theme-upload-zone-title">\u4E0A\u4F20\u56FE\u7247 / \u89C6\u9891</span>
              <span class="theme-upload-zone-sub">\u81EA\u52A8\u8BC6\u522B\uFF1A\u56FE\u7247 \u2192 \u9759\u6001\u58C1\u7EB8\uFF0C\u89C6\u9891 \u2192 \u52A8\u6001\u58C1\u7EB8</span>
            </span>
          </button>
          <div class="theme-section-hint">\u652F\u6301 JPG / PNG / WebP \u56FE\u7247\u4E0E MP4 / WebM \u89C6\u9891\uFF0C\u89C6\u9891\u4E0A\u9650 200MB\uFF1B\u4E0A\u4F20\u89C6\u9891\u540E\u4F1A\u81EA\u52A8\u63D0\u53D6\u753B\u9762\u4E3B\u9898\u8272\u8054\u52A8\u5168\u5C40\u914D\u8272</div>
        </div>
      </div>
    </div>
  `,e.addEventListener("click",s=>{e.dataset.gesturing==="1"&&(s.stopPropagation(),s.preventDefault())},!0),document.body.appendChild(e),document.getElementById("themeUploadAnyBtn").addEventListener("click",()=>{ze(),Ue()});const t=document.getElementById("themeModeRow");t&&t.querySelectorAll(".theme-mode-opt").forEach(s=>{s.addEventListener("click",()=>{Ae(s.dataset.mode),he()})}),Lt(),Pt()}function ye(){const e=document.getElementById("themeNavWallpaperSub");if(!e)return;let t="\u9759\u6001 / \u52A8\u6001 / \u89C6\u9891";try{if(window.__videoWallpaper&&window.__videoWallpaper.isVideoActive())t="\u5F53\u524D\u4F7F\u7528\uFF1A\u89C6\u9891\u52A8\u6001\u58C1\u7EB8";else{const s=L();if(s){const i=N.find(l=>l.id===s);t=`\u5F53\u524D\u4F7F\u7528\uFF1A${i?i.name:"\u7A0B\u5E8F\u5316"}\u52A8\u6001\u58C1\u7EB8`}else t=localStorage.getItem("aosp-desktop:wallpaper")||""?"\u5F53\u524D\u4F7F\u7528\uFF1A\u81EA\u5B9A\u4E49 / \u9884\u8BBE\u9759\u6001\u58C1\u7EB8":"\u9759\u6001 / \u52A8\u6001 / \u89C6\u9891"}}catch{}e.textContent=t}function zt(){const e=document.getElementById("themeNavWallpaperThumb");if(!e)return;let t="";try{if(window.__videoWallpaper&&window.__videoWallpaper.isVideoActive())t=window.__videoWallpaper.getVideoFrameDataURL()||"";else if(L())t=Oe()||"";else{const i=(document.getElementById("desktop")?.style.backgroundImage||"").match(/url\(["']?(.+?)["']?\)/);t=i?i[1]:""}}catch{}e.style.backgroundImage=t?`url('${t}')`:"none",e.classList.toggle("empty",!t)}function _t(){ye(),zt()}function he(){const e=document.getElementById("themeModeRow");if(!e)return;const t=Le();e.querySelectorAll(".theme-mode-opt").forEach(s=>{s.classList.toggle("active",s.dataset.mode===t)})}function Lt(){he()}function At(){const e=document.getElementById("themeDynamicGrid");if(!e)return;const t=L();e.innerHTML=N.map((s,i)=>`
    <div class="wallpaper-thumb-card proc-card ${i===0?"proc-hero":""} ${s.id===t?"active":""}" data-proc="${s.id}">
      <div class="wallpaper-thumb-img" style="background-image: url('${Fe(s.id)}');"></div>
      <span class="proc-live-badge">LIVE</span>
      <span class="wallpaper-thumb-name">${s.name}</span>
    </div>
  `).join(""),e.querySelectorAll("[data-proc]").forEach(s=>{s.addEventListener("click",()=>{const i=s.dataset.proc,l=N.find(v=>v.id===i);if(l){K(),J();try{localStorage.removeItem("aosp-desktop:wallpaper"),sessionStorage.removeItem("aosp-desktop:wallpaper")}catch{}We(i),applyThemeHue(l.hue,!1),ye(),e.querySelectorAll("[data-proc]").forEach(v=>v.classList.remove("active")),s.classList.add("active")}})})}function Pt(){const e=document.getElementById("themeWallpapersGrid");e&&(e.innerHTML=PRESET_WALLPAPERS.map((t,s)=>`
    <div class="wallpaper-thumb-card" data-idx="${s}">
      <div class="wallpaper-thumb-img" style="background-image: url('${t.url}');"></div>
      <span class="wallpaper-thumb-name">${t.name}</span>
    </div>
  `).join(""),e.querySelectorAll(".wallpaper-thumb-card").forEach(t=>{t.addEventListener("click",()=>{const s=parseInt(t.dataset.idx,10),i=PRESET_WALLPAPERS[s];if(i){K(),qe(),J(),_e();try{document.getElementById("themeUploadAnyBtn")?.classList.remove("active"),e.querySelectorAll("[data-proc]").forEach(l=>l.classList.remove("active"))}catch{}$e.desktop.style.backgroundImage=`url('${i.url}')`;try{localStorage.setItem("aosp-desktop:wallpaper",i.url)}catch{}applyThemeHue(i.hue,!0),document.querySelectorAll("iframe").forEach(l=>{try{l.contentWindow.postMessage({type:"set-wallpaper",url:i.url},"*")}catch{}}),window.showSystemToast&&window.showSystemToast(`\u5DF2\u5E94\u7528\u58C1\u7EB8\u4E0E\u4E3B\u9898\u8272: ${i.name}`,S.palette),ye()}})}))}export function applyThemeHue(e,t=!0){A=e;const s=ce()==="light"?"light":"dark",i=s==="light",l=document.documentElement;l.style.setProperty("--md-h",e),l.style.setProperty("--h",e),l.style.setProperty("--md-primary",`hsl(${e}, ${i?"78%, 38%":"82%, 36%"})`),l.style.setProperty("--md-on-primary","#ffffff"),l.style.setProperty("--md-primary-container",`hsl(${e}, ${i?"88%, 90%":"85%, 22%"})`),l.style.setProperty("--md-on-primary-container",i?`hsl(${e}, 60%, 16%)`:`hsl(${e}, 92%, 92%)`),l.style.setProperty("--md-secondary",`hsl(${e}, ${i?"32%, 38%":"28%, 46%"})`),l.style.setProperty("--md-tertiary",`hsl(${(e+60)%360}, 65%, 40%)`),l.style.setProperty("--md-surface",`hsl(${e}, ${i?"40%, 98%":"18%, 8%"})`),l.style.setProperty("--md-surface-container",`hsl(${e}, ${i?"32%, 93%":"16%, 14%"})`),l.style.setProperty("--md-accent",`hsl(${e}, ${i?"85%, 40%":"92%, 68%"})`),l.style.setProperty("--md-outline-variant",`hsl(${e}, ${i?"18%, 82%":"12%, 24%"})`);try{localStorage.setItem("aosp-desktop:theme-hue",String(e))}catch{}document.querySelectorAll("iframe").forEach(v=>{try{const f=v.contentDocument||v.contentWindow&&v.contentWindow.document;if(f&&f.head){let w=f.getElementById("md3-dynamic-injected-theme");w||(w=f.createElement("style"),w.id="md3-dynamic-injected-theme",f.head.appendChild(w)),w.textContent=generateMD3InjectedStylesheet(e,s)}f&&f.documentElement&&(f.documentElement.style.setProperty("--md-h",e),f.documentElement.style.setProperty("--h",e)),f&&f.documentElement&&(f.documentElement.dataset.themeMode=s),v.contentWindow&&v.contentWindow.postMessage({type:"set-theme-hue",hue:e,mode:s},"*")}catch{}}),t&&window.showSystemToast&&window.showSystemToast(`\u5DF2\u5E94\u7528 Material You \u4E3B\u9898\u8272 (\u8272\u76F8 ${e}\xB0)`,S.auto_awesome),I(!1)}const Ve="aosp-desktop:monet-seed",Ye="aosp-desktop:monet-enabled";export function isMonetEnabled(){try{const e=localStorage.getItem(Ye);return e===null?!0:e==="1"}catch{return!0}}export function getMonetSeed(){try{const e=localStorage.getItem(Ve),t=e?parseInt(e,10):NaN;return Number.isFinite(t)?t:null}catch{return null}}function It(e){try{localStorage.setItem(Ve,String(e))}catch{}}const Ke=["md-primary","md-on-primary","md-primary-container","md-on-primary-container","md-secondary","md-on-secondary","md-secondary-container","md-on-secondary-container","md-tertiary","md-on-tertiary","md-tertiary-container","md-on-tertiary-container","md-surface","md-surface-container","md-surface-container-high","md-on-surface","md-on-surface-variant","md-outline","md-outline-variant","md-accent","monet-seed-hue"];function Xe(e){const t=document.documentElement,s=document.body;for(const[i,l]of Object.entries(e))t.style.setProperty(i,l),s&&s.style.setProperty(i,l);document.querySelectorAll("iframe").forEach(i=>{try{const l=i.contentDocument||i.contentWindow&&i.contentWindow.document;if(!l||!l.documentElement)return;for(const[v,f]of Object.entries(e))l.documentElement.style.setProperty(v,f),l.body&&l.body.style.setProperty(v,f);i.contentWindow&&i.contentWindow.postMessage({type:"set-monet-vars",vars:e},"*")}catch{}})}function Je(){const e=document.documentElement,t=document.body;for(const s of Ke)e.style.removeProperty(`--${s}`),t&&t.style.removeProperty(`--${s}`);document.querySelectorAll("iframe").forEach(s=>{try{const i=s.contentDocument||s.contentWindow&&s.contentWindow.document;if(!i||!i.documentElement)return;for(const l of Ke)i.documentElement.style.removeProperty(`--${l}`),i.body&&i.body.style.removeProperty(`--${l}`)}catch{}})}const ge="aosp-desktop:theme-color-custom";export function getCustomThemeColor(){try{const e=localStorage.getItem(ge);if(!e)return null;const t=JSON.parse(e);return t&&typeof t=="object"?t:null}catch{return null}}export function applyCustomThemeColor(e,t=!0){try{localStorage.setItem(ge,JSON.stringify(e))}catch{}I(t)}export function clearCustomThemeColor(e=!0){try{localStorage.removeItem(ge)}catch{}I(e),getMonetSeed()||(Je(),applyThemeHue(A,!1))}function I(e=!1){if(!isMonetEnabled())return;const t=ce()==="light"?"light":"dark",s=getCustomThemeColor();if(s&&s.enabled){const v=Ge(s);if(v){Xe(Ne(v,t)),e&&window.showSystemToast&&window.showSystemToast(`\u81EA\u5B9A\u4E49\u914D\u8272\u5DF2\u5E94\u7528\uFF08${s.seed||""} \xB7 ${v.style}\uFF09`,S.palette);return}}const i=getMonetSeed();if(i==null)return;const l=ve(i);Xe(Ne(l,t)),e&&window.showSystemToast&&window.showSystemToast(`Material You \u53D6\u8272\u5DF2\u5E94\u7528\uFF08seed ${Re(i)}\uFF09`,S.auto_awesome)}export function applyMonetSeed(e,t=!1){Number.isFinite(e)&&(It(e),I(t))}export function setMonetEnabled(e,t=!0){try{localStorage.setItem(Ye,e?"1":"0")}catch{}e?I(t):(Je(),applyThemeHue(A,!1))}export function initWallpaperPage(e){if(!e)return;e.innerHTML=`
    <div style="padding:16px 0;">
      <!-- v8.08 #23 \u5DEE\u8DDD\u77E9\u9635\u2465 AOSP \u6765\u6E90\u533A\uFF1Awallpaper_settings.xml \u4E3A\u7A7A\u58F3 PreferenceScreen
           \uFF08key=wallpaper_type\uFF0Ctitle=wallpaper_settings_fragment_title\u300C\u9009\u62E9\u58C1\u7EB8\u6765\u6E90\u300D\uFF0C\u96F6\u5B50\u9879\uFF09\uFF0C
           WallpaperTypePreferenceController.onStart \u2192 populateWallpaperTypes() \u4EE5
           Intent.ACTION_SET_WALLPAPER \u67E5\u8BE2\uFF08MATCH_DEFAULT_ONLY\uFF09\u52A8\u6001\u586B\u5145\u6D3B\u52A8\u884C
           \uFF08key=packageName / title=\u6D3B\u52A8 label / icon=\u6D3B\u52A8\u56FE\u6807 / \u70B9\u51FB\u8DF3\u51FA\uFF09\u3002
           Web \u4FA7\u89E3\u6790\u547D\u4E2D\u552F\u4E00\u5185\u5EFA\u9009\u62E9\u5668\u300C\u58C1\u7EB8\u548C\u6837\u5F0F\u300D\uFF1BAOSP \u884C\u70B9\u51FB\u8DF3\u51FA Picker \u5E94\u7528\uFF0C
           Web \u884C\u5185\u6EDA\u52A8\u76F4\u8FBE\u4E0B\u65B9\u5185\u5D4C\u9009\u62E9\u5668\uFF08\u94C1\u5F8B#2 \u5408\u6CD5\u8D85\u8D8A\uFF1A\u529F\u80FD\u5185\u5D4C\u4E0D\u8DF3\u5931\uFF09\u3002 -->
      <div class="theme-section" style="margin-bottom:16px;" data-test="wallpaper-source-section">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u58C1\u7EB8\u6765\u6E90</div>
        <div style="background:var(--md-surface-container,#232529);border-radius:16px;overflow:hidden;">
          <div class="md3-list-item" id="setWallpaperSourceRow" data-test="wallpaper-source-row" role="button" tabindex="0" style="cursor:pointer;">
            <span class="md3-list-item-text">
              \u58C1\u7EB8\u548C\u6837\u5F0F
              <span style="display:block;font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;line-height:1.5;">
                \u4E3B\u5C4F\u5E55\u3001\u9501\u5B9A\u5C4F\u5E55
              </span>
            </span>
            <span style="width:36px;height:36px;flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--md-on-surface-variant,#9a9b9e);">${et.appsChevron||""}</span>
          </div>
        </div>
        <div class="theme-section-hint" data-test="wallpaper-note" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin:6px 4px 0;opacity:0.8;line-height:1.6;">
          AOSP \u6B64\u9875\u4E3A\u7A7A\u58F3\u6E05\u5355\uFF08wallpaper_settings.xml \u96F6\u5B50\u9879\uFF09\uFF0C\u8FD0\u884C\u65F6\u7531 WallpaperTypePreferenceController
          \u679A\u4E3E ACTION_SET_WALLPAPER \u6D3B\u52A8\u52A8\u6001\u586B\u5145\uFF08populateWallpaperTypes / MATCH_DEFAULT_ONLY\uFF09\uFF1B
          \u672C\u673A\u89E3\u6790\u7ED3\u679C\uFF1A\u5185\u5EFA\u300C\u58C1\u7EB8\u548C\u6837\u5F0F\u300D\u9009\u62E9\u5668 1 \u9879\u2014\u2014\u70B9\u51FB\u884C\u5185\u76F4\u8FBE\uFF08\u684C\u9762\u7AEF\u65E0\u5E94\u7528\u8DF3\u8F6C\u8BED\u4E49\uFF0C\u5408\u6CD5\u8D85\u8D8A\uFF09\u3002
        </div>
      </div>

      <!-- \u5F53\u524D\u58C1\u7EB8\u72B6\u6001\u884C -->
      <div class="theme-section" style="margin-bottom:16px;">
        <div class="theme-nav-row static" id="setNavWallpaperRow" style="display:flex;align-items:center;gap:14px;padding:12px 16px;background:var(--md-surface-container,#232529);border-radius:18px;">
          <div class="theme-nav-preview" id="setNavWallpaperThumb" style="width:54px;height:72px;border-radius:10px;background-size:cover;background-position:center;border:1px solid var(--md-outline-variant,rgba(255,255,255,0.12));flex:none;"></div>
          <div class="theme-nav-texts" style="flex:1;">
            <div class="theme-nav-title" style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);">\u5F53\u524D\u58C1\u7EB8</div>
            <div class="theme-nav-sub" id="setNavWallpaperSub" style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;">\u9759\u6001 / \u52A8\u6001 / \u89C6\u9891</div>
          </div>
        </div>
      </div>

      <!-- \u5916\u89C2\u6A21\u5F0F -->
      <div class="theme-section theme-mode-section" style="margin-bottom:20px;">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u5916\u89C2\u6A21\u5F0F</div>
        <div class="theme-mode-row" id="setThemeModeRow" style="display:flex;gap:8px;background:var(--md-surface-container,#232529);padding:4px;border-radius:14px;">
          <div class="theme-mode-opt" data-mode="auto" style="flex:1;text-align:center;padding:10px 0;font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);border-radius:10px;cursor:pointer;color:var(--md-on-surface-variant);">\u8DDF\u968F\u7CFB\u7EDF</div>
          <div class="theme-mode-opt" data-mode="light" style="flex:1;text-align:center;padding:10px 0;font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);border-radius:10px;cursor:pointer;color:var(--md-on-surface-variant);">\u6D45\u8272</div>
          <div class="theme-mode-opt" data-mode="dark" style="flex:1;text-align:center;padding:10px 0;font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);border-radius:10px;cursor:pointer;color:var(--md-on-surface-variant);">\u6DF1\u8272</div>
        </div>
      </div>

      <!-- v7.81 \u58C1\u7EB8\u5B9E\u65F6\u6A21\u7CCA\uFF08\u5168\u5C40\u5F00\u5173\uFF09 -->
      <div class="theme-section" style="margin-bottom:20px;">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u58C1\u7EB8\u5B9E\u65F6\u6A21\u7CCA</div>
        <div style="background:var(--md-surface-container,#232529);border-radius:16px;overflow:hidden;">
          <div class="md3-list-item" style="cursor:default;">
            <span class="md3-list-item-text">
              \u5168\u5C40\u5B9E\u65F6\u6A21\u7CCA
              <span style="display:block;font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;line-height:1.5;">
                \u4E0B\u62C9\u901A\u77E5/\u63A7\u5236\u4E2D\u5FC3\u65F6\u58C1\u7EB8\u8DDF\u624B\u6E10\u8FDB\u6A21\u7CCA\uFF0C\u89C6\u9891\u58C1\u7EB8\u9010\u5E27\u5B9E\u65F6\u8DDF\u968F\uFF1B\u5E94\u7528\u5F00\u5408\u6BDB\u73BB\u7483\u540C\u53D7\u6B64\u5F00\u5173\u63A7\u5236
              </span>
            </span>
            <label class="md3-switch"><input type="checkbox" id="setWallpaperBlurSwitch" aria-label="\u58C1\u7EB8\u5B9E\u65F6\u6A21\u7CCA"><span class="slider"><span class="thumb"></span></span></label>
          </div>
        </div>
        <div class="theme-section-hint" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin:6px 4px 0;opacity:0.8;">
          \u5173\u95ED\u540E\u5168\u7CFB\u7EDF\u505C\u7528\u58C1\u7EB8\u6A21\u7CCA\uFF08\u5B9E\u65F6\u6A21\u7CCA\u5C42\u4E0D\u518D\u7ED8\u5236\uFF0C\u6027\u80FD\u654F\u611F\u8BBE\u5907\u63A8\u8350\u5173\u95ED\uFF09
        </div>
      </div>

      <!-- v9.94 #33 Monet \u52A8\u6001\u53D6\u8272\uFF08AOSP SystemUI mon\u0435t ColorScheme / Material You\uFF09 -->
      <div class="theme-section" style="margin-bottom:20px;" data-test="monet-section">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u52A8\u6001\u53D6\u8272</div>
        <div style="background:var(--md-surface-container,#232529);border-radius:18px;padding:14px 16px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="flex:1;min-width:0;">
              <div style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);">\u58C1\u7EB8\u53D6\u8272\u4E3B\u9898</div>
              <div id="setMonetSub" style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;">\u4ECE\u58C1\u7EB8\u63D0\u53D6\u8C03\u8272\u677F\uFF0C\u5168\u7CFB\u7EDF UI \u8DDF\u968F\uFF08Material You\uFF09</div>
            </div>
            <label class="md3-switch"><input type="checkbox" id="setMonetSwitch" data-test="monet-switch" aria-label="Monet \u52A8\u6001\u53D6\u8272"><span class="slider"><span class="thumb"></span></span></label>
          </div>
          <div id="setMonetSwatches" data-test="monet-swatches" style="display:flex;gap:6px;margin-top:12px;"></div>
          <div class="theme-section-hint" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin:8px 4px 0;opacity:0.8;line-height:1.6;">
            AOSP \u5BF9\u6807 WallpaperColors \u2192 mon\u0435t ColorScheme\uFF08accent1/2/3 + neutral1/2 \u4E94\u8C03\u8272\u677F\uFF09\u2192
            MD3 tone \u6620\u5C04\uFF1BCAM16/HCT \u8272\u5F69\u7A7A\u95F4\u4E0E SystemUI mon\u0435t \u540C\u6784\u3002\u63D0\u8272\u4EC5\u6362\u58C1\u7EB8\u65F6\u8FD0\u884C\uFF08\u786E\u5B9A\u6027\uFF1A\u540C\u56FE\u540C\u8272\u677F\uFF09\u3002
          </div>
        </div>
      </div>

      <!-- v11.50 #50 ColorBlendr \u5F0F\u4E3B\u9898\u8272\u81EA\u5B9A\u4E49\uFF08\u624B\u52A8\u914D\u8272\u8986\u76D6\u5C42\uFF0C\u4F18\u5148\u4E8E\u58C1\u7EB8\u53D6\u8272\uFF09 -->
      <div class="theme-section" style="margin-bottom:20px;" data-test="theme-color-section">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u4E3B\u9898\u8272</div>
        <div style="background:var(--md-surface-container,#232529);border-radius:18px;padding:14px 16px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="flex:1;min-width:0;">
              <div style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);">\u81EA\u5B9A\u4E49\u914D\u8272</div>
              <div id="setThemeColorSub" data-test="theme-color-sub" style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;">\u624B\u52A8\u914D\u8272\u8986\u76D6 Material You \u53D6\u8272\uFF08ColorBlendr \u5F0F\uFF09</div>
            </div>
            <label class="md3-switch"><input type="checkbox" id="setThemeColorSwitch" data-test="theme-color-switch" aria-label="\u81EA\u5B9A\u4E49\u914D\u8272"><span class="slider"><span class="thumb"></span></span></label>
          </div>
          <div id="setThemeColorPresets" data-test="theme-color-presets" style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;"></div>
          <div id="setThemeColorStyles" data-test="theme-color-styles" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px;"></div>
          <div style="margin-top:14px;">
            <div style="font-size:12px;font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);">\u53CC\u7AEF\u6DF7\u8272</div>
            <div style="display:flex;gap:10px;align-items:center;margin-top:8px;">
              <input type="color" id="setThemeColorBlendA" value="#0B57D0" aria-label="\u7AEF\u8272 A" style="width:36px;height:36px;border:none;border-radius:8px;background:none;cursor:pointer;padding:0;">
              <span style="font-size:12px;color:var(--md-on-surface-variant);">\u2192</span>
              <input type="color" id="setThemeColorBlendB" value="#984061" aria-label="\u7AEF\u8272 B" style="width:36px;height:36px;border:none;border-radius:8px;background:none;cursor:pointer;padding:0;">
              <button id="setThemeColorBlendApply" data-test="theme-color-blend-apply" style="margin-left:auto;padding:7px 14px;border-radius:999px;border:1px solid var(--md-outline-variant,rgba(255,255,255,0.2));background:transparent;color:var(--md-on-surface);font-size:var(--md-typescale-body-small-size);cursor:pointer;">\u7528\u4E2D\u70B9\u8272</button>
            </div>
            <div id="setThemeColorBlendStrip" data-test="theme-color-blend-strip" style="display:flex;height:18px;border-radius:6px;overflow:hidden;margin-top:8px;"></div>
          </div>
          <div style="margin-top:14px;display:flex;flex-direction:column;gap:10px;">
            <label style="font-size:12px;color:var(--md-on-surface-variant);display:flex;align-items:center;gap:10px;">\u4E3B\u8272\u9971\u548C<input type="range" id="setThemeColorAccentSat" data-test="tc-slider-accent-sat" min="0" max="200" step="1" value="100" class="mdslider" style="flex:1"></label>
            <label style="font-size:12px;color:var(--md-on-surface-variant);display:flex;align-items:center;gap:10px;">\u80CC\u666F\u9971\u548C<input type="range" id="setThemeColorBgSat" data-test="tc-slider-bg-sat" min="0" max="200" step="1" value="100" class="mdslider" style="flex:1"></label>
            <label style="font-size:12px;color:var(--md-on-surface-variant);display:flex;align-items:center;gap:10px;">\u80CC\u666F\u660E\u5EA6<input type="range" id="setThemeColorBgLight" data-test="tc-slider-bg-light" min="0" max="200" step="1" value="100" class="mdslider" style="flex:1"></label>
            <label style="font-size:12px;color:var(--md-on-surface-variant);display:flex;align-items:center;gap:10px;">\u5BF9\u6BD4\u5EA6<input type="range" id="setThemeColorContrast" data-test="tc-slider-contrast" min="-100" max="100" step="1" value="0" class="mdslider" style="flex:1"></label>
          </div>
          <input type="file" id="setThemeColorImport" accept=".json,application/json" hidden data-test="theme-color-import">
          <div style="display:flex;gap:8px;margin-top:14px;">
            <button id="setThemeColorImportBtn" data-test="theme-color-import-btn" style="flex:1;padding:10px 12px;border-radius:12px;border:1px solid var(--md-outline-variant,rgba(255,255,255,0.2));background:var(--md-surface-container-high,#2f3136);color:var(--md-on-surface);font-size:var(--md-typescale-body-small-size);cursor:pointer;">\u5BFC\u5165\u793E\u533A\u4E3B\u9898 .json</button>
            <button id="setThemeColorResetBtn" data-test="theme-color-reset-btn" style="flex:1;padding:10px 12px;border-radius:12px;border:1px solid var(--md-outline-variant,rgba(255,255,255,0.2));background:transparent;color:var(--md-on-surface);font-size:var(--md-typescale-body-small-size);cursor:pointer;">\u91CD\u7F6E\u4E3A\u58C1\u7EB8\u53D6\u8272</button>
          </div>
          <div class="theme-section-hint" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin:8px 4px 0;opacity:0.8;line-height:1.6;">
            ColorBlendr\uFF08GPL-3.0\uFF09\u8BED\u4E49\u79FB\u690D\uFF1A\u9884\u8BBE\u516B\u8272 / MONET \u5341\u98CE\u683C\uFF08\u2248 \u4E3A web \u8FD1\u4F3C\u6863\uFF09/ \u53CC\u7AEF HCT \u6DF7\u8272 /
            \u4E09\u6ED1\u6746\uFF080-200\uFF0C100 \u539F\u6837\uFF09/ \u5BF9\u6BD4\u5EA6\u3002\u81EA\u5B9A\u4E49\u914D\u8272\u542F\u7528\u65F6\u4F18\u5148\u4E8E\u58C1\u7EB8\u53D6\u8272\uFF1B\u793E\u533A\u4E3B\u9898 .json \u4E25\u683C
            codec \u6821\u9A8C\uFF08\u975E\u6CD5\u8F93\u5165\u62D2\u7EDD\uFF0CschemaVersion 1/2 \u517C\u5BB9\uFF09\u3002
          </div>
        </div>
      </div>

      <!-- \u7A0B\u5E8F\u5316\u52A8\u6001\u58C1\u7EB8 -->
      <div class="theme-section" style="margin-bottom:20px;">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;display:flex;align-items:center;justify-content:space-between;">
          <span>\u7A0B\u5E8F\u5316\u52A8\u6001\u58C1\u7EB8</span>
          <span class="theme-live-badge" style="font-size:var(--md-typescale-label-small-size);padding:2px 6px;border-radius:6px;background:hsl(var(--md-h,215) 80% 55% / 0.18);color:hsl(var(--md-h,215) 85% 65%);">\u5B9E\u65F6\u6E32\u67D3 \xB7 \u9AD8\u6E05</span>
        </div>
        <div class="proc-grid" id="setDynamicGrid" style="display:grid;grid-template-columns:repeat(2, 1fr);gap:10px;"></div>
        <div class="theme-section-hint" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin:6px 4px 0;opacity:0.8;">\u4EE3\u7801\u5B9E\u65F6\u7ED8\u5236\uFF0C\u4E0D\u5360\u5B58\u50A8\u7A7A\u95F4\uFF1B\u52A8\u6001\u58C1\u7EB8\u4E0E\u9759\u6001/\u89C6\u9891\u58C1\u7EB8\u4E8C\u9009\u4E00</div>
      </div>

      <!-- \u9759\u6001\u58C1\u7EB8\u7CBE\u9009\u5E93 -->
      <div class="theme-section" style="margin-bottom:20px;">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u9759\u6001\u58C1\u7EB8 \xB7 \u7CBE\u9009\u5E93</div>
        <div class="theme-wallpapers-grid compact" id="setWallpapersGrid" style="display:grid;grid-template-columns:repeat(3, 1fr);gap:10px;"></div>
      </div>

      <!-- \u81EA\u5B9A\u4E49\u58C1\u7EB8 -->
      <div class="theme-section" style="margin-bottom:20px;">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u81EA\u5B9A\u4E49\u58C1\u7EB8</div>
        <button class="theme-upload-zone" id="setUploadBtn" style="width:100%;display:flex;align-items:center;gap:12px;padding:14px 16px;background:var(--md-surface-container,#232529);border:1.5px dashed var(--md-outline-variant,rgba(255,255,255,0.2));border-radius:16px;cursor:pointer;color:var(--md-on-surface);text-align:left;">
          ${S.folder}
          <span style="display:flex;flex-direction:column;gap:3px;">
            <span style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);">\u4E0A\u4F20\u56FE\u7247 / \u89C6\u9891</span>
            <span style="font-size:12px;color:var(--md-on-surface-variant);">\u81EA\u52A8\u8BC6\u522B\uFF1A\u56FE\u7247 \u2192 \u9759\u6001\u58C1\u7EB8\uFF0C\u89C6\u9891 \u2192 \u52A8\u6001\u58C1\u7EB8</span>
          </span>
        </button>
      </div>

      <!-- v9.94 #187 \u81EA\u5B9A\u4E49\u5B57\u4F53\uFF1A\u5355\u6587\u4EF6 + zip \u591A\u5B57\u91CD\u5B57\u4F53\u5305\uFF08JSZip \u590D\u7528\u65E2\u6709 vendor\uFF09 -->
      <div class="theme-section" style="margin-bottom:20px;" data-test="font-section">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u5B57\u4F53</div>
        <div style="background:var(--md-surface-container,#232529);border-radius:18px;padding:12px 16px;display:flex;align-items:center;gap:14px;margin-bottom:10px;">
          <div style="flex:1;min-width:0;">
            <div style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);">\u5F53\u524D\u5B57\u4F53</div>
            <div id="setFontSub" data-test="font-status" style="font-size:12px;color:var(--md-on-surface-variant);margin-top:3px;">\u7CFB\u7EDF\u9ED8\u8BA4</div>
          </div>
          <button id="setFontClearBtn" data-test="font-clear" style="display:none;flex:none;padding:7px 14px;border-radius:999px;border:1px solid var(--md-outline-variant,rgba(255,255,255,0.2));background:transparent;color:var(--md-on-surface);font-size:var(--md-typescale-body-small-size);cursor:pointer;">\u6062\u590D\u9ED8\u8BA4</button>
        </div>
        <button class="theme-upload-zone" id="setFontUploadBtn" data-test="font-upload" style="width:100%;display:flex;align-items:center;gap:12px;padding:14px 16px;background:var(--md-surface-container,#232529);border:1.5px dashed var(--md-outline-variant,rgba(255,255,255,0.2));border-radius:16px;cursor:pointer;color:var(--md-on-surface);text-align:left;">
          ${S.folder}
          <span style="display:flex;flex-direction:column;gap:3px;">
            <span style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);">\u5BFC\u5165\u5B57\u4F53 / \u5B57\u4F53\u5305</span>
            <span style="font-size:12px;color:var(--md-on-surface-variant);">.ttf / .otf / .woff / .woff2 \u5355\u6587\u4EF6\uFF0C\u6216 .zip \u591A\u5B57\u91CD\u5B57\u4F53\u5305</span>
          </span>
        </button>
        <div class="theme-section-hint" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin:6px 4px 0;opacity:0.8;line-height:1.6;">
          zip \u5B57\u4F53\u5305\u6309\u5305\u5185 manifest.json \u663E\u5F0F\u58F0\u660E\u6216\u6587\u4EF6\u540D\uFF08Regular / Bold / Light\u2026\uFF09\u63A8\u65AD\u5B57\u91CD\u6863\u4F4D\uFF1B
          \u591A\u5B57\u91CD\u5305\u4E3A font-weight \u79BB\u6563\u9009\u6863\uFF0C\u975E\u53EF\u53D8\u5B57\u4F53\u8FDE\u7EED\u8F74\u63D2\u503C\uFF08\u540E\u8005\u5C5E\u53EF\u53D8\u5B57\u4F53\u8DEF\u7EBF\uFF09
        </div>
      </div>

      <!-- v9.94 #20 \u9501\u5C4F\u8868\u76D8\u7CFB\u7EDF\uFF1A\u65F6\u949F\u6837\u5F0F + \u65F6\u949F\u5B57\u4F53\u53CC\u8282\uFF08Android 13 QPR2\u300C\u58C1\u7EB8\u548C\u6837\u5F0F\u2192\u9501\u5C4F\u300D
           \u8DEF\u5F84\u6620\u5C04\uFF1B\u672C sheet \u5373\u4E8C\u7EA7\u83DC\u5355\u5143\uFF0C\u53CC\u8282\u5185\u70B9\u9009\u5373\u65F6\u5E94\u7528\u3001\u9501\u5B9A\u5C4F\u5B9E\u65F6\u53CD\u6620\uFF09\u3002
           \u5199\u8DEF\u5F84 window.__lockClockFaces\uFF08lock-screen.js \u66B4\u9732\u552F\u4E00\u6301\u4E45\u5316\u5165\u53E3\uFF0C\u96F6 import\uFF09\u3002 -->
      <div class="theme-section" style="margin-bottom:20px;" data-test="lockclock-section">
        <div class="theme-section-label" style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-primary);margin:0 4px 8px;">\u9501\u5C4F\u65F6\u949F</div>
        <div style="background:var(--md-surface-container,#232529);border-radius:18px;padding:12px 16px;">
          <div style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);margin-bottom:10px;">\u65F6\u949F\u6837\u5F0F</div>
          <div id="lockFaceGrid" data-test="lockface-grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;"></div>
          <!-- v11.50 #101\uFF1AAI \u751F\u6210\u8868\u76D8\u9762\u677F\uFF08\u751F\u6210\u7ED3\u679C\u843D CLOCK_FACES \u7B2C 5 \u8138 custom\u2014\u2014\u5355\u4E00\u72B6\u6001\u6E90\uFF09 -->
          <div id="watchfaceGenPanel" data-test="watchface-gen-panel" style="margin-top:10px;"></div>
          <div class="theme-section-hint" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin:8px 2px 0;opacity:0.8;line-height:1.6;">
            \u7F29\u7565\u5361\u5B9E\u65F6\u6E32\u67D3\u5F53\u524D\u65F6\u95F4\uFF1BClockSize \u5927\u5C0F\u949F\u6863\u4F4D\uFF08\u901A\u77E5\u538B\u7F29\uFF09\u4E0E\u8868\u76D8\u72EC\u7ACB\u5E76\u5B58\uFF08AOSP \u53CC\u5E27\u57DF\u5206\u79BB\uFF09
          </div>
        </div>
        <div style="background:var(--md-surface-container,#232529);border-radius:18px;padding:12px 16px;margin-top:10px;">
          <div style="font-size:var(--md-typescale-body-medium-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);margin-bottom:10px;">\u65F6\u949F\u5B57\u4F53</div>
          <div id="clockFontGrid" data-test="clockfont-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;"></div>
          <div class="theme-section-hint" style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin:8px 2px 0;opacity:0.8;line-height:1.6;">
            \u4E0E\u65F6\u949F\u5E94\u7528\u5B57\u4F53\u9009\u62E9\u5171\u7528\u540C\u4E00\u5B58\u50A8\uFF08\u4E00\u5904\u5B9E\u73B0\u4E09\u5904\u5F15\u7528\uFF09\uFF1B\u9884\u89C8 10:08 \u5B9E\u65F6\u6E32\u67D3\uFF0C
            \u5916\u94FE\u5B57\u4F53\u79BB\u7EBF\u65F6\u56DE\u843D\u7CFB\u7EDF\u6808
          </div>
        </div>
      </div>
    </div>
  `;function t(){const a=e.querySelector("#setNavWallpaperThumb"),r=e.querySelector("#setNavWallpaperSub");if(r){let u="\u9759\u6001 / \u52A8\u6001 / \u89C6\u9891";try{if(window.__videoWallpaper&&window.__videoWallpaper.isVideoActive())u="\u5F53\u524D\u4F7F\u7528\uFF1A\u89C6\u9891\u52A8\u6001\u58C1\u7EB8";else{const p=L();if(p){const g=N.find(m=>m.id===p);u=`\u5F53\u524D\u4F7F\u7528\uFF1A${g?g.name:"\u7A0B\u5E8F\u5316"}\u52A8\u6001\u58C1\u7EB8`}else u=localStorage.getItem("aosp-desktop:wallpaper")||""?"\u5F53\u524D\u4F7F\u7528\uFF1A\u81EA\u5B9A\u4E49 / \u9884\u8BBE\u9759\u6001\u58C1\u7EB8":"\u9759\u6001 / \u52A8\u6001 / \u89C6\u9891"}}catch{}r.textContent=u}if(a){let u="";try{if(window.__videoWallpaper&&window.__videoWallpaper.isVideoActive())u=window.__videoWallpaper.getVideoFrameDataURL()||"";else if(L())u=Oe()||"";else{const g=(document.getElementById("desktop")?.style.backgroundImage||"").match(/url\(["']?(.+?)["']?\)/);u=g?g[1]:""}}catch{}a.style.backgroundImage=u?`url('${u}')`:"none"}const n=e.querySelector("#setThemeModeRow");if(n){const u=Le();n.querySelectorAll(".theme-mode-opt").forEach(p=>{const g=p.dataset.mode===u;p.style.background=g?"hsl(var(--md-h,215) 80% 55% / 0.25)":"transparent",p.style.color=g?"hsl(var(--md-h,215) 85% 65%)":"var(--md-on-surface-variant)",p.style.fontWeight=g?"600":"500"})}const d=e.querySelector("#setFontSub"),h=e.querySelector("#setFontClearBtn");if(d){const u=X(),p=rt();d.textContent=u?`\u5F53\u524D\u4F7F\u7528\uFF1A${u}${p&&p.length>1?` \xB7 ${p.length} \u6863\u5B57\u91CD`:p&&p.length===1?` \xB7 ${p[0].weight}`:""}`:"\u7CFB\u7EDF\u9ED8\u8BA4"}h&&(h.style.display=X()?"":"none")}const s=e.querySelector("#setThemeModeRow");s&&s.querySelectorAll(".theme-mode-opt").forEach(a=>{a.addEventListener("click",()=>{Ae(a.dataset.mode),t()})});const i=e.querySelector("#setWallpaperBlurSwitch");i&&(Q(i,St()),i.addEventListener("change",()=>{kt(i.checked),window.showSystemToast&&window.showSystemToast(i.checked?"\u58C1\u7EB8\u5B9E\u65F6\u6A21\u7CCA\u5DF2\u5168\u5C40\u5F00\u542F":"\u58C1\u7EB8\u5B9E\u65F6\u6A21\u7CCA\u5DF2\u5168\u5C40\u5173\u95ED",S.colour_correction)}));const l=e.querySelector("#setMonetSwitch"),v=e.querySelector("#setMonetSub"),f=e.querySelector("#setMonetSwatches"),w=()=>{if(l&&Q(l,isMonetEnabled()),v){const a=getMonetSeed();v.textContent=isMonetEnabled()?`\u5DF2\u4ECE\u58C1\u7EB8\u53D6\u8272\uFF08seed ${a!=null?Re(a):"\u9ED8\u8BA4"}\uFF09`:"\u4ECE\u58C1\u7EB8\u63D0\u53D6\u8C03\u8272\u677F\uFF0C\u5168\u7CFB\u7EDF UI \u8DDF\u968F\uFF08Material You\uFF09"}if(f){f.innerHTML="";const a=getMonetSeed(),r=a!=null?ve(a):ve(4280376800),n=ce()==="light"?"light":"dark",d={accent1:80,accent2:80,accent3:80,neutral1:40,neutral2:60};for(const[h,u]of Object.entries(d)){const p=document.createElement("div");p.setAttribute("data-test",`monet-swatch-${h}`),p.style.cssText=`flex:1;height:26px;border-radius:8px;background:${r[h].toCss(u)};border:1px solid var(--md-outline-variant,rgba(255,255,255,0.12));`,f.appendChild(p)}}};l&&(Q(l,isMonetEnabled()),l.addEventListener("change",()=>{setMonetEnabled(l.checked,!0),w()}),w());const T=e.querySelector("#setThemeColorSwitch"),M=e.querySelector("#setThemeColorSub"),k=e.querySelector("#setThemeColorPresets"),R=e.querySelector("#setThemeColorStyles"),B=e.querySelector("#setThemeColorBlendA"),W=e.querySelector("#setThemeColorBlendB"),xe=e.querySelector("#setThemeColorBlendApply"),j=e.querySelector("#setThemeColorBlendStrip"),re=e.querySelector("#setThemeColorAccentSat"),se=e.querySelector("#setThemeColorBgSat"),oe=e.querySelector("#setThemeColorBgLight"),q=e.querySelector("#setThemeColorContrast"),F=e.querySelector("#setThemeColorImport"),be=e.querySelector("#setThemeColorImportBtn"),we=e.querySelector("#setThemeColorResetBtn"),c=Object.assign({seed:"#0B57D0",style:"TONAL_SPOT",secondary:null,tertiary:null,contrast:0,accentSaturation:100,backgroundSaturation:100,backgroundLightness:100,enabled:!1},getCustomThemeColor()||{}),E=()=>{T&&Q(T,!!c.enabled),M&&(M.textContent=c.enabled?`\u5DF2\u5E94\u7528\u81EA\u5B9A\u4E49\u914D\u8272\uFF08${c.seed} \xB7 ${c.style}\uFF09\u2014\u2014\u8986\u76D6\u58C1\u7EB8\u53D6\u8272`:"\u624B\u52A8\u914D\u8272\u8986\u76D6 Material You \u53D6\u8272\uFF08ColorBlendr \u5F0F\uFF09"),k&&k.querySelectorAll("[data-tc-preset]").forEach(a=>{const r=a.dataset.tcPreset===String(c.seed).toUpperCase();a.style.outline=r?"2px solid var(--md-primary)":"none",a.style.outlineOffset="2px"}),R&&R.querySelectorAll("[data-tc-style]").forEach(a=>{const r=a.dataset.tcStyle===c.style;a.style.background=r?"var(--md-primary)":"var(--md-surface-container-high,#2f3136)",a.style.color=r?"var(--md-on-primary,#fff)":"var(--md-on-surface)"}),re&&(re.value=String(c.accentSaturation)),se&&(se.value=String(c.backgroundSaturation)),oe&&(oe.value=String(c.backgroundLightness)),q&&(q.value=String(Math.round((c.contrast||0)*100)))};k&&(k.innerHTML=bt.map(a=>`
      <div data-tc-preset="${a.hex}" data-test="tc-preset-${a.hex.slice(1)}" role="button" tabindex="0"
        aria-label="\u9884\u8BBE\u4E3B\u9898\u8272 ${a.name}" title="${a.name} ${a.hex}"
        style="width:34px;height:34px;border-radius:50%;background:${a.hex};cursor:pointer;border:2px solid var(--md-outline-variant,rgba(255,255,255,0.15));"></div>
    `).join(""),k.querySelectorAll("[data-tc-preset]").forEach(a=>{const r=()=>{c.seed=a.dataset.tcPreset,c.enabled=!0,applyCustomThemeColor(c,!0),E()};a.addEventListener("click",r),a.addEventListener("keydown",n=>{(n.key==="Enter"||n.key===" ")&&(n.preventDefault(),r())})})),R&&(R.innerHTML=wt.map(a=>`
      <button data-tc-style="${a.name}" data-test="tc-style-${a.name}" title="${a.desc}"
        style="padding:5px 10px;border-radius:999px;border:1px solid var(--md-outline-variant,rgba(255,255,255,0.2));background:var(--md-surface-container-high,#2f3136);color:var(--md-on-surface);font-size:var(--md-typescale-label-small-size);cursor:pointer;">${a.label}${a.tier!=="native"?" \u2248":""}</button>
    `).join(""),R.querySelectorAll("[data-tc-style]").forEach(a=>{a.addEventListener("click",()=>{c.style=a.dataset.tcStyle,c.enabled=!0,applyCustomThemeColor(c,!0),E()})}));const ne=()=>{if(!j||!B||!W)return;const a=je(B.value,W.value,7);if(!a){j.innerHTML="";return}j.innerHTML=a.map(r=>`
      <div data-tc-ramp="${r.hex}" title="${r.hex}" style="flex:1;background:${r.hex};cursor:pointer;"></div>
    `).join(""),j.querySelectorAll("[data-tc-ramp]").forEach(r=>{r.addEventListener("click",()=>{c.seed=r.dataset.tcRamp,c.enabled=!0,applyCustomThemeColor(c,!0),E()})})};B&&W&&(ne(),B.addEventListener("input",ne),W.addEventListener("input",ne)),xe&&B&&W&&xe.addEventListener("click",()=>{const a=je(B.value,W.value,5);a&&(c.seed=a[2].hex,c.enabled=!0,applyCustomThemeColor(c,!0),E())}),[[re,"accentSaturation"],[se,"backgroundSaturation"],[oe,"backgroundLightness"]].forEach(([a,r])=>{a&&(a.addEventListener("input",()=>{c[r]=parseInt(a.value,10)||100,c.enabled=!0,applyCustomThemeColor(c,!1)}),a.addEventListener("change",()=>E()))}),q&&(q.addEventListener("input",()=>{c.contrast=(parseInt(q.value,10)||0)/100,c.enabled=!0,applyCustomThemeColor(c,!1)}),q.addEventListener("change",()=>E())),be&&F&&(be.addEventListener("click",()=>F.click()),F.addEventListener("change",()=>{const a=F.files&&F.files[0];if(!a)return;const r=new FileReader;r.onload=()=>{const n=De(String(r.result||""));if(!n){window.showSystemToast&&window.showSystemToast("\u5BFC\u5165\u5931\u8D25\uFF1A\u975E ColorBlendr \u793E\u533A\u4E3B\u9898\u683C\u5F0F\u6216\u8F7D\u8377\u975E\u6CD5",S.palette);return}c.seed="#"+(n.seed&16777215).toString(16).padStart(6,"0"),c.secondary=n.secondary?"#"+(n.secondary&16777215).toString(16).padStart(6,"0"):null,c.tertiary=n.tertiary?"#"+(n.tertiary&16777215).toString(16).padStart(6,"0"):null,c.style=n.style,c.accentSaturation=n.accentSaturation,c.backgroundSaturation=n.backgroundSaturation,c.backgroundLightness=n.backgroundLightness,c.enabled=!0,applyCustomThemeColor(c,!0),E(),window.showSystemToast&&window.showSystemToast(`\u793E\u533A\u4E3B\u9898\u5DF2\u5BFC\u5165\uFF1A${n.name}`,S.palette)},r.readAsText(a),F.value=""})),we&&we.addEventListener("click",()=>{clearCustomThemeColor(!0),c.enabled=!1,E()}),T&&T.addEventListener("change",()=>{c.enabled=T.checked,c.enabled?applyCustomThemeColor(c,!0):clearCustomThemeColor(!0),E()}),E();const ie=e.querySelector("#setWallpaperSourceRow");if(ie){const a=()=>{const r=e.querySelector("#setDynamicGrid"),n=r?r.closest(".theme-section")||r:e.querySelector("#setNavWallpaperRow");n&&n.isConnected&&(n.scrollIntoView({behavior:"smooth",block:"start"}),n.style.transition="box-shadow 0.4s ease",n.style.boxShadow="0 0 0 2px hsl(var(--md-h,215) 85% 60%)",setTimeout(()=>{n.isConnected&&(n.style.boxShadow="")},1200))};ie.addEventListener("click",a),ie.addEventListener("keydown",r=>{(r.key==="Enter"||r.key===" ")&&(r.preventDefault(),a())})}const $=e.querySelector("#setDynamicGrid");if($){const a=L();$.innerHTML=N.map((u,p)=>`
      <div class="wallpaper-thumb-card proc-card ${p===0?"proc-hero":""} ${u.id===a?"active":""}" data-proc="${u.id}" style="cursor:pointer;position:relative;border-radius:14px;overflow:hidden;border:1.5px solid ${u.id===a?"hsl(var(--md-h,215) 85% 60%)":"transparent"};background:var(--md-surface-container-high,#2f3136);">
        <div data-proc-thumb="${u.id}" style="height:86px;background-color:var(--md-surface-container-high,#2f3136);background-size:cover;background-position:center;"></div>
        <div style="padding:8px 10px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:12px;font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);">${u.name}</span>
          <span style="font-size:9px;padding:2px 5px;border-radius:4px;background:hsl(var(--md-h,215) 80% 55% / 0.2);color:hsl(var(--md-h,215) 85% 65%);font-weight:var(--md-typescale-title-large-weight);">LIVE</span>
        </div>
      </div>
    `).join("");const r=Array.from($.querySelectorAll("[data-proc-thumb]"));let n=0;const d=()=>{if(n>=r.length)return;const u=r[n++],p=Fe(u.dataset.procThumb);u.isConnected&&p&&(u.style.backgroundImage=`url('${p}')`),n<r.length&&h()},h=()=>{typeof requestIdleCallback=="function"?requestIdleCallback(d,{timeout:900}):setTimeout(d,64)};r.length&&h(),$.querySelectorAll("[data-proc]").forEach(u=>{u.addEventListener("click",()=>{const p=u.dataset.proc,g=N.find(m=>m.id===p);if(g){K(),J();try{localStorage.removeItem("aosp-desktop:wallpaper"),sessionStorage.removeItem("aosp-desktop:wallpaper")}catch{}We(p),applyThemeHue(g.hue,!1),t(),$.querySelectorAll("[data-proc]").forEach(m=>{const y=m.dataset.proc===p;m.style.borderColor=y?"hsl(var(--md-h,215) 85% 60%)":"transparent"})}})})}const le=e.querySelector("#setWallpapersGrid");le&&(le.innerHTML=PRESET_WALLPAPERS.map((a,r)=>`
      <div class="wallpaper-thumb-card" data-idx="${r}" style="cursor:pointer;border-radius:12px;overflow:hidden;background:var(--md-surface-container-high,#2f3136);border:1.5px solid transparent;">
        <div style="height:90px;background-size:cover;background-position:center;background-image:url('${a.url}');"></div>
        <div style="padding:6px 8px;font-size:var(--md-typescale-label-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${a.name}</div>
      </div>
    `).join(""),le.querySelectorAll(".wallpaper-thumb-card").forEach(a=>{a.addEventListener("click",()=>{const r=parseInt(a.dataset.idx,10),n=PRESET_WALLPAPERS[r];if(n){K(),qe(),J(),_e(),$e.desktop.style.backgroundImage=`url('${n.url}')`;try{localStorage.setItem("aosp-desktop:wallpaper",n.url)}catch{}applyThemeHue(n.hue,!0),document.querySelectorAll("iframe").forEach(d=>{try{d.contentWindow.postMessage({type:"set-wallpaper",url:n.url},"*")}catch{}}),window.showSystemToast&&window.showSystemToast(`\u5DF2\u5E94\u7528\u58C1\u7EB8: ${n.name}`,S.palette),t(),$&&$.querySelectorAll("[data-proc]").forEach(d=>{d.style.borderColor="transparent"})}})}));const Se=e.querySelector("#setUploadBtn");Se&&Se.addEventListener("click",()=>{ze()});const ke=e.querySelector("#setFontUploadBtn");ke&&ke.addEventListener("click",()=>{tt()});const Ee=e.querySelector("#setFontClearBtn");Ee&&Ee.addEventListener("click",async()=>{await at(),window.showSystemToast&&window.showSystemToast("\u5DF2\u6062\u590D\u9ED8\u8BA4\u5B57\u4F53",S.folder),t()});const Te=()=>{if(!e.isConnected){window.removeEventListener("font-changed",Te);return}t()};window.addEventListener("font-changed",Te);const Ze=()=>{if(!e.isConnected)return;const a=e.querySelector("#setDynamicGrid"),r=L();a&&a.querySelectorAll("[data-proc]").forEach(n=>{const d=n.dataset.proc===r&&!(window.__videoWallpaper&&window.__videoWallpaper.isVideoActive());n.style.borderColor=d?"hsl(var(--md-h,215) 85% 60%)":"transparent"}),t()};window.addEventListener("wallpaper-changed",Ze);const G=e.querySelector("#lockFaceGrid"),H=()=>{if(!G)return;let a="double";try{a=JSON.parse(localStorage.getItem(dt)||"{}").id||"double"}catch{}G.innerHTML=Ie.map(r=>{const n=r.id===a,d=mt(r,{date:new Date,size:"small",customConfig:r.id==="custom"?_.getConfig():null});return'<button data-lockface="'+r.id+'" data-test="lockface-'+r.id+'" aria-label="\u9501\u5C4F\u65F6\u949F\u6837\u5F0F '+r.label+'" style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px 8px;border-radius:14px;border:2px solid '+(n?"hsl(var(--md-h,215) 85% 60%)":"transparent")+";background:"+(n?"hsl(var(--md-h,215) 80% 55% / 0.12)":"var(--md-surface-container-high,rgba(255,255,255,0.05))")+';cursor:pointer;color:var(--md-on-surface);"><span style="display:flex;align-items:center;justify-content:center;height:52px;width:100%;font-size:19px;line-height:1.1;overflow:hidden;">'+d+'</span><span style="font-size:var(--md-typescale-label-small-size);font-weight:var(--md-typescale-title-medium-weight);">'+r.label+"</span></button>"}).join(""),G.querySelectorAll('[data-face="analog"]').forEach(r=>{r.style.setProperty("--analog-size","44px")})};H(),G&&G.addEventListener("click",a=>{const r=a.target.closest("[data-lockface]");if(!r)return;const n=r.getAttribute("data-lockface");if(window.__lockClockFaces&&window.__lockClockFaces.setFace){window.__lockClockFaces.setFace(n);const d=Ie.find(h=>h.id===n);window.showSystemToast&&d&&window.showSystemToast("\u9501\u5C4F\u65F6\u949F\u6837\u5F0F\uFF1A"+d.label)}H()});const U=e.querySelector("#watchfaceGenPanel"),de=()=>{if(!U)return;const a=_.getConfig(),r=_.getLocks();U.innerHTML='<div style="border:1px solid var(--md-outline-variant,rgba(255,255,255,0.08));border-radius:14px;padding:10px 12px;"><div style="display:flex;align-items:center;gap:8px;"><span style="font-size:12px;color:var(--md-on-surface-variant);flex:1;min-width:0;">AI \u751F\u6210\u8868\u76D8 \xB7 seed '+a.seed+'\uFF08\u53EF\u590D\u73B0\uFF09</span><button data-wfgen="reroll" data-test="watchface-gen-btn" style="flex:none;padding:6px 14px;border-radius:999px;border:none;background:hsl(var(--md-h,215) 80% 60%);color:#fff;font-size:12px;font-weight:var(--md-typescale-title-medium-weight);cursor:pointer;">\u91CD\u65B0\u751F\u6210</button></div><div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:8px;">'+ht.map(n=>{const d=r[n.key]!==void 0;return'<button data-wfdim="'+n.key+'" data-test="watchface-lock-'+n.key+'" aria-pressed="'+d+'" aria-label="\u9501\u5B9A\u7EF4\u5EA6 '+n.label+'" style="padding:5px 10px;border-radius:999px;border:1px solid '+(d?"hsl(var(--md-h,215) 80% 60%)":"var(--md-outline-variant,rgba(255,255,255,0.14))")+";background:"+(d?"hsl(var(--md-h,215) 80% 55% / 0.16)":"transparent")+';color:var(--md-on-surface);font-size:var(--md-typescale-label-small-size);cursor:pointer;">'+(d?"\u{1F512} ":"")+n.label+"\uFF1A"+gt(n.key,a[n.key])+"</button>"}).join("")+'</div><div style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);opacity:0.75;padding-top:6px;line-height:1.5;">\u70B9\u7EF4\u5EA6\u5361\u9501\u5B9A/\u89E3\u9501\uFF1B\u91CD\u63B7\u4EC5\u968F\u673A\u672A\u9501\u5B9A\u7EF4\u5EA6\uFF1B\u62A4\u680F\u81EA\u52A8\u4FEE\u6B63\u4E0D\u53EF\u8BFB\u7EC4\u5408\u3002\u975E\u771F AI \u6A21\u578B\u2014\u2014\u53C2\u6570\u5316\u751F\u6210\uFF08seed \u53EF\u590D\u73B0\uFF09\u3002</div></div>'};de(),U&&U.addEventListener("click",a=>{const r=a.target.closest("[data-wfdim]");if(r){const d=r.getAttribute("data-wfdim"),h=_.getLocks()[d]!==void 0;_.toggleLock(d,!h),de();return}a.target.closest('[data-wfgen="reroll"]')&&(_.reroll(),window.__lockClockFaces&&window.__lockClockFaces.setFace&&window.__lockClockFaces.setFace("custom"),H(),de(),window.showSystemToast&&window.showSystemToast("\u5DF2\u751F\u6210\u65B0\u8868\u76D8\uFF08seed "+_.getConfig().seed+"\uFF09"))});const O=e.querySelector("#clockFontGrid"),V=()=>{if(!O)return;let a="system";try{a=JSON.parse(localStorage.getItem(ct)||"{}").id||"system"}catch{}O.innerHTML=Me.map(r=>{const n=r.id===a,d=r.id==="user"?"var(--custom-user-font, inherit)":r.family?"'"+r.family+"','RobotoFlex',monospace":"inherit",h=r.id==="user"?X()?"\u5DF2\u5BFC\u5165\uFF1A"+X():"\u672A\u5BFC\u5165\uFF08\u4E0A\u65B9\u5BFC\u5165\u533A\uFF09":r.note;return'<button data-clockfont="'+r.id+'" data-test="clockfont-'+r.id+'" aria-label="\u65F6\u949F\u5B57\u4F53 '+r.label+'" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 6px 8px;border-radius:14px;border:2px solid '+(n?"hsl(var(--md-h,215) 85% 60%)":"transparent")+";background:"+(n?"hsl(var(--md-h,215) 80% 55% / 0.12)":"var(--md-surface-container-high,rgba(255,255,255,0.05))")+';cursor:pointer;color:var(--md-on-surface);min-width:0;"><span style="font-family:'+d+';font-size:var(--md-typescale-headline-small-size);line-height:1.15;font-variant-numeric:tabular-nums;">10:08</span><span style="font-size:var(--md-typescale-label-small-size);font-weight:var(--md-typescale-title-medium-weight);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">'+r.label+'</span><span style="font-size:9px;color:var(--md-on-surface-variant);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">'+h+"</span></button>"}).join("")};if(V(),["aclock","acsolid","clockopia","gsflex"].forEach(a=>{xt(a).then(r=>{r&&V()})}),O&&O.addEventListener("click",a=>{const r=a.target.closest("[data-clockfont]");if(!r)return;const n=r.getAttribute("data-clockfont");if(window.__lockClockFaces&&window.__lockClockFaces.setFont){window.__lockClockFaces.setFont(n);const d=Me.find(h=>h.id===n);window.showSystemToast&&d&&window.showSystemToast("\u65F6\u949F\u5B57\u4F53\uFF1A"+d.label)}V()}),O&&!document.getElementById("clockAxesPanel")){const a={ROND:"\u5706\u5EA6",opsz:"\u5149\u5B66\u5C3A\u5BF8",slnt:"\u503E\u659C",wdth:"\u5BBD\u5EA6",wght:"\u5B57\u91CD"},r=Z(),n=m=>(Math.round(m*10)/10).toString();O.insertAdjacentHTML("afterend",`
      <style>
        /* \u4E94\u8F74\u6ED1\u6746\uFF1A\u7AD6\u6761\u624B\u67C4\uFF08\u94C1\u5F8B\u5408\u89C4\u2014\u20144dp \u5BBD 44dp \u9AD8\u5706\u89D2\u6761\uFF0C\u975E\u9ED8\u8BA4\u5706\u70B9\uFF09 */
        /* 2026-12-12 \u5168\u5E93\u53BB\u65E7\u6539\u65B0\uFF1A.axis-slider \u81EA\u5B9A\u4E49 6\xD740 \u7AD6\u67C4 / 4px \u8F68\u9053\u6574\u6BB5\u9000\u5F79\uFF0C
   \u51E0\u4F55\u552F\u4E00\u53D6\u81EA _shared/m3e-controls.css \u7684 .mdslider\uFF08\u5B9E\u9A8C\u7530 4\xD744 / 16dp / 6dp \u95F4\u9699\uFF09\u3002 */
#clockAxesPanel .axis-slider { flex: 1; min-width: 0; }
        #clockAxesPanel .axis-chip { border: 1.5px solid var(--md-outline-variant, rgba(128,128,128,0.35)); background: var(--md-surface-container, rgba(128,128,128,0.08)); color: var(--md-on-surface); border-radius: 999px; padding: 5px 12px; font-size: var(--md-typescale-label-small-size); cursor: pointer; white-space: nowrap; }
        #clockAxesPanel .axis-chip:active { transform: scale(0.96); }
        #clockAxesPanel .axis-row { display: flex; align-items: center; gap: 12px; }
        #clockAxesPanel .axis-label { width: 64px; font-size: var(--md-typescale-label-small-size); color: var(--md-on-surface-variant); flex-shrink: 0; }
        #clockAxesPanel .axis-val { width: 44px; text-align: right; font-size: var(--md-typescale-label-small-size); font-variant-numeric: tabular-nums; color: var(--md-on-surface-variant); flex-shrink: 0; }
      </style>
      <div id="clockAxesPanel" data-test="clock-axes-panel" style="margin-top:14px;padding:14px;border-radius:16px;background:var(--md-surface-container-low,rgba(128,128,128,0.06));">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">
          <div style="font-size:var(--md-typescale-body-small-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface);">\u4E94\u8F74\u81EA\u7531\u8C03\u8282<span style="font-size:var(--md-typescale-label-small-size);font-weight:var(--md-typescale-body-large-weight);color:var(--md-on-surface-variant);margin-left:8px;">Google Sans Flex \u53EF\u53D8\u5B57\u4F53 \xB7 \u9501\u5C4F\u5927\u65F6\u949F\u4E0E\u65F6\u949F\u5E94\u7528\u5168\u5C40\u540C\u6B65</span></div>
          <button id="axesResetBtn" data-test="axes-reset" style="border:none;background:transparent;color:var(--md-primary);font-size:var(--md-typescale-label-small-size);cursor:pointer;flex-shrink:0;">\u6062\u590D\u9ED8\u8BA4</button>
        </div>
        <div style="display:flex;align-items:center;gap:16px;margin:10px 0 12px;">
          <div id="axesPreview" data-test="axes-preview" style="min-width:150px;padding:10px 16px;border-radius:14px;background:var(--md-surface-container-high,rgba(128,128,128,0.10));font-family:'GoogleSansFlex',monospace;font-size:var(--md-typescale-display-medium-size);line-height:1.1;font-variant-numeric:tabular-nums;color:var(--md-on-surface);">10:08</div>
          <div id="axesCssOut" style="font-size:var(--md-typescale-label-small-size);font-variant-numeric:tabular-nums;color:var(--md-on-surface-variant);word-break:break-all;flex:1;min-width:0;"></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${D.map(m=>{const y=pt[m];return'<div class="axis-row"><span class="axis-label">'+(a[m]||m)+' <span style="opacity:0.6;font-variant-numeric:tabular-nums;">'+m+'</span></span><input class="mdslider axis-slider" type="range" data-axis="'+m+'" data-test="axes-slider-'+m+'" min="'+y.min+'" max="'+y.max+'" step="'+y.step+'" value="'+r[m]+'" aria-label="'+(a[m]||m)+'\u8F74"><span class="axis-val" data-axisval="'+m+'">'+n(r[m])+"</span></div>"}).join("")}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          ${Be.map(m=>'<button class="axis-chip" data-preset="'+m.id+'" data-test="axes-preset-'+m.id+'" title="'+m.note+'">'+m.label+"</button>").join("")}
        </div>
        <div style="font-size:var(--md-typescale-label-small-size);color:var(--md-on-surface-variant);margin-top:8px;">\u9884\u8BBE\u6863 = deskclock 9.3 \u6E90\u7801\u8F74\u771F\u503C\uFF08style \u540D\u89C1 title \u60AC\u6D6E\uFF09</div>
      </div>
    `);const d=document.getElementById("clockAxesPanel"),h=d.querySelector("#axesPreview"),u=d.querySelector("#axesCssOut"),p=m=>{const y=ft(m);h.style.fontVariationSettings=y,u.textContent=y,D.forEach(x=>{const b=d.querySelector('[data-axisval="'+x+'"]');b&&(b.textContent=n(m[x]))})};p(r),d.addEventListener("input",m=>{const y=m.target.closest(".axis-slider");if(!y)return;const x=y.getAttribute("data-axis"),b=Z();b[x]=Number(y.value);const z=fe(b);p(z)}),d.addEventListener("click",m=>{const y=m.target.closest("[data-preset]");if(y){const x=Be.find(b=>b.id===y.getAttribute("data-preset"));if(x){const b=fe(x.axes);p(b),D.forEach(z=>{const Ce=d.querySelector('[data-axis="'+z+'"]');Ce&&(Ce.value=b[z])}),window.showSystemToast&&window.showSystemToast("\u9884\u8BBE\uFF1A"+x.label+"\uFF08"+x.note+"\uFF09")}return}if(m.target.closest("#axesResetBtn")){const x=fe(ut);p(x),D.forEach(b=>{const z=d.querySelector('[data-axis="'+b+'"]');z&&(z.value=x[b])}),window.showSystemToast&&window.showSystemToast("\u4E94\u8F74\u5DF2\u6062\u590D\u9501\u5C4F\u57FA\u7EBF")}});const g=m=>{p(m||Z()),D.forEach(y=>{const x=d.querySelector('[data-axis="'+y+'"]'),b=Z();x&&(x.value=b[y])})};d.closest("[data-page], .settings-page, body")&&document.addEventListener(vt,m=>{d.isConnected&&g(m.detail)}),window.addEventListener("storage",m=>{if(!d.isConnected){window.removeEventListener("storage",arguments.callee);return}const y=yt(m);y&&g(y)})}const Y=()=>{if(!e.isConnected){document.removeEventListener("lock-clock-face-changed",Y),document.removeEventListener("clock-font-changed",Y);return}H(),V()};document.addEventListener("lock-clock-face-changed",Y),document.addEventListener("clock-font-changed",Y),t()}window.__initWallpaperPage=initWallpaperPage;const Qe=13,Mt=260;export function openThemePicker(e=null){const t=it.findIndex(l=>l.id==="settings");if(t!==-1){!ue.isOpen||!ue.currentApp||ue.currentApp.id!=="settings"?(lt(t,e),setTimeout(()=>{Pe(Qe)},Mt)):Pe(Qe);return}const s=document.getElementById("themePickerOverlay");if(!s||s.classList.contains("active"))return;He(),At(),he(),_t(),s.classList.add("active");const i=document.getElementById("themeWallpaperView");i&&(i.scrollTop=0),Tt()}window.openWallpaperSettings=openThemePicker,window.openThemePicker=openThemePicker,window.__openWallpaperSubView=openThemePicker;export function closeThemePicker(){const e=document.getElementById("themePickerOverlay");e&&(e.classList.remove("active"),clearTimeout(o.cleanupTimer),He())}
