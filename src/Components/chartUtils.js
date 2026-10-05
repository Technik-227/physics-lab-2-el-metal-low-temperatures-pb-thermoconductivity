import { T_MIN_K, T_MAX_K } from "./constants";
import { powerUnitFor, resistanceUnitFor, resistivityUnitFor } from "./units";
import { resistivityOhmCm } from "./physicsEngine";

export const RT_X_MIN_K = T_MIN_K;
export const RT_X_MAX_K = T_MAX_K;
export const RT_X_TICKS = [0, 50, 100, 150, 200, 250, 300];

export const RHO_EMPTY_Y_MAX = 2;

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
  const mag = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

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

  const step = niceStep((max - min) / tickCount);
  const first = Math.ceil(Math.max(min, tickMin) / step - 1e-9);
  const ticks = [];
  for (let k = first; k * step <= max + step * 1e-9; k++) ticks.push(Number((k * step).toFixed(12)));
  return { min, max, step, ticks };
}

export function niceScale(maxValue, tickCount = 4, padFrac = RANGE_PAD_FRAC) {
  const m = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;
  return niceRange(0, m, tickCount, { padTop: padFrac, padBottom: 0, tickMin: 0 });
}

export function formatTick(value, step) {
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

export function smoothSegments(points) {
  const n = points.length;
  if (n < 2) return [];
  const dx = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = Math.max(points[i + 1].x - points[i].x, 1e-9);
    m[i] = (points[i + 1].y - points[i].y) / dx[i];
  }

  const tan = new Array(n);
  if (n === 2) {
    tan[0] = m[0];
    tan[1] = m[0];
  } else {
    for (let i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] <= 0) {
        tan[i] = 0;
      } else {
        const w1 = 2 * dx[i] + dx[i - 1];
        const w2 = dx[i] + 2 * dx[i - 1];
        tan[i] = (w1 + w2) / (w1 / m[i - 1] + w2 / m[i]);
      }
    }
    const endTangent = (d0, d1, m0, m1) => {
      let t = ((2 * d0 + d1) * m0 - d0 * m1) / (d0 + d1);
      if (Math.sign(t) !== Math.sign(m0)) t = 0;
      else if (Math.sign(m0) !== Math.sign(m1) && Math.abs(t) > 3 * Math.abs(m0)) t = 3 * m0;
      return t;
    };
    tan[0] = endTangent(dx[0], dx[1], m[0], m[1]);
    tan[n - 1] = endTangent(dx[n - 2], dx[n - 3], m[n - 2], m[n - 3]);
  }

  const segs = [];
  for (let i = 0; i < n - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    segs.push({
      c1x: p1.x + dx[i] / 3,
      c1y: p1.y + (tan[i] * dx[i]) / 3,
      c2x: p2.x - dx[i] / 3,
      c2y: p2.y - (tan[i + 1] * dx[i]) / 3,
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
