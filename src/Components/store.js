import { create } from "zustand";
import {
  PHASE,
  SWEEP_MODE,
  CMD,
  CURVE_IDS,
  DEFAULT_CURVE,
  DEFAULT_FIELD_H,
  BATH_TEMPERATURE_K,
  SWEEP_POINTS,
  curveForField,
  fieldForCondition,
} from "./constants";
import { makeRecordedPoint, normalizeFieldH } from "./physicsEngine";

let transportSend = null;
export const setTransport = (fn) => {
  transportSend = fn;
};
export const isRemoteActive = () => transportSend !== null;
export const sendRemote = (type, payload) => (transportSend ? transportSend(type, payload) : false);

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const num = (v, fallback) => (isNum(v) ? v : fallback);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const isCurve = (v) => Number.isInteger(v) && CURVE_IDS.includes(v);
const isSweepMode = (v) => v === SWEEP_MODE.CONTINUOUS || v === SWEEP_MODE.DISCRETE;
const canReconfigure = (phase) => phase === PHASE.IDLE || phase === PHASE.COMPLETED;

function normalizePhase(value, fallback) {
  const upper = typeof value === "string" ? value.toUpperCase() : "";
  return PHASE[upper] ? upper : fallback;
}

const RESET_TELEMETRY = {
  phase: PHASE.IDLE,
  temperatureK: BATH_TEMPERATURE_K,
  cooldownProgress: 0,
  elapsedTime: 0,
  isSuperconducting: false,
  sweepRegistered: 0,
  gradientPowerMW: 0,
  gradientVoltageV: 0,
  gradientCurrentMA: 0,
  breakawayPowerMW: 0,
  breakawayVoltageV: 0,
  breakawayCurrentMA: 0,
  deltaTK: 0,
  thermocoupleUV: 0,
  thermometerOhm: 0,
  lambdaWmK: 0,
};

const emptyRecorded = () => Object.fromEntries(CURVE_IDS.map((id) => [id, []]));
const allVisible = () => Object.fromEntries(CURVE_IDS.map((id) => [id, true]));

export function mergeSweepPoints(recorded, points, fallbackCurve) {
  let next = recorded;
  for (const raw of points || []) {
    if (!raw || typeof raw !== "object") continue;
    const curve = isCurve(raw.curve) ? raw.curve : fallbackCurve;
    if (!isCurve(curve) || !isNum(raw.temperatureK) || !isNum(raw.lambdaWmK)) continue;

    const sweepIndex = Number.isInteger(raw.index) ? raw.index : null;
    const rows = next[curve] || [];
    const at = sweepIndex === null ? -1 : rows.findIndex((r) => r.sweepIndex === sweepIndex);
    // Server values are stored verbatim (no client-side clamping of the dataset).
    const point = makeRecordedPoint({
      id: at >= 0 ? rows[at].id : (rows.length ? rows[rows.length - 1].id : 0) + 1,
      curve,
      T: raw.temperatureK,
      sc: raw.isSuperconducting,
      fieldH: num(raw.fieldH, 0),
      powerMW: num(raw.powerMW, 0),
      voltageV: num(raw.voltageV, 0),
      currentMA: num(raw.currentMA, 0),
      deltaTK: num(raw.deltaTK, 0),
      thermocoupleUV: num(raw.thermocoupleUV, 0),
      lambdaWmK: raw.lambdaWmK,
      sweepIndex,
    });

    const updated = rows.slice();
    if (at >= 0) updated[at] = point;
    else updated.push(point);
    if (next === recorded) next = { ...recorded };
    next[curve] = updated;
  }
  return next;
}

export function registeredAfter(prev, points, activeCurve, reported) {
  let n = prev;
  for (const raw of points || []) {
    if (raw && raw.curve === activeCurve && Number.isInteger(raw.index)) n = Math.max(n, raw.index + 1);
  }
  if (isNum(reported)) n = Math.max(n, reported);
  return Math.min(SWEEP_POINTS, n);
}

