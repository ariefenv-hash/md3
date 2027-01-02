import{getAppIconSVG as m}from"./app-icons.js";import{createDynamicIconHTML as p}from"./dynamic-icons.js";export function wallpaperBackdropCSS(e){const a=e||(typeof document<"u"?document:null),n=a&&a.getElementById?a.getElementById("desktop"):null;if(!n)return"";const c=n.style||{},d=c.backgroundImage||"";if(d){const t=[`background-image:${d}`];return c.backgroundSize&&t.push(`background-size:${c.backgroundSize}`),c.backgroundPosition&&t.push(`background-position:${c.backgroundPosition}`),c.backgroundColor&&c.backgroundColor!=="rgba(0, 0, 0, 0)"&&t.push(`background-color:${c.backgroundColor}`),t.join(";")}let o="";try{const t=n.querySelector?n.querySelector("video"):null;if(t&&t.readyState>=2&&t.videoWidth){const u=Math.min(t.videoWidth,2160),r=Math.max(1,Math.round(t.videoHeight/t.videoWidth*u)),i=a.createElement("canvas");i.width=u,i.height=r,i.getContext("2d").drawImage(t,0,0,u,r),o=i.toDataURL("image/jpeg",.85)}}catch{o=""}if(!o)try{const t=n.querySelector?n.querySelector("canvas.procedural-wallpaper"):null;t&&t.width&&t.height&&(o=t.toDataURL("image/jpeg",.85))}catch{o=""}return o?`background-image:url(${o});background-size:cover`:""}export function buildColdTaskHTML(e,a,n){const c=e.type?p(e.type,!1):m(e.id);return`
    <div style="width:100%;height:100%;display:flex;flex-direction:column;position:relative;background:linear-gradient(180deg, var(--md-surface,#121418) 0%, var(--md-surface-container,#1a1c20) 100%);">
      ${a}
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;">
        <div style="width:84px;height:84px;opacity:0.94;">${c}</div>
        <div style="font-size:var(--md-typescale-body-large-size);font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface,#fff);">${e.name}</div>
        <div style="font-size:var(--md-typescale-label-small-size);font-weight:var(--md-typescale-title-medium-weight);letter-spacing:var(--md-typescale-body-small-tracking);color:var(--md-on-surface-variant,#9a9b9e);background:rgba(255,255,255,0.07);padding:4px 12px;border-radius:999px;">\u672A\u5728\u8FD0\u884C</div>
      </div>
      ${n}
    </div>
  `}function h(e){const a=document.getElementById(`app-instance-${e}`);if(a&&a.childElementCount>0)return a;try{if(typeof window<"u"&&window.__splitPaneLiveSource){const n=window.__splitPaneLiveSource(e);if(n&&n.childElementCount>0)return n}}catch{}return null}export function getAppPreviewContentHTML(e,a,n){if(!e)return"";const d=`
    <div class="recent-preview-status-bar">
      <span>${new Date().toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit",hour12:!1})}</span>
      <div style="display:flex;gap:6px;align-items:center;font-size:var(--md-typescale-label-small-size);">
        <span>5G</span>
        <span>100%</span>
      </div>
    </div>
  `,o=`
    <div class="recent-preview-nav-bar">
      <div class="recent-preview-nav-pill"></div>
    </div>
  `,t="background:var(--md-surface,#121418)";if(e.pages&&e.pages[0]&&typeof e.pages[0].content=="string"&&e.pages[0].content.includes("<iframe")){const r=e.pages[0].content.match(/src=["']([^"']+)["']/),i=r?r[1]:"";if(i){const f=h(e.id),v=f?f.querySelector("iframe"):null;if(v)try{const s=v.contentDocument;if(s&&s.documentElement&&s.body&&s.body.childNodes.length>0){let l=s.documentElement.outerHTML;l=l.replace(/<script\b[\s\S]*?<\/script>/gi,"");const g=`<base href="${new URL(i,location.href).href}">`;/<head[^>]*>/i.test(l)?l=l.replace(/<head([^>]*)>/i,`<head$1>${g}`):l=g+l;const y=l.replace(/"/g,"&quot;");return`
              <div style="width:100%;height:100%;display:flex;flex-direction:column;position:relative;${t}">
                ${d}
                <div style="flex:1;position:relative;overflow:hidden;">
                  <iframe srcdoc="${y}" class="recent-preview-iframe" scrolling="no" tabindex="-1"></iframe>
                </div>
                ${o}
              </div>
            `}}catch{}return buildColdTaskHTML(e,d,o)}}if(e.pages&&e.pages[0]&&e.pages[0].content){let r=h(e.id);if(r&&r.querySelector&&r.querySelector(".split-pane-page")&&(r=r.querySelector(".split-pane-page")),r&&r.childElementCount>0)try{let i=r.innerHTML;return i=i.replace(/<script\b[\s\S]*?<\/script>/gi,""),i=i.replace(/\sid="[^"]*"/g,""),i=i.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi,""),`
          <div style="width:100%;height:100%;display:flex;flex-direction:column;position:relative;${t};overflow:hidden;">
            ${d}
            <div class="recent-preview-native-body" style="flex:1;overflow:hidden;position:relative;">${i}</div>
            ${o}
          </div>
        `}catch{}return`
      <div style="width:100%;height:100%;display:flex;flex-direction:column;position:relative;background:var(--md-surface,#121418);overflow:hidden;">
        ${d}
        <div class="recent-preview-native-body" style="flex:1;overflow:hidden;">
          <div style="font-size:22px;font-weight:var(--md-typescale-title-large-weight);margin-bottom:12px;color:var(--md-primary);">${e.name}</div>
          ${e.pages[0].content}
        </div>
        ${o}
      </div>
    `}return`
    <div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--md-surface,#121418);">
      <div style="width:72px;height:72px;margin-bottom:14px;">${e.type?p(e.type,!1):m(e.id)}</div>
      <div style="font-size:18px;font-weight:var(--md-typescale-title-medium-weight);color:var(--md-on-surface,#fff);">${e.name}</div>
    </div>
  `}
