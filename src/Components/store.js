import { create } from "zustand";
import {
  PHASE,
  SWEEP_MODE,
  DEFAULT_TEMPERATURE_K,
  TEMPERATURES_K,
  SAFE_RAMP_RATE_A_PER_S,
  DEFAULT_RAMP_RATE_A_PER_S,
  DEFAULT_FIELD_STEP_KOE,
  MIN_FIELD_STEP_KOE,
  QUENCH_LOCKOUT_S,
} from "./constants";

let nextPointId = 1;

const RESET_KINEMATICS = {
  fieldKOe: 0,
  currentA: 0,
  elapsedTime: 0,
  voltageUxMV: 0,
  voltageUnMV: 0,
  resistivityRho: 0,
  resistivityBg: 0,
};

export const useSimStore = create((set, get) => ({
  language: "en",
  setLanguage: (language) => set({ language }),

  phase: PHASE.IDLE,
  temperatureK: DEFAULT_TEMPERATURE_K,
  rampRateAPerS: DEFAULT_RAMP_RATE_A_PER_S,
  fieldStepKOe: DEFAULT_FIELD_STEP_KOE,
  sweepMode: SWEEP_MODE.CONTINUOUS,

  ...RESET_KINEMATICS,

  quenchLockoutUntil: null,

  dataset: [],
  liveHistory: [],

  connectionStatus: "closed",
  reconnectInfo: { attempt: 0, max: 0 },

  setParam: (key, value) => set({ [key]: value }),

  isQuenchLocked: () => {
    const until = get().quenchLockoutUntil;
    return until != null && Date.now() < until;
  },

  setTemperature: (t) => {
    const s = get();
    if (s.phase !== PHASE.IDLE || !TEMPERATURES_K.includes(t)) return;
    set({ temperatureK: t });
  },

  setRampRate: (rate) => set({ rampRateAPerS: Math.max(0.01, Math.min(rate, SAFE_RAMP_RATE_A_PER_S)) }),

  setFieldStep: (step) => set({ fieldStepKOe: Math.max(MIN_FIELD_STEP_KOE, Math.min(step, 0.5)) }),

  setSweepMode: (mode) => {
    const s = get();
    if (s.phase !== PHASE.IDLE) return;
    set({ sweepMode: mode });
  },

  startSweep: () => {
    const s = get();
    if (s.phase !== PHASE.IDLE || s.isQuenchLocked()) return false;
    set({ phase: PHASE.RAMPING, ...RESET_KINEMATICS, dataset: [], liveHistory: [] });
    return true;
  },

  tick: (frame) =>
    set((s) => ({
      phase: frame.phase,
      fieldKOe: frame.fieldKOe,
      currentA: frame.currentA,
      elapsedTime: frame.timestamp,
      voltageUxMV: frame.voltageUxMV,
      voltageUnMV: frame.voltageUnMV,
      resistivityRho: frame.resistivityRho,
      resistivityBg: frame.resistivityBg,
      liveHistory: [...s.liveHistory.slice(-1199), frame],
    })),

  recordPoint: () => {
    const s = get();
    if (s.fieldKOe <= 0) return;
    const point = {
      id: nextPointId++,
      fieldKOe: s.fieldKOe,
      invFieldKOe: 1 / s.fieldKOe,
      voltageUxMV: s.voltageUxMV,
      resistivityRho: s.resistivityRho,
      resistivityBg: s.resistivityBg,
      temperatureK: s.temperatureK,
    };
    set({ dataset: [...s.dataset, point] });
  },

  triggerQuenchWarning: () =>
    set({
      phase: PHASE.QUENCH_WARNING,
      quenchLockoutUntil: Date.now() + QUENCH_LOCKOUT_S * 1000,
    }),

  clearQuench: () => {
    const s = get();
    if (s.isQuenchLocked()) return false;
    set({ phase: PHASE.IDLE, ...RESET_KINEMATICS, quenchLockoutUntil: null });
    return true;
  },

  reset: () => set({ phase: PHASE.IDLE, ...RESET_KINEMATICS, dataset: [], liveHistory: [] }),
  clearDataset: () => set({ dataset: [] }),
  removePoint: (id) => set((s) => ({ dataset: s.dataset.filter((p) => p.id !== id) })),

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setReconnectInfo: (reconnectInfo) => set({ reconnectInfo }),
  applyServerFrame: (frame) => get().tick(frame),

  buildSetTempPayload: () => ({ temperatureK: get().temperatureK }),
  buildSetCurrentPayload: (currentA) => ({ currentA }),
  buildStartSweepPayload: () => ({
    temperatureK: get().temperatureK,
    rampRateAPerS: get().rampRateAPerS,
    mode: get().sweepMode,
    fieldStepKOe: get().fieldStepKOe,
  }),
}));