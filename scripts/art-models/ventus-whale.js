// Adapted from meto-ventus/dsh-ventus-whale, MIT; see VENTUS-LICENSE.txt.
/**
 * The Ventus whale 3D model: a self-contained three.js scene built from the
 * DeepSeek whale contour (swept body + dorsal/pectoral/tail fins + eyes).
 * Ported from the interactive whale demo and adapted for the pet use case:
 * transparent background, gentle idle animation, no OrbitControls (the pet
 * host handles rotation/drag). The on-screen size is driven by the host
 * window size (the pet window scales with the size setting); the camera
 * fits the model into the canvas once at build time.
 *
 * The module owns its renderer lifecycle: createWhaleScene() returns a
 * handle with start/pause/rotate/dispose so the plugin fiber can clean
 * everything up.
 */

import { BufferGeometry, CanvasTexture, DataTexture, DoubleSide, Float32BufferAttribute, Group, HalfFloatType, LinearFilter, Mesh, MeshBasicMaterial, RGFormat, ShapeUtils, Vector2, Vector3 } from 'three';

/** Path constants from the original demo (whale body + fins + brow). */
const BODY_PATH = 'M 144.00 80.00 C 144.67 84.83, 143.00 95.34, 141.00 102.00 C 139.00 108.66, 136.50 113.84, 132.00 120.00 C 127.50 126.16, 119.66 134.34, 114.00 139.00 C 108.34 143.66, 103.49 146.17, 98.00 148.00 C 92.51 149.83, 87.83 150.83, 81.00 150.00 C 74.17 149.17, 63.83 146.66, 57.00 143.00 C 50.17 139.34, 44.50 134.16, 40.00 128.00 C 35.50 121.84, 31.83 113.16, 30.00 106.00 C 28.17 98.84, 28.17 90.99, 29.00 85.00 C 29.83 79.01, 32.17 74.50, 35.00 70.00 C 37.83 65.50, 41.67 61.00, 46.00 58.00 C 50.33 55.00, 56.01 53.00, 61.00 52.00 C 66.00 51.00, 70.51 51.00, 76.00 52.00 C 81.49 53.00, 85.34 52.34, 94.00 58.00 C 102.66 63.66, 120.84 83.50, 128.00 86.00 C 135.16 88.50, 134.34 74.00, 137.00 73.00 C 139.66 72.00, 143.33 75.17, 144.00 80.00 Z';
const BROW_PATH = 'M 146.00 127.00 C 144.34 128.00, 138.50 129.50, 136.00 129.00 C 133.50 128.50, 131.83 126.33, 131.00 124.00 C 130.17 121.67, 131.67 117.16, 131.00 115.00 C 130.33 112.84, 128.33 111.67, 127.00 111.00 C 125.67 110.33, 124.00 111.33, 123.00 111.00 C 122.00 110.67, 121.17 109.83, 121.00 109.00 C 120.83 108.17, 120.50 106.67, 122.00 106.00 C 123.50 105.33, 127.84 104.67, 130.00 105.00 C 132.16 105.33, 133.00 106.17, 135.00 108.00 C 137.00 109.83, 140.17 113.50, 142.00 116.00 C 143.83 118.50, 145.33 121.17, 146.00 123.00 C 146.67 124.83, 147.66 126.00, 146.00 127.00 Z';
const TAIL_PATH = 'M 17.902 4.103 L 22.379 9.998 C 22.435 9.614, 22.507 9.073, 22.499 8.762 C 22.494 8.572, 22.538 8.499, 22.755 8.477 C 23.354 8.408, 23.935 8.244, 24.469 7.950 C 26.019 7.104, 26.644 5.713, 26.791 4.047 C 26.813 3.792, 26.787 3.529, 26.517 3.395 C 26.235 3.257, 26.114 3.520, 25.949 3.653 C 25.892 3.697, 25.845 3.753, 25.797 3.805 C 25.385 4.245, 24.903 4.534, 24.274 4.500 C 23.354 4.448, 22.568 4.737, 21.873 5.441 C 21.726 4.573, 21.235 4.055, 20.489 3.723 C 20.099 3.551, 19.703 3.377, 19.430 3.002 C 19.239 2.735, 19.186 2.437, 19.091 2.143 C 19.030 1.966, 18.970 1.785, 18.766 1.754 C 18.544 1.720, 18.457 1.905, 18.370 2.061 C 18.023 2.695, 17.889 3.395, 17.902 4.103 Z';
const DORSAL_PATH = 'M 10.436 2.993 L 13.852 4.746 C 12.758 3.684, 13.995 2.812, 14.282 2.708 C 14.581 2.600, 14.386 2.229, 13.418 2.233 C 12.450 2.237, 11.565 2.562, 10.436 2.993 Z';
const PEC_PATH = 'M 16.747 19.267 L 20.614 19.565 C 20.093 19.673, 19.421 19.772, 18.722 19.707 C 17.815 19.630, 17.268 19.526, 16.747 19.267 Z';

