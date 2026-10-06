import {
  HC0_OE,
  SAMPLES,
  SAMPLE_CROSS_SECTION_M2,
  SAMPLE_RADIUS_CM,
  TAP_GAP_M,
  TAP_GAP_CM,
  T_MIN_K,
  T_STEP_K,
  TOTAL_POINTS,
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

/** Hc(T) = Hc0 (1 - (T/Tc)^2) below the sample's Tc, 0 otherwise. */
export function criticalFieldOe(tK, sampleIndex = 0) {
  const tc0 = sampleParams(sampleIndex).tc0;
  if (!(tc0 > 0) || !(tK < tc0)) return 0;
  const r = Math.max(0, tK) / tc0;
  return Math.max(0, HC0_OE * (1 - r * r));
}

/**
 * Superconducting state label: T below the (field-shifted) transition midpoint Tc(H), where the
 * logistic switch S(T) < 1/2. Samples with Tc = 0 K (Curve 8) never superconduct. rho itself is
 * NOT forced to 0: it follows rho = S(T) * rho_normal(T) exactly.
 */
export function isSuperconducting(fieldOe, tK, sampleIndex = 0) {
  const tc = zeroResistanceTemperatureK(fieldOe, sampleIndex);
  return tc > 0 && tK < tc;
}

// ── Electrical resistivity rho(T) = R · A / l ─────────────────────────────
// Sample dimensions in cm: A = pi r^2, l = tap separation.
export const AREA_CM2 = Math.PI * SAMPLE_RADIUS_CM * SAMPLE_RADIUS_CM;
/** Geometry factor A/l in cm  (R [Ω] × A/l [cm] = ρ [Ω·cm]). */
export const GEOMETRY_FACTOR_CM = AREA_CM2 / TAP_GAP_CM;

/** Converts a resistance between the taps to resistivity in Ω·cm:  ρ = R · A / l. */
export function resistivityOhmCm(resistanceOhm) {
  return resistanceOhm * GEOMETRY_FACTOR_CM;
}
export const computeRhoOhmCm = resistivityOhmCm;

/** Converts a resistivity (Ω·cm) to the resistance between the taps. */
export function resistanceFromResistivityOhm(rhoOhmCm) {
  return rhoOhmCm / GEOMETRY_FACTOR_CM;
}

/**
 * Superconducting transition switch  S(T; Tc, ΔT) = 1 / (1 + exp(-(T - Tc)/ΔT)).
 * S = 1 for Tc <= 0 (non-superconducting curve). Evaluated in the overflow-free form, so a
 * very narrow transition far from Tc can never produce Infinity / NaN.
 */
export function transitionSwitch(tK, tcK, widthK) {
  if (!(tcK > 0)) return 1;
  const w = Math.max(isNum(widthK) ? widthK : 0, 0.1);
  const x = (tK - tcK) / w;
  if (x >= 0) return 1 / (1 + Math.exp(-x));
  const e = Math.exp(x);
  return e / (1 + e);
}

/** rho_normal(T) = rho0 + a*T + b*exp(-T/t0), in mΩ·cm (the unit of the SAMPLES table). */
export function normalResistivityMOhmCm(tK, sampleIndex = 0) {
  const s = sampleParams(sampleIndex);
  const t = Math.max(isNum(tK) ? tK : 0, 0);
  const loc = s.b > 0 && s.t0 > 0 ? s.b * Math.exp(-t / s.t0) : 0;
  return s.rho0 + s.a * t + loc;
}

/** Normal-state resistivity (Ω·cm): the mΩ·cm model value converted for back-end storage. */
export function normalResistivityOhmCm(tK, sampleIndex = 0) {
  return normalResistivityMOhmCm(tK, sampleIndex) * 1e-3;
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
 * Sample resistivity (Ω·cm):  ρ(T) = S(T; Tc(H), ΔT(H)) · ρ_normal(T).
 * The field shifts Tc by sqrt(1 - H/Hc0) and narrows the transition (never below 10 % of ΔT).
 * MUST match sampleResistivityOhmCm in thermal.go.
 */
export function sampleResistivityOhmCm(tK, fieldOe = 0, sampleIndex = 0) {
  const k = fieldScale(fieldOe);
  const s = sampleParams(sampleIndex);
  const t = isNum(tK) ? tK : 0;
  return transitionSwitch(t, s.tc0 * k, s.width * Math.max(k, 0.1)) * normalResistivityOhmCm(t, sampleIndex);
}

/** True when the resistance meter would be over its range (the point cannot be plotted). */
export function isOverload(rhoOhmCm) {
  return isNum(rhoOhmCm) && rhoOhmCm > RHO_COMPLIANCE_OHM_CM;
}

/** Modelled sample resistance R = ρ / G (NaN on instrument overload). */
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
 *   - ρ follows ρ = S(T)·ρ_normal(T); the SC state flag never zeroes it.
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
  const overload = isOverload(rho);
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


// ── Back-end protocol: "x:v1#v2#…#v100"  ->  "y:v1#v2#…#v100" ──────────────────────────
/** The 100 sampled temperatures 0, 3, 6, …, 297 K. */
export function buildTemperatureGrid() {
  return Array.from({ length: TOTAL_POINTS }, (_, i) => T_MIN_K + i * T_STEP_K);
}

/** Outbound payload (front end -> Go): "x:0.0#3.0#6.0#…#297.0". */
export function serializeXPoints(xArray) {
  return "x:" + xArray.map((v) => v.toFixed(1)).join("#");
}

// Returns the text after "<key>:" of the first line that starts with it, or null.
function channelBody(payload, key) {
  if (typeof payload !== "string") return null;
  for (const raw of payload.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith(key + ":")) return line.slice(key.length + 1);
  }
  return null;
}

function parseChannel(payload, key, count) {
  const body = channelBody(payload, key);
  if (body === null) return null;
  const tokens = body.split("#");
  if (tokens.length !== count) return null;
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const tok = tokens[i].trim();
    if (tok === "NaN" || tok === "nan" || tok === "+Inf" || tok === "-Inf" || tok === "Inf") {
      out[i] = NaN; // instrument overload: keeps its slot, so the other points never shift
      continue;
    }
    const v = tok === "" ? NaN : Number(tok);
    if (Number.isNaN(v)) return null; // malformed -> reject the whole payload
    out[i] = v;
  }
  return out;
}

