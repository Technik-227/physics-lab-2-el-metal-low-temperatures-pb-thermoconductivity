import {
  CURVE_IDS,
  FIELD_H_OPTIONS,
  DEFAULT_FIELD_H,
  ROD_AREA_MM2,
  TAP_GAP_MM,
  SWEEP_START_K,
  ORIGIN_EPS_K,
} from "./constants";
import { LAMBDA_UNIT } from "./units";

export function normalizeFieldH(value, fallback = DEFAULT_FIELD_H) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  let best = FIELD_H_OPTIONS[0];
  for (const h of FIELD_H_OPTIONS) if (Math.abs(h - value) < Math.abs(best - value)) best = h;
  return best;
}

export function lambdaFromMeasurement(powerMW, deltaTK) {
  if (powerMW === 0 && deltaTK === 0) return 0;
  if (!(powerMW > 0) || !(deltaTK > 0)) return NaN;
  return ((powerMW * 1e-3) * (TAP_GAP_MM * 1e-3)) / (deltaTK * ROD_AREA_MM2 * 1e-6);
}

export function makeRecordedPoint({
  id,
  curve,
  T,
  sc,
  fieldH,
  powerMW,
  voltageV,
  currentMA,
  deltaTK,
  thermocoupleUV,
  lambdaWmK,
  sweepIndex = null,
}) {
  return { id, curve, T, sc: Boolean(sc), fieldH, powerMW, voltageV, currentMA, deltaTK, thermocoupleUV, lambdaWmK, sweepIndex };
}

export function enforceStartBoundary(point) {
  if (!point) return point;
  const atOrigin =
    point.sweepIndex === 0 || (point.sweepIndex === null && Math.abs(point.T - SWEEP_START_K) <= ORIGIN_EPS_K);
  if (!atOrigin) return point;
  return {
    ...point,
    T: SWEEP_START_K,
    powerMW: 0,
    voltageV: 0,
    currentMA: 0,
    deltaTK: 0,
    thermocoupleUV: 0,
    lambdaWmK: 0,
  };
}

const CSV_HEAD = ["id", "T_K", "H_Oe", "P_mW", "U_V", "I_mA", "dT_K", "Utc_uV", LAMBDA_UNIT.csvColumn, "state"];

const csvRow = (p) => [
  p.id,
  p.T.toFixed(3),
  p.fieldH.toFixed(0),
  p.powerMW.toFixed(5),
  p.voltageV.toFixed(5),
  p.currentMA.toFixed(5),
  p.deltaTK.toFixed(5),
  p.thermocoupleUV.toFixed(5),
  p.lambdaWmK.toFixed(4),
  p.sc ? "SC" : "N",
];

export const tableToCsv = (points) => [CSV_HEAD.join(","), ...(points || []).map((p) => csvRow(p).join(","))].join("\n");

export function allTablesToCsv(recordedAll) {
  const lines = [["curve", ...CSV_HEAD].join(",")];
  for (const id of CURVE_IDS) for (const p of recordedAll[id] || []) lines.push([id, ...csvRow(p)].join(","));
  return lines.join("\n");
}
