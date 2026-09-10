import { create } from "zustand";
import { PHASE, T_MIN_K, T_MAX_K, DEFAULT_SWEEP_STEP_K, DEFAULT_SWEEP_DWELL_S } from "./constants";

let nextManualPointId = -1; // negative ids so manual points never collide with backend-assigned ids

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

  dataset: [], // recorded {id, temperatureK, powerMW, deltaTK, lambdaWmK, state}
  liveHistory: [],

  connectionStatus: "closed",
  reconnectInfo: { attempt: 0, max: 0 },

  // ── Telemetry ingestion (called by useThermalSocket on EVT_DATA) ──────
  applyServerFrame: (frame) =>
    set((s) => ({
      temperatureK: frame.temperatureK,
      targetTemperatureK: frame.targetTemperatureK,
      fieldOe: frame.fieldOe,
      criticalFieldOe: frame.criticalFieldOe,
      isSuperconducting: frame.isSuperconducting,
      gradientHeaterOn: frame.gradientHeaterOn,
      gradientPowerMW: frame.gradientPowerMW,
      breakawayHeaterOn: frame.breakawayHeaterOn,
      breakawayPowerMW: frame.breakawayPowerMW,
      solenoidCurrentA: frame.solenoidCurrentA,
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

  // Manual point capture, reading whatever is currently in the live
  // telemetry fields — mirrors the SdH lab's recordPoint() pattern so a
  // student can log a reading at any moment, not just during an auto-sweep.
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

  // ── Command payload builders (consumed by useThermalSocket) ───────────
  buildSetBaseTempPayload: (temperatureK) => ({ temperatureK }),
  buildSetGradientHeaterPayload: (on, powerMW) => ({ on, powerMW: powerMW ?? get().gradientPowerMW }),
  buildSetBreakawayHeaterPayload: (on, powerMW) => ({ on, powerMW: powerMW ?? get().breakawayPowerMW }),
  buildSetSolenoidCurrentPayload: (currentA) => ({ currentA }),
  buildStartSweepPayload: () => ({
    fromK: T_MIN_K,
    toK: T_MAX_K,
    stepK: DEFAULT_SWEEP_STEP_K,
    dwellS: DEFAULT_SWEEP_DWELL_S,
  }),
}));