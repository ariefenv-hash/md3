import{FAST_OUT_SLOW_IN as N,STANDARD as D}from"./interpolators.js";export const AOSP_ENTER_ANIM_DURATION=450,AOSP_EXIT_ANIM_DURATION=375,AOSP_NOISE_ANIMATION_DURATION=7e3,AOSP_MAX_NOISE_PHASE=Math.floor(AOSP_NOISE_ANIMATION_DURATION/214),AOSP_MAX_RIPPLES=10,AOSP_RADIUS_MULTIPLIER=2.3,AOSP_DENSITY_SCALE=2.1,AOSP_RIPPLE_VIEW_DURATION=1750,AOSP_MEDIA_TOUCH_RIPPLE_DURATION=1500,AOSP_AUTH_RIPPLE_DURATION=800,AOSP_SPARKLE_COLOR=2382364671,AOSP_SYSTEMUI_DURATION=AOSP_RIPPLE_VIEW_DURATION;const U=Math.PI*.0078125,F=Math.PI*-.0078125,h=1.5,z=r=>Math.max(0,Math.min(1,r));function C(r,i,s){if(r===i)return s>r?1:0;const a=Math.min(r,i),c=Math.max(r,i);return(Math.min(Math.max(s,a),c)-r)/(i-r)}function E(r,i,s,a,c){const u=C(r,i,c),e=1-C(s,a,c);return Math.min(u,e)}export class RippleSession{constructor(i,s,a){this.id=i,this.config={...s},this.startTimeMs=a,this.releaseTimeMs=null,this.isHolding=!0,this.finished=!1,this._startPhaseSeed=a%1e4,this._lastTickMs=a,this._accumulatedElapsedMs=0,this._accumulatedAtReleaseMs=null}release(i){this.releaseTimeMs===null&&(this._advanceClock(i),this.releaseTimeMs=i,this._accumulatedAtReleaseMs=this._accumulatedElapsedMs,this.isHolding=!1)}_advanceClock(i){const s=Math.max(0,i-this._lastTickMs);this._lastTickMs=i;const a=Math.max(.05,this.config.speedMultiplier);return this._accumulatedElapsedMs+=s*a,this._accumulatedElapsedMs}computeState(i){const s=this._advanceClock(i);if(this.config.mode==="systemui"){const b=this.config.durationMs??AOSP_SYSTEMUI_DURATION,t=Math.min(1,Math.max(0,s/b)),l=D(t);return t>=1&&(this.finished=!0),{progress:l,rawProgress:t,noisePhase:s,elapsedMs:s,stage:t>=1?"DONE":t<.35?"ENTER":"EXIT"}}const a=Math.min(1,Math.max(0,s/AOSP_ENTER_ANIM_DURATION)),c=.5*N(a),u=Math.min(1,s/AOSP_NOISE_ANIMATION_DURATION),e=this._startPhaseSeed+AOSP_MAX_NOISE_PHASE*u;if(this._accumulatedAtReleaseMs===null)return{progress:c,rawProgress:a*.5,noisePhase:e,elapsedMs:s,stage:a<1?"ENTER":"HOLD"};const _=this._accumulatedAtReleaseMs,n=Math.max(AOSP_ENTER_ANIM_DURATION-_,0),f=_+n;if(s<f)return{progress:c,rawProgress:a*.5,noisePhase:e,elapsedMs:s,stage:"ENTER"};const g=s-f,m=Math.min(1,Math.max(0,g/AOSP_EXIT_ANIM_DURATION)),d=.5+.5*z(m);return m>=1&&(this.finished=!0),{progress:d,rawProgress:.5+.5*m,noisePhase:e,elapsedMs:s,stage:m>=1?"DONE":"EXIT"}}}const L=`#version 300 es
precision highp float;

layout(location = 0) in vec2 a_position;
out vec2 v_uv;

void main() {
  // Map clip-space [-1, 1] to top-left origin UV [0, 1] matching Android Canvas (y-down)
  v_uv = vec2((a_position.x + 1.0) * 0.5, 1.0 - (a_position.y + 1.0) * 0.5);
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`,H=`#version 300 es
precision highp float;

#define saturate(x) clamp(x, 0.0, 1.0)

in vec2 v_uv;
out vec4 fragColor;

// Exact AOSP RippleShader.java SHADER_UNIFORMS
uniform vec2 in_origin;
uniform vec2 in_touch;
uniform float in_progress;
uniform float in_maxRadius;
uniform vec2 in_resolutionScale;
uniform vec2 in_noiseScale;
uniform float in_hasMask;
uniform float in_noisePhase;
uniform float in_turbulencePhase;
uniform vec2 in_tCircle1;
uniform vec2 in_tCircle2;
uniform vec2 in_tCircle3;
uniform vec2 in_tRotation1;
uniform vec2 in_tRotation2;
uniform vec2 in_tRotation3;
uniform vec4 in_color;
uniform vec4 in_sparkleColor;

// Host canvas uniforms for top-left pixel coordinate reconstruction & SDF mask
uniform vec2 u_resolution;
uniform vec4 u_maskRadii; // (topLeft, topRight, bottomRight, bottomLeft) in px

// Exact AOSP RippleShader.java SHADER_LIB
float triangleNoise(vec2 n) {
  n  = fract(n * vec2(5.3987, 5.4421));
  n += dot(n.yx, n.xy + vec2(21.5351, 14.3137));
  float xy = n.x * n.y;
  return fract(xy * 95.4307) + fract(xy * 75.04961) - 1.0;
}

const float PI = 3.1415926535897932384626;

float threshold(float v, float l, float h) {
  return step(l, v) * (1.0 - step(h, v));
}

float sparkles(vec2 uv, float t) {
  float n = triangleNoise(uv);
  float s = 0.0;
  for (float i = 0.0; i < 4.0; i += 1.0) {
    float l = i * 0.1;
    float h = l + 0.05;
    float o = sin(PI * (t + 0.35 * i));
    s += threshold(n + o, l, h);
  }
  return saturate(s) * in_sparkleColor.a;
}

float softCircle(vec2 uv, vec2 xy, float radius, float blur) {
  float blurHalf = blur * 0.5;
  float d = distance(uv, xy);
  float safeRadius = max(radius, 0.0001);
  return 1.0 - smoothstep(1.0 - blurHalf, 1.0 + blurHalf, d / safeRadius);
}

float softRing(vec2 uv, vec2 xy, float radius, float progress, float blur) {
  float thickness = 0.05 * radius;
  float currentRadius = radius * progress;
  float circle_outer = softCircle(uv, xy, currentRadius + thickness, blur);
  float circle_inner = softCircle(uv, xy, max(currentRadius - thickness, 0.0), blur);
  return saturate(circle_outer - circle_inner);
}

float subProgress(float start, float end, float progress) {
  float sub = clamp(progress, start, end);
  return (sub - start) / (end - start);
}

mat2 rotate2d(vec2 rad) {
  return mat2(rad.x, -rad.y, rad.y, rad.x);
}

float circle_grid(vec2 resolution, vec2 coord, float time, vec2 center,
    vec2 rotation, float cell_diameter) {
  coord = rotate2d(rotation) * (center - coord) + center;
  coord = mod(coord, cell_diameter) / resolution;
  float normal_radius = cell_diameter / resolution.y * 0.5;
  float radius = 0.65 * normal_radius;
  return softCircle(coord, vec2(normal_radius), radius, radius * 50.0);
}

float turbulence(vec2 uv, float t) {
  const vec2 scale = vec2(0.8);
  uv = uv * scale;
  float g1 = circle_grid(scale, uv, t, in_tCircle1, in_tRotation1, 0.17);
  float g2 = circle_grid(scale, uv, t, in_tCircle2, in_tRotation2, 0.2);
  float g3 = circle_grid(scale, uv, t, in_tCircle3, in_tRotation3, 0.275);
  float v = (g1 * g1 + g2 - g3) * 0.5;
  return saturate(0.45 + 0.8 * v);
}

// Analytical per-corner rounded rect mask equivalent for RippleDrawable's in_shader.eval(p).a > 0.
float evalMask(vec2 p) {
  if (in_hasMask < 0.5) return 1.0;
  vec2 halfSize = u_resolution * 0.5;
  vec2 rel = p - halfSize;
  float r = rel.x > 0.0
    ? (rel.y > 0.0 ? u_maskRadii.z : u_maskRadii.y)
    : (rel.y > 0.0 ? u_maskRadii.w : u_maskRadii.x);
  r = min(r, min(halfSize.x, halfSize.y));
  vec2 d = abs(rel) - (halfSize - vec2(r));
  float sdf = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
  return sdf <= 0.0 ? 1.0 : 0.0;
}

void main() {
  vec2 p = v_uv * u_resolution;

  float fadeIn = subProgress(0.0, 0.13, in_progress);
  float scaleIn = subProgress(0.0, 1.0, in_progress);
  float fadeOutNoise = subProgress(0.4, 0.5, in_progress);
  float fadeOutRipple = subProgress(0.4, 1.0, in_progress);
  vec2 center = mix(in_touch, in_origin, saturate(in_progress * 2.0));
  float ring = softRing(p, center, in_maxRadius, scaleIn, 1.0);
  float alpha = min(fadeIn, 1.0 - fadeOutNoise);
  vec2 uv = p * in_resolutionScale;
  vec2 densityUv = uv - mod(uv, in_noiseScale);
  float turb = turbulence(uv, in_turbulencePhase);
  float sparkleAlpha = sparkles(densityUv, in_noisePhase) * ring * alpha * turb;
  float fade = min(fadeIn, 1.0 - fadeOutRipple);
  float waveAlpha = softCircle(p, center, in_maxRadius * scaleIn, 1.0) * fade * in_color.a;
  vec4 waveColor = vec4(in_color.rgb * waveAlpha, waveAlpha);
  vec4 sparkleColor = vec4(in_sparkleColor.rgb * in_sparkleColor.a, in_sparkleColor.a);
  float mask = evalMask(p);

  fragColor = mix(waveColor, sparkleColor, sparkleAlpha) * mask;
}
`,V=`#version 300 es
precision highp float;

#define saturate(x) clamp(x, 0.0, 1.0)

in vec2 v_uv;
out vec4 fragColor;

// Exact AOSP SystemUI RippleShader.kt SHADER_UNIFORMS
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

// Host canvas uniforms
uniform vec2 u_resolution;
uniform int u_shape; // 0 = CIRCLE, 1 = ROUNDED_BOX, 2 = ELLIPSE
uniform float u_hasMask;
uniform vec4 u_maskRadii; // (topLeft, topRight, bottomRight, bottomLeft) in px

const float PI = 3.1415926535897932384626;

// Exact AOSP ShaderUtilLibrary.kt
float triangleNoise(vec2 n) {
  n  = fract(n * vec2(5.3987, 5.4421));
  n += dot(n.yx, n.xy + vec2(21.5351, 14.3137));
  float xy = n.x * n.y;
  return fract(xy * 95.4307) + fract(xy * 75.04961) - 1.0;
}

float sparkles(vec2 uv, float t) {
  float n = triangleNoise(uv);
  float s = 0.0;
  for (float i = 0.0; i < 4.0; i += 1.0) {
    float l = i * 0.01;
    float h = l + 0.1;
    float o = smoothstep(n - l, h, n);
    o *= abs(sin(PI * o * (t + 0.55 * i)));
    s += o;
  }
  return s;
}

vec2 distort(vec2 p, float time, float distort_amount_radial, float distort_amount_xy) {
  float angle = atan(p.y, p.x);
  return p + vec2(sin(angle * 8.0 + time * 0.003 + 1.641),
                  cos(angle * 5.0 + 2.14 + time * 0.00412)) * distort_amount_radial
           + vec2(sin(p.x * 0.01 + time * 0.00215 + 0.8123),
                  cos(p.y * 0.01 + time * 0.005931)) * distort_amount_xy;
}

// Exact AOSP SdfShaderLibrary.kt
float soften(float d, float blur) {
  float blurHalf = blur * 0.5;
  return smoothstep(-blurHalf, blurHalf, d);
}

float subtract(float outer, float inner) {
  return max(outer, -inner);
}

float sdCircle(vec2 p, float r) {
  float safeR = max(r, 0.0001);
  return (length(p) - safeR) / safeR;
}

float circleRing(vec2 p, float radius) {
  float thicknessHalf = radius * 0.25;
  float outerCircle = sdCircle(p, radius + thicknessHalf);
  float innerCircle = sdCircle(p, radius);
  return subtract(outerCircle, innerCircle);
}

float sdRoundedBox(vec2 p, vec2 size, float cornerRadius) {
  size = max(size * 0.5, vec2(0.0001));
  cornerRadius *= 0.5;
  vec2 d = abs(p) - size + cornerRadius;
  float outside = length(max(d, 0.0));
  float inside = min(max(d.x, d.y), 0.0);
  return (outside + inside - cornerRadius) / size.y;
}

float roundedBoxRing(vec2 p, vec2 size, float cornerRadius, float borderThickness) {
  float outerRoundBox = sdRoundedBox(p, size + vec2(borderThickness), cornerRadius + borderThickness);
  float innerRoundBox = sdRoundedBox(p, size, cornerRadius);
  return subtract(outerRoundBox, innerRoundBox);
}

float sdEllipse(vec2 p, vec2 wh) {
  wh = max(wh * 0.5, vec2(0.0001));
  if (wh.x > wh.y) {
    wh = wh.yx;
    p = abs(p.yx);
  } else {
    p = abs(p);
  }
  vec2 u = wh * p;
  vec2 v = wh * wh;
  float U1 = u.y / 2.0;
  float U2 = v.y - v.x;
  float U3 = u.x - U2;
  float U4 = u.x + U2;
  float U5 = 4.0 * U1;
  float U6 = 6.0 * U1;
  float U7 = 3.0 * U3;
  float t = 0.5;
  for (int i = 0; i < 3; i++) {
    float F1 = t * (t * t * (U1 * t + U3) + U4) - U1;
    float F2 = t * t * (U5 * t + U7) + U4;
    float F3 = t * (U6 * t + U7);
    float denom = F1 * F3 - F2 * F2;
    t += abs(denom) > 1e-6 ? (F1 * F2) / denom : 0.0;
  }
  t = clamp(t, 0.0, 1.0);
  float d = distance(p, wh * vec2(1.0 - t * t, 2.0 * t) / (t * t + 1.0));
  d /= wh.y;
  return (dot(p / wh, p / wh) > 1.0) ? d : -d;
}

float ellipseRing(vec2 p, vec2 wh) {
  vec2 thicknessHalf = wh * 0.25;
  float outerEllipse = sdEllipse(p, wh + thicknessHalf);
  float innerEllipse = sdEllipse(p, wh);
  return subtract(outerEllipse, innerEllipse);
}

float evalMask(vec2 p) {
  if (u_hasMask < 0.5) return 1.0;
  vec2 halfSize = u_resolution * 0.5;
  vec2 rel = p - halfSize;
  float r = rel.x > 0.0
    ? (rel.y > 0.0 ? u_maskRadii.z : u_maskRadii.y)
    : (rel.y > 0.0 ? u_maskRadii.w : u_maskRadii.x);
  r = min(r, min(halfSize.x, halfSize.y));
  vec2 d = abs(rel) - (halfSize - vec2(r));
  float sdf = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
  return sdf <= 0.0 ? 1.0 : 0.0;
}

void main() {
  vec2 p = v_uv * u_resolution;

  float sparkleRing = 1.0;
  float inside = 1.0;

  if (u_shape == 0) {
    vec2 p_distorted = distort(p, in_time, in_distort_radial, in_distort_xy);
    float radius = in_size.x * 0.5;
    sparkleRing = soften(circleRing(p_distorted - in_center, radius), in_blur);
    inside = soften(sdCircle(p_distorted - in_center, radius * 1.25), in_blur);
  } else if (u_shape == 1) {
    sparkleRing = soften(roundedBoxRing(p - in_center, in_size, in_cornerRadius, in_thickness), in_blur);
    inside = soften(sdRoundedBox(p - in_center, in_size * 1.25, in_cornerRadius), in_blur);
  } else {
    vec2 p_distorted = distort(p, in_time, in_distort_radial, in_distort_xy);
    sparkleRing = soften(ellipseRing(p_distorted - in_center, in_size), in_blur);
    inside = soften(sdEllipse(p_distorted - in_center, in_size * 1.2), in_blur);
  }

  float stepDensity = max(in_pixelDensity * 0.8, 0.1);
  float sparkle = sparkles(p - mod(p, stepDensity), in_time * 0.00175)
    * (1.0 - sparkleRing) * in_fadeSparkle;
  float rippleInsideAlpha = (1.0 - inside) * in_fadeFill;
  float rippleRingAlpha = (1.0 - sparkleRing) * in_fadeRing;
  float rippleAlpha = max(rippleInsideAlpha, rippleRingAlpha) * in_color.a;
  vec4 ripple = vec4(in_color.rgb, 1.0) * rippleAlpha;
  float mask = evalMask(p);
  float sparkleClamped = saturate(sparkle);

  fragColor = mix(ripple, vec4(sparkleClamped), saturate(sparkle * in_sparkle_strength)) * mask;
}
`;function O(r,i,s){const a=r.createShader(i);if(!a)throw new Error("Failed to create WebGL shader");if(r.shaderSource(a,s),r.compileShader(a),!r.getShaderParameter(a,r.COMPILE_STATUS)){const c=r.getShaderInfoLog(a);throw r.deleteShader(a),new Error(`Shader compile error: ${c}`)}return a}function w(r,i,s,a){const c=O(r,r.VERTEX_SHADER,i),u=O(r,r.FRAGMENT_SHADER,s),e=r.createProgram();if(!e)throw new Error("Failed to create WebGL program");if(r.attachShader(e,c),r.attachShader(e,u),r.linkProgram(e),r.deleteShader(c),r.deleteShader(u),!r.getProgramParameter(e,r.LINK_STATUS)){const n=r.getProgramInfoLog(e);throw r.deleteProgram(e),new Error(`Program link error: ${n}`)}const _={};for(const n of a)_[n]=r.getUniformLocation(e,n);return{program:e,uniforms:_}}const B=["in_origin","in_touch","in_progress","in_maxRadius","in_resolutionScale","in_noiseScale","in_hasMask","in_noisePhase","in_turbulencePhase","in_tCircle1","in_tCircle2","in_tCircle3","in_tRotation1","in_tRotation2","in_tRotation3","in_color","in_sparkleColor","u_resolution","u_maskRadii"],q=["in_center","in_size","in_cornerRadius","in_thickness","in_time","in_distort_radial","in_distort_xy","in_fadeSparkle","in_fadeFill","in_fadeRing","in_blur","in_pixelDensity","in_color","in_sparkle_strength","u_resolution","u_shape","u_hasMask","u_maskRadii"];export class WebGL2RippleRenderer{constructor(i){this.canvas=i??document.createElement("canvas");let s=null;try{s=this.canvas.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,preserveDrawingBuffer:!1})}catch{}this.gl=s,this.contextLost=!1,this.frameworkProgram=null,this.systemUiProgram=null,this.quadVao=null,this.quadVbo=null,s&&(this._onLost=a=>{a.preventDefault(),this.contextLost=!0},this._onRestored=()=>{this.contextLost=!1,this._initGL()},this.canvas.addEventListener("webglcontextlost",this._onLost),this.canvas.addEventListener("webglcontextrestored",this._onRestored),this._initGL())}_initGL(){const i=this.gl;if(!i)return;this.frameworkProgram&&(i.deleteProgram(this.frameworkProgram.program),this.frameworkProgram=null),this.systemUiProgram&&(i.deleteProgram(this.systemUiProgram.program),this.systemUiProgram=null),this.quadVbo&&(i.deleteBuffer(this.quadVbo),this.quadVbo=null),this.quadVao&&(i.deleteVertexArray(this.quadVao),this.quadVao=null),this.frameworkProgram=w(i,L,H,B),this.systemUiProgram=w(i,L,V,q);const s=i.createVertexArray(),a=i.createBuffer();i.bindVertexArray(s),i.bindBuffer(i.ARRAY_BUFFER,a),i.bufferData(i.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),i.STATIC_DRAW),i.enableVertexAttribArray(0),i.vertexAttribPointer(0,2,i.FLOAT,!1,0,0),i.bindVertexArray(null),this.quadVao=s,this.quadVbo=a}isSupported(){return this.gl===null||this.contextLost?!1:!(typeof this.gl.isContextLost=="function"&&this.gl.isContextLost())}renderSessions(i,s,a,c,u){const e=this.gl;if(!e||this.contextLost||typeof e.isContextLost=="function"&&e.isContextLost()||!this.frameworkProgram||!this.systemUiProgram||!this.quadVao)return;const _=Math.max(1,Math.round(s*c)),n=Math.max(1,Math.round(a*c));if((this.canvas.width!==_||this.canvas.height!==n)&&(this.canvas.width=_,this.canvas.height=n),e.viewport(0,0,_,n),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),i.length!==0){e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.bindVertexArray(this.quadVao);for(const f of i){const{progress:g,rawProgress:m,noisePhase:d,elapsedMs:b}=f.computeState(u);if(f.finished)continue;const t=f.config,l=t.dpr,p=Math.max(1,t.width*l),v=Math.max(1,t.height*l);if(t.mode==="framework"){const{program:M,uniforms:o}=this.frameworkProgram;e.useProgram(M);const y=Math.hypot(p*.5,v*.5),x=t.maxRadiusOverride&&t.maxRadiusOverride>0?t.maxRadiusOverride*l:y;e.uniform1f(o.in_maxRadius,x*AOSP_RADIUS_MULTIPLIER),e.uniform2f(o.in_origin,t.originX*l,t.originY*l),e.uniform2f(o.in_touch,t.touchX*l,t.touchY*l),e.uniform1f(o.in_progress,g),e.uniform2f(o.in_resolutionScale,1/p,1/v),e.uniform2f(o.in_noiseScale,t.densityScale/p,t.densityScale/v),e.uniform1f(o.in_noisePhase,d*.001),e.uniform1f(o.in_turbulencePhase,d),e.uniform2f(o.in_tCircle1,h*.5+d*.01*Math.cos(h*.55),h*.5+d*.01*Math.sin(h*.55)),e.uniform2f(o.in_tCircle2,h*.2+d*-.0066*Math.cos(h*.45),h*.2+d*-.0066*Math.sin(h*.45)),e.uniform2f(o.in_tCircle3,h+d*-.0066*Math.cos(h*.35),h+d*-.0066*Math.sin(h*.35));const A=d*U+1.7*Math.PI,k=d*F+2*Math.PI,S=d*U+2.75*Math.PI;e.uniform2f(o.in_tRotation1,Math.cos(A),Math.sin(A)),e.uniform2f(o.in_tRotation2,Math.cos(k),Math.sin(k)),e.uniform2f(o.in_tRotation3,Math.cos(S),Math.sin(S)),e.uniform4f(o.in_color,t.color.r,t.color.g,t.color.b,t.color.a),e.uniform4f(o.in_sparkleColor,t.sparkleColor.r,t.sparkleColor.g,t.sparkleColor.b,t.sparkleColor.a);const R=t.maskRadii??[t.maskRadius,t.maskRadius,t.maskRadius,t.maskRadius];e.uniform1f(o.in_hasMask,t.hasMask?1:0),e.uniform2f(o.u_resolution,p,v),e.uniform4f(o.u_maskRadii,R[0]*l,R[1]*l,R[2]*l,R[3]*l),e.drawArrays(e.TRIANGLES,0,6)}else{const{program:M,uniforms:o}=this.systemUiProgram;e.useProgram(M);const y=Math.max(p,v),x=t.maxRadiusOverride&&t.maxRadiusOverride>0?t.maxRadiusOverride*2*l:y,A=t.systemUiShape==="ellipse"?x*.68:t.systemUiShape==="rounded_box"?x*(v/Math.max(p,1)):x,k=x*g,S=A*g;e.uniform2f(o.in_center,t.touchX*l,t.touchY*l),e.uniform2f(o.in_size,k,S),e.uniform1f(o.in_thickness,S*.5),e.uniform1f(o.in_cornerRadius,Math.min(k,S)),e.uniform1f(o.in_time,b);const R=(1-m)*t.distortionStrength;e.uniform1f(o.in_distort_radial,75*m*R),e.uniform1f(o.in_distort_xy,75*R),e.uniform1f(o.in_fadeSparkle,E(0,.1,.4,1,m)),e.uniform1f(o.in_fadeRing,E(0,.1,.3,1,m)),e.uniform1f(o.in_fadeFill,E(0,0,0,.6,m)),e.uniform1f(o.in_blur,1.25+(.5-1.25)*g),e.uniform1f(o.in_pixelDensity,t.dpr),e.uniform4f(o.in_color,t.color.r,t.color.g,t.color.b,t.color.a),e.uniform1f(o.in_sparkle_strength,t.sparkleStrength),e.uniform2f(o.u_resolution,p,v);const T=t.systemUiShape==="circle"?0:t.systemUiShape==="rounded_box"?1:2;e.uniform1i(o.u_shape,T);const P=t.maskRadii??[t.maskRadius,t.maskRadius,t.maskRadius,t.maskRadius];e.uniform1f(o.u_hasMask,t.hasMask?1:0),e.uniform4f(o.u_maskRadii,P[0]*l,P[1]*l,P[2]*l,P[3]*l),e.drawArrays(e.TRIANGLES,0,6)}}e.bindVertexArray(null)}}dispose(){this._onLost&&this.canvas.removeEventListener("webglcontextlost",this._onLost),this._onRestored&&this.canvas.removeEventListener("webglcontextrestored",this._onRestored);const i=this.gl;i&&(this.frameworkProgram&&i.deleteProgram(this.frameworkProgram.program),this.systemUiProgram&&i.deleteProgram(this.systemUiProgram.program),this.quadVbo&&i.deleteBuffer(this.quadVbo),this.quadVao&&i.deleteVertexArray(this.quadVao))}}let I=null;export function getSharedRippleRenderer(){return I||(I=new WebGL2RippleRenderer),I}export function cssColorToRipple(r,i){const s=String(r).trim();let a=0,c=0,u=0,e=1;const _=/^#([0-9a-f]{3,8})$/i.exec(s);if(_){let n=_[1];n.length===3&&(n=n.split("").map(f=>f+f).join("")),n.length===8&&(e=parseInt(n.slice(6,8),16)/255,n=n.slice(0,6)),a=parseInt(n.slice(0,2),16)/255,c=parseInt(n.slice(2,4),16)/255,u=parseInt(n.slice(4,6),16)/255}else{const n=/rgba?\(([^)]+)\)/i.exec(s);if(n){const f=n[1].split(/[,\s/]+/).filter(Boolean).map(Number);a=(f[0]||0)/255,c=(f[1]||0)/255,u=(f[2]||0)/255,f.length>3&&(e=f[3]>1?f[3]/255:f[3])}}return{r:a,g:c,b:u,a:i??e}}
