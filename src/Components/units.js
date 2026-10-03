import {
  W_TO_MW,
  W_TO_UW,
  POWER_UW_THRESHOLD_W,
  POWER_UNIT_MW,
  POWER_UNIT_UW,
  OHM_TO_MOHM,
  OHM_TO_UOHM,
  OHM_TO_NOHM,
  RESISTANCE_MOHM_THRESHOLD_OHM,
  RESISTANCE_UOHM_THRESHOLD_OHM,
  RESISTANCE_UNIT_OHM,
  RESISTANCE_UNIT_MOHM,
  RESISTANCE_UNIT_UOHM,
  RESISTANCE_UNIT_NOHM,
} from "./constants";

const MW = { unit: POWER_UNIT_MW, factor: W_TO_MW };
const UW = { unit: POWER_UNIT_UW, factor: W_TO_UW };

/**
 * Picks the display unit for a power magnitude given in watts.
 * Anything strictly between 0 and 1 mW is shown in µW, everything else in mW.
 * Returns { unit, factor } where displayValue = watts * factor.
 */
export function powerUnitFor(magnitudeW) {
  const m = Math.abs(Number.isFinite(magnitudeW) ? magnitudeW : 0);
  return m > 0 && m < POWER_UW_THRESHOLD_W ? UW : MW;
}

/** Formats a power in watts as { value: "12.34", unit: "mW", factor }. */
export function formatPower(powerW, decimals = 2) {
  const w = Number.isFinite(powerW) ? powerW : 0;
  const { unit, factor } = powerUnitFor(w);
  return { value: (w * factor).toFixed(decimals), unit, factor };
}

/** Formats with an explicit, shared unit (e.g. one unit for a whole table column). */
export function formatPowerIn(powerW, scale, decimals = 3) {
  if (!Number.isFinite(powerW)) return "—";
  return (powerW * scale.factor).toFixed(decimals);
}

// ── Resistance ────────────────────────────────────────────────────────────
const OHM = { unit: RESISTANCE_UNIT_OHM, factor: 1, decimals: 4 };
const MOHM = { unit: RESISTANCE_UNIT_MOHM, factor: OHM_TO_MOHM, decimals: 3 };
const UOHM = { unit: RESISTANCE_UNIT_UOHM, factor: OHM_TO_UOHM, decimals: 3 };
const NOHM = { unit: RESISTANCE_UNIT_NOHM, factor: OHM_TO_NOHM, decimals: 1 };

/**
 * Picks the display unit (Ω / mΩ / µΩ / nΩ) for a resistance magnitude in ohms.
 * Returns { unit, factor, decimals } where displayValue = ohms * factor.
 */
export function resistanceUnitFor(magnitudeOhm) {
  const m = Math.abs(Number.isFinite(magnitudeOhm) ? magnitudeOhm : 0);
  if (m >= 1) return OHM;
  if (m >= RESISTANCE_MOHM_THRESHOLD_OHM) return MOHM;
  if (m >= RESISTANCE_UOHM_THRESHOLD_OHM) return UOHM;
  return m > 0 ? NOHM : OHM;
}

/** Formats a resistance in ohms as { value: "412.3", unit: "nΩ", factor }. */
export function formatResistance(resistanceOhm, decimals) {
  const r = Number.isFinite(resistanceOhm) ? resistanceOhm : 0;
  const scale = resistanceUnitFor(r);
  return { value: (r * scale.factor).toFixed(decimals ?? scale.decimals), unit: scale.unit, factor: scale.factor };
}

/** Formats with an explicit, shared unit (e.g. one unit for a whole table column). */
export function formatResistanceIn(resistanceOhm, scale, decimals = scale.decimals) {
  if (!Number.isFinite(resistanceOhm)) return "—";
  return (resistanceOhm * scale.factor).toFixed(decimals);
}

// ── Resistivity (Ω·cm family) ─────────────────────────────────────────────
// Set to "m" (mΩ·cm), "u" (µΩ·cm), "n" (nΩ·cm) or "p" (pΩ·cm) to pin the unit on every
// chart / table; leave null to auto-select from the data magnitude.
export const FORCED_RESISTIVITY_UNIT = "m";

const RHO_UNITS = {
  ohm: { key: "ohm", unit: "Ω·cm", factor: 1, decimals: 4 },
  m: { key: "m", unit: "mΩ·cm", factor: 1e3, decimals: 3 },
  u: { key: "u", unit: "µΩ·cm", factor: 1e6, decimals: 3 },
  n: { key: "n", unit: "nΩ·cm", factor: 1e9, decimals: 2 },
  p: { key: "p", unit: "pΩ·cm", factor: 1e12, decimals: 2 },
};

/**
 * Picks the display unit (mΩ·cm / µΩ·cm / nΩ·cm / …) for a resistivity magnitude in Ω·cm.
 * Returns { key, unit, factor, decimals } where displayValue = ohmCm * factor.
 */
export function resistivityUnitFor(magnitudeOhmCm, forcedKey = FORCED_RESISTIVITY_UNIT) {
  if (forcedKey && RHO_UNITS[forcedKey]) return RHO_UNITS[forcedKey];
  const m = Math.abs(Number.isFinite(magnitudeOhmCm) ? magnitudeOhmCm : 0);
  if (m >= 1) return RHO_UNITS.ohm;
  if (m >= 1e-3) return RHO_UNITS.m;
  if (m >= 1e-6) return RHO_UNITS.u;
  if (m >= 1e-9) return RHO_UNITS.n;
  return m > 0 ? RHO_UNITS.p : RHO_UNITS.m;
}

/** Formats a resistivity (Ω·cm) with an explicit, shared unit. */
export function formatResistivityIn(resistivityOhmCm, scale, decimals = scale.decimals) {
  if (!Number.isFinite(resistivityOhmCm)) return "—";
  return (resistivityOhmCm * scale.factor).toFixed(decimals);
}
