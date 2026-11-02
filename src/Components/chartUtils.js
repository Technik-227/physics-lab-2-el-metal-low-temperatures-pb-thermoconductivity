import { PHASE, CURVE_IDS, CURVE_META, SWEEP_POINTS } from "./constants";
import { CURVE_INFO, RHO_UNIT } from "./units";

export const RT_X_MIN_K = 0;
export const RT_X_MAX_K = 300;
export const RT_X_STEP_K = 50;
export const RT_X_TICKS = Object.freeze(Array.from({ length: (RT_X_MAX_K - RT_X_MIN_K) / RT_X_STEP_K + 1 }, (_, i) => RT_X_MIN_K + i * RT_X_STEP_K));

export const RHO_Y_MIN = 0;
export const RHO_Y_MAX = 1000;
export const RHO_Y_STEP = 200;
export const RHO_RANGE = Object.freeze({
  min: RHO_Y_MIN,
  max: RHO_Y_MAX,
  step: RHO_Y_STEP,
  ticks: Object.freeze(Array.from({ length: (RHO_Y_MAX - RHO_Y_MIN) / RHO_Y_STEP + 1 }, (_, i) => RHO_Y_MIN + i * RHO_Y_STEP)),
});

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

export const SERIES_JITTER_PX = 1.4;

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

export function seriesOffsetPx(index, count, stepPx = SERIES_JITTER_PX) {
  if (count <= 1) return 0;
  return (index - (count - 1) / 2) * stepPx;
}

const isSweeping = (phase) => phase === PHASE.LOWERING_SAMPLE || phase === PHASE.MEASURING;
const isSweepPoint = (p) => Number.isInteger(p.sweepIndex);

export const curveHasPeak = (id) => (CURVE_META[id]?.tp || 0) > 0;

export function findPeak(rows) {
  let max = -Infinity;
  for (const p of rows) if (Number.isFinite(p.resistivityRho) && p.resistivityRho > max) max = p.resistivityRho;
  if (!(max > 0)) return null;
  const hits = rows.filter((p) => p.resistivityRho === max);
  return { rho: max, T: hits[0].T, id: hits[0].id, ids: new Set(hits.map((p) => p.id)) };
}

export function buildChartModel(state) {
  const { curve, phase } = state;
  const visible = state.curveVisible || {};
  const sweeping = isSweeping(phase);
  const registered = sweeping ? Math.max(0, state.sweepRegistered || 0) : 0;
  const activeHidden = visible[curve] === false;

  const series = [];
  let activeSweepCount = 0;
  let hiddenWithData = false;
  for (const id of CURVE_IDS) {
    let rows = (state.recorded[id] || []).filter((p) => isNum(p.T) && isNum(p.resistivityRho));
    if (id === curve && sweeping) rows = rows.filter((p) => !isSweepPoint(p) || p.sweepIndex < registered);

    const sweepCount = rows.filter(isSweepPoint).length;
    if (id === curve) activeSweepCount = sweepCount;

    if (visible[id] === false) {
      if (rows.length) hiddenWithData = true;
      continue;
    }

    const sorted = rows.map((p) => ({ ...p, t: p.T, v: p.resistivityRho })).sort((a, b) => a.t - b.t);
    const points = [];
    for (const p of sorted) {
      const last = points[points.length - 1];
      if (last && Math.abs(last.t - p.t) < 1e-9) {
        if (!(isSweepPoint(last) && !isSweepPoint(p))) points[points.length - 1] = p;
      } else points.push(p);
    }
    if (!points.length) continue;

    const complete = sweepCount >= SWEEP_POINTS;
    const peak = complete && curveHasPeak(id) && !(id === curve && sweeping) ? findPeak(points) : null;
    series.push({ id, color: CURVE_INFO[id].color, active: id === curve, points, complete, peak });
  }

  return {
    meta: RHO_UNIT,
    curve,
    curveInfo: CURVE_INFO[curve],
    phase,
    sweeping,
    series,
    progress: { registered: sweeping ? registered : activeSweepCount, total: SWEEP_POINTS, sweeping },
    range: RHO_RANGE,
    live: {
      active: phase === PHASE.MEASURING && !activeHidden && isNum(state.temperatureK) && isNum(state.resistivityRho),
      T: isNum(state.temperatureK) ? state.temperatureK : 0,
      rho: isNum(state.resistivityRho) ? state.resistivityRho : 0,
      fieldH: isNum(state.fieldH) ? state.fieldH : null,
    },
    isEmpty: series.length === 0 && !sweeping && !hiddenWithData,
    allHidden: series.length === 0 && hiddenWithData,
  };
}

const arrayIds = new WeakMap();
let arrayIdSeq = 0;
const arrayVersion = (arr) => {
  if (!arr) return 0;
  let id = arrayIds.get(arr);
  if (id === undefined) arrayIds.set(arr, (id = ++arrayIdSeq));
  return id;
};

export function getChartSignature(state) {
  const versions = CURVE_IDS.map((id) => arrayVersion(state.recorded[id])).join(".");
  const vis = CURVE_IDS.map((id) => (state.curveVisible[id] === false ? 0 : 1)).join("");
  const liveT = state.phase === PHASE.MEASURING && isNum(state.temperatureK) ? Math.round(state.temperatureK * 4) : 0;
  return [state.curve, state.phase, state.sweepRegistered || 0, versions, vis, liveT, state.fieldH, state.language].join("|");
}

export function polylinePathD(points) {
  if (points.length < 2) return "";
  return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
}

function clampPoints(points, maxY) {
  return Number.isFinite(maxY) ? points.map((p) => ({ ...p, y: Math.min(p.y, maxY) })) : points;
}

export function smoothSegments(points, maxY = Infinity) {
  points = clampPoints(points, maxY);
  const n = points.length;
  if (n < 2) return [];
  const dx = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = Math.max(points[i + 1].x - points[i].x, 1e-9);
    const slope = (points[i + 1].y - points[i].y) / dx[i];
    m[i] = Number.isFinite(slope) ? slope : 0;
  }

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

export function smoothPathD(points, maxY = Infinity) {
  if (points.length < 2) return "";
  points = clampPoints(points, maxY);
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (const s of smoothSegments(points, maxY)) {
    d += ` C ${s.c1x.toFixed(2)} ${s.c1y.toFixed(2)}, ${s.c2x.toFixed(2)} ${s.c2y.toFixed(2)}, ${s.x.toFixed(2)} ${s.y.toFixed(2)}`;
  }
  return d;
}

export function traceSmoothPath(ctx, points, maxY = Infinity) {
  if (points.length < 2) return;
  points = clampPoints(points, maxY);
  ctx.moveTo(points[0].x, points[0].y);
  for (const s of smoothSegments(points, maxY)) {
    ctx.bezierCurveTo(s.c1x, s.c1y, s.c2x, s.c2y, s.x, s.y);
  }
}
