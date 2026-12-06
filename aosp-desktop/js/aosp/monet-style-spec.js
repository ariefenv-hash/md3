// ============================================================================
// monet-style-spec.js — md3 视觉样式唯一真源 · 接入件
// ----------------------------------------------------------------------------
// 来源：`ariefenv-hash/md3e-try` → `drop-in/aosp/monetStyleSpec.ts + dynamicColor.ts（内联依赖）`（第 41 轮，AOSP
//       android-17.0.0_r1 逐值考证；官方 Web 版不作为基准）。
// 接入方式：esbuild 0.28.2 `--bundle --format=esm --target=es2020`，**仅擦除
//       TypeScript 类型标注与内联依赖**，所有数值 / 算式 / 字符串逐字未改。
// 纪律：本文件是生成件，禁止手改；升级须从 drop-in 原文件重新转译并全链核查。
//       取值真源见 aosp/visual-tokens.js（单一出口）。
// ============================================================================
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// dropin_build/src/dynamicColor.ts
function clampInt(min, max, input) {
  if (input < min) return min;
  if (input > max) return max;
  return input | 0;
}
function clampDouble(min, max, input) {
  if (input < min) return min;
  if (input > max) return max;
  return input;
}
function signum(num) {
  if (num < 0) return -1;
  if (num === 0) return 0;
  return 1;
}
function lerpDouble(start, stop, amount) {
  return (1 - amount) * start + amount * stop;
}
function sanitizeDegreesDouble(degrees) {
  const mod = degrees % 360;
  return mod < 0 ? mod + 360 : mod;
}
function matrixMultiply(row, matrix) {
  return [
    row[0] * matrix[0][0] + row[1] * matrix[0][1] + row[2] * matrix[0][2],
    row[0] * matrix[1][0] + row[1] * matrix[1][1] + row[2] * matrix[1][2],
    row[0] * matrix[2][0] + row[1] * matrix[2][1] + row[2] * matrix[2][2]
  ];
}
var WHITE_POINT_D65 = [95.047, 100, 108.883];
function argbFromRgb(r, g, b) {
  return (255 << 24 | (r & 255) << 16 | (g & 255) << 8 | b & 255) >>> 0;
}
function redFromArgb(argb) {
  return argb >> 16 & 255;
}
function greenFromArgb(argb) {
  return argb >> 8 & 255;
}
function blueFromArgb(argb) {
  return argb & 255;
}
function hexFromArgb(argb) {
  const r = redFromArgb(argb).toString(16).padStart(2, "0");
  const g = greenFromArgb(argb).toString(16).padStart(2, "0");
  const b = blueFromArgb(argb).toString(16).padStart(2, "0");
  return `#${r}${g}${b}`.toUpperCase();
}
function argbFromHex(hex) {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.slice(0, 6);
  const val = parseInt(full, 16);
  if (Number.isNaN(val)) return 4282549748 >>> 0;
  return (4278190080 | val) >>> 0;
}
function labF(t) {
  const e = 216 / 24389;
  const kappa = 24389 / 27;
  return t > e ? Math.cbrt(t) : (kappa * t + 16) / 116;
}
function labInvf(ft) {
  const e = 216 / 24389;
  const kappa = 24389 / 27;
  const ft3 = ft * ft * ft;
  return ft3 > e ? ft3 : (116 * ft - 16) / kappa;
}
function linearized(rgbComponent) {
  const normalized = rgbComponent / 255;
  if (normalized <= 0.040449936) {
    return normalized / 12.92 * 100;
  }
  return Math.pow((normalized + 0.055) / 1.055, 2.4) * 100;
}
function delinearized(rgbComponent) {
  const normalized = rgbComponent / 100;
  const delin = normalized <= 31308e-7 ? normalized * 12.92 : 1.055 * Math.pow(normalized, 1 / 2.4) - 0.055;
  return clampInt(0, 255, Math.round(delin * 255));
}
function argbFromLinrgb(linrgb) {
  return argbFromRgb(
    delinearized(linrgb[0]),
    delinearized(linrgb[1]),
    delinearized(linrgb[2])
  );
}
function yFromLstar(lstar) {
  return 100 * labInvf((lstar + 16) / 116);
}
function argbFromLstar(lstar) {
  const c = delinearized(yFromLstar(lstar));
  return argbFromRgb(c, c, c);
}
function lstarFromArgb(argb) {
  const r = linearized(redFromArgb(argb));
  const g = linearized(greenFromArgb(argb));
  const b = linearized(blueFromArgb(argb));
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 116 * labF(y / 100) - 16;
}
var XYZ_TO_CAM16RGB = [
  [0.401288, 0.650173, -0.051461],
  [-0.250268, 1.204414, 0.045854],
  [-2079e-6, 0.048952, 0.953127]
];
function makeViewingConditions(whitePoint, adaptingLuminance, backgroundLstar, surround, discountingIlluminant) {
  const bgL = Math.max(0.1, backgroundLstar);
  const m = XYZ_TO_CAM16RGB;
  const rW = whitePoint[0] * m[0][0] + whitePoint[1] * m[0][1] + whitePoint[2] * m[0][2];
  const gW = whitePoint[0] * m[1][0] + whitePoint[1] * m[1][1] + whitePoint[2] * m[1][2];
  const bW = whitePoint[0] * m[2][0] + whitePoint[1] * m[2][1] + whitePoint[2] * m[2][2];
  const f = 0.8 + surround / 10;
  const c = f >= 0.9 ? lerpDouble(0.59, 0.69, (f - 0.9) * 10) : lerpDouble(0.525, 0.59, (f - 0.8) * 10);
  const d = clampDouble(
    0,
    1,
    discountingIlluminant ? 1 : f * (1 - 1 / 3.6 * Math.exp((-adaptingLuminance - 42) / 92))
  );
  const nc = f;
  const rgbD = [
    d * (100 / rW) + 1 - d,
    d * (100 / gW) + 1 - d,
    d * (100 / bW) + 1 - d
  ];
  const k = 1 / (5 * adaptingLuminance + 1);
  const k4 = k * k * k * k;
  const k4F = 1 - k4;
  const fl = k4 * adaptingLuminance + 0.1 * k4F * k4F * Math.cbrt(5 * adaptingLuminance);
  const n = yFromLstar(bgL) / whitePoint[1];
  const z = 1.48 + Math.sqrt(n);
  const nbb = 0.725 / Math.pow(n, 0.2);
  const ncb = nbb;
  const rgbAF = [
    Math.pow(fl * rgbD[0] * rW / 100, 0.42),
    Math.pow(fl * rgbD[1] * gW / 100, 0.42),
    Math.pow(fl * rgbD[2] * bW / 100, 0.42)
  ];
  const rgbA = [
    400 * rgbAF[0] / (rgbAF[0] + 27.13),
    400 * rgbAF[1] / (rgbAF[1] + 27.13),
    400 * rgbAF[2] / (rgbAF[2] + 27.13)
  ];
  const aw = (2 * rgbA[0] + rgbA[1] + 0.05 * rgbA[2]) * nbb;
  return { n, aw, nbb, ncb, c, nc, rgbD, fl, flRoot: Math.pow(fl, 0.25), z };
}
var DEFAULT_VC = makeViewingConditions(
  WHITE_POINT_D65,
  200 / Math.PI * yFromLstar(50) / 100,
  50,
  2,
  false
);
var Cam16 = class _Cam16 {
  constructor(hue, chroma, j) {
    __publicField(this, "hue", hue);
    __publicField(this, "chroma", chroma);
    __publicField(this, "j", j);
  }
  static fromInt(argb) {
    const redL = linearized(redFromArgb(argb));
    const greenL = linearized(greenFromArgb(argb));
    const blueL = linearized(blueFromArgb(argb));
    const x = 0.41233895 * redL + 0.35762064 * greenL + 0.18051042 * blueL;
    const y = 0.2126 * redL + 0.7152 * greenL + 0.0722 * blueL;
    const z = 0.01932141 * redL + 0.11916382 * greenL + 0.95034478 * blueL;
    const vc = DEFAULT_VC;
    const rT = x * XYZ_TO_CAM16RGB[0][0] + y * XYZ_TO_CAM16RGB[0][1] + z * XYZ_TO_CAM16RGB[0][2];
    const gT = x * XYZ_TO_CAM16RGB[1][0] + y * XYZ_TO_CAM16RGB[1][1] + z * XYZ_TO_CAM16RGB[1][2];
    const bT = x * XYZ_TO_CAM16RGB[2][0] + y * XYZ_TO_CAM16RGB[2][1] + z * XYZ_TO_CAM16RGB[2][2];
    const rD = vc.rgbD[0] * rT;
    const gD = vc.rgbD[1] * gT;
    const bD = vc.rgbD[2] * bT;
    const rAF = Math.pow(vc.fl * Math.abs(rD) / 100, 0.42);
    const gAF = Math.pow(vc.fl * Math.abs(gD) / 100, 0.42);
    const bAF = Math.pow(vc.fl * Math.abs(bD) / 100, 0.42);
    const rA = signum(rD) * 400 * rAF / (rAF + 27.13);
    const gA = signum(gD) * 400 * gAF / (gAF + 27.13);
    const bA = signum(bD) * 400 * bAF / (bAF + 27.13);
    const a = (11 * rA - 12 * gA + bA) / 11;
    const b = (rA + gA - 2 * bA) / 9;
    const u = (20 * rA + 20 * gA + 21 * bA) / 20;
    const p2 = (40 * rA + 20 * gA + bA) / 20;
    const atanDegrees = Math.atan2(b, a) * 180 / Math.PI;
    const hue = atanDegrees < 0 ? atanDegrees + 360 : atanDegrees >= 360 ? atanDegrees - 360 : atanDegrees;
    const ac = p2 * vc.nbb;
    const j = 100 * Math.pow(ac / vc.aw, vc.c * vc.z);
    const huePrime = hue < 20.14 ? hue + 360 : hue;
    const eHue = 0.25 * (Math.cos(huePrime * Math.PI / 180 + 2) + 3.8);
    const p1 = 5e4 / 13 * eHue * vc.nc * vc.ncb;
    const t = p1 * Math.hypot(a, b) / (u + 0.305);
    const alpha = Math.pow(1.64 - Math.pow(0.29, vc.n), 0.73) * Math.pow(t, 0.9);
    const c = alpha * Math.sqrt(j / 100);
    return new _Cam16(hue, c, j);
  }
};
var SCALED_DISCOUNT_FROM_LINRGB = [
  [0.001200833568784504, 0.002389694492170889, 2795742885861124e-19],
  [5891086651375999e-19, 0.0029785502573438758, 3270666104008398e-19],
  [10146692491640572e-20, 5364214359186694e-19, 0.0032979401770712076]
];
var LINRGB_FROM_SCALED_DISCOUNT = [
  [1373.2198709594231, -1100.4251190754821, -7.278681089101213],
  [-271.815969077903, 559.6580465940733, -32.46047482791194],
  [1.9622899599665666, -57.173814538844006, 308.7233197812385]
];
var Y_FROM_LINRGB = [0.2126, 0.7152, 0.0722];
var CRITICAL_PLANES = Array.from(
  { length: 256 },
  (_, k) => linearized(k + 0.5)
);
function chromaticAdaptation(component) {
  const af = Math.pow(Math.abs(component), 0.42);
  return signum(component) * 400 * af / (af + 27.13);
}
function inverseChromaticAdaptation(adapted) {
  const abs = Math.abs(adapted);
  const base = Math.max(0, 27.13 * abs / (400 - abs));
  return signum(adapted) * Math.pow(base, 1 / 0.42);
}
function hueOfLinrgb(linrgb) {
  const scaled = matrixMultiply(linrgb, SCALED_DISCOUNT_FROM_LINRGB);
  const rA = chromaticAdaptation(scaled[0]);
  const gA = chromaticAdaptation(scaled[1]);
  const bA = chromaticAdaptation(scaled[2]);
  const a = (11 * rA - 12 * gA + bA) / 11;
  const b = (rA + gA - 2 * bA) / 9;
  return Math.atan2(b, a);
}
function sanitizeRadians(angle) {
  return (angle + Math.PI * 8) % (Math.PI * 2);
}
function areInCyclicOrder(a, b, c) {
  return sanitizeRadians(b - a) < sanitizeRadians(c - a);
}
function nthVertex(y, n) {
  const kR = Y_FROM_LINRGB[0];
  const kG = Y_FROM_LINRGB[1];
  const kB = Y_FROM_LINRGB[2];
  const coordA = n % 4 <= 1 ? 0 : 100;
  const coordB = n % 2 === 0 ? 0 : 100;
  const isBounded = (v) => 0 <= v && v <= 100;
  if (n < 4) {
    const r = (y - coordA * kG - coordB * kB) / kR;
    return isBounded(r) ? [r, coordA, coordB] : [-1, -1, -1];
  } else if (n < 8) {
    const g = (y - coordB * kR - coordA * kB) / kG;
    return isBounded(g) ? [coordB, g, coordA] : [-1, -1, -1];
  } else {
    const b = (y - coordA * kR - coordB * kG) / kB;
    return isBounded(b) ? [coordA, coordB, b] : [-1, -1, -1];
  }
}
function bisectToSegment(y, targetHue) {
  let left = [-1, -1, -1];
  let right = [-1, -1, -1];
  let leftHue = 0;
  let rightHue = 0;
  let initialized = false;
  let uncut = true;
  for (let n = 0; n < 12; n++) {
    const mid = nthVertex(y, n);
    if (mid[0] < 0) continue;
    const midHue = hueOfLinrgb(mid);
    if (!initialized) {
      left = mid;
      right = mid;
      leftHue = midHue;
      rightHue = midHue;
      initialized = true;
      continue;
    }
    if (uncut || areInCyclicOrder(leftHue, midHue, rightHue)) {
      uncut = false;
      if (areInCyclicOrder(leftHue, targetHue, midHue)) {
        right = mid;
        rightHue = midHue;
      } else {
        left = mid;
        leftHue = midHue;
      }
    }
  }
  return [left, right];
}
function trueDelinearized(rgbComponent) {
  const normalized = rgbComponent / 100;
  const delin = normalized <= 31308e-7 ? normalized * 12.92 : 1.055 * Math.pow(normalized, 1 / 2.4) - 0.055;
  return delin * 255;
}
function bisectToLimit(y, targetHue) {
  const segment = bisectToSegment(y, targetHue);
  let left = segment[0];
  let leftHue = hueOfLinrgb(left);
  let right = segment[1];
  for (let axis = 0; axis < 3; axis++) {
    if (left[axis] !== right[axis]) {
      let lPlane;
      let rPlane;
      if (left[axis] < right[axis]) {
        lPlane = Math.floor(trueDelinearized(left[axis]) - 0.5);
        rPlane = Math.ceil(trueDelinearized(right[axis]) - 0.5);
      } else {
        lPlane = Math.ceil(trueDelinearized(left[axis]) - 0.5);
        rPlane = Math.floor(trueDelinearized(right[axis]) - 0.5);
      }
      for (let i = 0; i < 8; i++) {
        if (Math.abs(rPlane - lPlane) <= 1) break;
        const mPlane = clampInt(0, 255, Math.floor((lPlane + rPlane) / 2));
        const coord = CRITICAL_PLANES[mPlane];
        const t = (coord - left[axis]) / (right[axis] - left[axis]);
        const mid = [
          left[0] + (right[0] - left[0]) * t,
          left[1] + (right[1] - left[1]) * t,
          left[2] + (right[2] - left[2]) * t
        ];
        const midHue = hueOfLinrgb(mid);
        if (areInCyclicOrder(leftHue, targetHue, midHue)) {
          right = mid;
          rPlane = mPlane;
        } else {
          left = mid;
          leftHue = midHue;
          lPlane = mPlane;
        }
      }
    }
  }
  return [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2, (left[2] + right[2]) / 2];
}
function findResultByJ(hueRadians, chroma, y) {
  let j = Math.sqrt(y) * 11;
  const vc = DEFAULT_VC;
  const tInnerCoeff = 1 / Math.pow(1.64 - Math.pow(0.29, vc.n), 0.73);
  const eHue = 0.25 * (Math.cos(hueRadians + 2) + 3.8);
  const p1 = eHue * (5e4 / 13) * vc.nc * vc.ncb;
  const hSin = Math.sin(hueRadians);
  const hCos = Math.cos(hueRadians);
  for (let round = 0; round < 5; round++) {
    const jNorm = j / 100;
    const alpha = chroma === 0 || j === 0 ? 0 : chroma / Math.sqrt(jNorm);
    const t = Math.pow(alpha * tInnerCoeff, 1 / 0.9);
    const ac = vc.aw * Math.pow(jNorm, 1 / vc.c / vc.z);
    const p2 = ac / vc.nbb;
    const gamma = 23 * (p2 + 0.305) * t / (23 * p1 + 11 * t * hCos + 108 * t * hSin);
    const a = gamma * hCos;
    const b = gamma * hSin;
    const rA = (460 * p2 + 451 * a + 288 * b) / 1403;
    const gA = (460 * p2 - 891 * a - 261 * b) / 1403;
    const bA = (460 * p2 - 220 * a - 6300 * b) / 1403;
    const linrgb = matrixMultiply(
      [
        inverseChromaticAdaptation(rA),
        inverseChromaticAdaptation(gA),
        inverseChromaticAdaptation(bA)
      ],
      LINRGB_FROM_SCALED_DISCOUNT
    );
    if (linrgb[0] < 0 || linrgb[1] < 0 || linrgb[2] < 0) return 0;
    const fnj = Y_FROM_LINRGB[0] * linrgb[0] + Y_FROM_LINRGB[1] * linrgb[1] + Y_FROM_LINRGB[2] * linrgb[2];
    if (fnj <= 0) return 0;
    if (round === 4 || Math.abs(fnj - y) < 2e-3) {
      if (linrgb[0] > 100.01 || linrgb[1] > 100.01 || linrgb[2] > 100.01) return 0;
      return argbFromLinrgb(linrgb);
    }
    j = j - (fnj - y) * j / (2 * fnj);
  }
  return 0;
}
function solveHctToInt(hueDegrees, chroma, lstar) {
  if (chroma < 1e-4 || lstar < 1e-4 || lstar > 99.9999) {
    return argbFromLstar(lstar);
  }
  const hDeg = sanitizeDegreesDouble(hueDegrees);
  const hRad = hDeg / 180 * Math.PI;
  const y = yFromLstar(lstar);
  const exact = findResultByJ(hRad, chroma, y);
  if (exact !== 0) return exact;
  return argbFromLinrgb(bisectToLimit(y, hRad));
}
var Hct = class _Hct {
  constructor(argb) {
    __publicField(this, "hue");
    __publicField(this, "chroma");
    __publicField(this, "tone");
    __publicField(this, "argb");
    this.argb = argb >>> 0;
    const cam = Cam16.fromInt(this.argb);
    this.hue = cam.hue;
    this.chroma = cam.chroma;
    this.tone = lstarFromArgb(this.argb);
  }
  static fromInt(argb) {
    return new _Hct(argb);
  }
  static from(hue, chroma, tone) {
    return new _Hct(solveHctToInt(hue, chroma, tone));
  }
  toInt() {
    return this.argb;
  }
};
var TonalPalette = class _TonalPalette {
  constructor(hue, chroma, keyColor) {
    __publicField(this, "cache", /* @__PURE__ */ new Map());
    __publicField(this, "hue");
    __publicField(this, "chroma");
    __publicField(this, "keyColor");
    this.hue = hue;
    this.chroma = chroma;
    this.keyColor = keyColor;
  }
  static fromHueAndChroma(hue, chroma) {
    const keyColor = _TonalPalette.createKeyColor(hue, chroma);
    return new _TonalPalette(hue, chroma, keyColor);
  }
  static fromInt(argb) {
    const hct = Hct.fromInt(argb);
    return new _TonalPalette(hct.hue, hct.chroma, hct);
  }
  static createKeyColor(hue, requestedChroma) {
    const pivotTone = 50;
    const epsilon = 0.01;
    const chromaCache = /* @__PURE__ */ new Map();
    const maxChroma = (t) => {
      const cached = chromaCache.get(t);
      if (cached !== void 0) return cached;
      const c = Hct.from(hue, 200, t).chroma;
      chromaCache.set(t, c);
      return c;
    };
    let lowerTone = 0;
    let upperTone = 100;
    while (lowerTone < upperTone) {
      const midTone = Math.floor((lowerTone + upperTone) / 2);
      const isAscending = maxChroma(midTone) < maxChroma(midTone + 1);
      const sufficientChroma = maxChroma(midTone) >= requestedChroma - epsilon;
      if (sufficientChroma) {
        if (Math.abs(lowerTone - pivotTone) < Math.abs(upperTone - pivotTone)) {
          upperTone = midTone;
        } else {
          if (lowerTone === midTone) {
            return Hct.from(hue, requestedChroma, lowerTone);
          }
          lowerTone = midTone;
        }
      } else if (isAscending) {
        lowerTone = midTone + 1;
      } else {
        upperTone = midTone;
      }
    }
    return Hct.from(hue, requestedChroma, lowerTone);
  }
  tone(tone) {
    const t = Math.round(tone);
    const cached = this.cache.get(t);
    if (cached !== void 0) return cached;
    const argb = Hct.from(this.hue, this.chroma, tone).toInt();
    this.cache.set(t, argb);
    return argb;
  }
  getHct(tone) {
    return Hct.from(this.hue, this.chroma, tone);
  }
};

