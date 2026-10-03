import { T_MAX_K } from "./constants";
import { powerUnitFor, resistanceUnitFor, resistivityUnitFor } from "./units";
import { resistivityOhmCm } from "./physicsEngine";

// ── Shared axis definitions ──────────────────────────────────────────────
// ρ(T): x axis 0 … 300 K, major ticks every 50 K (like the reference figure).
export const RT_X_MIN_K = 0;
export const RT_X_MAX_K = T_MAX_K;
export const RT_X_TICKS = [0, 50, 100, 150, 200, 250, 300];
// Legacy alias, kept only so stale imports (e.g. the old PTChart) keep resolving.
export const X_TICKS = RT_X_TICKS.slice(1);

/**
 * Dark scientific theme shared by the sidebar SVG chart and the 3D laptop canvas.
 * No reference-curve colours any more: only measured series are drawn.
 */
export const RHO_THEME = {
  paper: "#0f172a", // plot paper / chart background
  axis: "#94a3b8", // axis lines and ticks
  grid: "rgba(255, 255, 255, 0.08)",
  text: "#f8fafc", // titles, axis labels
  textMuted: "#cbd5e1", // tick labels, hints
  marker: "#0f172a", // marker outline (matches the paper)
  zeroLine: "rgba(148, 163, 184, 0.45)",
  tooltipBg: "rgba(15, 23, 42, 0.96)",
  tooltipBorder: "rgba(148, 163, 184, 0.35)",
};

/** Minimum vertical headroom added above / below the data (fraction of the data span). */
export const RANGE_PAD_FRAC = 0.12;

/** Vertical pixel spacing between overlapping runs (see seriesOffsetPx). */
export const SERIES_JITTER_PX = 1.6;

