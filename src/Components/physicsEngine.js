import { TC_K, HC0_OE } from "./constants";

export function criticalFieldOe(tK) {
  if (tK >= TC_K) return 0;
  const ratio = tK / TC_K;
  return Math.max(0, HC0_OE * (1 - ratio * ratio));
}

export function isSuperconducting(fieldOe, tK) {
  return tK < TC_K && fieldOe < criticalFieldOe(tK);
}

const NORMAL_SLOPE = 6.0;
const NORMAL_INTERCEPT = 34.0;

export function normalLambda(tK) {
  return NORMAL_SLOPE * tK + NORMAL_INTERCEPT;
}

const SC_PEAK_FRACTION = 0.42;
const SC_PEAK_VALUE = 118.0;
const SC_START_VALUE = 6.0;

function smoothstep(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export function supercondLambda(tK) {
  if (tK <= 0) return SC_START_VALUE;
  const x = Math.min(1, tK / TC_K);
  const endValue = normalLambda(TC_K);

  if (x <= SC_PEAK_FRACTION) {
    const s = smoothstep(x / SC_PEAK_FRACTION);
    return SC_START_VALUE + (SC_PEAK_VALUE - SC_START_VALUE) * s;
  }
  const s = smoothstep((x - SC_PEAK_FRACTION) / (1 - SC_PEAK_FRACTION));
  return SC_PEAK_VALUE + (endValue - SC_PEAK_VALUE) * s;
}

export function sampleCurve(fromK, toK, stepK, fieldOe = 0) {
  const points = [];
  for (let t = fromK; t <= toK + 1e-9; t += stepK) {
    const sc = isSuperconducting(fieldOe, t);
    points.push({ t, lambda: sc ? supercondLambda(t) : normalLambda(t), sc });
  }
  return points;
}