/**
 * Inbound payload (Go -> front end): "y:v1#…#v100" -> Float array of exactly 100 values.
 * Atomic: any wrong length / malformed token yields [] (nothing is half-applied). "NaN"
 * (meter overload) is kept in place as NaN so no step is dropped or shifted.
 */
export function parseYPayload(payloadString, count = TOTAL_POINTS) {
  return parseChannel(payloadString, "y", count) || [];
}

/** Optional per-point channels of the same format: h_oe, p_w, dt_k (numbers) and state. */
export function parseAuxPayload(aux, count = TOTAL_POINTS) {
  const out = { h_oe: null, p_w: null, dt_k: null, state: null };
  if (typeof aux !== "string") return out;
  out.h_oe = parseChannel(aux, "h_oe", count);
  out.p_w = parseChannel(aux, "p_w", count);
  out.dt_k = parseChannel(aux, "dt_k", count);
  const st = channelBody(aux, "state");
  if (st !== null) {
    const arr = st.split("#").map((s) => s.trim());
    if (arr.length === count) out.state = arr;
  }
  return out;
}

/**
 * Turns a parsed y payload (+ optional aux channels) into the 100 stored points of a run.
 * Values are taken exactly as streamed (no forced zeros): rho = S(T)·rho_normal(T).
 */
export function curvePointsFromBuffer(xs, ys, aux, ctx = {}) {
  const idx = ctx.sampleIndex ?? 0;
  const fallbackField = isNum(ctx.fieldOe) ? ctx.fieldOe : 0;
  const stamp = ctx.idPrefix ?? "c";
  return xs.map((t, i) => {
    const raw = ys[i];
    const field = aux?.h_oe && isNum(aux.h_oe[i]) ? aux.h_oe[i] : fallbackField;
    const sc = aux?.state ? aux.state[i] === "SC" : isSuperconducting(field, t, idx);
    const overload = !isNum(raw);
    const rho = raw;
    const lambda = thermalConductivityWmK(t, sc, idx, field);
    const power = aux?.p_w && isNum(aux.p_w[i]) ? aux.p_w[i] : 0;
    const dT = aux?.dt_k && isNum(aux.dt_k[i]) ? aux.dt_k[i] : 0;
    return {
      id: `${stamp}${i}`,
      temperatureK: t,
      fieldOe: field,
      resistivityOhmCm: overload ? NaN : rho,
      resistanceOhm: overload ? NaN : resistanceFromResistivityOhm(rho),
      powerW: power,
      deltaTK: dT,
      lambdaWmK: lambda,
      state: sc ? "SC" : "N",
      overload,
      resistanceEstimated: false,
      source: "sweep",
    };
  });
}
