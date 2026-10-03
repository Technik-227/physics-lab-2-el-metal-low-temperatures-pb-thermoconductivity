import {
  HC0_OE,
  SAMPLES,
  SAMPLE_CROSS_SECTION_M2,
  TAP_GAP_M,
  BREAKAWAY_HEATER_TEMP_K,
  APPLIED_SOLENOID_CURRENT_A,
  SOLENOID_OE_PER_A,
  RHO_COMPLIANCE_OHM_CM,
  HEATER_RESISTANCE_OHM,
  HEATER_POWER_PER_K_W,
  LORENZ_NUMBER_W_OHM_K2,
  LAMBDA_PH_MAX_WMK,
  LAMBDA_PH_T_HALF_K,
  SC_GAP_RATIO,
  THERMOCOUPLE_UV_PER_K,
  BACKEND_SAMPLE_MODEL,
} from "./constants";

// ── helpers ──────────────────────────────────────────────────────────────
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const firstFinite = (...vals) => vals.find(isNum);

function smoothstep(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export function sampleParams(sampleIndex = 0) {
  const i = Number.isInteger(sampleIndex) && sampleIndex >= 0 && sampleIndex < SAMPLES.length ? sampleIndex : 0;
  return SAMPLES[i];
}

// ── Applied field: H = k_solenoid * I_solenoid ───────────────────────────
/** H is set by the solenoid supply alone. It does not depend on T, Tc or the sample state. */
export function solenoidFieldOe(currentA = APPLIED_SOLENOID_CURRENT_A) {
  return SOLENOID_OE_PER_A * (isNum(currentA) ? currentA : 0);
}

/** Field-induced shift factor of the characteristic temperatures: sqrt(1 - H/Hc0). */
function fieldScale(fieldOe) {
  const h = Math.max(0, isNum(fieldOe) ? fieldOe : 0);
  return h >= HC0_OE ? 0 : Math.sqrt(1 - h / HC0_OE);
}

// ── Transition temperatures ──────────────────────────────────────────────
/** Zero-resistance temperature Tc(H) of the sample (0 for samples that never go superconducting). */
export function zeroResistanceTemperatureK(fieldOe = 0, sampleIndex = 0) {
  return sampleParams(sampleIndex).tc0 * fieldScale(fieldOe);
}

/** Onset temperature of the resistive drop (top of the transition) in field H. */
export function onsetTemperatureK(fieldOe = 0, sampleIndex = 0) {
  return sampleParams(sampleIndex).tp * fieldScale(fieldOe);
}

/** Kept under its old name: the transition (zero-resistance) temperature Tc(H). */
export function transitionTemperatureK(fieldOe = 0, sampleIndex = 0) {
  return zeroResistanceTemperatureK(fieldOe, sampleIndex);
}

/** Hc(T) = Hc0 (1 - (T/Tc)^2) below the sample's Tc, 0 otherwise. */
export function criticalFieldOe(tK, sampleIndex = 0) {
  const tc0 = sampleParams(sampleIndex).tc0;
  if (!(tc0 > 0) || !(tK < tc0)) return 0;
  const r = Math.max(0, tK) / tc0;
  return Math.max(0, HC0_OE * (1 - r * r));
}

/** Superconducting (zero-resistance) state: T < Tc(H). */
export function isSuperconducting(fieldOe, tK, sampleIndex = 0) {
  const tc = zeroResistanceTemperatureK(fieldOe, sampleIndex);
  return tc > 0 && tK < tc;
}

// ── Electrical resistivity rho(T) ────────────────────────────────────────
/** Geometry factor A/L in cm  (R [Ω] × A/L [cm] = ρ [Ω·cm]). */
export const GEOMETRY_FACTOR_CM = (SAMPLE_CROSS_SECTION_M2 * 1e4) / (TAP_GAP_M * 100);

/** Converts a resistance between the taps to resistivity in Ω·cm. */
export function resistivityOhmCm(resistanceOhm) {
  return resistanceOhm * GEOMETRY_FACTOR_CM;
}

/** Converts a resistivity (Ω·cm) to the resistance between the taps. */
export function resistanceFromResistivityOhm(rhoOhmCm) {
  return rhoOhmCm / GEOMETRY_FACTOR_CM;
}

/** Normal-state resistivity (Ω·cm): rho0 + a*T + b/T  (never 0). */
export function normalResistivityOhmCm(tK, sampleIndex = 0) {
  const s = sampleParams(sampleIndex);
  const t = Math.max(isNum(tK) ? tK : 0, 1); // the b/T branch is not evaluated below 1 K
  return (s.rho0 + s.a * t + s.b / t) * 1e-3; // table is in mΩ·cm
}

/** Normal-state resistivity in Ω·m (used by the Wiedemann-Franz term). */
export function normalResistivityOhmM(tK, sampleIndex = 0) {
  return normalResistivityOhmCm(tK, sampleIndex) / 100;
}

/** Normal-state resistance between the taps. */
export function normalResistanceOhm(tK, sampleIndex = 0) {
  return resistanceFromResistivityOhm(normalResistivityOhmCm(tK, sampleIndex));
}

/**
 * Sample resistivity (Ω·cm): exactly 0 below Tc(H), the normal curve above the onset
 * temperature, and a smooth steep rise in between. Samples without a transition stay normal.
 */
export function sampleResistivityOhmCm(tK, fieldOe = 0, sampleIndex = 0) {
  const k = fieldScale(fieldOe);
  const s = sampleParams(sampleIndex);
  const tc0 = s.tc0 * k;
  const tp = s.tp * k;
  const rn = normalResistivityOhmCm(tK, sampleIndex);
  if (!(tc0 > 0) || !(tp > tc0)) return rn;
  if (tK <= tc0) return 0;
  if (tK >= tp) return rn;
  return rn * smoothstep((tK - tc0) / (tp - tc0));
}

/** True when the resistance meter would be over its range (the point cannot be plotted). */
export function isOverload(rhoOhmCm) {
  return isNum(rhoOhmCm) && rhoOhmCm > RHO_COMPLIANCE_OHM_CM;
}

/** R = 0 when superconducting, otherwise the modelled value (NaN on instrument overload). */
export function sampleResistanceOhm(tK, fieldOe = 0, sampleIndex = 0) {
  const rho = sampleResistivityOhmCm(tK, fieldOe, sampleIndex);
  return isOverload(rho) ? NaN : resistanceFromResistivityOhm(rho);
}

// ── Superconducting thermal conductivity (Geilikman-Kresin) ──────────────
/** F1(-x) = ∫0^∞ z / (1 + e^(z+x)) dz  for x ≥ 0  (= -Li2(-e^-x)). */
function fermiIntegral(x) {
  if (x >= 1) {
    let sum = 0;
    for (let k = 1; k <= 60; k++) {
      const term = Math.exp(-k * x) / (k * k);
      sum += k % 2 ? term : -term;
      if (term < 1e-16) break;
    }
    return sum;
  }
  const zMax = 40;
  const n = 800; // even
  const h = zMax / n;
  const g = (z) => z / (1 + Math.exp(z + x));
  let s = g(0) + g(zMax);
  for (let i = 1; i < n; i++) s += g(i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

/** f(x) = 2F1(-x) + 2x ln(1 + e^-x) + x² / (1 + e^x),  x = Δ / (kB T). */
export function geilikmanKresinF(x) {
  const xx = Math.max(0, x);
  return 2 * fermiIntegral(xx) + 2 * xx * Math.log1p(Math.exp(-xx)) + (xx * xx) / (1 + Math.exp(xx));
}
const GK_F0 = (Math.PI * Math.PI) / 6; // f(0) = 2 * pi²/12

/** Energy gap Δ(T) ≈ Δ(0) sqrt(1 - T/Tc), in units of kB·K (Δ(0) = SC_GAP_RATIO · Tc). */
export function energyGapK(tK, tcK) {
  if (!(tcK > 0) || tK >= tcK) return 0;
  return SC_GAP_RATIO * tcK * Math.sqrt(Math.max(0, 1 - tK / tcK));
}

/** λ_ed^s / λ_ed^n = f(x) / f(0),  x = Δ(T) / (kB T).  1 at Tc, → 0 for T → 0. */
export function geilikmanKresinRatio(tK, tcK) {
  if (!(tcK > 0) || tK >= tcK) return 1;
  if (!(tK > 0)) return 0;
  const x = energyGapK(tK, tcK) / tK;
  if (x > 45) return 0;
  return Math.min(1, Math.max(0, geilikmanKresinF(x) / GK_F0));
}

/** Lattice (phonon) thermal conductivity, W/(m·K). Unaffected by the superconducting transition. */
export function phononLambda(tK) {
  const t = Math.max(0, tK);
  return (LAMBDA_PH_MAX_WMK * t) / (t + LAMBDA_PH_T_HALF_K);
}

/** Normal-state electronic part (Wiedemann-Franz): L0 · T / ρ_n(T). */
export function electronicLambdaNormal(tK, sampleIndex = 0) {
  const t = Math.max(0, tK);
  return (LORENZ_NUMBER_W_OHM_K2 * t) / normalResistivityOhmM(t, sampleIndex);
}

/** Normal-state conductivity λ_n = λ_ph + λ_ed^n. */
export function normalLambda(tK, sampleIndex = 0) {
  return phononLambda(tK) + electronicLambdaNormal(tK, sampleIndex);
}

/** Superconducting conductivity λ_s = λ_ph + λ_ed^n · f(x)/f(0). Continuous with λ_n at Tc. */
export function supercondLambda(tK, sampleIndex = 0, fieldOe = 0) {
  const tc = zeroResistanceTemperatureK(fieldOe, sampleIndex);
  return phononLambda(tK) + electronicLambdaNormal(tK, sampleIndex) * geilikmanKresinRatio(tK, tc);
}

export function thermalConductivityWmK(tK, isSC, sampleIndex = 0, fieldOe = 0) {
  return isSC ? supercondLambda(tK, sampleIndex, fieldOe) : normalLambda(tK, sampleIndex);
}

// ── Gradient heater: P = U_grad · I_grad ─────────────────────────────────
/**
 * Supply state of the gradient heater. Depends ONLY on the heater switch and its setpoint
 * (relative to the constant breakaway temperature) - never on the sample state.
 */
export function gradientHeaterSupply(gradientTempK, breakawayTempK = BREAKAWAY_HEATER_TEMP_K, on = true) {
  if (!on) return { voltageV: 0, currentA: 0, powerW: 0 };
  const drive = Math.max(0, (isNum(gradientTempK) ? gradientTempK : 0) - breakawayTempK);
  const targetW = HEATER_POWER_PER_K_W * drive;
  const voltageV = Math.sqrt(targetW * HEATER_RESISTANCE_OHM);
  const currentA = voltageV / HEATER_RESISTANCE_OHM;
  return { voltageV, currentA, powerW: voltageV * currentA };
}

/** Kept under its old name; the sample state no longer enters P. */
export function computeGradientPowerW(gradientTempK, breakawayTempK = BREAKAWAY_HEATER_TEMP_K, on = true) {
  return gradientHeaterSupply(gradientTempK, breakawayTempK, on).powerW;
}

/** ΔT = P · l / (λ(T) · S) for a constant heat flux P. P > 0 always gives ΔT > 0. */
export function temperatureDifferenceK(powerW, tK, isSC, sampleIndex = 0, fieldOe = 0) {
  if (!(powerW > 0)) return 0;
  const lambda = thermalConductivityWmK(tK, isSC, sampleIndex, fieldOe);
  return (powerW * TAP_GAP_M) / (lambda * SAMPLE_CROSS_SECTION_M2);
}

// ── Unified measurement resolver ─────────────────────────────────────────
/**
 * Turns a raw frame / recorded point into one consistent set of quantities.
 *
 * Accepted aliases: temperatureK|t, fieldOe|field, powerW|power, deltaTK|deltaT,
 * rho|resistivityOhmCm (Ω·cm), resistanceOhm|sampleResistanceOhm, state ("SC"/"N") or
 * isSuperconducting.
 *
 * ctx: { sampleIndex, heaterOn, gradientTempK, breakawayTempK, solenoidCurrentA, trustBackend }
 *
 * Guarantees (also in the superconducting state):
 *   - H is never replaced by 0: H = k·I unless the stream carries a positive field.
 *   - P comes from the heater supply; a streamed 0 cannot override a running heater.
 *   - ΔT = P·l/(λ_s·S) > 0 whenever P > 0.
 *   - R = ρ = 0 when superconducting.
 * Returns null when the temperature is missing.
 */
export function resolveMeasurement(raw, ctx = {}) {
  if (!raw || typeof raw !== "object") return null;
  const t = firstFinite(raw.temperatureK, raw.t);
  if (t === undefined) return null;

  const idx = ctx.sampleIndex ?? 0;
  const breakawayTempK = ctx.breakawayTempK ?? BREAKAWAY_HEATER_TEMP_K;
  const rhoRaw = firstFinite(raw.rho, raw.resistivityOhmCm);
  // An explicit rho marks a backend that already streams the HTSC series.
  const useBackend = (ctx.trustBackend ?? BACKEND_SAMPLE_MODEL) || rhoRaw !== undefined;

  // H: independent variable
  const fieldRaw = firstFinite(raw.fieldOe, raw.field);
  const fieldOe = fieldRaw > 0 ? fieldRaw : solenoidFieldOe(ctx.solenoidCurrentA);

  // State
  let sc = isSuperconducting(fieldOe, t, idx);
  if (useBackend) {
    if (typeof raw.isSuperconducting === "boolean") sc = raw.isSuperconducting;
    else if (raw.state === "SC" || raw.state === "N") sc = raw.state === "SC";
  }

  // Resistivity / resistance
  let rho = sampleResistivityOhmCm(t, fieldOe, idx);
  if (rhoRaw !== undefined) rho = rhoRaw;
  else if (useBackend) {
    const r = firstFinite(raw.resistanceOhm, raw.sampleResistanceOhm);
    if (r !== undefined) rho = resistivityOhmCm(r);
  }
  if (sc) rho = 0;
  const overload = !sc && isOverload(rho);
  const resistanceOhm = overload ? NaN : resistanceFromResistivityOhm(rho);

  // Power, λ and ΔT: set by the supply and the sample's λ_s - not by the state flag.
  const supply = gradientHeaterSupply(ctx.gradientTempK, breakawayTempK, ctx.heaterOn !== false);
  const powerRaw = firstFinite(raw.powerW, raw.power);
  const powerW = useBackend && powerRaw > 0 ? powerRaw : supply.powerW;

  const lambdaRaw = firstFinite(raw.lambdaWmK);
  const lambdaWmK = useBackend && lambdaRaw > 0 ? lambdaRaw : thermalConductivityWmK(t, sc, idx, fieldOe);

  const deltaRaw = firstFinite(raw.deltaTK, raw.deltaT);
  const deltaTK =
    useBackend && deltaRaw > 0 ? deltaRaw : powerW > 0 ? (powerW * TAP_GAP_M) / (lambdaWmK * SAMPLE_CROSS_SECTION_M2) : 0;

  const hcRaw = firstFinite(raw.criticalFieldOe);
  return {
    temperatureK: t,
    fieldOe,
    superconducting: sc,
    state: sc ? "SC" : "N",
    overload,
    resistivityOhmCm: overload ? NaN : rho,
    resistanceOhm,
    powerW,
    heaterVoltageV: supply.voltageV,
    heaterCurrentA: supply.currentA,
    lambdaWmK,
    deltaTK,
    thermocoupleUV: THERMOCOUPLE_UV_PER_K * deltaTK,
    criticalFieldOe: useBackend && hcRaw !== undefined ? hcRaw : criticalFieldOe(t, idx),
    modelled: !useBackend,
  };
}
