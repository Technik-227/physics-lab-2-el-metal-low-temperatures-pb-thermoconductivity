import { create } from "zustand";
import {
  PHASE,
  CMD,
  T_MIN_K,
  T_MAX_K,
  DEFAULT_SWEEP_STEP_K,
  DEFAULT_SWEEP_DWELL_S,
<<<<<<< HEAD
  GRADIENT_HEATER_MIN_TEMP_K,
  GRADIENT_HEATER_MAX_TEMP_K,
  DEFAULT_GRADIENT_HEATER_TEMP_K,
  BREAKAWAY_HEATER_TEMP_K,
  APPLIED_SOLENOID_CURRENT_A,
  ECHO_HOLD_MS,
  RUN_COUNT,
  RUN_COLORS,
  BACKEND_SAMPLE_MODEL,
} from "./constants";
import { resolveMeasurement, solenoidFieldOe } from "./physicsEngine";
=======
  MAX_GRADIENT_POWER_MW,
  MAX_BREAKAWAY_POWER_MW,
  MAX_SOLENOID_CURRENT_A,
  ECHO_HOLD_MS,
} from "./constants";

let transportSend = null;
let outbox = [];
const MAX_OUTBOX = 64;

const COALESCABLE = new Set([
  CMD.SET_BASE_TEMP,
  CMD.SET_GRADIENT_HEATER,
  CMD.SET_BREAKAWAY_HEATER,
  CMD.SET_SOLENOID_CURRENT,
  CMD.SYNC_STATE,
]);

function enqueue(type, payload) {
  if (COALESCABLE.has(type)) {
    const existing = outbox.findIndex((m) => m.type === type);
    if (existing !== -1) {
      outbox[existing] = { type, payload };
      return;
    }
  }
  outbox.push({ type, payload });
  if (outbox.length > MAX_OUTBOX) outbox = outbox.slice(-MAX_OUTBOX);
}

function emit(type, payload) {
  if (transportSend && transportSend(type, payload)) return true;
  enqueue(type, payload);
  return false;
}

function flushOutbox() {
  if (!transportSend || outbox.length === 0) return;
  const pending = outbox;
  outbox = [];
  for (const msg of pending) {
    if (!transportSend(msg.type, msg.payload)) {
      enqueue(msg.type, msg.payload);
      break;
    }
  }
}

const holds = new Map();

function touchField(field) {
  const prev = holds.get(field);
  holds.set(field, {
    until: Date.now() + ECHO_HOLD_MS,
    locked: prev ? prev.locked : false,
  });
}

function lockField(field) {
  const prev = holds.get(field) || { until: 0 };
  holds.set(field, { ...prev, locked: true });
}

function unlockField(field) {
  holds.set(field, { until: Date.now() + ECHO_HOLD_MS, locked: false });
}

function isHeld(field) {
  const h = holds.get(field);
  if (!h) return false;
  return h.locked || Date.now() < h.until;
}