function niceStep(rough) {
  const mag = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

/**
 * Axis range with dynamic headroom.
 *
 * The visible domain is [min - padBottom*span, max + padTop*span] (so curves never touch
 * or clip against the plot borders), and the ticks are "nice" 1 / 2 / 2.5 / 5 x 10^n
 * multiples that fall inside that domain.
 *
 * Options:
 *   padTop / padBottom  headroom as a fraction of the data span (default 12 %)
 *   nonNegative         never extend the domain below 0
 *   tickMin             do not emit ticks below this value (e.g. 0 -> no negative labels
 *                       even when the domain dips below zero to show the ρ = 0 baseline)
 *
 * Returns { min, max, step, ticks }.
 */
export function niceRange(minValue, maxValue, tickCount = 4, opts = {}) {
  const { padTop = RANGE_PAD_FRAC, padBottom = RANGE_PAD_FRAC, nonNegative = false, tickMin = -Infinity } = opts;
  let lo = Number.isFinite(minValue) ? minValue : 0;
  let hi = Number.isFinite(maxValue) ? maxValue : 1;
  if (hi < lo) [lo, hi] = [hi, lo];

  let span = hi - lo;
  if (span <= 1e-15) span = Math.abs(hi) > 1e-15 ? Math.abs(hi) * 0.2 : 1; // flat / empty data

  let min = lo - span * padBottom;
  const max = hi + span * padTop;
  if (nonNegative) min = Math.max(0, min);

  const step = niceStep((max - min) / tickCount);
  const first = Math.ceil(Math.max(min, tickMin) / step - 1e-9);
  const ticks = [];
  for (let k = first; k * step <= max + step * 1e-9; k++) ticks.push(Number((k * step).toFixed(12)));
  return { min, max, step, ticks };
}

/** Zero-based "nice" scale with headroom above the data. Returns { min: 0, max, step, ticks }. */
export function niceScale(maxValue, tickCount = 4, padFrac = RANGE_PAD_FRAC) {
  const m = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;
  return niceRange(0, m, tickCount, { padTop: padFrac, padBottom: 0, tickMin: 0 });
}

/** Formats a tick using only as many decimals as the step needs. */
export function formatTick(value, step) {
  let decimals = 0;
  while (decimals < 5 && Math.abs(step * 10 ** decimals - Math.round(step * 10 ** decimals)) > 1e-9) {
    decimals += 1;
  }
  return value.toFixed(decimals);
}

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

/**
 * Builds one series per *visible* run that has plottable data, sorted by temperature.
 * `factor` scales the value (e.g. Ω·cm -> mΩ·cm) for display only. Points whose value is not
 * a finite number (e.g. instrument overload) are skipped rather than plotted as a fake 0.
 * Every point carries the full tuple needed by the tooltip: t, v, H, P, ΔT, state.
 * Two points at the identical temperature collapse to the newer one (a spline needs a
 * strictly increasing x).
 */
export function buildSeries(runs, valueKey, factor = 1) {
  // valueKey may be a property name ("resistanceOhm") or an accessor (p) => number.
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

/**
 * Small vertical pixel offset for the i-th of `count` visible series, centred on 0, so
 * runs that share identical values (several runs sitting at ρ = 0) fan out instead of
 * hiding each other. Purely visual - never applied to data.
 */
export function seriesOffsetPx(index, count, stepPx = SERIES_JITTER_PX) {
  if (count <= 1) return 0;
  return (index - (count - 1) / 2) * stepPx;
}

// ── Units ─────────────────────────────────────────────────────────────────

/** One shared µW / mW unit for every visible run. */
export function getPowerScale(runs) {
  const { maxValue } = buildSeries(runs, "powerW", 1);
  return powerUnitFor(maxValue);
}

/** One shared Ω / mΩ / µΩ / nΩ unit for every visible run. */
export function getResistanceScale(runs) {
  const { maxValue } = buildSeries(runs, "resistanceOhm", 1);
  return resistanceUnitFor(maxValue);
}

// ── ρ(T) helpers ──────────────────────────────────────────────────────────

/**
 * ρ in Ω·cm for a recorded point. Superconducting points give exactly 0; instrument
 * overload ("OL") and missing values give NaN so they are never drawn.
 */
export function pointResistivityOhmCm(p) {
  if (p.overload) return NaN;
  if (isNum(p.resistivityOhmCm)) return p.resistivityOhmCm;
  return resistivityOhmCm(p.resistanceOhm);
}

/** One shared mΩ·cm (pinned in units.js) / µΩ·cm / nΩ·cm unit for every visible run. */
export function getResistivityScale(runs) {
  const { maxValue } = buildSeries(runs, pointResistivityOhmCm, 1);
  return resistivityUnitFor(maxValue);
}

// ── Straight segments ─────────────────────────────────────────────────────

/** SVG path string joining {x, y} points with solid straight segments. */
export function polylinePathD(points) {
  if (points.length < 2) return "";
  return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
}

// ── Smooth curves: monotone cubic spline (PCHIP) ──────────────────────────

/**
 * Cubic Hermite spline through {x, y} points (Fritsch-Carlson / PCHIP tangents),
 * converted to cubic Bézier segments. The curve passes exactly through every registered
 * point, is C¹, and - unlike a plain Catmull-Rom - never overshoots: the flat ρ = 0 branch
 * stays flat, there is no ringing before the steep superconducting drop, and the peak
 * values are not exceeded. x must be strictly increasing.
 * Returns [{ c1x, c1y, c2x, c2y, x, y }].
 */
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

/** SVG path string for a smooth curve through the points (empty for < 2 points). */
export function smoothPathD(points) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (const s of smoothSegments(points)) {
    d += ` C ${s.c1x.toFixed(2)} ${s.c1y.toFixed(2)}, ${s.c2x.toFixed(2)} ${s.c2y.toFixed(2)}, ${s.x.toFixed(2)} ${s.y.toFixed(2)}`;
  }
  return d;
}

/** Traces the same smooth curve onto a canvas 2D context (caller strokes it). */
export function traceSmoothPath(ctx, points) {
  if (points.length < 2) return;
  ctx.moveTo(points[0].x, points[0].y);
  for (const s of smoothSegments(points)) {
    ctx.bezierCurveTo(s.c1x, s.c1y, s.c2x, s.c2y, s.x, s.y);
  }
}
