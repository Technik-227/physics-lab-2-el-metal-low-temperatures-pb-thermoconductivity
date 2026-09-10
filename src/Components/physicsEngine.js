// Display-only mirror of backend/physics.go's formulas. The Go backend is
// the authoritative simulation (streamed over the WebSocket); this module
// exists purely so the UI can draw the smooth theoretical λ(T) curves for
// the superconducting and normal states behind the recorded data points.
// Keep these formulas in sync with the backend if either changes.
import { TC_K, HC0_OE } from "./constants";

export function criticalFieldOe(tK) {
  if (tK >= TC_K) return 0;
  const ratio = tK / TC_K;
  return Math.max(0, HC0_OE * (1 - ratio * ratio));
}

export function isSuperconducting(fieldOe, tK) {
  return tK < TC_K && fieldOe < criticalFieldOe(tK);
}

export function normalLambda(tK) {
  const a = 55.0;
  const b = 0.011;
  const c = 6.0;
  return (a * tK) / (1 + b * tK * tK * tK) + c;
}

export function supercondLambda(tK) {
  if (tK <= 0) return 0;
  const ratio = Math.min(1, tK / TC_K);
  return normalLambda(tK) * Math.pow(ratio, 2.5);
}

export function sampleCurve(fromK, toK, stepK, fieldOe = 0) {
  const points = [];
  for (let t = fromK; t <= toK + 1e-9; t += stepK) {
    const sc = isSuperconducting(fieldOe, t);
    points.push({ t, lambda: sc ? supercondLambda(t) : normalLambda(t), sc });
  }
  return points;
}