import{isReduceMotionActive as W}from"./aosp/a11y-settings.js";const q=1750,J=115/255,j=.3,v=.2,b=0,S=0,k=1,w=3*v-3*S+1,T=3*S-6*v,I=3*v,Q=3*b-3*k+1,Z=3*k-6*b,$=3*b;function y(t){return((w*t+T)*t+I)*t}function ee(t){return((Q*t+Z)*t+$)*t}function te(t){let r=t;for(let o=0;o<8;o++){const l=y(r)-t,n=(3*w*r+2*T)*r+I;if(Math.abs(l)<1e-6)break;r-=l/n}if(r=Math.min(1,Math.max(0,r)),Math.abs(y(r)-t)>.001){let o=0,l=1;r=t;for(let n=0;n<32;n++){const e=(o+l)/2;y(e)<t?o=e:l=e,r=(o+l)/2}}return ee(r)}function M(t,r,o){if(t===r)return o>t?1:0;const l=Math.min(t,r),n=Math.max(t,r);return(Math.min(Math.max(o,l),n)-t)/(r-t)}function R(t,r){return Math.min(M(t[0],t[1],r),1-M(t[2],t[3],r))}const re=[0,.1,.3,1],ne=[0,.1,.4,1],oe=[0,0,0,.6],ie=`#version 300 es
precision highp float;

uniform vec2 in_center;
uniform vec2 in_size;
uniform float in_cornerRadius;
uniform float in_thickness;
uniform float in_time;
uniform float in_distort_radial;
uniform float in_distort_xy;
uniform float in_fadeSparkle;
uniform float in_fadeFill;
uniform float in_fadeRing;
uniform float in_blur;
uniform float in_pixelDensity;
uniform vec4 in_color;
uniform float in_sparkle_strength;

uniform vec2 u_resolution;
out vec4 fragColor;

float triangleNoise(vec2 n) {
    n  = fract(n * vec2(5.3987, 5.4421));
    n += dot(n.yx, n.xy + vec2(21.5351, 14.3137));
    float xy = n.x * n.y;
    return fract(xy * 95.4307) + fract(xy * 75.04961) - 1.0;
}

const float PI = 3.1415926535897932384626;

float sparkles(vec2 uv, float t) {
    float n = triangleNoise(uv);
    float s = 0.0;
    for (float i = 0.; i < 4.; i += 1.) {
        float l = i * 0.01;
        float h = l + 0.1;
        float o = smoothstep(n - l, h, n);
        o *= abs(sin(PI * o * (t + 0.55 * i)));
        s += o;
    }
    return s;
}

vec2 distort(vec2 p, float time, float distort_amount_radial,
    float distort_amount_xy) {
        float angle = atan(p.y, p.x);
          return p + vec2(sin(angle * 8.0 + time * 0.003 + 1.641),
                    cos(angle * 5.0 + 2.14 + time * 0.00412)) * distort_amount_radial
             + vec2(sin(p.x * 0.01 + time * 0.00215 + 0.8123),
                    cos(p.y * 0.01 + time * 0.005931)) * distort_amount_xy;
}

vec3 screen(vec3 dest, vec3 src) {
    return dest + src - dest * src;
}

float soften(float d, float blur) {
    float blurHalf = blur * 0.5;
    return smoothstep(-blurHalf, blurHalf, d);
}

float subtract(float outer, float inner) {
    return max(outer, -inner);
}

float sdCircle(vec2 p, float r) {
    return (length(p)-r) / r;
}

float circleRing(vec2 p, float radius) {
    float thicknessHalf = radius * 0.25;

    float outerCircle = sdCircle(p, radius + thicknessHalf);
    float innerCircle = sdCircle(p, radius);

    return subtract(outerCircle, innerCircle);
}

void main() {
    vec2 p = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y);

    vec2 p_distorted = distort(p, in_time, in_distort_radial, in_distort_xy);
    float radius = in_size.x * 0.5;
    float sparkleRing = soften(circleRing(p_distorted-in_center, radius), in_blur);
    float inside = soften(sdCircle(p_distorted-in_center, radius * 1.25), in_blur);
    float sparkle = sparkles(p - mod(p, in_pixelDensity * 0.8), in_time * 0.00175)
        * (1.-sparkleRing) * in_fadeSparkle;

    float rippleInsideAlpha = (1.-inside) * in_fadeFill;
    float rippleRingAlpha = (1.-sparkleRing) * in_fadeRing;
    float rippleAlpha = max(rippleInsideAlpha, rippleRingAlpha) * in_color.a;
    vec4 ripple = vec4(in_color.rgb, 1.0) * rippleAlpha;
    fragColor = mix(ripple, vec4(sparkle), sparkle * in_sparkle_strength);
}`,ae=`#version 300 es
layout(location=0) in vec2 a_pos;
void main(){ gl_Position = vec4(a_pos, 0., 1.); }`;function N(){try{const t=document.createElement("div");t.style.color="var(--md-primary)",t.style.display="none",document.body.appendChild(t);const r=getComputedStyle(t).color;t.remove();const o=/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(r||"");if(o)return[Number(o[1])/255,Number(o[2])/255,Number(o[3])/255]}catch{}return[27/255,114/255,200/255]}let p=0,m=!1,_=0;const A="aosp-desktop:ripple-config-v1";(function(){try{if(localStorage.getItem(A)===null){var t=localStorage.getItem("rippleCfg_v1");t!==null&&(localStorage.setItem(A,t),localStorage.removeItem("rippleCfg_v1"))}}catch{}})();function le(){const t={portPhone:"bc",portTablet:"lc",color:""};try{const r=localStorage.getItem(A);if(!r)return t;const o=JSON.parse(r)||{};return{portPhone:["bc","br","cc"].includes(o.portPhone)?o.portPhone:t.portPhone,portTablet:["lc","rc"].includes(o.portTablet)?o.portTablet:t.portTablet,color:typeof o.color=="string"?o.color:t.color}}catch{return t}}function ce(t,r,o){const l=o>=r,n=l?{bc:[.5,1],br:[.82,1],cc:[.5,.5]}:{lc:[0,.5],rc:[1,.5]},[e,u]=n[l?t.portPhone:t.portTablet]||n[l?"bc":"lc"];return{cx:r*e,cy:o*u}}function L(t){const r=!!(t&&t.force);if(m)return;const o=typeof performance<"u"?performance.now():Date.now(),l=2e3*Math.pow(2,Math.min(_,3));if(!r&&p&&o-p<l){_=Math.min(3,_+1),p=o;return}if(_=0,p=o,typeof document>"u"||document.hidden)return;try{if(W())return}catch{}const n=document.createElement("canvas");n.setAttribute("aria-hidden","true"),n.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:98500;",document.body.appendChild(n),n.addEventListener("webglcontextlost",a=>{a.preventDefault(),m=!1;try{n.remove()}catch{}});const e=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!e){try{n.remove()}catch{}return}const u=Math.min(typeof window<"u"&&window.devicePixelRatio||1,3);n.width=Math.round(window.innerWidth*u),n.height=Math.round(window.innerHeight*u),e.viewport(0,0,n.width,n.height);function x(a,s){const c=e.createShader(a);return e.shaderSource(c,s),e.compileShader(c),c}const f=e.createProgram();if(e.attachShader(f,x(e.VERTEX_SHADER,ae)),e.attachShader(f,x(e.FRAGMENT_SHADER,ie)),e.linkProgram(f),!e.getProgramParameter(f,e.LINK_STATUS)){try{n.remove()}catch{}return}e.useProgram(f);const C=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,C),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA);const i={};for(const a of["in_center","in_size","in_cornerRadius","in_thickness","in_time","in_distort_radial","in_distort_xy","in_fadeSparkle","in_fadeFill","in_fadeRing","in_blur","in_pixelDensity","in_color","in_sparkle_strength","u_resolution"])i[a]=e.getUniformLocation(f,a);const h=le(),g=h.color?(()=>{const a=h.color.split(",").map(s=>Number(s)/255);return a.length===3&&a.every(s=>Number.isFinite(s))?a:N()})():N(),E=ce(h,n.width,n.height),D=E.cx,B=E.cy,H=Math.max(n.width,n.height)*2,O=o;m=!0;function F(a){const s=a-O,c=Math.min(1,s/q);if(c>=1||!n.isConnected){m=!1;try{e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.deleteProgram(f),e.deleteBuffer(C)}catch{}try{n.remove()}catch{}return}const P=te(c),Y=R(ne,c),G=R(re,c),U=R(oe,c),d=H*P,X=1.25+(.5-1.25)*P,z=75*c*(1-c),K=75*(1-c);e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.uniform2f(i.in_center,D,B),e.uniform2f(i.in_size,d,d),e.uniform1f(i.in_cornerRadius,d),e.uniform1f(i.in_thickness,d*.5),e.uniform1f(i.in_time,s),e.uniform1f(i.in_distort_radial,z),e.uniform1f(i.in_distort_xy,K),e.uniform1f(i.in_fadeSparkle,Y),e.uniform1f(i.in_fadeFill,U),e.uniform1f(i.in_fadeRing,G),e.uniform1f(i.in_blur,X),e.uniform1f(i.in_pixelDensity,u),e.uniform4f(i.in_color,g[0],g[1],g[2],J),e.uniform1f(i.in_sparkle_strength,j),e.uniform2f(i.u_resolution,n.width,n.height),e.drawArrays(e.TRIANGLES,0,3),requestAnimationFrame(F)}requestAnimationFrame(F)}export function initChargingRipple(){typeof document>"u"||document.addEventListener("battery-charging-started",()=>L())}export function playChargingRipplePreview(){typeof document>"u"||L({force:!0})}
