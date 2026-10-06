import { T_MIN_K, T_MAX_K } from "./constants";
import { powerUnitFor, resistanceUnitFor, resistivityUnitFor } from "./units";
import { resistivityOhmCm } from "./physicsEngine";

export const RT_X_MIN_K = T_MIN_K;
export const RT_X_MAX_K = T_MAX_K;
export const RT_X_TICKS = [0, 50, 100, 150, 200, 250, 300];

// Y-range of an empty ρ chart, in the displayed unit (mΩ·cm): sized for the low-resistivity
// metallic curve (Curve 1, ρ ≲ 35 mΩ·cm). Filled charts scale to their data instead, so the same
// code covers 5 mΩ·cm metals and the ≈6500 mΩ·cm strongly insulating Curve 8.
export const RHO_EMPTY_Y_MAX = 50;

export const DENSE_POINT_COUNT = 40;
export const markerRadius = (pointCount, normal = 3.4, dense = 1.5) => (pointCount > DENSE_POINT_COUNT ? dense : normal);

export const RHO_THEME = {
  paper: "#0f172a",
  axis: "#94a3b8",
  grid: "rgba(255, 255, 255, 0.08)",
  text: "#f8fafc",
  textMuted: "#cbd5e1",
  marker: "#0f172a",
  zeroLine: "rgba(148, 163, 184, 0.45)",
  tooltipBg: "rgba(15, 23, 42, 0.96)",
  tooltipBorder: "rgba(148, 163, 184, 0.35)",
};

export const RANGE_PAD_FRAC = 0.12;
export const SERIES_JITTER_PX = 1.4;

