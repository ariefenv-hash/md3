// ============================================================================
// material-shapes.js — md3 视觉样式唯一真源 · 接入件
// ----------------------------------------------------------------------------
// 来源：`ariefenv-hash/md3e-try` → `drop-in/aosp/materialShapes.ts`（第 41 轮，AOSP
//       android-17.0.0_r1 逐值考证；官方 Web 版不作为基准）。
// 接入方式：esbuild 0.28.2 `--bundle --format=esm --target=es2020`，**仅擦除
//       TypeScript 类型标注与内联依赖**，所有数值 / 算式 / 字符串逐字未改。
// 纪律：本文件是生成件，禁止手改；升级须从 drop-in 原文件重新转译并全链核查。
//       取值真源见 aosp/visual-tokens.js（单一出口）。
// ============================================================================
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// dropin_build/src/materialShapes.ts
var UNROUNDED_CORNER = { radius: 0, smoothing: 0 };
var DISTANCE_EPSILON = 1e-4;
var ANGLE_EPSILON = 1e-6;
function distance(x, y) {
  return Math.hypot(x, y);
}
function distanceSquared(x, y) {
  return x * x + y * y;
}
function directionVector(x, y) {
  const d = distance(x, y);
  if (d <= 0) {
    throw new Error("directionVector: Required distance greater than zero");
  }
  return { x: x / d, y: y / d };
}
function radialToCartesian(radius, angleRadians, cx = 0, cy = 0) {
  return {
    x: Math.cos(angleRadians) * radius + cx,
    y: Math.sin(angleRadians) * radius + cy
  };
}
function lerp(start, stop, fraction) {
  return (1 - fraction) * start + fraction * stop;
}
function lerpPoint(p0, p1, fraction) {
  return { x: lerp(p0.x, p1.x, fraction), y: lerp(p0.y, p1.y, fraction) };
}
function positiveModulo(num, mod) {
  return (num % mod + mod) % mod;
}
function rotate90(p) {
  return { x: -p.y, y: p.x };
}
function dotProduct(a, b) {
  return a.x * b.x + a.y * b.y;
}
function convex(prev, curr, next) {
  const v0x = curr.x - prev.x;
  const v0y = curr.y - prev.y;
  const v1x = next.x - curr.x;
  const v1y = next.y - curr.y;
  return v0x * v1y - v0y * v1x > 0;
}
function progressInRange(progress, progressFrom, progressTo) {
  if (progressTo >= progressFrom) {
    return progress >= progressFrom && progress <= progressTo;
  }
  return progress >= progressFrom || progress <= progressTo;
}
function progressDistance(p1, p2) {
  const d = Math.abs(p1 - p2);
  return Math.min(d, 1 - d);
}
var Cubic = class _Cubic {
  constructor(points) {
    __publicField(this, "points");
    if (points.length !== 8) {
      throw new Error(`Cubic requires 8 coordinates, got ${points.length}`);
    }
    this.points = Float64Array.from(points);
  }
  get anchor0X() {
    return this.points[0];
  }
  get anchor0Y() {
    return this.points[1];
  }
  get control0X() {
    return this.points[2];
  }
  get control0Y() {
    return this.points[3];
  }
  get control1X() {
    return this.points[4];
  }
  get control1Y() {
    return this.points[5];
  }
  get anchor1X() {
    return this.points[6];
  }
  get anchor1Y() {
    return this.points[7];
  }
  pointOnCurve(t) {
    const u = 1 - t;
    const u2 = u * u;
    const t2 = t * t;
    const w0 = u2 * u;
    const w1 = 3 * t * u2;
    const w2 = 3 * t2 * u;
    const w3 = t2 * t;
    return {
      x: this.anchor0X * w0 + this.control0X * w1 + this.control1X * w2 + this.anchor1X * w3,
      y: this.anchor0Y * w0 + this.control0Y * w1 + this.control1Y * w2 + this.anchor1Y * w3
    };
  }
  zeroLength() {
    return Math.abs(this.anchor0X - this.anchor1X) < DISTANCE_EPSILON && Math.abs(this.anchor0Y - this.anchor1Y) < DISTANCE_EPSILON;
  }
  split(t) {
    const u = 1 - t;
    const mid = this.pointOnCurve(t);
    const c1 = new _Cubic([
      this.anchor0X,
      this.anchor0Y,
      this.anchor0X * u + this.control0X * t,
      this.anchor0Y * u + this.control0Y * t,
      this.anchor0X * (u * u) + this.control0X * (2 * u * t) + this.control1X * (t * t),
      this.anchor0Y * (u * u) + this.control0Y * (2 * u * t) + this.control1Y * (t * t),
      mid.x,
      mid.y
    ]);
    const c2 = new _Cubic([
      mid.x,
      mid.y,
      this.control0X * (u * u) + this.control1X * (2 * u * t) + this.anchor1X * (t * t),
      this.control0Y * (u * u) + this.control1Y * (2 * u * t) + this.anchor1Y * (t * t),
      this.control1X * u + this.anchor1X * t,
      this.control1Y * u + this.anchor1Y * t,
      this.anchor1X,
      this.anchor1Y
    ]);
    return [c1, c2];
  }
  reverse() {
    return new _Cubic([
      this.anchor1X,
      this.anchor1Y,
      this.control1X,
      this.control1Y,
      this.control0X,
      this.control0Y,
      this.anchor0X,
      this.anchor0Y
    ]);
  }
  transformed(f) {
    const out = new Float64Array(8);
    for (let i = 0; i < 8; i += 2) {
      const [nx, ny] = f(this.points[i], this.points[i + 1]);
      out[i] = nx;
      out[i + 1] = ny;
    }
    return new _Cubic(out);
  }
  static straightLine(x0, y0, x1, y1) {
    return new _Cubic([
      x0,
      y0,
      lerp(x0, x1, 1 / 3),
      lerp(y0, y1, 1 / 3),
      lerp(x0, x1, 2 / 3),
      lerp(y0, y1, 2 / 3),
      x1,
      y1
    ]);
  }
  /** Exact androidx.graphics.shapes.Cubic.circularArc */
  static circularArc(centerX, centerY, x0, y0, x1, y1) {
    const p0d = directionVector(x0 - centerX, y0 - centerY);
    const p1d = directionVector(x1 - centerX, y1 - centerY);
    const rotatedP0 = rotate90(p0d);
    const rotatedP1 = rotate90(p1d);
    const clockwise = rotatedP0.x * (x1 - centerX) + rotatedP0.y * (y1 - centerY) >= 0;
    const cosa = dotProduct(p0d, p1d);
    if (cosa > 0.999) {
      return _Cubic.straightLine(x0, y0, x1, y1);
    }
    const denom = 1 - cosa;
    const k = distance(x0 - centerX, y0 - centerY) * (4 / 3) * ((Math.sqrt(Math.max(0, 2 * (1 - cosa))) - Math.sqrt(Math.max(0, 1 - cosa * cosa))) / denom) * (clockwise ? 1 : -1);
    return new _Cubic([
      x0,
      y0,
      x0 + rotatedP0.x * k,
      y0 + rotatedP0.y * k,
      x1 - rotatedP1.x * k,
      y1 - rotatedP1.y * k,
      x1,
      y1
    ]);
  }
};
function transformFeature(feature, f) {
  const cubics = feature.cubics.map((c) => c.transformed(f));
  return feature.kind === "edge" ? { kind: "edge", cubics } : { kind: "corner", cubics, convex: feature.convex };
}
var RoundedCorner = class {
  constructor(p0, p1, p2, rounding) {
    __publicField(this, "p0");
    __publicField(this, "p1");
    __publicField(this, "p2");
    __publicField(this, "d1");
    __publicField(this, "d2");
    __publicField(this, "cornerRadius");
    __publicField(this, "smoothing");
    __publicField(this, "cosAngle");
    __publicField(this, "sinAngle");
    __publicField(this, "expectedRoundCut");
    __publicField(this, "center", { x: 0, y: 0 });
    this.p0 = p0;
    this.p1 = p1;
    this.p2 = p2;
    const v01x = p0.x - p1.x;
    const v01y = p0.y - p1.y;
    const v21x = p2.x - p1.x;
    const v21y = p2.y - p1.y;
    const d01 = distance(v01x, v01y);
    const d21 = distance(v21x, v21y);
    if (d01 > 0 && d21 > 0) {
      this.d1 = { x: v01x / d01, y: v01y / d01 };
      this.d2 = { x: v21x / d21, y: v21y / d21 };
      this.cornerRadius = rounding ? rounding.radius : 0;
      this.smoothing = rounding ? rounding.smoothing : 0;
      this.cosAngle = dotProduct(this.d1, this.d2);
      this.sinAngle = Math.sqrt(Math.max(0, 1 - this.cosAngle * this.cosAngle));
      this.expectedRoundCut = this.sinAngle > 1e-3 ? this.cornerRadius * (this.cosAngle + 1) / this.sinAngle : 0;
    } else {
      this.d1 = { x: 0, y: 0 };
      this.d2 = { x: 0, y: 0 };
      this.cornerRadius = 0;
      this.smoothing = 0;
      this.cosAngle = 0;
      this.sinAngle = 0;
      this.expectedRoundCut = 0;
    }
  }
  get expectedCut() {
    return (1 + this.smoothing) * this.expectedRoundCut;
  }
  calculateActualSmoothingValue(allowedCut) {
    if (allowedCut > this.expectedCut) return this.smoothing;
    if (allowedCut > this.expectedRoundCut && this.expectedCut > this.expectedRoundCut) {
      return this.smoothing * (allowedCut - this.expectedRoundCut) / (this.expectedCut - this.expectedRoundCut);
    }
    return 0;
  }
  lineIntersection(p0, d0, p1, d1) {
    const rotatedD1 = rotate90(d1);
    const den = dotProduct(d0, rotatedD1);
    if (Math.abs(den) < DISTANCE_EPSILON) return null;
    const num = (p1.x - p0.x) * rotatedD1.x + (p1.y - p0.y) * rotatedD1.y;
    if (Math.abs(den) < DISTANCE_EPSILON * Math.abs(num)) return null;
    const k = num / den;
    return { x: p0.x + d0.x * k, y: p0.y + d0.y * k };
  }
  computeFlankingCurve(actualRoundCut, actualSmoothingValue, corner, sideStart, circleSegmentIntersection, otherCircleSegmentIntersection, circleCenter, actualR) {
    const sideDirection = directionVector(sideStart.x - corner.x, sideStart.y - corner.y);
    const curveStart = {
      x: corner.x + sideDirection.x * actualRoundCut * (1 + actualSmoothingValue),
      y: corner.y + sideDirection.y * actualRoundCut * (1 + actualSmoothingValue)
    };
    const midInter = {
      x: (circleSegmentIntersection.x + otherCircleSegmentIntersection.x) * 0.5,
      y: (circleSegmentIntersection.y + otherCircleSegmentIntersection.y) * 0.5
    };
    const p = lerpPoint(circleSegmentIntersection, midInter, actualSmoothingValue);
    const dirCenter = directionVector(p.x - circleCenter.x, p.y - circleCenter.y);
    const curveEnd = {
      x: circleCenter.x + dirCenter.x * actualR,
      y: circleCenter.y + dirCenter.y * actualR
    };
    const circleTangent = rotate90({
      x: curveEnd.x - circleCenter.x,
      y: curveEnd.y - circleCenter.y
    });
    const anchorEnd = this.lineIntersection(sideStart, sideDirection, curveEnd, circleTangent) ?? circleSegmentIntersection;
    const anchorStart = {
      x: (curveStart.x + anchorEnd.x * 2) / 3,
      y: (curveStart.y + anchorEnd.y * 2) / 3
    };
    return new Cubic([
      curveStart.x,
      curveStart.y,
      anchorStart.x,
      anchorStart.y,
      anchorEnd.x,
      anchorEnd.y,
      curveEnd.x,
      curveEnd.y
    ]);
  }
  getCubics(allowedCut0, allowedCut1) {
    const allowedCut = Math.min(allowedCut0, allowedCut1);
    if (this.expectedRoundCut < DISTANCE_EPSILON || allowedCut < DISTANCE_EPSILON || this.cornerRadius < DISTANCE_EPSILON) {
      this.center = { ...this.p1 };
      return [Cubic.straightLine(this.p1.x, this.p1.y, this.p1.x, this.p1.y)];
    }
    const actualRoundCut = Math.min(allowedCut, this.expectedRoundCut);
    const actualSmoothing0 = this.calculateActualSmoothingValue(allowedCut0);
    const actualSmoothing1 = this.calculateActualSmoothingValue(allowedCut1);
    const actualR = this.cornerRadius * actualRoundCut / this.expectedRoundCut;
    const centerDistance = Math.sqrt(actualR * actualR + actualRoundCut * actualRoundCut);
    const avgDir = directionVector(
      (this.d1.x + this.d2.x) * 0.5,
      (this.d1.y + this.d2.y) * 0.5
    );
    this.center = {
      x: this.p1.x + avgDir.x * centerDistance,
      y: this.p1.y + avgDir.y * centerDistance
    };
    const circleIntersection0 = {
      x: this.p1.x + this.d1.x * actualRoundCut,
      y: this.p1.y + this.d1.y * actualRoundCut
    };
    const circleIntersection2 = {
      x: this.p1.x + this.d2.x * actualRoundCut,
      y: this.p1.y + this.d2.y * actualRoundCut
    };
    const flanking0 = this.computeFlankingCurve(
      actualRoundCut,
      actualSmoothing0,
      this.p1,
      this.p0,
      circleIntersection0,
      circleIntersection2,
      this.center,
      actualR
    );
    const flanking2 = this.computeFlankingCurve(
      actualRoundCut,
      actualSmoothing1,
      this.p1,
      this.p2,
      circleIntersection2,
      circleIntersection0,
      this.center,
      actualR
    ).reverse();
    return [
      flanking0,
      Cubic.circularArc(
        this.center.x,
        this.center.y,
        flanking0.anchor1X,
        flanking0.anchor1Y,
        flanking2.anchor0X,
        flanking2.anchor0Y
      ),
      flanking2
    ];
  }
};
var RoundedPolygon = class _RoundedPolygon {
  constructor(features, centerX, centerY) {
    __publicField(this, "features");
    __publicField(this, "centerX");
    __publicField(this, "centerY");
    __publicField(this, "cubics");
    this.features = features;
    this.centerX = centerX;
    this.centerY = centerY;
    this.cubics = _RoundedPolygon.flattenFeatures(features, centerX, centerY);
  }
  static flattenFeatures(features, cx, cy) {
    const out = [];
    let firstCubic = null;
    let lastCubic = null;
    let firstFeatureSplitStart = null;
    let firstFeatureSplitEnd = null;
    if (features.length > 0 && features[0].cubics.length === 3) {
      const centerCubic = features[0].cubics[1];
      const [start, end] = centerCubic.split(0.5);
      firstFeatureSplitStart = [features[0].cubics[0], start];
      firstFeatureSplitEnd = [end, features[0].cubics[2]];
    }
    for (let i = 0; i <= features.length; i++) {
      let featureCubics;
      if (i === 0 && firstFeatureSplitEnd !== null) {
        featureCubics = firstFeatureSplitEnd;
      } else if (i === features.length) {
        if (firstFeatureSplitStart !== null) {
          featureCubics = firstFeatureSplitStart;
        } else {
          break;
        }
      } else {
        featureCubics = features[i].cubics;
      }
      for (let j = 0; j < featureCubics.length; j++) {
        const cubic = featureCubics[j];
        if (!cubic.zeroLength()) {
          if (lastCubic !== null) out.push(lastCubic);
          lastCubic = cubic;
          if (firstCubic === null) firstCubic = cubic;
        } else if (lastCubic !== null) {
          const pts = Float64Array.from(lastCubic.points);
          pts[6] = cubic.anchor1X;
          pts[7] = cubic.anchor1Y;
          lastCubic = new Cubic(pts);
        }
      }
    }
    if (lastCubic !== null && firstCubic !== null) {
      out.push(
        new Cubic([
          lastCubic.anchor0X,
          lastCubic.anchor0Y,
          lastCubic.control0X,
          lastCubic.control0Y,
          lastCubic.control1X,
          lastCubic.control1Y,
          firstCubic.anchor0X,
          firstCubic.anchor0Y
        ])
      );
    } else {
      out.push(new Cubic([cx, cy, cx, cy, cx, cy, cx, cy]));
    }
    return out;
  }
  transformed(f) {
    const [ncx, ncy] = f(this.centerX, this.centerY);
    return new _RoundedPolygon(
      this.features.map((feat) => transformFeature(feat, f)),
      ncx,
      ncy
    );
  }
  /**
   * Exact androidx.graphics.shapes.RoundedPolygon.calculateMaxBounds
   * returning [left, top, right, bottom].
   */
  calculateMaxBounds() {
    let maxDistSq = 0;
    for (const cubic of this.cubics) {
      const anchorDist = distanceSquared(cubic.anchor0X - this.centerX, cubic.anchor0Y - this.centerY);
      const mid = cubic.pointOnCurve(0.5);
      const midDist = distanceSquared(mid.x - this.centerX, mid.y - this.centerY);
      maxDistSq = Math.max(maxDistSq, anchorDist, midDist);
    }
    const d = Math.sqrt(maxDistSq);
    return [this.centerX - d, this.centerY - d, this.centerX + d, this.centerY + d];
  }
  static fromVertices(vertices, rounding = UNROUNDED_CORNER, perVertexRounding, centerX, centerY) {
    const n = vertices.length / 2;
    if (n < 3) {
      throw new Error("RoundedPolygon requires at least 3 vertices");
    }
    const roundedCorners = [];
    for (let i = 0; i < n; i++) {
      const vtxRounding = perVertexRounding ? perVertexRounding[i] : rounding;
      const prevIdx = (i + n - 1) % n * 2;
      const nextIdx = (i + 1) % n * 2;
      roundedCorners.push(
        new RoundedCorner(
          { x: vertices[prevIdx], y: vertices[prevIdx + 1] },
          { x: vertices[i * 2], y: vertices[i * 2 + 1] },
          { x: vertices[nextIdx], y: vertices[nextIdx + 1] },
          vtxRounding
        )
      );
    }
    const cutAdjusts = [];
    for (let ix = 0; ix < n; ix++) {
      const cCurr = roundedCorners[ix];
      const cNext = roundedCorners[(ix + 1) % n];
      const expectedRoundCut = cCurr.expectedRoundCut + cNext.expectedRoundCut;
      const expectedCut = cCurr.expectedCut + cNext.expectedCut;
      const sideSize = distance(
        vertices[ix * 2] - vertices[(ix + 1) % n * 2],
        vertices[ix * 2 + 1] - vertices[(ix + 1) % n * 2 + 1]
      );
      if (expectedRoundCut > sideSize && expectedRoundCut > 0) {
        cutAdjusts.push([sideSize / expectedRoundCut, 0]);
      } else if (expectedCut > sideSize && expectedCut > expectedRoundCut) {
        cutAdjusts.push([
          1,
          (sideSize - expectedRoundCut) / (expectedCut - expectedRoundCut)
        ]);
      } else {
        cutAdjusts.push([1, 1]);
      }
    }
    const corners = [];
    for (let i = 0; i < n; i++) {
      const allowedCuts = [];
      for (let delta = 0; delta <= 1; delta++) {
        const [roundCutRatio, cutRatio] = cutAdjusts[(i + n - 1 + delta) % n];
        allowedCuts.push(
          roundedCorners[i].expectedRoundCut * roundCutRatio + (roundedCorners[i].expectedCut - roundedCorners[i].expectedRoundCut) * cutRatio
        );
      }
      corners.push(roundedCorners[i].getCubics(allowedCuts[0], allowedCuts[1]));
    }
    const tempFeatures = [];
    for (let i = 0; i < n; i++) {
      const prevIdx = (i + n - 1) % n;
      const nextIdx = (i + 1) % n;
      const currV = { x: vertices[i * 2], y: vertices[i * 2 + 1] };
      const prevV = { x: vertices[prevIdx * 2], y: vertices[prevIdx * 2 + 1] };
      const nextV = { x: vertices[nextIdx * 2], y: vertices[nextIdx * 2 + 1] };
      tempFeatures.push({
        kind: "corner",
        cubics: corners[i],
        convex: convex(prevV, currV, nextV)
      });
      const lastC = corners[i][corners[i].length - 1];
      const nextC = corners[(i + 1) % n][0];
      tempFeatures.push({
        kind: "edge",
        cubics: [
          Cubic.straightLine(lastC.anchor1X, lastC.anchor1Y, nextC.anchor0X, nextC.anchor0Y)
        ]
      });
    }
    let cx = centerX;
    let cy = centerY;
    if (cx === void 0 || cy === void 0) {
      let sx = 0;
      let sy = 0;
      for (let i = 0; i < n; i++) {
        sx += vertices[i * 2];
        sy += vertices[i * 2 + 1];
      }
      cx = sx / n;
      cy = sy / n;
    }
    return new _RoundedPolygon(tempFeatures, cx, cy);
  }
  static regular(numVertices, radius = 1, rounding = UNROUNDED_CORNER, perVertexRounding, centerX = 0, centerY = 0) {
    const verts = [];
    for (let i = 0; i < numVertices; i++) {
      const v = radialToCartesian(radius, Math.PI / numVertices * 2 * i, centerX, centerY);
      verts.push(v.x, v.y);
    }
    return _RoundedPolygon.fromVertices(verts, rounding, perVertexRounding, centerX, centerY);
  }
  /**
   * Exact androidx.graphics.shapes.ShapesKt.rectangle vertex order:
   * [right, bottom, left, bottom, left, top, right, top]
   */
  static rectangle(width = 2, height = 2, rounding = UNROUNDED_CORNER, perVertexRounding, centerX = 0, centerY = 0) {
    const left = centerX - width / 2;
    const top = centerY - height / 2;
    const right = centerX + width / 2;
    const bottom = centerY + height / 2;
    return _RoundedPolygon.fromVertices(
      [right, bottom, left, bottom, left, top, right, top],
      rounding,
      perVertexRounding,
      centerX,
      centerY
    );
  }
  static circle(numVertices = 8, radius = 1, centerX = 0, centerY = 0) {
    const theta = Math.PI / numVertices;
    const polygonRadius = radius / Math.cos(theta);
    const verts = [];
    for (let i = 0; i < numVertices; i++) {
      const v = radialToCartesian(polygonRadius, Math.PI / numVertices * 2 * i, centerX, centerY);
      verts.push(v.x, v.y);
    }
    return _RoundedPolygon.fromVertices(
      verts,
      { radius, smoothing: 0 },
      void 0,
      centerX,
      centerY
    );
  }
  static star(numVerticesPerRadius, radius = 1, innerRadius = 0.5, rounding = UNROUNDED_CORNER, innerRounding, centerX = 0, centerY = 0) {
    const verts = [];
    const perVertex = innerRounding ? Array.from({ length: numVerticesPerRadius }, () => [rounding, innerRounding]).flat() : void 0;
    for (let i = 0; i < numVerticesPerRadius; i++) {
      const vOut = radialToCartesian(
        radius,
        Math.PI / numVerticesPerRadius * 2 * i,
        centerX,
        centerY
      );
      verts.push(vOut.x, vOut.y);
      const vIn = radialToCartesian(
        innerRadius,
        Math.PI / numVerticesPerRadius * (2 * i + 1),
        centerX,
        centerY
      );
      verts.push(vIn.x, vIn.y);
    }
    return _RoundedPolygon.fromVertices(verts, rounding, perVertex, centerX, centerY);
  }
};
var LengthMeasurer = class {
  constructor() {
    __publicField(this, "segments", 3);
  }
  measureCubic(c) {
    return this.closestProgressTo(c, Infinity)[1];
  }
  findCubicCutPoint(c, m) {
    return this.closestProgressTo(c, m)[0];
  }
  closestProgressTo(cubic, threshold) {
    let total = 0;
    let remainder = threshold;
    let prev = { x: cubic.anchor0X, y: cubic.anchor0Y };
    for (let i = 1; i <= this.segments; i++) {
      const progress = i / this.segments;
      const point = cubic.pointOnCurve(progress);
      const segment = distance(point.x - prev.x, point.y - prev.y);
      if (segment >= remainder) {
        return [
          Math.max(0, Math.min(1, progress - (1 - remainder / segment) / this.segments)),
          threshold
        ];
      }
      remainder -= segment;
      total += segment;
      prev = point;
    }
    return [1, total];
  }
};
var MeasuredCubic = class _MeasuredCubic {
  constructor(measurer, cubic, startP, endP) {
    __publicField(this, "cubic");
    __publicField(this, "measuredSize");
    __publicField(this, "startOutlineProgress");
    __publicField(this, "endOutlineProgress");
    __publicField(this, "measurer");
    this.measurer = measurer;
    this.cubic = cubic;
    this.measuredSize = measurer.measureCubic(cubic);
    this.startOutlineProgress = startP;
    this.endOutlineProgress = endP;
  }
  cutAtProgress(cutOutlineProgress) {
    const bounded = Math.max(
      this.startOutlineProgress,
      Math.min(this.endOutlineProgress, cutOutlineProgress)
    );
    const outlineProgressSize = this.endOutlineProgress - this.startOutlineProgress;
    const progressFromStart = bounded - this.startOutlineProgress;
    const relativeProgress = outlineProgressSize > 0 ? progressFromStart / outlineProgressSize : 0;
    const t = this.measurer.findCubicCutPoint(this.cubic, relativeProgress * this.measuredSize);
    const [c1, c2] = this.cubic.split(t);
    return [
      new _MeasuredCubic(this.measurer, c1, this.startOutlineProgress, bounded),
      new _MeasuredCubic(this.measurer, c2, bounded, this.endOutlineProgress)
    ];
  }
};
var MeasuredPolygon = class _MeasuredPolygon {
  constructor(measurer, features, cubics, outlineProgress) {
    __publicField(this, "cubics");
    __publicField(this, "features");
    __publicField(this, "measurer");
    this.measurer = measurer;
    this.features = features;
    const measuredCubics = [];
    let startP = 0;
    for (let i = 0; i < cubics.length; i++) {
      if (outlineProgress[i + 1] - outlineProgress[i] > DISTANCE_EPSILON) {
        measuredCubics.push(new MeasuredCubic(measurer, cubics[i], startP, outlineProgress[i + 1]));
        startP = outlineProgress[i + 1];
      }
    }
    if (measuredCubics.length > 0) {
      measuredCubics[measuredCubics.length - 1].endOutlineProgress = 1;
    }
    this.cubics = measuredCubics;
  }
  cutAndShift(cuttingPoint) {
    if (cuttingPoint < DISTANCE_EPSILON) return this;
    const targetIndex = this.cubics.findIndex(
      (c) => cuttingPoint >= c.startOutlineProgress && cuttingPoint <= c.endOutlineProgress
    );
    const idx = targetIndex >= 0 ? targetIndex : 0;
    const target = this.cubics[idx];
    const [b1, b2] = target.cutAtProgress(cuttingPoint);
    const retCubics = [b2.cubic];
    for (let i = 1; i < this.cubics.length; i++) {
      retCubics.push(this.cubics[(i + idx) % this.cubics.length].cubic);
    }
    retCubics.push(b1.cubic);
    const n = this.cubics.length;
    const retOutlineProgress = [];
    for (let i = 0; i < n + 2; i++) {
      if (i === 0) retOutlineProgress.push(0);
      else if (i === n + 1) retOutlineProgress.push(1);
      else {
        const cubicIdx = (idx + i - 1) % n;
        retOutlineProgress.push(
          positiveModulo(this.cubics[cubicIdx].endOutlineProgress - cuttingPoint, 1)
        );
      }
    }
    const newFeatures = this.features.map((f) => ({
      progress: positiveModulo(f.progress - cuttingPoint, 1),
      feature: f.feature
    }));
    return new _MeasuredPolygon(this.measurer, newFeatures, retCubics, retOutlineProgress);
  }
  static measurePolygon(measurer, polygon) {
    const cubics = [];
    const featureToCubic = [];
    for (const feature of polygon.features) {
      for (let cubicIdx = 0; cubicIdx < feature.cubics.length; cubicIdx++) {
        if (feature.kind === "corner" && cubicIdx === Math.floor(feature.cubics.length / 2)) {
          featureToCubic.push({ feature, cubicIdx: cubics.length });
        }
        cubics.push(feature.cubics[cubicIdx]);
      }
    }
    const measures = [0];
    let acc = 0;
    for (const cubic of cubics) {
      acc += measurer.measureCubic(cubic);
      measures.push(acc);
    }
    const totalMeasure = Math.max(acc, 1e-6);
    const outlineProgress = measures.map((m) => m / totalMeasure);
    const features = featureToCubic.map(({ feature, cubicIdx }) => ({
      progress: positiveModulo((outlineProgress[cubicIdx] + outlineProgress[cubicIdx + 1]) * 0.5, 1),
      feature
    }));
    return new _MeasuredPolygon(measurer, features, cubics, outlineProgress);
  }
};
function featureRepresentativePoint(feature) {
  const first = feature.cubics[0];
  const last = feature.cubics[feature.cubics.length - 1];
  return {
    x: (first.anchor0X + last.anchor1X) * 0.5,
    y: (first.anchor0Y + last.anchor1Y) * 0.5
  };
}
function featureDistSquared(f1, f2) {
  if (f1.kind === "corner" && f2.kind === "corner" && f1.convex !== f2.convex) {
    return Infinity;
  }
  const p1 = featureRepresentativePoint(f1);
  const p2 = featureRepresentativePoint(f2);
  return distanceSquared(p1.x - p2.x, p1.y - p2.y);
}
function linearMap(xValues, yValues, x) {
  const clamped = Math.max(0, Math.min(1, x));
  let segStartIdx = xValues.findIndex(
    (_, i) => progressInRange(clamped, xValues[i], xValues[(i + 1) % xValues.length])
  );
  if (segStartIdx < 0) segStartIdx = 0;
  const segEndIdx = (segStartIdx + 1) % xValues.length;
  const segSizeX = positiveModulo(xValues[segEndIdx] - xValues[segStartIdx], 1);
  const segSizeY = positiveModulo(yValues[segEndIdx] - yValues[segStartIdx], 1);
  const positionInSeg = segSizeX < 1e-3 ? 0.5 : positiveModulo(clamped - xValues[segStartIdx], 1) / segSizeX;
  return positiveModulo(yValues[segStartIdx] + segSizeY * positionInSeg, 1);
}
var DoubleMapper = class {
  constructor(mappings) {
    __publicField(this, "sourceValues");
    __publicField(this, "targetValues");
    this.sourceValues = mappings.map((m) => m[0]);
    this.targetValues = mappings.map((m) => m[1]);
  }
  map(x) {
    return linearMap(this.sourceValues, this.targetValues, x);
  }
  mapBack(x) {
    return linearMap(this.targetValues, this.sourceValues, x);
  }
};
function featureMapper(features1, features2) {
  const f1List = features1.filter((f) => f.feature.kind === "corner");
  const f2List = features2.filter((f) => f.feature.kind === "corner");
  const pairs = [];
  for (const f1 of f1List) {
    for (const f2 of f2List) {
      const d = featureDistSquared(f1.feature, f2.feature);
      if (Number.isFinite(d)) {
        pairs.push({ d, f1, f2 });
      }
    }
  }
  pairs.sort((a, b) => a.d - b.d);
  if (pairs.length === 0) {
    return new DoubleMapper([
      [0, 0],
      [0.5, 0.5]
    ]);
  }
  if (pairs.length === 1) {
    const p1 = pairs[0].f1.progress;
    const p2 = pairs[0].f2.progress;
    return new DoubleMapper([
      [p1, p2],
      [(p1 + 0.5) % 1, (p2 + 0.5) % 1]
    ]);
  }
  const mapping = [];
  const used1 = /* @__PURE__ */ new Set();
  const used2 = /* @__PURE__ */ new Set();
  for (const { f1, f2 } of pairs) {
    if (used1.has(f1) || used2.has(f2)) continue;
    let insertIdx = mapping.findIndex((m) => m[0] >= f1.progress);
    if (insertIdx === -1) insertIdx = mapping.length;
    if (insertIdx < mapping.length && Math.abs(mapping[insertIdx][0] - f1.progress) < DISTANCE_EPSILON) {
      continue;
    }
    const n = mapping.length;
    if (n >= 1) {
      const [before1, before2] = mapping[(insertIdx + n - 1) % n];
      const [after1, after2] = mapping[insertIdx % n];
      if (progressDistance(f1.progress, before1) < DISTANCE_EPSILON || progressDistance(f1.progress, after1) < DISTANCE_EPSILON || progressDistance(f2.progress, before2) < DISTANCE_EPSILON || progressDistance(f2.progress, after2) < DISTANCE_EPSILON) {
        continue;
      }
      if (n > 1 && !progressInRange(f2.progress, before2, after2)) {
        continue;
      }
    }
    mapping.splice(insertIdx, 0, [f1.progress, f2.progress]);
    used1.add(f1);
    used2.add(f2);
  }
  if (mapping.length < 2) {
    return new DoubleMapper([
      [0, 0],
      [0.5, 0.5]
    ]);
  }
  return new DoubleMapper(mapping);
}
var Morph = class _Morph {
  constructor(start, end) {
    __publicField(this, "morphMatch");
    this.morphMatch = _Morph.match(start, end);
  }
  asCubics(progress) {
    const out = [];
    let firstCubic = null;
    let lastCubic = null;
    for (let i = 0; i < this.morphMatch.length; i++) {
      const [c1, c2] = this.morphMatch[i];
      const pts = new Float64Array(8);
      for (let k = 0; k < 8; k++) {
        pts[k] = lerp(c1.points[k], c2.points[k], progress);
      }
      const cubic = new Cubic(pts);
      if (firstCubic === null) firstCubic = cubic;
      if (lastCubic !== null) out.push(lastCubic);
      lastCubic = cubic;
    }
    if (lastCubic !== null && firstCubic !== null) {
      out.push(
        new Cubic([
          lastCubic.anchor0X,
          lastCubic.anchor0Y,
          lastCubic.control0X,
          lastCubic.control0Y,
          lastCubic.control1X,
          lastCubic.control1Y,
          firstCubic.anchor0X,
          firstCubic.anchor0Y
        ])
      );
    }
    return out;
  }
  static match(p1, p2) {
    const measurer = new LengthMeasurer();
    const measured1 = MeasuredPolygon.measurePolygon(measurer, p1);
    const measured2 = MeasuredPolygon.measurePolygon(measurer, p2);
    const mapper = featureMapper(measured1.features, measured2.features);
    const poly2CutPoint = mapper.map(0);
    const bs1 = measured1.cubics;
    const bs2 = measured2.cutAndShift(poly2CutPoint).cubics;
    const ret = [];
    let i1 = 0;
    let i2 = 0;
    let b1 = bs1[i1++] ?? null;
    let b2 = bs2[i2++] ?? null;
    while (b1 !== null && b2 !== null) {
      const b1a = i1 === bs1.length ? 1 : b1.endOutlineProgress;
      const b2a = i2 === bs2.length ? 1 : mapper.mapBack(positiveModulo(b2.endOutlineProgress + poly2CutPoint, 1));
      const minb = Math.min(b1a, b2a);
      let seg1;
      let newb1;
      if (b1a > minb + ANGLE_EPSILON) {
        const [cutA, cutB] = b1.cutAtProgress(minb);
        seg1 = cutA;
        newb1 = cutB;
      } else {
        seg1 = b1;
        newb1 = bs1[i1++] ?? null;
      }
      let seg2;
      let newb2;
      if (b2a > minb + ANGLE_EPSILON) {
        const [cutA, cutB] = b2.cutAtProgress(
          positiveModulo(mapper.map(minb) - poly2CutPoint, 1)
        );
        seg2 = cutA;
        newb2 = cutB;
      } else {
        seg2 = b2;
        newb2 = bs2[i2++] ?? null;
      }
      ret.push([seg1.cubic, seg2.cubic]);
      b1 = newb1;
      b2 = newb2;
    }
    return ret;
  }
};
function customPolygon(template, repeat, centerX, centerY, mirroring) {
  const radial = template.map((p) => {
    const dx = p.x - centerX;
    const dy = p.y - centerY;
    return {
      angle: Math.atan2(dy, dx),
      distance: Math.hypot(dx, dy),
      rounding: p.rounding
    };
  });
  const out = [];
  let spanPerRepeat = 2 * Math.PI / repeat;
  if (mirroring) {
    const mirroredRepeat = repeat * 2;
    spanPerRepeat /= 2;
    for (let i = 0; i < mirroredRepeat; i++) {
      for (let j = 0; j < radial.length; j++) {
        const reverse = i % 2 !== 0;
        const idx = reverse ? radial.length - 1 - j : j;
        const tp = radial[idx];
        if (idx > 0 || !reverse) {
          const angle = spanPerRepeat * i + (reverse ? spanPerRepeat - tp.angle + 2 * radial[0].angle : tp.angle);
          out.push({ angle, distance: tp.distance, rounding: tp.rounding });
        }
      }
    }
  } else {
    for (let i = 0; i < repeat; i++) {
      for (const tp of radial) {
        out.push({
          angle: spanPerRepeat * i + tp.angle,
          distance: tp.distance,
          rounding: tp.rounding
        });
      }
    }
  }
  const vertices = [];
  const roundings = [];
  for (const pt of out) {
    vertices.push(pt.distance * Math.cos(pt.angle) + centerX, pt.distance * Math.sin(pt.angle) + centerY);
    roundings.push(pt.rounding);
  }
  return RoundedPolygon.fromVertices(vertices, UNROUNDED_CORNER, roundings, centerX, centerY);
}
function rotateTransform(degrees) {
  const rad = degrees * Math.PI / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return (x, y) => [x * c - y * s, x * s + y * c];
}
function normalizeToRect(shape, dstMin = -1, dstMax = 1) {
  const [left, top, right, bottom] = shape.calculateMaxBounds();
  const srcW = Math.max(right - left, 1e-6);
  const srcH = Math.max(bottom - top, 1e-6);
  const dstW = dstMax - dstMin;
  const dstH = dstMax - dstMin;
  const scale = Math.min(dstW / srcW, dstH / srcH);
  const srcCx = (left + right) * 0.5;
  const srcCy = (top + bottom) * 0.5;
  const dstCx = (dstMin + dstMax) * 0.5;
  const dstCy = (dstMin + dstMax) * 0.5;
  return shape.transformed((x, y) => [
    (x - srcCx) * scale + dstCx,
    (y - srcCy) * scale + dstCy
  ]);
}
var CORNER_ROUND_15 = { radius: 0.15, smoothing: 0 };
var CORNER_ROUND_20 = { radius: 0.2, smoothing: 0 };
var CORNER_ROUND_30 = { radius: 0.3, smoothing: 0 };
var CORNER_ROUND_50 = { radius: 0.5, smoothing: 0 };
var CORNER_ROUND_100 = { radius: 1, smoothing: 0 };
var cr = (radius, smoothing = 0) => ({ radius, smoothing });
function createCircle() {
  return RoundedPolygon.circle(10);
}
function createSquare() {
  return RoundedPolygon.rectangle(1, 1, CORNER_ROUND_30);
}
function createSlantedSquare() {
  return customPolygon(
    [
      { x: 0.926, y: 0.97, rounding: cr(0.189, 0.811) },
      { x: -0.021, y: 0.967, rounding: cr(0.187, 0.057) }
    ],
    2,
    0.5,
    0.5,
    false
  );
}
function createArch() {
  return RoundedPolygon.regular(4, 1, UNROUNDED_CORNER, [
    CORNER_ROUND_100,
    CORNER_ROUND_100,
    CORNER_ROUND_20,
    CORNER_ROUND_20
  ]).transformed(rotateTransform(-135));
}
function createFan() {
  return customPolygon(
    [
      { x: 1, y: 1, rounding: cr(0.148, 0.417) },
      { x: 0, y: 1, rounding: cr(0.151, 0) },
      { x: 0, y: 0, rounding: cr(0.148, 0) },
      { x: 0.978, y: 0.02, rounding: cr(0.803, 0) }
    ],
    1,
    0.5,
    0.5,
    false
  );
}
function createArrow() {
  return customPolygon(
    [
      { x: 0.5, y: 0.892, rounding: cr(0.313, 0) },
      { x: -0.216, y: 1.05, rounding: cr(0.207, 0) },
      { x: 0.499, y: -0.16, rounding: cr(0.215, 1) },
      { x: 1.225, y: 1.06, rounding: cr(0.211, 0) }
    ],
    1,
    0.5,
    0.5,
    false
  );
}
function createSemiCircle() {
  return RoundedPolygon.rectangle(1.6, 1, UNROUNDED_CORNER, [
    CORNER_ROUND_20,
    CORNER_ROUND_20,
    CORNER_ROUND_100,
    CORNER_ROUND_100
  ]);
}
function createOval() {
  return RoundedPolygon.circle(8).transformed((x, y) => [x * 1, y * 0.64]).transformed(rotateTransform(-45));
}
function createPill() {
  return customPolygon(
    [
      { x: 0.961, y: 0.039, rounding: cr(0.426, 0) },
      { x: 1.001, y: 0.428, rounding: UNROUNDED_CORNER },
      { x: 1, y: 0.609, rounding: CORNER_ROUND_100 }
    ],
    2,
    0.5,
    0.5,
    true
  );
}
function createTriangle() {
  return RoundedPolygon.regular(3, 1, CORNER_ROUND_20).transformed(rotateTransform(-90));
}
function createDiamond() {
  return customPolygon(
    [
      { x: 0.5, y: 1.096, rounding: cr(0.151, 0.524) },
      { x: 0.04, y: 0.5, rounding: cr(0.159, 0) }
    ],
    2,
    0.5,
    0.5,
    false
  );
}
function createClamShell() {
  return customPolygon(
    [
      { x: 0.171, y: 0.841, rounding: cr(0.159, 0) },
      { x: -0.02, y: 0.5, rounding: cr(0.14, 0) },
      { x: 0.17, y: 0.159, rounding: cr(0.159, 0) }
    ],
    2,
    0.5,
    0.5,
    false
  );
}
function createPentagon() {
  return customPolygon(
    [{ x: 0.5, y: -9e-3, rounding: cr(0.172, 0) }],
    5,
    0.5,
    0.5,
    false
  );
}
function createGem() {
  return customPolygon(
    [
      { x: 0.499, y: 1.023, rounding: cr(0.241, 0.778) },
      { x: -5e-3, y: 0.792, rounding: cr(0.208, 0) },
      { x: 0.073, y: 0.258, rounding: cr(0.228, 0) },
      { x: 0.433, y: 0, rounding: cr(0.491, 0) }
    ],
    1,
    0.5,
    0.5,
    true
  ).transformed(rotateTransform(-90));
}
function createSunny() {
  return RoundedPolygon.star(8, 1, 0.8, CORNER_ROUND_15);
}
function createVerySunny() {
  return customPolygon(
    [
      { x: 0.5, y: 1.08, rounding: cr(0.085, 0) },
      { x: 0.358, y: 0.843, rounding: cr(0.085, 0) }
    ],
    8,
    0.5,
    0.5,
    false
  );
}
function createCookie4() {
  return customPolygon(
    [
      { x: 1.237, y: 1.236, rounding: cr(0.258, 0) },
      { x: 0.5, y: 0.918, rounding: cr(0.233, 0) }
    ],
    4,
    0.5,
    0.5,
    false
  );
}
function createCookie6() {
  return customPolygon(
    [
      { x: 0.723, y: 0.884, rounding: cr(0.394, 0) },
      { x: 0.5, y: 1.099, rounding: cr(0.398, 0) }
    ],
    6,
    0.5,
    0.5,
    false
  );
}
function createCookie7() {
  return RoundedPolygon.star(7, 1, 0.75, CORNER_ROUND_50).transformed(rotateTransform(-90));
}
function createCookie9() {
  return RoundedPolygon.star(9, 1, 0.8, CORNER_ROUND_50).transformed(rotateTransform(-90));
}
function createCookie12() {
  return RoundedPolygon.star(12, 1, 0.8, CORNER_ROUND_50).transformed(rotateTransform(-90));
}
function createGhostish() {
  return customPolygon(
    [
      { x: 0.5, y: 0, rounding: CORNER_ROUND_100 },
      { x: 1, y: 0, rounding: CORNER_ROUND_100 },
      { x: 1, y: 1.14, rounding: cr(0.254, 0.106) },
      { x: 0.575, y: 0.906, rounding: cr(0.253, 0) }
    ],
    1,
    0.5,
    0.5,
    true
  );
}
function createClover4() {
  return customPolygon(
    [
      { x: 0.5, y: 0.074, rounding: UNROUNDED_CORNER },
      { x: 0.725, y: -0.099, rounding: cr(0.476, 0) }
    ],
    4,
    0.5,
    0.5,
    true
  );
}
function createClover8() {
  return customPolygon(
    [
      { x: 0.5, y: 0.036, rounding: UNROUNDED_CORNER },
      { x: 0.758, y: -0.101, rounding: cr(0.209, 0) }
    ],
    8,
    0.5,
    0.5,
    false
  );
}
function createBurst() {
  return customPolygon(
    [
      { x: 0.5, y: -6e-3, rounding: cr(6e-3, 0) },
      { x: 0.592, y: 0.158, rounding: cr(6e-3, 0) }
    ],
    12,
    0.5,
    0.5,
    false
  );
}
function createSoftBurst() {
  return customPolygon(
    [
      { x: 0.193, y: 0.277, rounding: cr(0.053, 0) },
      { x: 0.176, y: 0.055, rounding: cr(0.053, 0) }
    ],
    10,
    0.5,
    0.5,
    false
  );
}
function createBoom() {
  return customPolygon(
    [
      { x: 0.457, y: 0.296, rounding: cr(7e-3, 0) },
      { x: 0.5, y: -0.051, rounding: cr(7e-3, 0) }
    ],
    15,
    0.5,
    0.5,
    false
  );
}
function createSoftBoom() {
  return customPolygon(
    [
      { x: 0.733, y: 0.454, rounding: UNROUNDED_CORNER },
      { x: 0.839, y: 0.437, rounding: cr(0.532, 0) },
      { x: 0.949, y: 0.449, rounding: cr(0.439, 1) },
      { x: 0.998, y: 0.478, rounding: cr(0.174, 0) }
    ],
    16,
    0.5,
    0.5,
    true
  );
}
function createFlower() {
  return customPolygon(
    [
      { x: 0.37, y: 0.187, rounding: UNROUNDED_CORNER },
      { x: 0.416, y: 0.049, rounding: cr(0.381, 0) },
      { x: 0.479, y: 0, rounding: cr(0.095, 0) }
    ],
    8,
    0.5,
    0.5,
    true
  );
}
function createPuffy() {
  return customPolygon(
    [
      { x: 0.5, y: 0.053, rounding: UNROUNDED_CORNER },
      { x: 0.545, y: -0.04, rounding: cr(0.405, 0) },
      { x: 0.67, y: -0.035, rounding: cr(0.426, 0) },
      { x: 0.717, y: 0.066, rounding: cr(0.574, 0) },
      { x: 0.722, y: 0.128, rounding: UNROUNDED_CORNER },
      { x: 0.777, y: 2e-3, rounding: cr(0.36, 0) },
      { x: 0.914, y: 0.149, rounding: cr(0.66, 0) },
      { x: 0.926, y: 0.289, rounding: cr(0.66, 0) },
      { x: 0.881, y: 0.346, rounding: UNROUNDED_CORNER },
      { x: 0.94, y: 0.344, rounding: cr(0.126, 0) },
      { x: 1.003, y: 0.437, rounding: cr(0.255, 0) }
    ],
    2,
    0.5,
    0.5,
    true
  ).transformed((x, y) => [x * 1, y * 0.742]);
}
function createPuffyDiamond() {
  return customPolygon(
    [
      { x: 0.87, y: 0.13, rounding: cr(0.146, 0) },
      { x: 0.818, y: 0.357, rounding: UNROUNDED_CORNER },
      { x: 1, y: 0.332, rounding: cr(0.853, 0) }
    ],
    4,
    0.5,
    0.5,
    true
  );
}
function createPixelCircle() {
  return customPolygon(
    [
      { x: 0.5, y: 0, rounding: UNROUNDED_CORNER },
      { x: 0.704, y: 0, rounding: UNROUNDED_CORNER },
      { x: 0.704, y: 0.065, rounding: UNROUNDED_CORNER },
      { x: 0.843, y: 0.065, rounding: UNROUNDED_CORNER },
      { x: 0.843, y: 0.148, rounding: UNROUNDED_CORNER },
      { x: 0.926, y: 0.148, rounding: UNROUNDED_CORNER },
      { x: 0.926, y: 0.296, rounding: UNROUNDED_CORNER },
      { x: 1, y: 0.296, rounding: UNROUNDED_CORNER }
    ],
    2,
    0.5,
    0.5,
    true
  );
}
function createPixelTriangle() {
  return customPolygon(
    [
      { x: 0.11, y: 0.5, rounding: UNROUNDED_CORNER },
      { x: 0.113, y: 0, rounding: UNROUNDED_CORNER },
      { x: 0.287, y: 0, rounding: UNROUNDED_CORNER },
      { x: 0.287, y: 0.087, rounding: UNROUNDED_CORNER },
      { x: 0.421, y: 0.087, rounding: UNROUNDED_CORNER },
      { x: 0.421, y: 0.17, rounding: UNROUNDED_CORNER },
      { x: 0.56, y: 0.17, rounding: UNROUNDED_CORNER },
      { x: 0.56, y: 0.265, rounding: UNROUNDED_CORNER },
      { x: 0.674, y: 0.265, rounding: UNROUNDED_CORNER },
      { x: 0.675, y: 0.344, rounding: UNROUNDED_CORNER },
      { x: 0.789, y: 0.344, rounding: UNROUNDED_CORNER },
      { x: 0.789, y: 0.439, rounding: UNROUNDED_CORNER },
      { x: 0.888, y: 0.439, rounding: UNROUNDED_CORNER }
    ],
    1,
    0.5,
    0.5,
    true
  );
}
function createBun() {
  return customPolygon(
    [
      { x: 0.796, y: 0.5, rounding: UNROUNDED_CORNER },
      { x: 0.853, y: 0.518, rounding: CORNER_ROUND_100 },
      { x: 0.992, y: 0.631, rounding: CORNER_ROUND_100 },
      { x: 0.968, y: 1, rounding: CORNER_ROUND_100 }
    ],
    2,
    0.5,
    0.5,
    true
  );
}
function createHeart() {
  return customPolygon(
    [
      { x: 0.5, y: 0.268, rounding: cr(0.016, 0) },
      { x: 0.792, y: -0.066, rounding: cr(0.958, 0) },
      { x: 1.064, y: 0.276, rounding: CORNER_ROUND_100 },
      { x: 0.501, y: 0.946, rounding: cr(0.129, 0) }
    ],
    1,
    0.5,
    0.5,
    true
  );
}
var MATERIAL_SHAPES_35 = [
  { id: "circle", constantName: "CIRCLE", label: "Circle \xB7 \u6B63\u5706", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createCircle()) },
  { id: "square", constantName: "SQUARE", label: "Square \xB7 \u5706\u89D2\u65B9", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createSquare()) },
  { id: "slanted_square", constantName: "SLANTED_SQUARE", label: "Slanted \xB7 \u659C\u5207\u65B9", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createSlantedSquare()) },
  { id: "arch", constantName: "ARCH", label: "Arch \xB7 \u62F1\u95E8", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createArch()) },
  { id: "fan", constantName: "FAN", label: "Fan \xB7 \u6247\u5F62", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createFan()) },
  { id: "arrow", constantName: "ARROW", label: "Arrow \xB7 \u7BAD\u5934", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createArrow()) },
  { id: "semi_circle", constantName: "SEMI_CIRCLE", label: "SemiCircle \xB7 \u534A\u5706", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createSemiCircle()) },
  { id: "oval", constantName: "OVAL", label: "Oval \xB7 \u692D\u5706", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createOval()) },
  { id: "pill", constantName: "PILL", label: "Pill \xB7 \u80F6\u56CA", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createPill()) },
  { id: "triangle", constantName: "TRIANGLE", label: "Triangle \xB7 \u4E09\u89D2", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createTriangle()) },
  { id: "diamond", constantName: "DIAMOND", label: "Diamond \xB7 \u83F1\u5F62", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createDiamond()) },
  { id: "clam_shell", constantName: "CLAM_SHELL", label: "ClamShell \xB7 \u8D1D\u58F3", category: "\u5FBD\u7AE0\u997C\u5E72", polygon: normalizeToRect(createClamShell()) },
  { id: "pentagon", constantName: "PENTAGON", label: "Pentagon \xB7 \u4E94\u8FB9\u5F62", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createPentagon()) },
  { id: "gem", constantName: "GEM", label: "Gem \xB7 \u5B9D\u77F3", category: "\u57FA\u7840\u51E0\u4F55", polygon: normalizeToRect(createGem()) },
  { id: "sunny", constantName: "SUNNY", label: "Sunny \xB7 \u6674\u65E5", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createSunny()) },
  { id: "very_sunny", constantName: "VERY_SUNNY", label: "VerySunny \xB7 \u70C8\u9633", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createVerySunny()) },
  { id: "cookie_4", constantName: "COOKIE_4", label: "Cookie 4 \xB7 \u56DB\u74E3", category: "\u5FBD\u7AE0\u997C\u5E72", polygon: normalizeToRect(createCookie4()) },
  { id: "cookie_6", constantName: "COOKIE_6", label: "Cookie 6 \xB7 \u516D\u74E3", category: "\u5FBD\u7AE0\u997C\u5E72", polygon: normalizeToRect(createCookie6()) },
  { id: "cookie_7", constantName: "COOKIE_7", label: "Cookie 7 \xB7 \u4E03\u74E3", category: "\u5FBD\u7AE0\u997C\u5E72", polygon: normalizeToRect(createCookie7()) },
  { id: "cookie_9", constantName: "COOKIE_9", label: "Cookie 9 \xB7 \u4E5D\u74E3", category: "\u5FBD\u7AE0\u997C\u5E72", polygon: normalizeToRect(createCookie9()) },
  { id: "cookie_12", constantName: "COOKIE_12", label: "Cookie 12 \xB7 \u5341\u4E8C\u74E3", category: "\u5FBD\u7AE0\u997C\u5E72", polygon: normalizeToRect(createCookie12()) },
  { id: "ghostish", constantName: "GHOSTISH", label: "Ghostish \xB7 \u5E7D\u7075", category: "\u50CF\u7D20\u8DA3\u5473", polygon: normalizeToRect(createGhostish()) },
  { id: "clover_4", constantName: "CLOVER_4", label: "Clover 4 \xB7 \u56DB\u53F6\u8349", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createClover4()) },
  { id: "clover_8", constantName: "CLOVER_8", label: "Clover 8 \xB7 \u516B\u53F6\u8349", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createClover8()) },
  { id: "burst", constantName: "BURST", label: "Burst \xB7 \u653E\u5C04\u661F", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createBurst()) },
  { id: "soft_burst", constantName: "SOFT_BURST", label: "SoftBurst \xB7 \u67D4\u661F\u8292", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createSoftBurst()) },
  { id: "boom", constantName: "BOOM", label: "Boom \xB7 \u5C16\u8292", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createBoom()) },
  { id: "soft_boom", constantName: "SOFT_BOOM", label: "SoftBoom \xB7 \u67D4\u8292", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createSoftBoom()) },
  { id: "flower", constantName: "FLOWER", label: "Flower \xB7 \u82B1\u6735", category: "\u661F\u8292\u82B1\u74E3", polygon: normalizeToRect(createFlower()) },
  { id: "puffy", constantName: "PUFFY", label: "Puffy \xB7 \u4E91\u6735", category: "\u50CF\u7D20\u8DA3\u5473", polygon: normalizeToRect(createPuffy()) },
  { id: "puffy_diamond", constantName: "PUFFY_DIAMOND", label: "PuffyDiamond \xB7 \u4E91\u83F1", category: "\u50CF\u7D20\u8DA3\u5473", polygon: normalizeToRect(createPuffyDiamond()) },
  { id: "pixel_circle", constantName: "PIXEL_CIRCLE", label: "PixelCircle \xB7 \u50CF\u7D20\u5706", category: "\u50CF\u7D20\u8DA3\u5473", polygon: normalizeToRect(createPixelCircle()) },
  { id: "pixel_triangle", constantName: "PIXEL_TRIANGLE", label: "PixelTriangle \xB7 \u50CF\u7D20\u89D2", category: "\u50CF\u7D20\u8DA3\u5473", polygon: normalizeToRect(createPixelTriangle()) },
  { id: "bun", constantName: "BUN", label: "Bun \xB7 \u56E2\u5B50", category: "\u50CF\u7D20\u8DA3\u5473", polygon: normalizeToRect(createBun()) },
  { id: "heart", constantName: "HEART", label: "Heart \xB7 \u7231\u5FC3", category: "\u50CF\u7D20\u8DA3\u5473", polygon: normalizeToRect(createHeart()) }
];
var SHAPE_BY_CONST = new Map(MATERIAL_SHAPES_35.map((s) => [s.constantName, s]));
var LOADING_INDICATOR_SHAPES = [
  { id: "softBurst", label: "SoftBurst", polygon: normalizeToRect(createSoftBurst()) },
  { id: "cookie9", label: "Cookie9", polygon: normalizeToRect(createCookie9()) },
  { id: "pentagon", label: "Pentagon", polygon: normalizeToRect(createPentagon()) },
  { id: "pill", label: "Pill", polygon: normalizeToRect(createPill()) },
  { id: "sunny", label: "Sunny", polygon: normalizeToRect(createSunny()) },
  { id: "cookie4", label: "Cookie4", polygon: normalizeToRect(createCookie4()) },
  { id: "oval", label: "Oval", polygon: normalizeToRect(createOval()) }
];
var LOADING_INDICATOR_MORPHS = LOADING_INDICATOR_SHAPES.map(
  (entry, idx) => new Morph(
    entry.polygon,
    LOADING_INDICATOR_SHAPES[(idx + 1) % LOADING_INDICATOR_SHAPES.length].polygon
  )
);
function getLoadingIndicatorMorphCubics(morphFraction) {
  const count = LOADING_INDICATOR_MORPHS.length;
  const baseIdx = Math.floor(morphFraction);
  const seqIdx = (baseIdx % count + count) % count;
  const nextIdx = (seqIdx + 1) % count;
  const localProgress = morphFraction - baseIdx;
  const cubics = LOADING_INDICATOR_MORPHS[seqIdx].asCubics(localProgress);
  return {
    cubics,
    fromIndex: seqIdx,
    toIndex: nextIdx,
    localProgress,
    fromLabel: LOADING_INDICATOR_SHAPES[seqIdx].label,
    toLabel: LOADING_INDICATOR_SHAPES[nextIdx].label
  };
}
function cubicsToSvgPath(cubics, scale = 1, cx = 0, cy = 0) {
  if (cubics.length === 0) return "";
  const fmt = (v) => v.toFixed(3);
  const parts = [
    `M ${fmt(cx + cubics[0].anchor0X * scale)} ${fmt(cy + cubics[0].anchor0Y * scale)}`
  ];
  for (const c of cubics) {
    parts.push(
      `C ${fmt(cx + c.control0X * scale)} ${fmt(cy + c.control0Y * scale)}, ${fmt(cx + c.control1X * scale)} ${fmt(cy + c.control1Y * scale)}, ${fmt(cx + c.anchor1X * scale)} ${fmt(cy + c.anchor1Y * scale)}`
    );
  }
  parts.push("Z");
  return parts.join(" ");
}
export {
  Cubic,
  LOADING_INDICATOR_MORPHS,
  LOADING_INDICATOR_SHAPES,
  MATERIAL_SHAPES_35,
  Morph,
  RoundedPolygon,
  UNROUNDED_CORNER,
  cubicsToSvgPath,
  getLoadingIndicatorMorphCubics
};
