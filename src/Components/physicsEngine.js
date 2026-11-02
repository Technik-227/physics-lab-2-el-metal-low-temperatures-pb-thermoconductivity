import {
  CURVE_IDS,
  FIELD_H_MIN_OE,
  FIELD_H_MAX_OE,
  FIELD_H_STEP_OE,
  DEFAULT_FIELD_H,
  LOWER_SEGMENT_WEIGHTS,
  SAMPLE_START,
  SAMPLE_REST_Y,
  HOVER_Y,
} from "./constants";
import { RHO_UNIT } from "./units";

export function normalizeFieldH(value, fallback = DEFAULT_FIELD_H) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const steps = Math.round((value - FIELD_H_MIN_OE) / FIELD_H_STEP_OE);
  const h = FIELD_H_MIN_OE + steps * FIELD_H_STEP_OE;
  return Math.min(FIELD_H_MAX_OE, Math.max(FIELD_H_MIN_OE, h));
}

export function makeRecordedPoint({ id, curve, T, sc, currentI, fieldH, voltageU, resistanceR, resistivityRho, sweepIndex = null }) {
  return { id, curve, T, sc: Boolean(sc), currentI, fieldH, voltageU, resistanceR, resistivityRho, sweepIndex };
}

const CSV_HEAD = ["id", "T_K", "I_mA", "H_Oe", "U_mV", "R_Ohm", RHO_UNIT.csvColumn, "state"];

const csvRow = (p) => [
  p.id,
  p.T.toFixed(3),
  p.currentI.toFixed(4),
  p.fieldH.toFixed(0),
  p.voltageU.toExponential(4),
  p.resistanceR.toExponential(4),
  p.resistivityRho.toFixed(4),
  p.sc ? "SC" : "N",
];

export const tableToCsv = (points) => [CSV_HEAD.join(","), ...(points || []).map((p) => csvRow(p).join(","))].join("\n");

export function allTablesToCsv(recordedAll) {
  const lines = [["curve", ...CSV_HEAD].join(",")];
  for (const id of CURVE_IDS) for (const p of recordedAll[id] || []) lines.push([id, ...csvRow(p)].join(","));
  return lines.join("\n");
}

const smooth = (t) => t * t * (3 - 2 * t);

export function samplePathPosition(progress) {
  const q = Math.min(1, Math.max(0, progress));
  const A = SAMPLE_START;
  const B = [A[0], HOVER_Y, A[2]];
  const C = [0, HOVER_Y, 0];
  const D = [0, SAMPLE_REST_Y, 0];
  const [w1, w2] = LOWER_SEGMENT_WEIGHTS;
  let a, b, t;
  if (q < w1) [a, b, t] = [A, B, q / w1];
  else if (q < w1 + w2) [a, b, t] = [B, C, (q - w1) / w2];
  else [a, b, t] = [C, D, (q - w1 - w2) / (1 - w1 - w2)];
  const e = smooth(t);
  return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
}