function niceStep(rough) {
  if (!Number.isFinite(rough) || rough <= 0) return 1;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

const MAX_TICKS = 14;

/**
 * Axis range with "nice" ticks. Works from sub-unit values up to several thousand (ρ spans
 * 5 … 6500 mΩ·cm across the 8 curves). The headroom pad is relative to the data span, the step is
 * 1/2/2.5/5 × 10^n, and the tick count is capped so a huge range can never flood the axis.
 */
export function niceRange(minValue, maxValue, tickCount = 4, opts = {}) {
  const { padTop = RANGE_PAD_FRAC, padBottom = RANGE_PAD_FRAC, nonNegative = false, tickMin = -Infinity } = opts;
  let lo = Number.isFinite(minValue) ? minValue : 0;
  let hi = Number.isFinite(maxValue) ? maxValue : 1;
  if (hi < lo) [lo, hi] = [hi, lo];

  let span = hi - lo;
  if (span <= 1e-15) span = Math.abs(hi) > 1e-15 ? Math.abs(hi) * 0.2 : 1;

  let min = lo - span * padBottom;
  const max = hi + span * padTop;
  if (nonNegative) min = Math.max(0, min);

  const wanted = Math.min(Math.max(1, tickCount), MAX_TICKS);
  let step = niceStep((max - min) / wanted);
  while ((max - Math.max(min, tickMin)) / step > MAX_TICKS) step = niceStep(step * 1.01 * 2);
  const first = Math.ceil(Math.max(min, tickMin) / step - 1e-9);
  const ticks = [];
  for (let k = first; k * step <= max + step * 1e-9 && ticks.length <= MAX_TICKS + 1; k++) {
    ticks.push(Number((k * step).toFixed(12)));
  }
  return { min, max, step, ticks };
}

export function niceScale(maxValue, tickCount = 4, padFrac = RANGE_PAD_FRAC) {
  const m = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;
  return niceRange(0, m, tickCount, { padTop: padFrac, padBottom: 0, tickMin: 0 });
}

export function formatTick(value, step) {
  if (!Number.isFinite(value)) return "";
  if (Math.abs(value) >= 1e5) return value.toExponential(1).replace("e+", "e");
  let decimals = 0;
  while (decimals < 5 && Math.abs(step * 10 ** decimals - Math.round(step * 10 ** decimals)) > 1e-9) {
    decimals += 1;
  }
  return value.toFixed(decimals);
}

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

export function buildSeries(runs, valueKey, factor = 1) {
  const read = typeof valueKey === "function" ? valueKey : (p) => p[valueKey];
  const series = [];
  let maxValue = -Infinity;
  let minValue = Infinity;
  for (const run of runs) {
    if (!run.active || run.points.length === 0) continue;
    const sorted = run.points
      .filter((p) => isNum(p.temperatureK) && isNum(read(p)))
      .map((p) => ({
        id: p.id,
        t: p.temperatureK,
        v: read(p) * factor,
        sc: p.state === "SC",
        state: p.state,
        field: isNum(p.fieldOe) ? p.fieldOe : 0,
        power: isNum(p.powerW) ? p.powerW : 0,
        deltaT: isNum(p.deltaTK) ? p.deltaTK : 0,
      }))
      .sort((a, b) => a.t - b.t);
    const points = [];
    for (const p of sorted) {
      if (points.length && Math.abs(points[points.length - 1].t - p.t) < 1e-9) points[points.length - 1] = p;
      else points.push(p);
    }
    if (points.length === 0) continue;
    for (const p of points) {
      if (p.v > maxValue) maxValue = p.v;
      if (p.v < minValue) minValue = p.v;
    }
    series.push({ run, points });
  }
  if (series.length === 0) return { series, maxValue: 0, minValue: 0 };
  return { series, maxValue, minValue };
}

export function seriesOffsetPx(index, count, stepPx = SERIES_JITTER_PX) {
  if (count <= 1) return 0;
  return (index - (count - 1) / 2) * stepPx;
}

export function getPowerScale(runs) {
  const { maxValue } = buildSeries(runs, "powerW", 1);
  return powerUnitFor(maxValue);
}

export function getResistanceScale(runs) {
  const { maxValue } = buildSeries(runs, "resistanceOhm", 1);
  return resistanceUnitFor(maxValue);
}

export function pointResistivityOhmCm(p) {
  if (p.overload) return NaN;
  if (isNum(p.resistivityOhmCm)) return p.resistivityOhmCm;
  return resistivityOhmCm(p.resistanceOhm);
}

export function getResistivityScale(runs) {
  const { maxValue } = buildSeries(runs, pointResistivityOhmCm, 1);
  return resistivityUnitFor(maxValue);
}

export function polylinePathD(points) {
  if (points.length < 2) return "";
  return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
}

/**
 * Monotone cubic (PCHIP / Fritsch–Carlson) Bézier segments through the points (x ascending).
 *
 * Built for ρ(T) curves whose slope changes by orders of magnitude (exponential rise below the
 * transition, then a long flat tail):
 *  - tangents come from the weighted harmonic mean of neighbouring secants; a zero, tiny or
 *    non-finite secant yields tangent 0 instead of Infinity / NaN (no underflow / overflow);
 *  - every tangent is limited to 3 × the smaller adjacent secant (Fritsch–Carlson), and
 *  - control points are clamped to the y-range of their segment,
 * so the curve never overshoots a data point or bends outside the plot ("bezier distortion").
 */
export function smoothSegments(points) {
  const n = points.length;
  if (n < 2) return [];
  const dx = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = Math.max(points[i + 1].x - points[i].x, 1e-9);
    const slope = (points[i + 1].y - points[i].y) / dx[i];
    m[i] = Number.isFinite(slope) ? slope : 0;
  }

  // weighted harmonic mean of two same-sign secants (0 when it is not finite)
  const harmonic = (w1, w2, a, b) => {
    const den = w1 / a + w2 / b;
    const t = (w1 + w2) / den;
    return Number.isFinite(t) ? t : 0;
  };

  const tan = new Array(n);
  if (n === 2) {
    tan[0] = m[0];
    tan[1] = m[0];
  } else {
    for (let i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] <= 0 || !Number.isFinite(m[i - 1] * m[i])) {
        tan[i] = Math.sign(m[i - 1]) === Math.sign(m[i]) && m[i - 1] !== 0 ? Math.min(m[i - 1], m[i]) : 0;
      } else {
        tan[i] = harmonic(2 * dx[i] + dx[i - 1], dx[i] + 2 * dx[i - 1], m[i - 1], m[i]);
      }
    }
    const endTangent = (d0, d1, m0, m1) => {
      let t = ((2 * d0 + d1) * m0 - d0 * m1) / (d0 + d1);
      if (!Number.isFinite(t) || Math.sign(t) !== Math.sign(m0)) t = 0;
      else if (Math.sign(m0) !== Math.sign(m1) && Math.abs(t) > 3 * Math.abs(m0)) t = 3 * m0;
      return t;
    };
    tan[0] = endTangent(dx[0], dx[1], m[0], m[1]);
    tan[n - 1] = endTangent(dx[n - 2], dx[n - 3], m[n - 2], m[n - 3]);
  }

  // Fritsch–Carlson limiter: tangent magnitude ≤ 3 × the adjacent secants' magnitude
  for (let i = 0; i < n; i++) {
    const left = i > 0 ? Math.abs(m[i - 1]) : Infinity;
    const right = i < n - 1 ? Math.abs(m[i]) : Infinity;
    const cap = 3 * Math.min(left, right);
    if (Number.isFinite(cap) && Math.abs(tan[i]) > cap) tan[i] = Math.sign(tan[i]) * cap;
  }

  const segs = [];
  for (let i = 0; i < n - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const lo = Math.min(p1.y, p2.y);
    const hi = Math.max(p1.y, p2.y);
    const clampY = (v) => Math.min(hi, Math.max(lo, v));
    segs.push({
      c1x: p1.x + dx[i] / 3,
      c1y: clampY(p1.y + (tan[i] * dx[i]) / 3),
      c2x: p2.x - dx[i] / 3,
      c2y: clampY(p2.y - (tan[i + 1] * dx[i]) / 3),
      x: p2.x,
      y: p2.y,
    });
  }
  return segs;
}

export function smoothPathD(points) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (const s of smoothSegments(points)) {
    d += ` C ${s.c1x.toFixed(2)} ${s.c1y.toFixed(2)}, ${s.c2x.toFixed(2)} ${s.c2y.toFixed(2)}, ${s.x.toFixed(2)} ${s.y.toFixed(2)}`;
  }
  return d;
}

export function traceSmoothPath(ctx, points) {
  if (points.length < 2) return;
  ctx.moveTo(points[0].x, points[0].y);
  for (const s of smoothSegments(points)) {
    ctx.bezierCurveTo(s.c1x, s.c1y, s.c2x, s.c2y, s.x, s.y);
  }
}