/** Model tuning (kept close to the demo defaults). */
const MODEL = {
  // t3: 桌面 3D 桌宠无需高密度网格；60×48→36×24 把体表三角形数降到约 1/3，
  // 渲染与射线命中都更快，肉眼无差（PET_SIZE=176px 下 ~1728 个三角形足够平滑）。
  SWEPT_SLICES: 36,
  SWEPT_RINGS: 24,
  TAIL_FORK_SCALE: 0.177,
  TAIL_THICKNESS: 0.06,
  TAIL_OPEN_ANGLE_DEG: 76.95,
  TAIL_NOTCH_DX: 0.3,
  TAIL_NOTCH_DY: 0.5,
  TAIL_TILT_DEG: 50,
  DORSAL_START_FRAC: 0.331,
  DORSAL_END_FRAC: 0.559,
  DORSAL_SAMPLES: 20,
  DORSAL_THICKNESS: 0.06,
  DORSAL_HEIGHT_SCALE: 0.3186,
  PEC_START_FRAC: 0.38,
  PEC_END_FRAC: 0.48,
  PEC_SPAN: 0.924,
  PEC_SWEEP: 0.33,
  PEC_THICKNESS: 0.05,
  PEC_ANGLE_DEG: 30,
  PEC_RADIAN: 130,
  PEC_OUTWARD_OFFSET: -0.025,
  BODY_TARGET_HEIGHT: 3.5,
  BROW_SCALE: 0.65,
  BROW_OFFSET_X: -35.4,
  BROW_OFFSET_Y: 6,
  BROW_LIFT: 0.9,
  EYE_OFFSET_Y: 10.5,
  EYE_RADIUS: 3.73,
  EYE_CIRCLE_SEGMENTS: 20,
  COLOR_BODY_BLUE: 0x4D6BFE,
  COLOR_WHITE: 0xffffff,
  SWIM_SPEED: 0.9,
  BODY_SWAY_AMPLITUDE: 0.04,
  TAIL_SWAY_AMPLITUDE: 0.08,
  TAIL_PITCH_AMPLITUDE: 0.15,
  PEC_FLAP_AMPLITUDE: 0.25,
  PEC_FLAP_PHASE: 0.6,
  PITCH_AMPLITUDE: 0.015,
  ROLL_AMPLITUDE: 0.01,
  BLINK_INTERVAL: 3.4,
  BLINK_DURATION: 0.2,
  FLOAT_AMPLITUDE: 0.06,
  FLOAT_SPEED: 1.2,
  /** Swim speed multiplier while the cursor hovers the whale. */
  HOVER_SWIM_BOOST: 1.25,
  /** Max yaw the whale adds toward the cursor (radians, full deflection). */
  MOUSE_BIAS_MAX: 0.05,
  /** Max pitch the whale adds toward the cursor (radians, full deflection). */
  MOUSE_PITCH_BIAS: 0.04,
  /** Exponential decay rate of the post-drag rotation momentum.
   *  3.5 → 10：释放后的滑行时间/总角度缩小约 3 倍，避免惯性旋转过大。 */
  DRAG_DECAY: 10
};

/** t13: 画幅基准缩小 20%（PET_SIZE 220→176）后，模型等比放大 220/176 补偿，
 * 保持鲸鱼在屏幕上的像素尺寸不变（窗口变小、鲸鱼大小不变）。 */
const FRAME_COMPENSATION = 220 / 176;

/** Heart burst tuning (sprite hearts at the head crown). */
const LOVE_CONFIG = {
  COUNT_MIN: 3,
  COUNT_MAX: 5,
  /** Base rise speed along the model's local up axis (units/s). */
  SPEED: 1.4,
  /** Heart lifetime in seconds. */
  LIFETIME: 1.2,
  SIZE_MIN: 0.2,
  SIZE_VAR: 0.12,
  /** Horizontal drift speed (units/s). */
  DRIFT: 0.5,
  /** Spawn scatter around the head crown (model units). */
  SCATTER_X: 0.7,
  SCATTER_Y: 0.25,
  SCATTER_Z: 0.7,
  /** Spawn lift above the crown surface so hearts start visibly in the air. */
  LIFT: 0.3
};

/** Bubble burst tuning (sprite bubbles at the head crown: smaller, slower,
 * longer-lived than hearts). */
const BUBBLE_CONFIG = {
  COUNT_MIN: 4,
  COUNT_MAX: 7,
  /** Base rise speed along the model's local up axis (units/s). */
  SPEED: 1.0,
  /** Bubble lifetime in seconds. */
  LIFETIME: 1.6,
  SIZE_MIN: 0.12,
  SIZE_VAR: 0.1,
  /** Horizontal drift speed (units/s). */
  DRIFT: 0.35,
  /** Spawn scatter around the head crown (model units). */
  SCATTER_X: 0.9,
  SCATTER_Y: 0.3,
  SCATTER_Z: 0.9,
  /** Spawn lift above the crown surface so bubbles start visibly in the air. */
  LIFT: 0.25
};
let loveTexture = null;

