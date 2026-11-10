import { CURVE_COLORS, CURVE_IDS, CONDITION, conditionForCurve, fieldForCurve } from "./constants";
import { t as translate } from "./translations";

export const LAMBDA_UNIT = Object.freeze({ symbol: "W/(m\u00b7K)", csvColumn: "lambda_W_mK" });

export const CURVE_INFO = Object.freeze(
  Object.fromEntries(CURVE_IDS.map((id) => [id, Object.freeze({ id, color: CURVE_COLORS[id], fieldH: fieldForCurve(id) })])),
);

export const curveLabel = (L, id) => translate(L, "curveLabel", { n: id });

export const curveLegendLabel = (L, id) =>
  `${curveLabel(L, id)} · ${translate(L, conditionForCurve(id) === CONDITION.SUPERCONDUCTING ? "curveNameSC" : "curveNameNormal")}`;

export const conditionLabel = (L, condition) =>
  translate(L, condition === CONDITION.SUPERCONDUCTING ? "conditionSuperconducting" : "conditionNormal");

export const conditionLabelColored = (L, condition) =>
  translate(L, condition === CONDITION.SUPERCONDUCTING ? "conditionSuperconductingColored" : "conditionNormalColored");

export function curveTitle(L, id) {
  return translate(L, conditionForCurve(id) === CONDITION.SUPERCONDUCTING ? "curveTitleSC" : "curveTitleNormal");
}

export const lambdaSourceNote = (L) => translate(L, "sourceNoteServer");

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

export function formatLambda(v) {
  if (!isNum(v)) return "—";
  const a = Math.abs(v);
  return v.toFixed(a >= 100 ? 1 : a >= 10 ? 2 : 3);
}

export function formatPowerMW(mw) {
  if (!isNum(mw)) return { value: "—", unit: "mW" };
  if (Math.abs(mw) >= 0.1 || mw === 0) return { value: mw.toFixed(3), unit: "mW" };
  return { value: (mw * 1000).toFixed(1), unit: "\u00b5W" };
}

export function formatVoltageV(v) {
  if (!isNum(v)) return { value: "—", unit: "V" };
  if (Math.abs(v) >= 0.1 || v === 0) return { value: v.toFixed(3), unit: "V" };
  return { value: (v * 1000).toFixed(2), unit: "mV" };
}

export function formatMicroVolt(uv) {
  if (!isNum(uv)) return { value: "—", unit: "\u00b5V" };
  if (Math.abs(uv) >= 0.1 || uv === 0) return { value: uv.toFixed(3), unit: "\u00b5V" };
  return { value: (uv * 1000).toFixed(1), unit: "nV" };
}

export const formatDeltaT = (dT) => (isNum(dT) ? dT.toFixed(4) : "—");
export const formatCurrentMA = (mA) => (isNum(mA) ? mA.toFixed(3) : "—");
export const formatFieldOe = (h) => (isNum(h) ? h.toFixed(0) : "—");
export const formatResistanceOhm = (r) => (isNum(r) ? r.toFixed(r >= 1000 ? 0 : 1) : "—");