const PARAM_FIELDS = [
  "targetTemperatureK",
  "gradientHeaterOn",
  "gradientPowerMW",
  "breakawayHeaterOn",
  "breakawayPowerMW",
  "solenoidCurrentA",
];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function num(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function bool(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function normalizePhase(value, fallback) {
  if (typeof value !== "string") return fallback;
  const upper = value.toUpperCase();
  return PHASE[upper] ? upper : fallback;
}
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)

let transportSend = null;
let outbox = [];
const MAX_OUTBOX = 64;

const COALESCABLE = new Set([
  CMD.SET_BASE_TEMP,
  CMD.SET_GRADIENT_HEATER,
  CMD.SET_BREAKAWAY_HEATER,
  CMD.SYNC_STATE,
]);

function enqueue(type, payload) {
  if (COALESCABLE.has(type)) {
    const existing = outbox.findIndex((m) => m.type === type);
    if (existing !== -1) {
      outbox[existing] = { type, payload };
      return;
    }
  }
  outbox.push({ type, payload });
  if (outbox.length > MAX_OUTBOX) outbox = outbox.slice(-MAX_OUTBOX);
}

function emit(type, payload) {
  if (transportSend && transportSend(type, payload)) return true;
  enqueue(type, payload);
  return false;
}

function flushOutbox() {
  if (!transportSend || outbox.length === 0) return;
  const pending = outbox;
  outbox = [];
  for (const msg of pending) {
    if (!transportSend(msg.type, msg.payload)) {
      enqueue(msg.type, msg.payload);
      break;
    }
  }
}

const holds = new Map();

function touchField(field) {
  const prev = holds.get(field);
  holds.set(field, {
    until: Date.now() + ECHO_HOLD_MS,
    locked: prev ? prev.locked : false,
  });
}

function lockField(field) {
  const prev = holds.get(field) || { until: 0 };
  holds.set(field, { ...prev, locked: true });
}

function unlockField(field) {
  holds.set(field, { until: Date.now() + ECHO_HOLD_MS, locked: false });
}

function isHeld(field) {
  const h = holds.get(field);
  if (!h) return false;
  return h.locked || Date.now() < h.until;
}

const PARAM_FIELDS = ["gradientHeaterOn", "gradientTempK", "breakawayHeaterOn"];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function num(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function bool(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function normalizePhase(value, fallback) {
  if (typeof value !== "string") return fallback;
  const upper = value.toUpperCase();
  return PHASE[upper] ? upper : fallback;
}

// ── Multi-run helpers ────────────────────────────────────────────────────
// Run = { id, name, color, active, points }
//   active === true  -> the run is visible on the charts / laptop screen.
//   activeRunIndex   -> the run that receives newly recorded points.
function createRuns() {
  return Array.from({ length: RUN_COUNT }, (_, i) => ({
    id: i + 1,
    name: `Run ${i + 1}`,
    sampleIndex: i, // run i measures sample i of the HTSC series
    color: RUN_COLORS[i % RUN_COLORS.length],
    active: true,
    points: [],
  }));
}

const isValidRunIndex = (i) => Number.isInteger(i) && i >= 0 && i < RUN_COUNT;

function updateRun(runs, index, fn) {
  return runs.map((r, i) => (i === index ? fn(r) : r));
}

// Sample the live readout / next recorded point belongs to: the run pinned at sweep start
// while a sweep is running, otherwise the run that receives manual points.
function currentSampleIndex(s, sweepActive = s.sweepActive) {
  return sweepActive && isValidRunIndex(s.sweepRunIndex) ? s.sweepRunIndex : s.activeRunIndex;
}

// Context for resolveMeasurement(): everything that is NOT in the raw frame / point.
function measurementContext(s, sampleIndex, heater = s) {
  return {
    sampleIndex,
    heaterOn: heater.gradientHeaterOn,
    gradientTempK: heater.gradientTempK,
    breakawayTempK: BREAKAWAY_HEATER_TEMP_K,
    solenoidCurrentA: APPLIED_SOLENOID_CURRENT_A,
    trustBackend: BACKEND_SAMPLE_MODEL,
  };
}

let pointSeq = 0;
const nextPointId = () => `${Date.now()}-${pointSeq++}`;

// Resolved quantities -> the point object stored in a run (and drawn / exported).
function toPointEntry(m, extra) {
  return {
    temperatureK: m.temperatureK,
    fieldOe: m.fieldOe,
    resistanceOhm: m.resistanceOhm,
    resistivityOhmCm: m.resistivityOhmCm,
    powerW: m.powerW,
    deltaTK: m.deltaTK,
    lambdaWmK: m.lambdaWmK,
    state: m.state,
    overload: m.overload,
    resistanceEstimated: m.modelled,
    ...extra,
  };
}

const RESET_TELEMETRY = {
  temperatureK: T_MIN_K,
  targetTemperatureK: T_MIN_K,
  effectiveTargetK: T_MIN_K,
<<<<<<< HEAD
  fieldOe: solenoidFieldOe(),
=======
  fieldOe: 0,
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)
  criticalFieldOe: 0,
  isSuperconducting: true,
  overload: false,
  gradientHeaterOn: false,
  gradientTempK: DEFAULT_GRADIENT_HEATER_TEMP_K,
  breakawayHeaterOn: false,
  breakawayTempK: BREAKAWAY_HEATER_TEMP_K,
  solenoidCurrentA: APPLIED_SOLENOID_CURRENT_A,
  deltaTK: 0,
  powerW: 0,
  resistanceOhm: 0,
  lambdaWmK: 0,
  thermocoupleUV: 0,
  thermometerOhm: 0,
  thermometerCurrentUA: 10,
  voltmeterV727mV: 0,
  voltmeterV734mV: 0,
  voltmeterV238uV: 0,
  sweepActive: false,
  sweepProgress: 0,
  elapsedTime: 0,
  phase: PHASE.IDLE,
};

export const useThermalStore = create((set, get) => ({
  language: "en",
  setLanguage: (language) => set({ language }),

  ...RESET_TELEMETRY,

  sweepFromK: T_MIN_K,
  sweepToK: T_MAX_K,
  sweepStepK: DEFAULT_SWEEP_STEP_K,
  sweepDwellS: DEFAULT_SWEEP_DWELL_S,
  setSweepRange: (fromK, toK) =>
    set((s) => ({
      sweepFromK: num(fromK, s.sweepFromK),
      sweepToK: num(toK, s.sweepToK),
    })),

<<<<<<< HEAD
  runs: createRuns(),
  activeRunIndex: 0,
  // Run that the currently running sweep writes into (pinned at sweep start,
  // so switching tables mid-sweep cannot split a sweep across two runs).
  sweepRunIndex: null,
=======
  dataset: [],
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)
  liveHistory: [],

  connectionStatus: "closed",
  reconnectInfo: { attempt: 0, max: 0 },

  setTransport: (sendFn) => {
    transportSend = sendFn;
    flushOutbox();
  },
  clearTransport: () => {
    transportSend = null;
<<<<<<< HEAD
=======
  },

  beginParamDrag: (field) => lockField(field),
  endParamDrag: (field) => unlockField(field),

  setTargetTemperatureK: (value) => {
    const targetTemperatureK = clamp(num(value, T_MIN_K), T_MIN_K, T_MAX_K);
    touchField("targetTemperatureK");
    set({ targetTemperatureK });
    emit(CMD.SET_BASE_TEMP, { temperatureK: targetTemperatureK });
  },

  setGradientHeater: (on, powerMW) => {
    const s = get();
    const gradientHeaterOn = bool(on, s.gradientHeaterOn);
    const gradientPowerMW = clamp(num(powerMW, s.gradientPowerMW), 0, MAX_GRADIENT_POWER_MW);
    touchField("gradientHeaterOn");
    touchField("gradientPowerMW");
    set({ gradientHeaterOn, gradientPowerMW });
    emit(CMD.SET_GRADIENT_HEATER, { on: gradientHeaterOn, powerMW: gradientPowerMW });
  },

  setBreakawayHeater: (on, powerMW) => {
    const s = get();
    const breakawayHeaterOn = bool(on, s.breakawayHeaterOn);
    const breakawayPowerMW = clamp(num(powerMW, s.breakawayPowerMW), 0, MAX_BREAKAWAY_POWER_MW);
    touchField("breakawayHeaterOn");
    touchField("breakawayPowerMW");
    set({ breakawayHeaterOn, breakawayPowerMW });
    emit(CMD.SET_BREAKAWAY_HEATER, { on: breakawayHeaterOn, powerMW: breakawayPowerMW });
  },

  setSolenoidCurrentA: (value) => {
    const solenoidCurrentA = clamp(num(value, 0), 0, MAX_SOLENOID_CURRENT_A);
    touchField("solenoidCurrentA");
    set({ solenoidCurrentA });
    emit(CMD.SET_SOLENOID_CURRENT, { currentA: solenoidCurrentA });
  },

  buildStartSweepPayload: () => {
    const s = get();
    return {
      fromK: s.sweepFromK,
      toK: s.sweepToK,
      stepK: s.sweepStepK,
      dwellS: s.sweepDwellS,
      targetTemperatureK: s.targetTemperatureK,
      gradientHeaterOn: s.gradientHeaterOn,
      gradientPowerMW: s.gradientPowerMW,
      breakawayHeaterOn: s.breakawayHeaterOn,
      breakawayPowerMW: s.breakawayPowerMW,
      solenoidCurrentA: s.solenoidCurrentA,
    };
  },

  startSweep: () => {
    const payload = get().buildStartSweepPayload();
    set({ phase: PHASE.SWEEPING, sweepActive: true });
    return emit(CMD.START_SWEEP, payload);
  },

  stopSweep: () => {
    set({ sweepActive: false });
    return emit(CMD.STOP, {});
  },

  resetRun: () => {
    holds.clear();
    set({ ...RESET_TELEMETRY, liveHistory: [] });
    return emit(CMD.RESET, {});
  },

  syncStateToServer: () => {
    const s = get();
    return emit(CMD.SYNC_STATE, {
      targetTemperatureK: s.targetTemperatureK,
      gradientHeaterOn: s.gradientHeaterOn,
      gradientPowerMW: s.gradientPowerMW,
      breakawayHeaterOn: s.breakawayHeaterOn,
      breakawayPowerMW: s.breakawayPowerMW,
      solenoidCurrentA: s.solenoidCurrentA,
    });
  },

  applyServerFrame: (frame) => {
    if (!frame || typeof frame !== "object") return;

    set((s) => {
      const next = {
        temperatureK: num(frame.temperatureK, s.temperatureK),
        effectiveTargetK: num(frame.effectiveTargetK, s.effectiveTargetK),
        fieldOe: num(frame.fieldOe, s.fieldOe),
        criticalFieldOe: num(frame.criticalFieldOe, s.criticalFieldOe),
        isSuperconducting: bool(frame.isSuperconducting, s.isSuperconducting),
        deltaTK: num(frame.deltaTK, s.deltaTK),
        lambdaWmK: num(frame.lambdaWmK, s.lambdaWmK),
        thermocoupleUV: num(frame.thermocoupleUV, s.thermocoupleUV),
        thermometerOhm: num(frame.thermometerOhm, s.thermometerOhm),
        thermometerCurrentUA: num(frame.thermometerCurrentUA, s.thermometerCurrentUA),
        voltmeterV727mV: num(frame.voltmeterV727mV, s.voltmeterV727mV),
        voltmeterV734mV: num(frame.voltmeterV734mV, s.voltmeterV734mV),
        voltmeterV238uV: num(frame.voltmeterV238uV, s.voltmeterV238uV),
        sweepActive: bool(frame.sweepActive, s.sweepActive),
        sweepProgress: num(frame.sweepProgress, s.sweepProgress),
        sweepFromK: num(frame.sweepFromK, s.sweepFromK),
        sweepToK: num(frame.sweepToK, s.sweepToK),
        sweepStepK: num(frame.sweepStepK, s.sweepStepK),
        sweepDwellS: num(frame.sweepDwellS, s.sweepDwellS),
        elapsedTime: num(frame.timeS, s.elapsedTime),
        phase: normalizePhase(frame.phase, s.phase),
        liveHistory: [...s.liveHistory.slice(-1199), frame],
      };

      const incoming = {
        targetTemperatureK: num(frame.targetTemperatureK, s.targetTemperatureK),
        gradientHeaterOn: bool(frame.gradientHeaterOn, s.gradientHeaterOn),
        gradientPowerMW: num(frame.gradientPowerMW, s.gradientPowerMW),
        breakawayHeaterOn: bool(frame.breakawayHeaterOn, s.breakawayHeaterOn),
        breakawayPowerMW: num(frame.breakawayPowerMW, s.breakawayPowerMW),
        solenoidCurrentA: num(frame.solenoidCurrentA, s.solenoidCurrentA),
      };

      for (const field of PARAM_FIELDS) {
        next[field] = isHeld(field) ? s[field] : incoming[field];
      }

      if (next.phase === PHASE.SWEEPING) {
        next.targetTemperatureK = incoming.targetTemperatureK;
      }

      return next;
    });
  },

  addRecordedPoint: (point) => {
    if (!point || typeof point !== "object") return;
    set((s) => {
      if (s.dataset.some((p) => p.id === point.id && p.source === "sweep")) return s;
      return { dataset: [...s.dataset, { ...point, source: "sweep" }] };
    });
  },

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
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)
  },

  beginParamDrag: (field) => lockField(field),
  endParamDrag: (field) => unlockField(field),

  setTargetTemperatureK: (value) => {
    const s = get();
    if (s.phase === PHASE.SWEEPING) return;
    const targetTemperatureK = clamp(num(value, T_MIN_K), T_MIN_K, T_MAX_K);
    touchField("targetTemperatureK");
    set({ targetTemperatureK });
    emit(CMD.SET_BASE_TEMP, { temperatureK: targetTemperatureK });
  },

<<<<<<< HEAD
  setGradientHeater: (on, tempK) => {
    const s = get();
    const gradientHeaterOn = bool(on, s.gradientHeaterOn);
    const gradientTempK = clamp(
      num(tempK, s.gradientTempK),
      GRADIENT_HEATER_MIN_TEMP_K,
      GRADIENT_HEATER_MAX_TEMP_K,
    );
    touchField("gradientHeaterOn");
    touchField("gradientTempK");
    set({ gradientHeaterOn, gradientTempK });
    emit(CMD.SET_GRADIENT_HEATER, { on: gradientHeaterOn, temperatureK: gradientTempK });
  },

  setBreakawayHeater: (on) => {
    const s = get();
    const breakawayHeaterOn = bool(on, s.breakawayHeaterOn);
    touchField("breakawayHeaterOn");
    set({ breakawayHeaterOn, breakawayTempK: BREAKAWAY_HEATER_TEMP_K });
    emit(CMD.SET_BREAKAWAY_HEATER, { on: breakawayHeaterOn, temperatureK: BREAKAWAY_HEATER_TEMP_K });
  },

  buildStartSweepPayload: () => {
    const s = get();
    return {
      fromK: s.sweepFromK,
      toK: s.sweepToK,
      stepK: s.sweepStepK,
      dwellS: s.sweepDwellS,
      targetTemperatureK: s.targetTemperatureK,
      gradientHeaterOn: s.gradientHeaterOn,
      gradientTempK: s.gradientTempK,
      breakawayHeaterOn: s.breakawayHeaterOn,
      breakawayTempK: BREAKAWAY_HEATER_TEMP_K,
      solenoidCurrentA: APPLIED_SOLENOID_CURRENT_A,
    };
  },

  startSweep: () => {
    const payload = get().buildStartSweepPayload();
    set((s) => ({ phase: PHASE.SWEEPING, sweepActive: true, sweepRunIndex: s.activeRunIndex }));
    return emit(CMD.START_SWEEP, payload);
  },

  stopSweep: () => {
    set({ sweepActive: false });
    return emit(CMD.STOP, {});
  },

  resetRun: () => {
    holds.clear();
    set({ ...RESET_TELEMETRY, liveHistory: [] });
    return emit(CMD.RESET, {});
  },

  syncStateToServer: () => {
    const s = get();
    return emit(CMD.SYNC_STATE, {
      targetTemperatureK: s.targetTemperatureK,
      gradientHeaterOn: s.gradientHeaterOn,
      gradientTempK: s.gradientTempK,
      breakawayHeaterOn: s.breakawayHeaterOn,
      breakawayTempK: BREAKAWAY_HEATER_TEMP_K,
      solenoidCurrentA: APPLIED_SOLENOID_CURRENT_A,
    });
  },

  applyServerFrame: (frame) => {
    if (!frame || typeof frame !== "object") return;

    set((s) => {
      // Heater / target parameters first (they may be held by the UI), because P and ΔT
      // are derived from the heater supply that is actually in force.
      const incoming = {
        gradientHeaterOn: bool(frame.gradientHeaterOn, s.gradientHeaterOn),
        gradientTempK: num(frame.gradientTempK, s.gradientTempK),
        breakawayHeaterOn: bool(frame.breakawayHeaterOn, s.breakawayHeaterOn),
      };
      const params = {};
      for (const field of PARAM_FIELDS) params[field] = isHeld(field) ? s[field] : incoming[field];

      const sweepActive = bool(frame.sweepActive, s.sweepActive);
      const temperatureK = num(frame.temperatureK, s.temperatureK);

      // One consistent evaluation: H = k·I, P from the supply, ΔT = P·l/(λ_s·S), R = ρ = 0 in SC.
      // A streamed 0 never overrides these (also not when state === "SC").
      const m = resolveMeasurement(
        { ...frame, temperatureK },
        measurementContext(s, currentSampleIndex(s, sweepActive), params),
      );
      const resistanceOhm = m.overload ? 0 : m.resistanceOhm;

      const next = {
        temperatureK,
        resistanceOhm,
        overload: m.overload,
        effectiveTargetK: num(frame.effectiveTargetK, s.effectiveTargetK),
        fieldOe: m.fieldOe,
        criticalFieldOe: m.criticalFieldOe,
        isSuperconducting: m.superconducting,
        deltaTK: m.deltaTK,
        powerW: m.powerW,
        lambdaWmK: m.lambdaWmK,
        thermocoupleUV: BACKEND_SAMPLE_MODEL ? num(frame.thermocoupleUV, m.thermocoupleUV) : m.thermocoupleUV,
        thermometerOhm: num(frame.thermometerOhm, s.thermometerOhm),
        thermometerCurrentUA: num(frame.thermometerCurrentUA, s.thermometerCurrentUA),
        voltmeterV727mV: num(frame.voltmeterV727mV, s.voltmeterV727mV),
        voltmeterV734mV: num(frame.voltmeterV734mV, s.voltmeterV734mV),
        // V2-38 reads the thermocouple across the sample, so it follows the resolved ΔT.
        voltmeterV238uV: BACKEND_SAMPLE_MODEL ? num(frame.voltmeterV238uV, m.thermocoupleUV) : m.thermocoupleUV,
        sweepActive,
        sweepProgress: num(frame.sweepProgress, s.sweepProgress),
        sweepFromK: num(frame.sweepFromK, s.sweepFromK),
        sweepToK: num(frame.sweepToK, s.sweepToK),
        sweepStepK: num(frame.sweepStepK, s.sweepStepK),
        sweepDwellS: num(frame.sweepDwellS, s.sweepDwellS),
        elapsedTime: num(frame.timeS, s.elapsedTime),
        phase: normalizePhase(frame.phase, s.phase),
        liveHistory: [
          ...s.liveHistory.slice(-1199),
          {
            ...frame,
            temperatureK,
            fieldOe: m.fieldOe,
            powerW: m.powerW,
            deltaTK: m.deltaTK,
            sampleResistanceOhm: resistanceOhm,
            voltmeterV238uV: BACKEND_SAMPLE_MODEL ? num(frame.voltmeterV238uV, m.thermocoupleUV) : m.thermocoupleUV,
          },
        ],

        solenoidCurrentA: APPLIED_SOLENOID_CURRENT_A,
        breakawayTempK: BREAKAWAY_HEATER_TEMP_K,
        ...params,
      };

      next.targetTemperatureK =
        s.phase === PHASE.SWEEPING || next.phase === PHASE.SWEEPING
          ? s.targetTemperatureK
          : num(frame.targetTemperatureK, s.targetTemperatureK);

      return next;
    });
  },

  // Points streamed during a sweep. Accepts both the internal shape and the compact
  // { t, rho, field, power, deltaT, state } shape; appended directly to the pinned run.
  addRecordedPoint: (point) => {
    if (!point || typeof point !== "object") return;
    set((s) => {
      const idx = isValidRunIndex(s.sweepRunIndex) ? s.sweepRunIndex : s.activeRunIndex;
      if (point.id !== undefined && s.runs[idx].points.some((p) => p.id === point.id && p.source === "sweep")) return s;
      const m = resolveMeasurement(point, measurementContext(s, idx));
      if (!m) return s;
      const entry = toPointEntry(m, { id: point.id ?? nextPointId(), source: "sweep" });
      return {
        runs: updateRun(s.runs, idx, (r) => ({ ...r, active: true, points: [...r.points, entry] })),
      };
    });
  },

  recordPoint: () => {
    const s = get();
    const idx = s.activeRunIndex;
    // ρ(T) does not depend on the heaters, so a point is recorded even with both off.
    const m = resolveMeasurement(
      { temperatureK: s.temperatureK, fieldOe: s.fieldOe },
      measurementContext(s, idx),
    );
    if (!m) return;
    const point = toPointEntry(m, { id: nextPointId(), source: "manual" });
    set({
      runs: updateRun(s.runs, idx, (r) => ({ ...r, active: true, points: [...r.points, point] })),
    });
  },

  // ── Run management ────────────────────────────────────────────────────
  // Select which run new points are recorded into (also makes it visible).
  switchRun: (index) => {
    if (!isValidRunIndex(index)) return;
    set((s) => ({
      activeRunIndex: index,
      runs: s.runs[index].active ? s.runs : updateRun(s.runs, index, (r) => ({ ...r, active: true })),
    }));
  },

  clearRun: (index) => {
    if (!isValidRunIndex(index)) return;
    set((s) => ({ runs: updateRun(s.runs, index, (r) => (r.points.length ? { ...r, points: [] } : r)) }));
  },

  clearAllRuns: () =>
    set((s) => ({ runs: s.runs.map((r) => (r.points.length ? { ...r, points: [] } : r)) })),

  // Show / hide a run on the charts and the 3D laptop without deleting data.
  toggleRunVisibility: (index) => {
    if (!isValidRunIndex(index)) return;
    set((s) => ({ runs: updateRun(s.runs, index, (r) => ({ ...r, active: !r.active })) }));
  },

  removePoint: (runIndex, id) => {
    if (!isValidRunIndex(runIndex)) return;
    set((s) => ({
      runs: updateRun(s.runs, runIndex, (r) => ({ ...r, points: r.points.filter((p) => p.id !== id) })),
    }));
  },

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setReconnectInfo: (reconnectInfo) => set({ reconnectInfo }),

  reset: () => {
    holds.clear();
    outbox = [];
    set({ ...RESET_TELEMETRY, runs: createRuns(), activeRunIndex: 0, sweepRunIndex: null, liveHistory: [] });
  },
}));

export function selectInstrumentHistory(state, count = 48) {
  const recent = state.liveHistory.slice(-count);
  const pluck = (key) => recent.map((f) => num(f[key], 0));
  return {
    v727: pluck("voltmeterV727mV"),
    v734: pluck("voltmeterV734mV"),
    v238: pluck("voltmeterV238uV"),
    resistance: pluck("sampleResistanceOhm"),
  };
}

=======
  reset: () => {
    holds.clear();
    outbox = [];
    set({ ...RESET_TELEMETRY, dataset: [], liveHistory: [] });
  },
}));

>>>>>>> fed6e26 (fixed mismatch in front and back end communication)
export const __transport = {
  pending: () => outbox.length,
  isHeld,
};