/** Lazy shared flat heart sprite texture (canvas-drawn, one per session). */
function getLoveTexture() {
  if (loveTexture !== null) return loveTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = '#ff4d6d';
    const size = 30;
    const cx = 32;
    const cy = 30;
    ctx.beginPath();
    ctx.moveTo(cx, cy + size * 0.8);
    ctx.bezierCurveTo(cx + size, cy + size * 0.4, cx + size * 0.8, cy - size * 0.5, cx, cy - size * 0.2);
    ctx.bezierCurveTo(cx - size * 0.8, cy - size * 0.5, cx - size, cy + size * 0.4, cx, cy + size * 0.8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(cx - 8, cy - 5, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  loveTexture = texture;
  return texture;
}
let bubbleTexture = null;

/** Lazy shared translucent bubble sprite texture (canvas-drawn, one per session).
 * The canvas background is left unpainted (alpha 0) so the bubble is a soft
 * disc with a bright rim + highlight, same mechanism as the heart texture. */
function getBubbleTexture() {
  if (bubbleTexture !== null) return bubbleTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) {
    ctx.clearRect(0, 0, 64, 64);
    // Radial gradient: bright core fading to a translucent blue rim.
    const gradient = ctx.createRadialGradient(32, 30, 2, 32, 32, 26);
    gradient.addColorStop(0, 'rgba(255,255,255,0.85)');
    gradient.addColorStop(0.5, 'rgba(160,220,255,0.35)');
    gradient.addColorStop(1, 'rgba(120,200,255,0.12)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();
    // White rim so the bubble reads against any background.
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.stroke();
    // Top-left highlight (same idea as the heart highlight).
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(23, 20, 5, 3.5, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  bubbleTexture = texture;
  return texture;
}

/** Parse an SVG path into sample points. */
function sampleSvgPath(d, stepsPerSegment = 40) {
  const toks = d.match(/[MLCZ]|[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  if (toks === null) return [];
  let i = 0;
  let x = 0;
  let y = 0;
  const pts = [];
  const num = () => parseFloat(toks[i++]);
  const bez = (t, p0, p1, p2, p3) => {
    const mt = 1 - t;
    return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
  };
  while (i < toks.length) {
    const c = toks[i++].toUpperCase();
    if (c === 'M' || c === 'L') {
      x = num();
      y = num();
      pts.push({
        x,
        y
      });
    } else if (c === 'C') {
      const c1x = num(),
        c1y = num(),
        c2x = num(),
        c2y = num(),
        ex = num(),
        ey = num();
      for (let s = 1; s <= stepsPerSegment; s++) {
        const t = s / stepsPerSegment;
        pts.push({
          x: bez(t, x, c1x, c2x, ex),
          y: bez(t, y, c1y, c2y, ey)
        });
      }
      x = ex;
      y = ey;
    }
  }
  return pts;
}

/** Catmull-Rom resample for a dense, evenly spaced contour. */
function catmullRomResample(points, targetCount) {
  const n = points.length;
  if (n < 2) return points;
  const src = [...points, points[0], points[1], points[2]];
  const arcLen = [0];
  for (let i = 1; i < src.length; i++) {
    const dx = src[i].x - src[i - 1].x;
    const dy = src[i].y - src[i - 1].y;
    arcLen.push(arcLen[i - 1] + Math.sqrt(dx * dx + dy * dy));
  }
  const totalLen = arcLen[arcLen.length - 1];
  const result = [];
  for (let k = 0; k < targetCount; k++) {
    const t = k / targetCount * totalLen;
    let seg = 0;
    while (seg < arcLen.length - 2 && arcLen[seg + 1] < t) seg++;
    const localT = arcLen[seg + 1] - arcLen[seg] > 0 ? (t - arcLen[seg]) / (arcLen[seg + 1] - arcLen[seg]) : 0;
    const p0 = src[Math.max(0, seg - 1)],
      p1 = src[seg],
      p2 = src[seg + 1],
      p3 = src[Math.min(src.length - 1, seg + 2)];
    const tt = localT,
      tt2 = tt * tt,
      tt3 = tt2 * tt;
    result.push({
      x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * tt + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * tt2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * tt3),
      y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * tt + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * tt2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * tt3)
    });
  }
  return result;
}

/** Build the swept body geometry from a closed contour. */
function buildSwept(poly) {
  let minX = 1e9;
  let maxX = -1e9;
  let polyMinY = Infinity;
  let polyMaxY = -Infinity;
  for (const p of poly) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    polyMinY = Math.min(polyMinY, p.y);
    polyMaxY = Math.max(polyMaxY, p.y);
  }
  const totalX = maxX - minX;
  const step = totalX / MODEL.SWEPT_SLICES;
  const polyHeight = polyMaxY - polyMinY;
  const tailLiftAmount = 0.1 * polyHeight;
  const xs = [];
  const midRaw = [];
  const radRaw = [];
  let lastM = 0;
  for (let s = 0; s <= MODEL.SWEPT_SLICES; s++) {
    const x = minX + s * step;
    let top = -Infinity;
    let bot = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      if (Math.abs(a.x - b.x) < 1e-9) continue;
      if ((a.x - x) * (b.x - x) > 0) continue;
      const y = a.y + (x - a.x) / (b.x - a.x) * (b.y - a.y);
      if (y > top) top = y;
      if (y < bot) bot = y;
    }
    let m;
    let r;
    if (Number.isFinite(top) && Number.isFinite(bot)) {
      m = (top + bot) / 2;
      r = (top - bot) / 2;
      if (r < 0) r = 0;
      lastM = m;
    } else {
      m = lastM;
      r = 0;
    }
    xs.push(x);
    midRaw.push(m);
    radRaw.push(Math.max(0, r));
  }
  const smooth = (arr, sigma, iterations) => {
    const len = arr.length;
    const half = Math.ceil(sigma * 3);
    const kernel = [];
    let sumK = 0;
    for (let j = -half; j <= half; j++) {
      const val = Math.exp(-0.5 * (j / sigma) * (j / sigma));
      kernel.push(val);
      sumK += val;
    }
    for (let i = 0; i < kernel.length; i++) kernel[i] /= sumK;
    let work = [...arr];
    for (let iter = 0; iter < iterations; iter++) {
      const temp = [...work];
      for (let i = 0; i < len; i++) {
        let sum = 0;
        for (let j = -half; j <= half; j++) {
          const idx = Math.min(len - 1, Math.max(0, i + j));
          sum += temp[idx] * kernel[j + half];
        }
        work[i] = sum;
      }
    }
    return work;
  };
  const removeDents = (arr, window = 10) => {
    const res = [...arr];
    for (let i = 1; i < res.length - 1; i++) {
      const left = Math.max(0, i - window);
      const right = Math.min(res.length - 1, i + window);
      let minNeighbor = Infinity;
      for (let j = left; j <= right; j++) {
        if (j === i) continue;
        if (res[j] < minNeighbor) minNeighbor = res[j];
      }
      if (res[i] < minNeighbor) res[i] = minNeighbor;
    }
    return res;
  };
  const smoothstep = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };
  let radSmooth = smooth(radRaw, 3, 2);
  const midSmooth = smooth(midRaw, 2, 1);
  radSmooth = removeDents(radSmooth, 8);
  radSmooth = smooth(radSmooth, 1.5, 1);
  let maxIdx = 0;
  let maxVal = 0;
  for (let i = 0; i < radSmooth.length; i++) {
    if (radSmooth[i] > maxVal) {
      maxVal = radSmooth[i];
      maxIdx = i;
    }
  }
  for (let i = maxIdx - 1; i >= 0; i--) {
    if (radSmooth[i] > radSmooth[i + 1]) radSmooth[i] = radSmooth[i + 1];
  }
  for (let i = maxIdx + 1; i < radSmooth.length; i++) {
    if (radSmooth[i] > radSmooth[i - 1]) radSmooth[i] = radSmooth[i - 1];
  }
  const tailRatio = 0.14;
  const headRatio = 0.11;
  const tailLen = totalX * tailRatio;
  const headLen = totalX * headRatio;
  const tailEnd = xs.findIndex(x => x >= minX + tailLen);
  if (tailEnd > 2) {
    const rBody = radSmooth[tailEnd];
    for (let i = 0; i <= tailEnd; i++) {
      const t = (xs[i] - minX) / tailLen;
      const ease = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
      radSmooth[i] = Math.min(radSmooth[i], rBody * ease);
    }
  }
  const headStart = xs.findIndex(x => x >= maxX - headLen);
  if (headStart < MODEL.SWEPT_SLICES - 2) {
    const rBody = radSmooth[headStart];
    for (let i = headStart; i <= MODEL.SWEPT_SLICES; i++) {
      const t = (maxX - xs[i]) / headLen;
      const ease = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
      radSmooth[i] = Math.min(radSmooth[i], rBody * ease);
    }
  }
  radSmooth[0] = 0;
  radSmooth[MODEL.SWEPT_SLICES] = 0;
  const tailLiftStartFrac = 0.75;
  for (let i = 0; i <= MODEL.SWEPT_SLICES; i++) {
    const t = (xs[i] - minX) / totalX;
    if (t > tailLiftStartFrac) {
      midSmooth[i] += tailLiftAmount * smoothstep(tailLiftStartFrac, 1, t);
    }
  }
  const pos = [];
  for (let s = 0; s <= MODEL.SWEPT_SLICES; s++) {
    for (let k = 0; k < MODEL.SWEPT_RINGS; k++) {
      const th = k / MODEL.SWEPT_RINGS * Math.PI * 2;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      pos.push(xs[s], midSmooth[s] + radSmooth[s] * c, radSmooth[s] * sn);
    }
  }
  const idx = [];
  for (let s = 0; s < MODEL.SWEPT_SLICES; s++) {
    for (let k = 0; k < MODEL.SWEPT_RINGS; k++) {
      const k2 = (k + 1) % MODEL.SWEPT_RINGS;
      const a = s * MODEL.SWEPT_RINGS + k;
      const b = s * MODEL.SWEPT_RINGS + k2;
      const c2 = (s + 1) * MODEL.SWEPT_RINGS + k;
      const d = (s + 1) * MODEL.SWEPT_RINGS + k2;
      idx.push(a, d, c2, a, b, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setIndex(idx);
  return {
    geometry,
    swept: {
      xs,
      mid: midSmooth,
      rad: radSmooth
    }
  };
}

/** Encode a float32 as a float16 bit pattern (three 0.147 has no DataUtils). */
function toHalfFloat(value) {
  const floatView = new DataView(new ArrayBuffer(4));
  floatView.setFloat32(0, value);
  const bits = floatView.getUint32(0);
  // IEEE 754 half-float conversion (round-to-nearest).
  const sign = bits >>> 16 & 0x8000;
  let exponent = (bits >>> 23 & 0xff) - 127 + 15;
  let mantissa = bits & 0x7fffff;
  if (exponent <= 0) {
    // Subnormal or zero.
    if (exponent < -10) return sign;
    mantissa = (mantissa | 0x800000) >> 1 - exponent;
    return sign | mantissa + 0x1000 >> 13;
  }
  if (exponent >= 31) {
    return sign | 0x7c00; // infinity / NaN
  }

  return sign | exponent << 10 | mantissa + 0x1000 >> 13;
}

/** Extrude a 2D polygon into a thin 3D slab. */
function extrudePolygon3D(points2D, thickness, origin, axisX, axisY) {
  const n = points2D.length;
  const h = thickness / 2;
  const axisZ = new Vector3().crossVectors(axisX, axisY).normalize();
  const tri = ShapeUtils.triangulateShape(points2D.map(p => new Vector2(p.x, p.y)), []);
  const pos = [];
  for (const p of points2D) {
    const v = new Vector3().copy(origin).addScaledVector(axisX, p.x).addScaledVector(axisY, p.y).addScaledVector(axisZ, h);
    pos.push(v.x, v.y, v.z);
  }
  for (const p of points2D) {
    const v = new Vector3().copy(origin).addScaledVector(axisX, p.x).addScaledVector(axisY, p.y).addScaledVector(axisZ, -h);
    pos.push(v.x, v.y, v.z);
  }
  const idx = [];
  for (const t of tri) idx.push(t[0], t[1], t[2]);
  for (const t of tri) idx.push(n + t[0], n + t[2], n + t[1]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(i, j, n + j, i, n + j, n + i);
  }
  const geom = new BufferGeometry();
  geom.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geom.setIndex(idx);
  geom.computeVertexNormals();
  return geom;
}

/** The assembled whale model plus animation references. */

/** Build the full whale model rig. */
function buildWhaleRig() {
  const disposables = [];

  // Body contour: sample the SVG, center it, normalize orientation.
  const raw = sampleSvgPath(BODY_PATH, 24);
  const dense = catmullRomResample(raw, 400);
  let cx = 0;
  let cy = 0;
  for (const p of dense) {
    cx += p.x;
    cy += p.y;
  }
  cx /= dense.length;
  cy /= dense.length;
  const pts = dense.map(p => ({
    x: (p.x - cx) * 1.1,
    y: -(p.y - cy)
  }));
  if (ShapeUtils.isClockWise(pts.map(p => new Vector2(p.x, p.y)))) pts.reverse();
  const {
    geometry: bodyGeo,
    swept
  } = buildSwept(pts);
  bodyGeo.computeVertexNormals();
  bodyGeo.computeBoundingBox();
  const size = bodyGeo.boundingBox?.getSize(new Vector3()) ?? new Vector3(1, 1, 1);
  const scale = MODEL.BODY_TARGET_HEIGHT / size.y;
  bodyGeo.scale(scale, scale, scale);
  const sweptScaled = {
    xs: swept.xs.map(v => v * scale),
    mid: swept.mid.map(v => v * scale),
    rad: swept.rad.map(v => v * scale)
  };
  disposables.push(bodyGeo);

  // Shader material with the logo eye-mark pattern.
  const mrData = new Uint16Array(sweptScaled.mid.length * 2);
  for (let i = 0; i < sweptScaled.mid.length; i++) {
    mrData[i * 2] = toHalfFloat(sweptScaled.mid[i]);
    mrData[i * 2 + 1] = toHalfFloat(sweptScaled.rad[i]);
  }
  const mrTex = new DataTexture(mrData, sweptScaled.mid.length, 1, RGFormat, HalfFloatType);
  mrTex.minFilter = mrTex.magFilter = LinearFilter;
  mrTex.needsUpdate = true;
  const bb = bodyGeo.boundingBox;
  const material = new MeshBasicMaterial({
    side: DoubleSide
  });
  material.onBeforeCompile = sh => {
    sh.uniforms.uMR = {
      value: mrTex
    };
    sh.uniforms.uMin = {
      value: bb?.min.x ?? 0
    };
    sh.uniforms.uMax = {
      value: bb?.max.x ?? 1
    };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPos;\nuniform sampler2D uMR;\nuniform float uMin, uMax;').replace('#include <color_fragment>', `#include <color_fragment>
      {
        // 腹部白色图案（参考原版实现）：沿 x 方向一个大椭圆白色区域，
        // 头部（u 小）更宽，尾部有一个小凸起。ang=0 是背部，π 是腹部。
        float u = clamp((vPos.x - uMin) / (uMax - uMin), 0.0, 1.0);
        float midY = texture2D(uMR, vec2(u, 0.5)).r;
        float ang = 3.14159265 - abs(atan(vPos.z, vPos.y - midY));

        float baseScale = 0.77 * 1.1;
        float uCenter = 0.28;
        float uHalf = 0.245 * baseScale;
        float angMax = 0.84 * baseScale;

        // 头部区域白色更宽
        float headFactor = 1.0 - smoothstep(0.18, 0.52, u);
        float angMaxAdjusted = angMax * (1.0 + 0.7 * headFactor);

        float uu = (0.16 + 0.49 * u - uCenter) / uHalf;
        float nn = ang / angMaxAdjusted;
        float rr = uu * uu + nn * nn;

        // 尾部区域小凸起
        float tailZone = smoothstep(0.40, 0.58, u) * (1.0 - smoothstep(0.80, 0.86, u));
        float peak = 0.78;
        float bumpWidth = 0.11;
        float bumpStrength = 1.0;
        float d = nn - peak;
        float bump = tailZone * bumpStrength * exp(-d * d / (bumpWidth * bumpWidth));
        float threshold = 1.0 + bump;

        float aa = fwidth(rr) * 1.2 + 2e-4;
        float a = 1.0 - smoothstep(threshold - aa, threshold + aa, rr);
        diffuseColor.rgb = mix(vec3(0.302, 0.420, 0.996), vec3(1.0), a);
      }`);
  };
  const model = new Group();
  const bodyMesh = new Mesh(bodyGeo, material);
  model.add(bodyMesh);

  // Brow + eye mapping helper (uses the scaled swept data).
  const mapToSurface = (px, py) => {
    const xsArr = sweptScaled.xs;
    const midArr = sweptScaled.mid;
    const radArr = sweptScaled.rad;
    const n = xsArr.length;
    let s;
    if (px <= xsArr[0]) s = 0;else if (px >= xsArr[n - 1]) s = n - 1;else {
      let i = 0;
      while (i < n - 1 && xsArr[i + 1] < px) i++;
      s = i + (px - xsArr[i]) / Math.max(1e-9, xsArr[i + 1] - xsArr[i]);
    }
    const i0 = Math.min(Math.floor(s), n - 1);
    const i1 = Math.min(i0 + 1, n - 1);
    const t = s - i0;
    const m = midArr[i0] * (1 - t) + midArr[i1] * t;
    const r = Math.max(0, radArr[i0] * (1 - t) + radArr[i1] * t);
    const cosTh = r > 1e-6 ? Math.max(-1, Math.min(1, (py - m) / r)) : 1;
    const sinTh = Math.sqrt(Math.max(0, 1 - cosTh * cosTh));
    const dx = Math.max(1e-9, xsArr[i1] - xsArr[i0]);
    const dr = (radArr[i1] - radArr[i0]) / dx;
    const dm = (midArr[i1] - midArr[i0]) / dx;
    const nx = -(dr + dm * cosTh);
    const ny = cosTh;
    const nz = sinTh;
    const len = Math.hypot(nx, ny, nz) || 1;
    // BROW_LIFT is specified in the original (unscaled) body space; the
    // swept data here is already scaled, so the outward lift must be scaled
    // too — otherwise the eye-mark floats far off the surface (a literal
    // "eyes beside the body" look).
    const lift = MODEL.BROW_LIFT * scale;
    return {
      x: px + nx / len * lift,
      y: m + r * cosTh + ny / len * lift,
      z: r * sinTh + nz / len * lift
    };
  };

  // The swept body (sweptScaled) is built from points scaled by 1.1 on x
  // (body width stretch) and -1 on y (flip), then by `scale`. The brow/eye
  // SVG contour lives in the original space; replicate the same transform
  // chain before interpolating against sweptScaled — otherwise the eye-mark
  // x positions drift off the body (visible as a misaligned white patch).
  const scaledPoint = p => ({
    x: ((p.x - cx) * MODEL.BROW_SCALE + MODEL.BROW_OFFSET_X) * 1.1 * scale,
    y: (-(p.y - cy) * MODEL.BROW_SCALE + MODEL.BROW_OFFSET_Y) * scale
  });
  const buildSurfaceMesh = (contour, flip, offset) => {
    const pos = [];
    const tri = ShapeUtils.triangulateShape(contour.map(p => new Vector2((p.x - cx) * MODEL.BROW_SCALE + offset.x, -(p.y - cy) * MODEL.BROW_SCALE + offset.y)), []);
    for (const p of contour) {
      const sp = mapToSurface(scaledPoint(p).x, scaledPoint(p).y);
      pos.push(sp.x, sp.y, sp.z);
    }
    const idx = [];
    for (const t of tri) idx.push(t[0], t[1], t[2]);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    if (flip) {
      const arr = g.attributes.position.array;
      for (let i = 2; i < arr.length; i += 3) arr[i] = -arr[i];
    }
    disposables.push(g);
    return g;
  };
  const browSvg = sampleSvgPath(BROW_PATH, 20);
  const browMat = new MeshBasicMaterial({
    color: MODEL.COLOR_WHITE,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const browGroup = new Group();
  browGroup.add(new Mesh(buildSurfaceMesh(browSvg, false, {
    x: MODEL.BROW_OFFSET_X,
    y: MODEL.BROW_OFFSET_Y
  }), browMat));
  browGroup.add(new Mesh(buildSurfaceMesh(browSvg, true, {
    x: MODEL.BROW_OFFSET_X,
    y: MODEL.BROW_OFFSET_Y
  }), browMat));
  model.add(browGroup);

  // Eye. Two white discs, one per side of the head (flip z). Sized relative
  // to the body so they read as eyes, not invisible specks.
  const dentPoint = browSvg.reduce((prev, curr) => curr.y < prev.y ? curr : prev, browSvg[0]);
  const eyeCenterX = dentPoint.x - 2;
  const eyeCenterY = dentPoint.y + MODEL.EYE_OFFSET_Y;
  const circlePoints = [];
  for (let i = 0; i < MODEL.EYE_CIRCLE_SEGMENTS; i++) {
    const angle = i / MODEL.EYE_CIRCLE_SEGMENTS * Math.PI * 2;
    circlePoints.push({
      x: eyeCenterX + MODEL.EYE_RADIUS * Math.cos(angle),
      y: eyeCenterY + MODEL.EYE_RADIUS * Math.sin(angle)
    });
  }
  const eyeMat = new MeshBasicMaterial({
    color: MODEL.COLOR_WHITE,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    transparent: true,
    opacity: 1
  });
  const eyeGroup = new Group();
  eyeGroup.add(new Mesh(buildSurfaceMesh(circlePoints, false, {
    x: MODEL.BROW_OFFSET_X,
    y: MODEL.BROW_OFFSET_Y
  }), eyeMat));
  eyeGroup.add(new Mesh(buildSurfaceMesh(circlePoints, true, {
    x: MODEL.BROW_OFFSET_X,
    y: MODEL.BROW_OFFSET_Y
  }), eyeMat));
  model.add(eyeGroup);

  // Head crown anchor: the top of the body surface directly above the eye
  // centre, in model-local units. Hearts spawn here as model children so
  // they follow the whale through every rotation.
  const eyeScaled = scaledPoint({
    x: eyeCenterX,
    y: eyeCenterY
  });
  const xsArrH = sweptScaled.xs;
  const midArrH = sweptScaled.mid;
  const radArrH = sweptScaled.rad;
  let sH;
  if (eyeScaled.x <= xsArrH[0]) sH = 0;else if (eyeScaled.x >= xsArrH[xsArrH.length - 1]) sH = xsArrH.length - 1;else {
    let iH = 0;
    while (iH < xsArrH.length - 1 && xsArrH[iH + 1] < eyeScaled.x) iH++;
    sH = iH + (eyeScaled.x - xsArrH[iH]) / Math.max(1e-9, xsArrH[iH + 1] - xsArrH[iH]);
  }
  const iH0 = Math.min(Math.floor(sH), xsArrH.length - 1);
  const iH1 = Math.min(iH0 + 1, xsArrH.length - 1);
  const tH = sH - iH0;
  const mH = midArrH[iH0] * (1 - tH) + midArrH[iH1] * tH;
  const rH = Math.max(0, radArrH[iH0] * (1 - tH) + radArrH[iH1] * tH);
  const headAnchor = new Vector3(eyeScaled.x, mH + rH, 0);

  // Tail fin.
  const tailSvgPts = sampleSvgPath(TAIL_PATH, 24);
  const bodyTipX = sweptScaled.xs[sweptScaled.xs.length - 1];
  const bodyTipY = sweptScaled.mid[sweptScaled.mid.length - 1];
  const openAng = MODEL.TAIL_OPEN_ANGLE_DEG * Math.PI / 180;
  const oc = Math.cos(openAng);
  const os = Math.sin(openAng);
  const TAIL_NOTCH = {
    x: 21.873,
    y: 5.441
  };
  const finPts = tailSvgPts.map(p => {
    const lx = (p.x - TAIL_NOTCH.x) * MODEL.TAIL_FORK_SCALE;
    const ly = -(p.y - TAIL_NOTCH.y) * MODEL.TAIL_FORK_SCALE;
    return {
      x: lx * oc + ly * os,
      z: -lx * os + ly * oc
    };
  });
  const buildLeaf = (contour2D, thickness) => {
    const n = contour2D.length;
    const h = thickness / 2;
    const tri = ShapeUtils.triangulateShape(contour2D.map(p => new Vector2(p.x, p.z)), []);
    const pos = [];
    for (const p of contour2D) pos.push(p.x, h, p.z);
    for (const p of contour2D) pos.push(p.x, -h, p.z);
    const idx = [];
    for (const t of tri) idx.push(t[0], t[1], t[2]);
    for (const t of tri) idx.push(n + t[0], n + t[2], n + t[1]);
    for (let i = 0; i < n; i++) {
      const a = i;
      const b = (i + 1) % n;
      idx.push(a, b, n + b, a, n + b, n + a);
    }
    const geom = new BufferGeometry();
    geom.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geom.setIndex(idx);
    geom.computeVertexNormals();
    disposables.push(geom);
    return geom;
  };
  const tailMat = new MeshBasicMaterial({
    color: MODEL.COLOR_BODY_BLUE,
    side: DoubleSide
  });
  const tailGroup = new Group();
  const closedFin = [...finPts, {
    x: finPts[0].x,
    z: finPts[0].z
  }];
  const leftGeom = buildLeaf(closedFin, MODEL.TAIL_THICKNESS);
  tailGroup.add(new Mesh(leftGeom, tailMat));
  const rightMesh = new Mesh(leftGeom.clone(), tailMat);
  rightMesh.scale.z = -1;
  tailGroup.add(rightMesh);
  model.add(tailGroup);
  tailGroup.position.set(bodyTipX + MODEL.TAIL_NOTCH_DX, bodyTipY + MODEL.TAIL_NOTCH_DY, 0);
  tailGroup.rotation.z = MODEL.TAIL_TILT_DEG * Math.PI / 180;

  // Dorsal fin.
  const dorsalSvg = sampleSvgPath(DORSAL_PATH, MODEL.DORSAL_SAMPLES);
  const DORSAL_BL = 10.436;
  const DORSAL_BR = 13.852;
  const backSurfaceAt = frac => {
    const xsArr = sweptScaled.xs;
    const midArr = sweptScaled.mid;
    const radArr = sweptScaled.rad;
    const totalX = xsArr[xsArr.length - 1] - xsArr[0];
    const x = xsArr[0] + totalX * frac;
    let idx = 0;
    while (idx < xsArr.length - 1 && xsArr[idx + 1] < x) idx++;
    const t = (x - xsArr[idx]) / (xsArr[idx + 1] - xsArr[idx] || 1);
    const mid = midArr[idx] * (1 - t) + midArr[idx + 1] * t;
    const rad = radArr[idx] * (1 - t) + radArr[idx + 1] * t;
    return {
      x,
      top: mid + rad
    };
  };
  const by0 = backSurfaceAt(MODEL.DORSAL_START_FRAC).top;
  const by1 = backSurfaceAt(MODEL.DORSAL_END_FRAC).top;
  const dorsalPts = dorsalSvg.map(p => {
    const u = (p.x - DORSAL_BL) / (DORSAL_BR - DORSAL_BL);
    const baseY = 2.993 + u * (4.746 - 2.993);
    const h = Math.max(0, (baseY - p.y) * MODEL.DORSAL_HEIGHT_SCALE);
    const frac = MODEL.DORSAL_START_FRAC + u * (MODEL.DORSAL_END_FRAC - MODEL.DORSAL_START_FRAC);
    const xsArr = sweptScaled.xs;
    const px = xsArr[0] + (xsArr[xsArr.length - 1] - xsArr[0]) * frac;
    const py = by0 + u * (by1 - by0) + h;
    return {
      x: px,
      y: py
    };
  });
  const dorsalMat = new MeshBasicMaterial({
    color: MODEL.COLOR_BODY_BLUE,
    side: DoubleSide
  });
  const dorsalGeo = extrudePolygon3D(dorsalPts, MODEL.DORSAL_THICKNESS, new Vector3(0, 0, 0), new Vector3(1, 0, 0), new Vector3(0, 1, 0));
  disposables.push(dorsalGeo);
  model.add(new Mesh(dorsalGeo, dorsalMat));

  // Pectoral fins (pivots for flapping).
  const pecSvg = sampleSvgPath(PEC_PATH, 16);
  const PEC_BL = 16.747;
  const PEC_BR = 20.614;
  const PEC_DROP = 0.288;
  const pecMat = new MeshBasicMaterial({
    color: MODEL.COLOR_BODY_BLUE,
    side: DoubleSide
  });
  const pecAngle = MODEL.PEC_RADIAN * Math.PI / 180;
  const pecPivots = [];
  for (const side of [1, -1]) {
    const s0 = backSurfaceAt(MODEL.PEC_START_FRAC);
    const s1 = backSurfaceAt(MODEL.PEC_END_FRAC);
    const r0 = s0.top - MODEL.PEC_OUTWARD_OFFSET;
    const r1 = s1.top - MODEL.PEC_OUTWARD_OFFSET;
    const Rh = new Vector3(s0.x, r0 * Math.cos(pecAngle), side * (r0 * Math.sin(pecAngle) + MODEL.PEC_OUTWARD_OFFSET));
    const Rt = new Vector3(s1.x, r1 * Math.cos(pecAngle), side * (r1 * Math.sin(pecAngle) + MODEL.PEC_OUTWARD_OFFSET));
    const rootLen = Rh.distanceTo(Rt);
    const axisX = new Vector3().subVectors(Rt, Rh).normalize();
    const outRaw = new Vector3(0, -Math.sin(MODEL.PEC_ANGLE_DEG * Math.PI / 180), side * Math.cos(MODEL.PEC_ANGLE_DEG * Math.PI / 180));
    const axisY = outRaw.clone().addScaledVector(axisX, -outRaw.dot(axisX)).normalize();
    const pec2D = pecSvg.map(p => {
      const u = (p.x - PEC_BL) / (PEC_BR - PEC_BL);
      const baseY = 19.267 + u * (19.565 - 19.267);
      const w = Math.max(0, (p.y - baseY) / PEC_DROP);
      return {
        x: u * rootLen + w * MODEL.PEC_SWEEP,
        y: w * MODEL.PEC_SPAN
      };
    });
    const finGeom = extrudePolygon3D(pec2D, MODEL.PEC_THICKNESS, new Vector3(0, 0, 0), axisX, axisY);
    disposables.push(finGeom);
    const finMesh = new Mesh(finGeom, pecMat);
    const pivot = new Group();
    pivot.position.copy(Rh);
    pivot.add(finMesh);
    model.add(pivot);
    pecPivots.push(pivot);
  }
  return {
    model,
    tail: tailGroup,
    pecPivots,
    eyeGroup,
    eyeMats: [eyeMat],
    bodyGeo,
    disposables,
    headAnchor
  };
}
export { buildWhaleRig };
