import { create } from "zustand";
import {
  PHASE,
  CMD,
  T_MIN_K,
  T_MAX_K,
  SWEEP_LAST_K,
  TOTAL_POINTS,
  RUN_COUNT,
  RUN_COLORS,
  SAMPLES,
  DEFAULT_SWEEP_STEP_K,
  DEFAULT_SWEEP_DWELL_S,
  DEFAULT_GRADIENT_HEATER_TEMP_K,
  GRADIENT_TEMP_MIN_K,
  GRADIENT_TEMP_MAX_K,
  BREAKAWAY_HEATER_TEMP_K,
  APPLIED_SOLENOID_CURRENT_A,
  MAX_SOLENOID_CURRENT_A,
  BACKEND_SAMPLE_MODEL,
  ECHO_HOLD_MS,
} from "./constants";
import {
  resolveMeasurement,
  buildTemperatureGrid,
  serializeXPoints,
  parseYPayload,
  parseAuxPayload,
  curvePointsFromBuffer,
} from "./physicsEngine";

// ── Outbound transport (WebSocket adapter registers its send function here) ──────────────
let transportSend = null;
let outbox = [];
const MAX_OUTBOX = 64;

const COALESCABLE = new Set([
  CMD.SET_BASE_TEMP,
  CMD.SET_GRADIENT_HEATER,
  CMD.SET_BREAKAWAY_HEATER,
  CMD.SET_SOLENOID_CURRENT,
  CMD.SET_SAMPLE,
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
  for (let i = 0; i < pending.length; i++) {
    if (!transportSend(pending[i].type, pending[i].payload)) {
      // keep this message and everything after it, in order
      for (let j = i; j < pending.length; j++) enqueue(pending[j].type, pending[j].payload);
      break;
    }
  }
}

// ── Echo hold: a parameter the user just touched is not overwritten by stale server frames ─
const holds = new Map();

function touchField(field) {
  const prev = holds.get(field);
  holds.set(field, { until: Date.now() + ECHO_HOLD_MS, locked: prev ? prev.locked : false });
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
  "gradientTempK",
  "breakawayHeaterOn",
  "solenoidCurrentA",
];

// ── small helpers ────────────────────────────────────────────────────────────────────────
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

function num(value, fallback) {
  return isNum(value) ? value : fallback;
}

function bool(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

function normalizePhase(value, fallback) {
  if (typeof value !== "string") return fallback;
  const upper = value.toUpperCase();
  return PHASE[upper] ? upper : fallback;
}

// ── Multi-run helpers ────────────────────────────────────────────────────────────────────
// Run = { id, name, label, sampleIndex, color, active, points }   (RUN_COUNT = 8 runs = Curve 1 … 8)
//   active === true  -> the run is visible on the chart / laptop screen.
//   activeRunIndex   -> the run that receives newly recorded points and the next sweep.
function createRuns() {
  return Array.from({ length: RUN_COUNT }, (_, i) => ({
    id: i + 1,
    name: `Curve ${i + 1}`,
    label: SAMPLES[i].name, // full description, e.g. "Curve 4 (Peak ≈50 mΩ·cm)"
    sampleIndex: i, // run i measures curve i of the 8-curve ρ(T) series
    color: RUN_COLORS[i % RUN_COLORS.length],
    active: true,
    points: [],
  }));
}

const isValidRunIndex = (i) => Number.isInteger(i) && i >= 0 && i < RUN_COUNT;

function updateRun(runs, index, fn) {
  return runs.map((r, i) => (i === index ? fn(r) : r));
}

// Run the live readout / next recorded point belongs to: the run pinned at sweep start while
// a sweep is running, otherwise the run that receives manual points.
function currentRunIndex(s) {
  return s.sweepActive && isValidRunIndex(s.sweepRunIndex) ? s.sweepRunIndex : s.activeRunIndex;
}

// Context for resolveMeasurement(): everything that is NOT in the raw frame / point.
function measurementContext(s, sampleIndex) {
  return {
    sampleIndex,
    heaterOn: s.gradientHeaterOn,
    gradientTempK: s.gradientTempK,
    breakawayTempK: BREAKAWAY_HEATER_TEMP_K,
    solenoidCurrentA: s.solenoidCurrentA,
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
  fieldOe: 0,
  criticalFieldOe: 0,
  isSuperconducting: true,
  overload: false,
  gradientHeaterOn: false,
  gradientTempK: DEFAULT_GRADIENT_HEATER_TEMP_K,
  gradientPowerMW: 0,
  breakawayHeaterOn: false,
  solenoidCurrentA: APPLIED_SOLENOID_CURRENT_A,
  rho: 0, // Ω·cm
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

const LIVE_HISTORY_MAX = 1200;
const SPARKLINE_POINTS = 120;

/** Sparkline / instrument-screen histories derived from the live frames. */
export function selectInstrumentHistory({ liveHistory = [] } = {}) {
  const last = liveHistory.slice(-SPARKLINE_POINTS);
  const pick = (key) => last.map((f) => f[key]).filter(isNum);
  return {
    v727: pick("voltmeterV727mV"),
    v734: pick("voltmeterV734mV"),
    v238: pick("voltmeterV238uV"),
    resistance: pick("resistanceOhm"),
    rho: pick("rho"), // Ω·cm, omitted by the server while the meter overloads
  };
}

export const useThermalStore = create((set, get) => ({
  language: "en",
  setLanguage: (language) => set({ language }),

  ...RESET_TELEMETRY,

  sweepFromK: T_MIN_K,
  sweepToK: SWEEP_LAST_K,
  sweepStepK: DEFAULT_SWEEP_STEP_K,
  sweepDwellS: DEFAULT_SWEEP_DWELL_S,
  setSweepRange: (fromK, toK) =>
    set((s) => ({
      sweepFromK: num(fromK, s.sweepFromK),
      sweepToK: num(toK, s.sweepToK),
    })),

  runs: createRuns(),
  activeRunIndex: 0,
  sweepRunIndex: -1,
  liveHistory: [],

  connectionStatus: "closed",
  reconnectInfo: { attempt: 0, max: 0 },
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setReconnectInfo: (reconnectInfo) => set({ reconnectInfo }),

  setTransport: (sendFn) => {
    transportSend = sendFn;
    flushOutbox();
  },
  clearTransport: () => {
    transportSend = null;
  },

  beginParamDrag: (field) => lockField(field),
  endParamDrag: (field) => unlockField(field),

  // ── actuators ─────────────────────────────────────────────────────────────────────────
  setTargetTemperatureK: (value) => {
    if (get().phase === PHASE.SWEEPING) return; // the sweep owns the setpoint
    const targetTemperatureK = clamp(num(value, T_MIN_K), T_MIN_K, T_MAX_K);
    touchField("targetTemperatureK");
    set({ targetTemperatureK });
    emit(CMD.SET_BASE_TEMP, { temperatureK: targetTemperatureK });
  },

  // The gradient heater is driven by a Kelvin setpoint (P = U·I follows from it on the server).
  setGradientHeater: (on, tempK) => {
    const s = get();
    const gradientHeaterOn = bool(on, s.gradientHeaterOn);
    const gradientTempK = clamp(num(tempK, s.gradientTempK), GRADIENT_TEMP_MIN_K, GRADIENT_TEMP_MAX_K);
    touchField("gradientHeaterOn");
    touchField("gradientTempK");
    set({ gradientHeaterOn, gradientTempK });
    emit(CMD.SET_GRADIENT_HEATER, { on: gradientHeaterOn, gradientTempK });
  },

  // The breakaway heater is a constant-temperature on/off device.
  setBreakawayHeater: (on) => {
    const breakawayHeaterOn = bool(on, get().breakawayHeaterOn);
    touchField("breakawayHeaterOn");
    set({ breakawayHeaterOn });
    emit(CMD.SET_BREAKAWAY_HEATER, { on: breakawayHeaterOn });
  },

  setSolenoidCurrentA: (value) => {
    const solenoidCurrentA = clamp(num(value, 0), 0, MAX_SOLENOID_CURRENT_A);
    touchField("solenoidCurrentA");
    set({ solenoidCurrentA });
    emit(CMD.SET_SOLENOID_CURRENT, { currentA: solenoidCurrentA });
  },

  // ── runs ──────────────────────────────────────────────────────────────────────────────
  switchRun: (index) => {
    if (!isValidRunIndex(index)) return;
    const s = get();
    if (s.sweepActive || index === s.activeRunIndex) return;
    set({ activeRunIndex: index });
    emit(CMD.SET_SAMPLE, { sampleIndex: s.runs[index].sampleIndex });
  },

  toggleRunVisibility: (index) => {
    if (!isValidRunIndex(index)) return;
    set((s) => ({ runs: updateRun(s.runs, index, (r) => ({ ...r, active: !r.active })) }));
  },

  clearRun: (index) => {
    if (!isValidRunIndex(index)) return;
    set((s) => ({ runs: updateRun(s.runs, index, (r) => ({ ...r, points: [] })) }));
  },

  clearAllRuns: () => {
    set((s) => ({ runs: s.runs.map((r) => ({ ...r, points: [] })) }));
  },

  // ── sweep: x:… out, y:… back ──────────────────────────────────────────────────────────
  buildStartSweepPayload: () => {
    const s = get();
    const run = s.runs[s.activeRunIndex];
    return {
      sampleIndex: run.sampleIndex,
      runIndex: s.activeRunIndex,
      fromK: s.sweepFromK,
      toK: s.sweepToK,
      stepK: s.sweepStepK,
      dwellS: s.sweepDwellS,
      targetTemperatureK: s.targetTemperatureK,
      gradientHeaterOn: s.gradientHeaterOn,
      gradientTempK: s.gradientTempK,
      breakawayHeaterOn: s.breakawayHeaterOn,
      solenoidCurrentA: s.solenoidCurrentA,
      // all 100 temperature steps: "x:0.0#3.0#…#297.0"
      x: serializeXPoints(buildTemperatureGrid()),
    };
  },

  startSweep: () => {
    const s = get();
    if (s.sweepActive) return false;
    const payload = get().buildStartSweepPayload();
    set({ phase: PHASE.SWEEPING, sweepActive: true, sweepRunIndex: s.activeRunIndex, sweepProgress: 0 });
    return emit(CMD.START_SWEEP, payload);
  },

  stopSweep: () => {
    set({ sweepActive: false, sweepRunIndex: -1 });
    return emit(CMD.STOP, {});
  },

  resetRun: () => {
    holds.clear();
    set({ ...RESET_TELEMETRY, sweepRunIndex: -1, liveHistory: [] });
    return emit(CMD.RESET, {});
  },

  syncStateToServer: () => {
    const s = get();
    return emit(CMD.SYNC_STATE, {
      sampleIndex: s.runs[s.activeRunIndex].sampleIndex,
      targetTemperatureK: s.targetTemperatureK,
      gradientHeaterOn: s.gradientHeaterOn,
      gradientTempK: s.gradientTempK,
      breakawayHeaterOn: s.breakawayHeaterOn,
      solenoidCurrentA: s.solenoidCurrentA,
    });
  },

  // ── inbound ───────────────────────────────────────────────────────────────────────────
  applyServerFrame: (frame) => {
    if (!frame || typeof frame !== "object") return;

    set((s) => {
      const overload = bool(frame.overload, s.overload);
      const next = {
        temperatureK: num(frame.temperatureK, s.temperatureK),
        effectiveTargetK: num(frame.effectiveTargetK, s.effectiveTargetK),
        fieldOe: num(frame.fieldOe, s.fieldOe),
        criticalFieldOe: num(frame.criticalFieldOe, s.criticalFieldOe),
        isSuperconducting: bool(frame.isSuperconducting, s.isSuperconducting),
        overload,
        // rho / resistanceOhm are omitted by the server while the meter is overloaded
        rho: overload ? s.rho : num(frame.rho, s.rho),
        resistanceOhm: overload ? s.resistanceOhm : num(frame.resistanceOhm, s.resistanceOhm),
        powerW: num(frame.powerW, s.powerW),
        gradientPowerMW: num(frame.gradientPowerMW, s.gradientPowerMW),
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
        liveHistory: [...s.liveHistory.slice(-(LIVE_HISTORY_MAX - 1)), frame],
      };

      const incoming = {
        targetTemperatureK: num(frame.targetTemperatureK, s.targetTemperatureK),
        gradientHeaterOn: bool(frame.gradientHeaterOn, s.gradientHeaterOn),
        gradientTempK: num(frame.gradientTempK, s.gradientTempK),
        breakawayHeaterOn: bool(frame.breakawayHeaterOn, s.breakawayHeaterOn),
        solenoidCurrentA: num(frame.solenoidCurrentA, s.solenoidCurrentA),
      };

      for (const field of PARAM_FIELDS) {
        next[field] = isHeld(field) ? s[field] : incoming[field];
      }

      if (next.phase === PHASE.SWEEPING) {
        next.targetTemperatureK = incoming.targetTemperatureK;
      }
      // a finished / stopped sweep releases the pinned run
      if (!next.sweepActive && s.sweepRunIndex !== -1) next.sweepRunIndex = -1;

      return next;
    });
  },

  /**
   * Handles the ARRAY_BUFFER event { data: "y:v1#…#v100", aux, meta }.
   * The 100 values replace the target run atomically in ONE state update; a malformed
   * payload leaves the run untouched.
   */
  applyCurveBuffer: (evt) => {
    if (!evt || typeof evt !== "object") return false;
    const ys = parseYPayload(evt.data);
    if (ys.length !== TOTAL_POINTS) {
      console.warn("thermal: rejected curve buffer (expected", TOTAL_POINTS, "values)");
      return false;
    }
    const aux = parseAuxPayload(evt.aux);
    const xs = buildTemperatureGrid();
    let applied = false;

    set((s) => {
      const metaRun = evt.meta && Number.isInteger(evt.meta.runIndex) ? evt.meta.runIndex : -1;
      const index = isValidRunIndex(metaRun) ? metaRun : currentRunIndex(s);
      if (!isValidRunIndex(index)) return s;
      const run = s.runs[index];
      const points = curvePointsFromBuffer(xs, ys, aux, {
        sampleIndex: run.sampleIndex,
        fieldOe: evt.meta && isNum(evt.meta.fieldOe) ? evt.meta.fieldOe : s.fieldOe,
        idPrefix: `s${index}-`,
      });
      applied = true;
      return { runs: updateRun(s.runs, index, (r) => ({ ...r, points })) };
    });
    return applied;
  },

  // A single point streamed by the server (RECORD_POINT / POINT_RECORDED).
  addRecordedPoint: (point) => {
    if (!point || typeof point !== "object") return;
    set((s) => {
      const index = currentRunIndex(s);
      const id = `srv-${point.id}`;
      const run = s.runs[index];
      if (!run || run.points.some((p) => p.id === id)) return s;
      const m = resolveMeasurement({ ...point, rho: point.rho ?? undefined }, measurementContext(s, run.sampleIndex));
      if (!m) return s;
      const entry = toPointEntry(m, { id, source: "server" });
      return { runs: updateRun(s.runs, index, (r) => ({ ...r, points: [...r.points, entry] })) };
    });
  },

  // Manual "record point": the current live readout goes into the active run.
  recordPoint: () => {
    set((s) => {
      const index = currentRunIndex(s);
      const run = s.runs[index];
      const m = resolveMeasurement(
        {
          temperatureK: s.temperatureK,
          fieldOe: s.fieldOe,
          state: s.isSuperconducting ? "SC" : "N",
          isSuperconducting: s.isSuperconducting,
          rho: s.overload ? undefined : s.rho,
          powerW: s.powerW,
          deltaTK: s.deltaTK,
          lambdaWmK: s.lambdaWmK,
        },
        measurementContext(s, run.sampleIndex),
      );
      if (!m) return s;
      const entry = toPointEntry(m, { id: nextPointId(), source: "manual" });
      return { runs: updateRun(s.runs, index, (r) => ({ ...r, points: [...r.points, entry] })) };
    });
  },

  reset: () => {
    holds.clear();
    outbox = [];
    set({
      ...RESET_TELEMETRY,
      runs: createRuns(),
      activeRunIndex: 0,
      sweepRunIndex: -1,
      liveHistory: [],
    });
  },
}));

export const __transport = {
  pending: () => outbox.length,
  isHeld,
};
