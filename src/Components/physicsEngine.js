import {
  KB,
  E_CHARGE,
  HBAR,
  ME,
  RHO0_OHM_CM,
  ALPHA_BG,
  FERMI_POCKETS,
  DINGLE_TEMPERATURE_K,
  SOLENOID_OE_PER_AMP,
  MAX_FIELD_KOE,
  SAMPLE_CURRENT_MA,
  PHASE,
  SWEEP_MODE,
} from "./constants";

const KOE_TO_OE = 1000;

export function backgroundResistivity(H_kOe, rho0 = RHO0_OHM_CM, alpha = ALPHA_BG) {
  return rho0 + alpha * H_kOe * H_kOe;
}

function thermalFactor(H_kOe, T_K, mC_me) {
  if (H_kOe <= 0 || T_K <= 0) return 0;
  const H_Oe = H_kOe * KOE_TO_OE;
  const mC = mC_me * ME;
  const X = (2 * Math.PI * Math.PI * KB * T_K * mC) / (E_CHARGE * HBAR * H_Oe);
  if (X > 30) return 0;
  return X / Math.sinh(X);
}

function dingleFactor(H_kOe, mC_me, dingleT_K) {
  if (H_kOe <= 0) return 0;
  const H_Oe = H_kOe * KOE_TO_OE;
  const mC = mC_me * ME;
  const exponent = (2 * Math.PI * Math.PI * KB * dingleT_K * mC) / (E_CHARGE * HBAR * H_Oe);
  return Math.exp(-exponent);
}

export function oscillatoryFraction(H_kOe, T_K, pockets = FERMI_POCKETS, dingleT_K = DINGLE_TEMPERATURE_K) {
  if (H_kOe <= 0) return 0;
  let sum = 0;
  for (const pocket of pockets) {
    const R_T = thermalFactor(H_kOe, T_K, pocket.mC_me);
    const R_D = dingleFactor(H_kOe, pocket.mC_me, dingleT_K);
    const phaseTerm = Math.cos((2 * Math.PI * pocket.F_kOe) / H_kOe - pocket.phase);
    sum += pocket.C * R_T * R_D * phaseTerm;
  }
  return sum;
}

export function totalResistivity(H_kOe, T_K, pockets = FERMI_POCKETS, dingleT_K = DINGLE_TEMPERATURE_K) {
  const rhoBg = backgroundResistivity(H_kOe);
  const fraction = oscillatoryFraction(H_kOe, T_K, pockets, dingleT_K);
  return rhoBg * (1 + fraction);
}

export function fieldFromCurrent(I_A) {
  return (I_A * SOLENOID_OE_PER_AMP) / KOE_TO_OE;
}
export function currentFromField(H_kOe) {
  return (H_kOe * KOE_TO_OE) / SOLENOID_OE_PER_AMP;
}

function noise(scale) {
  return (Math.random() - 0.5) * 2 * scale;
}

export function createSweepState({ temperatureK, rampRateAPerS, mode = SWEEP_MODE.CONTINUOUS, fieldStepKOe }) {
  return {
    mode,
    temperatureK,
    rampRateAPerS,
    fieldStepKOe,
    currentA: 0,
    fieldKOe: 0,
    t: 0,
    phase: PHASE.RAMPING,
    quenched: false,
  };
}

export function stepSweep(state, dt) {
  if (state.phase === PHASE.QUENCH_WARNING) return state;

  state.t += dt;

  if (state.mode === SWEEP_MODE.CONTINUOUS) {
    state.currentA += state.rampRateAPerS * dt;
  }

  state.fieldKOe = fieldFromCurrent(state.currentA);

  if (state.fieldKOe >= MAX_FIELD_KOE) {
    state.fieldKOe = MAX_FIELD_KOE;
    state.currentA = currentFromField(MAX_FIELD_KOE);
    state.phase = PHASE.MEASURING;
  } else if (state.fieldKOe > 0) {
    state.phase = PHASE.MEASURING;
  }

  return state;
}

export function advanceDiscreteStep(state) {
  if (state.phase === PHASE.QUENCH_WARNING) return state;
  const nextField = Math.min(state.fieldKOe + state.fieldStepKOe, MAX_FIELD_KOE);
  state.fieldKOe = nextField;
  state.currentA = currentFromField(nextField);
  state.phase = PHASE.MEASURING;
  return state;
}

export function triggerQuench(state) {
  state.phase = PHASE.QUENCH_WARNING;
  state.quenched = true;
  return state;
}

const VOLTAGE_NOISE_MV = 0.004;

export function snapshotFrame(state) {
  const rho = totalResistivity(state.fieldKOe, state.temperatureK);
  const rhoBg = backgroundResistivity(state.fieldKOe);

  const uxMV = rho * SAMPLE_CURRENT_MA * 0.1 + noise(VOLTAGE_NOISE_MV);
  const unMV = rhoBg * SAMPLE_CURRENT_MA * 0.1 * 0.15 + noise(VOLTAGE_NOISE_MV * 0.5);

  return {
    timestamp: state.t,
    phase: state.phase,
    fieldKOe: state.fieldKOe,
    currentA: state.currentA,
    temperatureK: state.temperatureK,
    voltageUxMV: uxMV,
    voltageUnMV: unMV,
    resistivityRho: rho,
    resistivityBg: rhoBg,
  };
}