import { CURVE_IDS, CURVE_META, CURVE_COLORS } from "./constants";
import { t } from "./translations";

export const RHO_UNIT = { symbol: "mΩ·cm", csvColumn: "rho_mOhm_cm" };

export const CURVE_INFO = Object.fromEntries(CURVE_IDS.map((id) => [id, { id, color: CURVE_COLORS[id] }]));

export const getCurveInfo = (id) => CURVE_INFO[id] || CURVE_INFO[CURVE_IDS[0]];

export const curveLabel = (L, id) => t(L, "curveLabel", { n: id });

export const curveTitle = (L, id) => {
  const p = CURVE_META[id];
  return p ? t(L, p.titleKey, { tp: p.tp }) : "";
};

export const rhoSourceNote = (L) => t(L, "sourceNoteServer");

export function formatRho(value) {
  if (!Number.isFinite(value)) return "—";
  const a = Math.abs(value);
  return value.toFixed(a >= 100 ? 2 : a >= 1 ? 3 : 4);
}

export function formatVoltageMV(mV) {
  if (!Number.isFinite(mV)) return { value: "—", unit: "mV" };
  const a = Math.abs(mV);
  if (a >= 1) return { value: mV.toFixed(3), unit: "mV" };
  if (a >= 1e-3) return { value: (mV * 1e3).toFixed(3), unit: "\u00b5V" };
  return { value: (mV * 1e6).toFixed(1), unit: "nV" };
}

export function formatCurrentMA(mA) {
  return Number.isFinite(mA) ? mA.toFixed(3) : "—";
}

export function formatResistance(ohm) {
  if (!Number.isFinite(ohm)) return { value: "—", unit: "Ω" };
  const a = Math.abs(ohm);
  if (a === 0) return { value: "0.000", unit: "Ω" };
  if (a >= 1e3) return { value: (ohm / 1e3).toFixed(3), unit: "kΩ" };
  if (a >= 1) return { value: ohm.toFixed(3), unit: "Ω" };
  if (a >= 1e-3) return { value: (ohm * 1e3).toFixed(3), unit: "mΩ" };
  if (a >= 1e-6) return { value: (ohm * 1e6).toFixed(3), unit: "\u00b5Ω" };
  return { value: (ohm * 1e9).toFixed(1), unit: "nΩ" };
}

export function formatFieldOe(oe) {
  return Number.isFinite(oe) ? oe.toFixed(0) : "—";
}