export const recordedCount = (recorded, curve) => (recorded[curve] ? recorded[curve].length : 0);

export const useSimStore = create((set, get) => ({
  language: "en",
  setLanguage: (language) => {
    if (language !== get().language) set({ language });
  },

  curve: DEFAULT_CURVE,
  sweepMode: SWEEP_MODE.CONTINUOUS,

  fieldH: DEFAULT_FIELD_H,
  solenoidCurrentA: 0,

  ...RESET_TELEMETRY,

  recorded: emptyRecorded(),

  curveVisible: allVisible(),
  setCurveVisible: (id, visible) => {
    if (!CURVE_IDS.includes(id)) return;
    set((s) => {
      const value = Boolean(visible);
      if (s.curveVisible[id] === value) return s;
      return { curveVisible: { ...s.curveVisible, [id]: value } };
    });
  },
  toggleCurveVisible: (id) => {
    if (!CURVE_IDS.includes(id)) return;
    set((s) => ({ curveVisible: { ...s.curveVisible, [id]: !s.curveVisible[id] } }));
  },
  tableCurve: DEFAULT_CURVE,
  setTableCurve: (id) => {
    if (CURVE_IDS.includes(id)) set({ tableCurve: id });
  },

  shellCutaway: false,
  setShellCutaway: (shellCutaway) => set({ shellCutaway: Boolean(shellCutaway) }),

  connectionStatus: "closed",
  reconnectInfo: { attempt: 0 },
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setReconnectInfo: (reconnectInfo) => set({ reconnectInfo }),

  handleDisconnect: () => set({ ...RESET_TELEMETRY, solenoidCurrentA: 0 }),

  setSweepMode: (mode) => {
    if (get().phase !== PHASE.IDLE) return;
    if (isSweepMode(mode)) set({ sweepMode: mode });
  },

  setCurve: (curve) => {
    const s = get();
    if (!isCurve(curve) || curve === s.curve || !canReconfigure(s.phase)) return false;
    return sendRemote(CMD.SET_CURVE, { curve });
  },

  setFieldH: (h) => {
    const s = get();
    const fieldH = normalizeFieldH(h, s.fieldH);
    if (fieldH === s.fieldH || !canReconfigure(s.phase)) return false;
    return sendRemote(CMD.SET_FIELD, { fieldH });
  },

  // Select a measurement condition ("normal" / "superconducting"); the wire protocol
  // still carries the numeric field, so this just maps condition -> fieldH.
  setCondition: (condition) => get().setFieldH(fieldForCondition(condition)),

  startSweep: () => {
    const s = get();
    if (s.phase !== PHASE.IDLE) return false;
    if (!sendRemote(CMD.START_SWEEP, { curve: s.curve, mode: s.sweepMode, fieldH: s.fieldH })) return false;
    set({
      tableCurve: s.curve,
      curveVisible: s.curveVisible[s.curve] === false ? { ...s.curveVisible, [s.curve]: true } : s.curveVisible,
    });
    return true;
  },

  stepSweep: () => {
    const s = get();
    if (s.phase !== PHASE.MEASURING || s.sweepMode !== SWEEP_MODE.DISCRETE) return false;
    return sendRemote(CMD.STEP, {});
  },

  reset: () => sendRemote(CMD.RESET, {}),

  appendSweepPoints: (points, fallbackCurve) =>
    set((s) => {
      const curve = fallbackCurve ?? s.curve;
      const merged = mergeSweepPoints(s.recorded, points, curve);
      if (merged === s.recorded) return s;
      return { recorded: merged, sweepRegistered: registeredAfter(s.sweepRegistered, points.map((p) => ({ ...p, curve: isCurve(p.curve) ? p.curve : curve })), s.curve) };
    }),

  tick: (frame) =>
    set((s) => {
      const next = {
        phase: frame.phase,
        temperatureK: frame.temperatureK,
        cooldownProgress: frame.cooldownProgress,
        elapsedTime: frame.timestamp,
        isSuperconducting: frame.isSuperconducting,
        gradientPowerMW: frame.gradientPowerMW,
        gradientVoltageV: frame.gradientVoltageV,
        gradientCurrentMA: frame.gradientCurrentMA,
        breakawayPowerMW: frame.breakawayPowerMW,
        breakawayVoltageV: frame.breakawayVoltageV,
        breakawayCurrentMA: frame.breakawayCurrentMA,
        deltaTK: frame.deltaTK,
        thermocoupleUV: frame.thermocoupleUV,
        thermometerOhm: frame.thermometerOhm,
        lambdaWmK: frame.lambdaWmK,
      };
      if (isNum(frame.fieldH)) {
        next.fieldH = normalizeFieldH(frame.fieldH, s.fieldH);
        next.solenoidCurrentA = num(frame.solenoidCurrentA, s.solenoidCurrentA);
        next.curve = curveForField(next.fieldH);
        if (next.curve !== s.curve) {
          next.tableCurve = next.curve;
          if (s.curveVisible[next.curve] === false) next.curveVisible = { ...s.curveVisible, [next.curve]: true };
        }
      }
      if (frame.phase !== PHASE.IDLE && isSweepMode(frame.mode)) next.sweepMode = frame.mode;
      const activeCurve = next.curve ?? s.curve;
      if (Array.isArray(frame.points) && frame.points.length) {
        const fc = frame.curve ?? activeCurve;
        const merged = mergeSweepPoints(s.recorded, frame.points, fc);
        if (merged !== s.recorded) next.recorded = merged;
      }
      if (frame.phase === PHASE.IDLE) next.sweepRegistered = 0;
      else {
        const fc = frame.curve ?? activeCurve;
        next.sweepRegistered = registeredAfter(
          s.sweepRegistered,
          (frame.points || []).map((p) => ({ ...p, curve: isCurve(p.curve) ? p.curve : fc })),
          activeCurve,
          frame.registered,
        );
      }
      for (const key in next) if (!Object.is(next[key], s[key])) return next;
      return s;
    }),

  applyServerFrame: (frame) => {
    if (!frame || typeof frame !== "object") return;
    const s = get();
    const phase = normalizePhase(frame.phase, s.phase);
    const idle = phase === PHASE.IDLE;
    const hasField = isNum(frame.fieldH);
    const fieldH = hasField ? normalizeFieldH(frame.fieldH, s.fieldH) : s.fieldH;
    const live = (key) => (idle ? 0 : num(frame[key], s[key]));

    get().tick({
      phase,
      mode: frame.mode,
      curve: curveForField(fieldH),
      temperatureK: num(frame.temperatureK, s.temperatureK),
      cooldownProgress: idle ? 0 : clamp01(num(frame.cooldownProgress, s.cooldownProgress)),
      timestamp: idle ? 0 : num(frame.timestamp, s.elapsedTime),
      isSuperconducting: !idle && typeof frame.isSuperconducting === "boolean" ? frame.isSuperconducting : false,
      gradientPowerMW: live("gradientPowerMW"),
      gradientVoltageV: live("gradientVoltageV"),
      gradientCurrentMA: live("gradientCurrentMA"),
      breakawayPowerMW: live("breakawayPowerMW"),
      breakawayVoltageV: live("breakawayVoltageV"),
      breakawayCurrentMA: live("breakawayCurrentMA"),
      deltaTK: live("deltaTK"),
      thermocoupleUV: live("thermocoupleUV"),
      thermometerOhm: num(frame.thermometerOhm, s.thermometerOhm),
      lambdaWmK: live("lambdaWmK"),
      fieldH: hasField ? fieldH : undefined,
      solenoidCurrentA: frame.solenoidCurrentA,
      points: idle ? undefined : frame.points,
      registered: idle ? undefined : frame.registered,
    });
  },

  clearRecorded: (curve) =>
    set((s) => {
      const id = CURVE_IDS.includes(curve) ? curve : s.tableCurve;
      return { recorded: { ...s.recorded, [id]: [] } };
    }),

  clearAllRecorded: () => set({ recorded: emptyRecorded() }),
}));