import { CURVE_IDS, FIELD_H_OPTIONS, DEFAULT_FIELD_H, ROD_AREA_MM2, TAP_GAP_MM } from "./constants";
import { LAMBDA_UNIT } from "./units";

// Snap any field value to the nearest discrete solenoid setting (Oe).
export function normalizeFieldH(value, fallback = DEFAULT_FIELD_H) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  let best = FIELD_H_OPTIONS[0];
  for (const h of FIELD_H_OPTIONS) if (Math.abs(h - value) < Math.abs(best - value)) best = h;
  return best;
}

// λ = P·l / (ΔT·S)   [W/(m·K)]   with P in mW, ΔT in K, l = 50 mm, S = π d²/4.
export function lambdaFromMeasurement(powerMW, deltaTK) {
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