// dropin_build/src/monetStyleSpec.ts
var HUE_VIBRANT_SECONDARY = [
  [0, 18],
  [41, 15],
  [61, 10],
  [101, 12],
  [131, 15],
  [181, 18],
  [251, 15],
  [301, 12],
  [360, 12]
];
var HUE_VIBRANT_TERTIARY = [
  [0, 35],
  [41, 30],
  [61, 20],
  [101, 25],
  [131, 30],
  [181, 35],
  [251, 30],
  [301, 25],
  [360, 25]
];
var HUE_EXPRESSIVE_SECONDARY = [
  [0, 45],
  [21, 95],
  [51, 45],
  [121, 20],
  [151, 45],
  [191, 90],
  [271, 45],
  [321, 45],
  [360, 45]
];
var HUE_EXPRESSIVE_TERTIARY = [
  [0, 120],
  [21, 120],
  [51, 20],
  [121, 45],
  [151, 20],
  [191, 15],
  [271, 20],
  [321, 120],
  [360, 120]
];
function getHueRotation(sourceHue, table) {
  const sanitized = sourceHue < 0 || sourceHue >= 360 ? 0 : sourceHue;
  for (let i = 0; i < table.length - 1; i++) {
    if (table[i][0] <= sanitized && sanitized < table[i + 1][0]) {
      return sanitizeDegreesDouble(sanitized + table[i][1]);
    }
  }
  return sourceHue;
}
function resolveHue(spec, sourceHue) {
  switch (spec.kind) {
    case "source":
      return sourceHue;
    case "add":
      return sanitizeDegreesDouble(sourceHue + spec.degrees);
    case "subtract":
      return sanitizeDegreesDouble(sourceHue - spec.degrees);
    case "table":
      return getHueRotation(sourceHue, spec.rotations);
  }
}
var CHROMA_MAX_OUT = 130;
function resolveChroma(spec, sourceChroma) {
  switch (spec.kind) {
    case "constant":
      return spec.chroma;
    case "source":
      return sourceChroma;
    case "maxOut":
      return CHROMA_MAX_OUT;
  }
}
var THEME_STYLE_SPECS = {
  tonal_spot: {
    // TONAL_SPOT：a1 (HueSource, 36) / a2 (HueSource, 16) / a3 (HueAdd 60, 24)
    a1: { hue: { kind: "source" }, chroma: { kind: "constant", chroma: 36 } },
    a2: { hue: { kind: "source" }, chroma: { kind: "constant", chroma: 16 } },
    a3: { hue: { kind: "add", degrees: 60 }, chroma: { kind: "constant", chroma: 24 } }
  },
  spritz: {
    // SPRITZ：a1 (HueSource, 12) / a2 (HueSource, 8) / a3 (HueSource, 16)
    a1: { hue: { kind: "source" }, chroma: { kind: "constant", chroma: 12 } },
    a2: { hue: { kind: "source" }, chroma: { kind: "constant", chroma: 8 } },
    a3: { hue: { kind: "source" }, chroma: { kind: "constant", chroma: 16 } }
  },
  vibrant: {
    // VIBRANT：a1 (HueSource, MaxOut) / a2 (VibrantSecondary 表, 24) / a3 (VibrantTertiary 表, 32)
    a1: { hue: { kind: "source" }, chroma: { kind: "maxOut" } },
    a2: { hue: { kind: "table", rotations: HUE_VIBRANT_SECONDARY }, chroma: { kind: "constant", chroma: 24 } },
    a3: { hue: { kind: "table", rotations: HUE_VIBRANT_TERTIARY }, chroma: { kind: "constant", chroma: 32 } }
  },
  expressive: {
    // EXPRESSIVE：a1 (HueAdd 240, 40) / a2 (ExpressiveSecondary 表, 24) / a3 (ExpressiveTertiary 表, 32)
    a1: { hue: { kind: "add", degrees: 240 }, chroma: { kind: "constant", chroma: 40 } },
    a2: { hue: { kind: "table", rotations: HUE_EXPRESSIVE_SECONDARY }, chroma: { kind: "constant", chroma: 24 } },
    a3: { hue: { kind: "table", rotations: HUE_EXPRESSIVE_TERTIARY }, chroma: { kind: "constant", chroma: 32 } }
  }
};
var WHITE_POINT = [95.047, 100, 108.883];
function colorToLab(argb) {
  const sr = linearized(argb >> 16 & 255);
  const sg = linearized(argb >> 8 & 255);
  const sb = linearized(argb & 255);
  const x = 0.41233795 * sr + 0.35762004 * sg + 0.18051084 * sb;
  const y = 0.21267291 * sr + 0.71515223 * sg + 0.072175 * sb;
  const z = 0.01933394 * sr + 0.11919203 * sg + 0.95030407 * sb;
  const fx = labFFromXyz(x / WHITE_POINT[0]);
  const fy = labFFromXyz(y / WHITE_POINT[1]);
  const fz = labFFromXyz(z / WHITE_POINT[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function labFFromXyz(t) {
  return t > 216 / 24389 ? Math.cbrt(t) : 841 / 108 * t + 4 / 29;
}
function labInvF(ft) {
  const ft3 = ft * ft * ft;
  return ft3 > 216 / 24389 ? ft3 : 108 / 841 * (ft - 4 / 29);
}
function labToArgb(l, a, b) {
  const fy = (l + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const x = labInvF(fx) * WHITE_POINT[0] / 100;
  const y = labInvF(fy) * WHITE_POINT[1] / 100;
  const z = labInvF(fz) * WHITE_POINT[2] / 100;
  const sr = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z;
  const sg = -0.969266 * x + 1.8760108 * y + 0.041556 * z;
  const sb = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z;
  const r = delinearized(sr * 100);
  const g = delinearized(sg * 100);
  const bl = delinearized(sb * 100);
  return 255 << 24 | r << 16 | g << 8 | bl;
}
function withLStar(argb, lstar) {
  const [, a, b] = colorToLab(argb);
  return labToArgb(lstar, a, b);
}
function shadeToTone(shade) {
  return Math.trunc((1e3 - shade) / 10);
}
function buildSchemePreviewColors(seedHex, style, darkTheme) {
  const spec = THEME_STYLE_SPECS[style];
  const source = argbFromHex(seedHex);
  const hct = (() => {
    const p = TonalPalette.fromInt(source);
    return { hue: p.hue, chroma: p.keyColor.chroma };
  })();
  const a1 = TonalPalette.fromHueAndChroma(
    resolveHue(spec.a1.hue, hct.hue),
    resolveChroma(spec.a1.chroma, hct.chroma)
  );
  const a2 = TonalPalette.fromHueAndChroma(
    resolveHue(spec.a2.hue, hct.hue),
    resolveChroma(spec.a2.chroma, hct.chroma)
  );
  const a3 = TonalPalette.fromHueAndChroma(
    resolveHue(spec.a3.hue, hct.hue),
    resolveChroma(spec.a3.chroma, hct.chroma)
  );
  const accent1 = a1.tone(darkTheme ? shadeToTone(200) : shadeToTone(600));
  const accent2s500 = a2.tone(shadeToTone(500));
  const accent3 = a3.tone(shadeToTone(300));
  const c2 = withLStar(accent2s500, darkTheme ? 35 : 85);
  const colors = [
    hexFromArgb(accent1),
    hexFromArgb(accent1),
    // color1 与 color0 同源 → 顶部两象限合并为半圆
    hexFromArgb(c2),
    hexFromArgb(accent3)
  ];
  return { colors };
}
var THEME_STYLE_LABELS = {
  tonal_spot: "\u4E3B\u8981\u52A8\u6001\u4E3B\u9898",
  spritz: "\u4E3B\u8981\u4E2D\u6027\u4E3B\u9898",
  vibrant: "\u4E3B\u8981\u9C9C\u8273\u4E3B\u9898",
  expressive: "\u4E3B\u8981\u70AB\u5F69\u4E3B\u9898"
};
export {
  THEME_STYLE_LABELS,
  THEME_STYLE_SPECS,
  buildSchemePreviewColors,
  colorToLab,
  labToArgb,
  withLStar
};
