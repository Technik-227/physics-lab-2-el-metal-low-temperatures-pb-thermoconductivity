import { create } from "zustand";
import { PHASE, T_MIN_K, T_MAX_K, DEFAULT_SWEEP_STEP_K, DEFAULT_SWEEP_DWELL_S } from "./constants";

let nextManualPointId = -1;

const RESET_TELEMETRY = {
  temperatureK: T_MIN_K,
  targetTemperatureK: T_MIN_K,
  fieldOe: 0,
  criticalFieldOe: 0,
  isSuperconducting: true,
  gradientHeaterOn: false,
  gradientPowerMW: 4,
  breakawayHeaterOn: false,
  breakawayPowerMW: 0,
  solenoidCurrentA: 0,
  deltaTK: 0,
  lambdaWmK: 0,
  thermocoupleUV: 0,
  thermometerOhm: 0,
  thermometerCurrentUA: 10,
  voltmeterV727mV: 0,
  voltmeterV734mV: 0,
  voltmeterV238uV: 0,
  sweepActive: false,
  elapsedTime: 0,
  phase: PHASE.IDLE,
};

export const useThermalStore = create((set, get) => ({
  language: "en",
  setLanguage: (language) => set({ language }),

  ...RESET_TELEMETRY,

  dataset: [],
  liveHistory: [],

  connectionStatus: "closed",
  reconnectInfo: { attempt: 0, max: 0 },

  // Client-side local parameter state modifiers
  setTargetTemperatureK: (targetTemperatureK) => set({ targetTemperatureK }),
  setGradientHeater: (on, powerMW) =>
    set((s) => ({
      gradientHeaterOn: on !== undefined ? on : s.gradientHeaterOn,
      gradientPowerMW: powerMW !== undefined ? powerMW : s.gradientPowerMW,
    })),
  setBreakawayHeater: (on, powerMW) =>
    set((s) => ({
      breakawayHeaterOn: on !== undefined ? on : s.breakawayHeaterOn,
      breakawayPowerMW: powerMW !== undefined ? powerMW : s.breakawayPowerMW,
    })),
  setSolenoidCurrentA: (solenoidCurrentA) => set({ solenoidCurrentA }),

  applyServerFrame: (frame) =>
    set((s) => ({
      temperatureK: frame.temperatureK,
      // Retain user setting locally if server returns idle frames
      targetTemperatureK: s.phase === PHASE.IDLE ? s.targetTemperatureK : frame.targetTemperatureK,
      fieldOe: frame.fieldOe,
      criticalFieldOe: frame.criticalFieldOe,
      isSuperconducting: frame.isSuperconducting,
      gradientHeaterOn: s.phase === PHASE.IDLE ? s.gradientHeaterOn : frame.gradientHeaterOn,
      gradientPowerMW: s.phase === PHASE.IDLE ? s.gradientPowerMW : frame.gradientPowerMW,
      breakawayHeaterOn: s.phase === PHASE.IDLE ? s.breakawayHeaterOn : frame.breakawayHeaterOn,
      breakawayPowerMW: s.phase === PHASE.IDLE ? s.breakawayPowerMW : frame.breakawayPowerMW,
      solenoidCurrentA: s.phase === PHASE.IDLE ? s.solenoidCurrentA : frame.solenoidCurrentA,
      deltaTK: frame.deltaTK,
      lambdaWmK: frame.lambdaWmK,
      thermocoupleUV: frame.thermocoupleUV,
      thermometerOhm: frame.thermometerOhm,
      thermometerCurrentUA: frame.thermometerCurrentUA,
      voltmeterV727mV: frame.voltmeterV727mV,
      voltmeterV734mV: frame.voltmeterV734mV,
      voltmeterV238uV: frame.voltmeterV238uV,
      sweepActive: frame.sweepActive,
      elapsedTime: frame.timeS,
      phase: frame.phase,
      liveHistory: [...s.liveHistory.slice(-1199), frame],
    })),

  addRecordedPoint: (point) =>
    set((s) => ({ dataset: [...s.dataset, { ...point, source: "sweep" }] })),

  recordPoint: () => {
    const s = get();
    if (s.lambdaWmK <= 0) return;
    const point = {
      id: nextManualPointId--,
      temperatureK: s.temperatureK,
      powerMW: s.gradientHeaterOn ? s.gradientPowerMW : 0,
      deltaTK: s.deltaTK,
      lambdaWmK: s.lambdaWmK,
      state: s.isSuperconducting ? "SC" : "N",
      source: "manual",
    };
    set({ dataset: [...s.dataset, point] });
  },

  clearDataset: () => set({ dataset: [] }),
  removePoint: (id) => set((s) => ({ dataset: s.dataset.filter((p) => p.id !== id) })),

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setReconnectInfo: (reconnectInfo) => set({ reconnectInfo }),

  reset: () => set({ ...RESET_TELEMETRY, dataset: [], liveHistory: [] }),

  buildStartSweepPayload: () => {
    const s = get();
    return {
      fromK: T_MIN_K,
      toK: T_MAX_K,
      stepK: DEFAULT_SWEEP_STEP_K,
      dwellS: DEFAULT_SWEEP_DWELL_S,
      targetTemperatureK: s.targetTemperatureK,
      gradientHeaterOn: s.gradientHeaterOn,
      gradientPowerMW: s.gradientPowerMW,
      breakawayHeaterOn: s.breakawayHeaterOn,
      breakawayPowerMW: s.breakawayPowerMW,
      solenoidCurrentA: s.solenoidCurrentA,
    };
  },
}));