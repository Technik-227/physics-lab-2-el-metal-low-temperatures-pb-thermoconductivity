import { useRef, useCallback, useEffect } from "react";
import { useThermalStore } from "../store";
import { CMD, EVT } from "../constants";

const DEFAULT_WS_URL = "ws://localhost:8080/ws/thermal";

function resolveWsUrl() {
  try {
    if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_THERMAL_WS_URL) {
      return import.meta.env.VITE_THERMAL_WS_URL;
    }
  } catch {
  }
  if (typeof process !== "undefined" && process.env && process.env.REACT_APP_THERMAL_WS_URL) {
    return process.env.REACT_APP_THERMAL_WS_URL;
  }
  return DEFAULT_WS_URL;
}

// A superconducting sample is not a "zero everything" state: R = rho = 0, but the solenoid
// field H, the heater power P and the temperature difference dT keep their physical values.
// Some backends still stream 0 for those three while state === "SC" - drop those zeros so the
// store derives H = k·I, P = U·I and dT = P·l/(lambda_s·S) instead of overwriting them.
const SC_PROTECTED_KEYS = ["fieldOe", "field", "powerW", "power", "deltaTK", "deltaT"];

export function stripSuperconductingZeros(body) {
  if (!body || typeof body !== "object") return body;
  const sc = body.state === "SC" || body.isSuperconducting === true;
  if (!sc) return body;
  const clean = { ...body };
  for (const key of SC_PROTECTED_KEYS) {
    if (clean[key] === 0) delete clean[key];
  }
  return clean;
}

const MAX_RECONNECT_ATTEMPTS = 8;
const BASE_BACKOFF_MS = 500;
const MAX_BACKOFF_MS = 15000;

export function useThermalSocket() {
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const attemptRef = useRef(0);
  const manuallyClosedRef = useRef(false);

  const sendRef = useRef(null);
  if (sendRef.current === null) {
    sendRef.current = (type, payload) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return false;
      try {
        ws.send(JSON.stringify({ type, payload: payload ?? {} }));
        return true;
      } catch {
        return false;
      }
    };
  }

  const connect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    const existing = wsRef.current;
    if (existing && (existing.readyState === WebSocket.CONNECTING || existing.readyState === WebSocket.OPEN)) {
      return;
    }

    manuallyClosedRef.current = false;
    const store = useThermalStore.getState();
    store.setConnectionStatus("connecting");

    let ws;
    try {
      ws = new WebSocket(resolveWsUrl());
    } catch {
      useThermalStore.getState().setConnectionStatus("closed");
      return;
    }
    wsRef.current = ws;

    ws.onopen = () => {
      attemptRef.current = 0;
      const s = useThermalStore.getState();
      s.setConnectionStatus("open");
      s.setReconnectInfo({ attempt: 0, max: MAX_RECONNECT_ATTEMPTS });

      s.setTransport(sendRef.current);
      s.syncStateToServer();
    };

    ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!msg || typeof msg !== "object") return;

      const type = typeof msg.type === "string" ? msg.type.toUpperCase() : EVT.STATE;
      const body = msg.data !== undefined ? msg.data : msg.payload;

      const store = useThermalStore.getState();
      switch (type) {
        case EVT.STATE:
        case EVT.DATA:
<<<<<<< HEAD
          store.applyServerFrame(stripSuperconductingZeros(body ?? msg));
=======
          store.applyServerFrame(body ?? msg);
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)
          break;
        // Compact points { t, rho, field, power, deltaT, state } are accepted as well and are
        // appended directly to the active run by the store.
        case "POINT":
        case EVT.POINT_RECORDED:
<<<<<<< HEAD
          store.addRecordedPoint(stripSuperconductingZeros(body ?? msg));
=======
          store.addRecordedPoint(body);
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)
          break;
        case EVT.PHASE_CHANGE:
          break;
        case EVT.SWEEP_COMPLETE:
          break;
        case EVT.ERROR:
          console.warn("thermal server error:", body);
          break;
        default:
          break;
      }
    };

    ws.onclose = () => {
      const s = useThermalStore.getState();
      s.setConnectionStatus("closed");
      s.clearTransport();
      if (wsRef.current === ws) wsRef.current = null;

      if (manuallyClosedRef.current) return;
      if (attemptRef.current >= MAX_RECONNECT_ATTEMPTS) return;

      const attempt = attemptRef.current + 1;
      attemptRef.current = attempt;
      s.setReconnectInfo({ attempt, max: MAX_RECONNECT_ATTEMPTS });

      const base = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** (attempt - 1));
      const delay = base * (0.7 + Math.random() * 0.6);
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    ws.onerror = () => {
    };
  }, []);

  const send = useCallback((type, payload) => sendRef.current(type, payload), []);

  const setBaseTemp = useCallback((temperatureK) => useThermalStore.getState().setTargetTemperatureK(temperatureK), []);
<<<<<<< HEAD
  const setGradientHeater = useCallback((on, tempK) => useThermalStore.getState().setGradientHeater(on, tempK), []);
  const setBreakawayHeater = useCallback((on) => useThermalStore.getState().setBreakawayHeater(on), []);
=======
  const setGradientHeater = useCallback((on, powerMW) => useThermalStore.getState().setGradientHeater(on, powerMW), []);
  const setBreakawayHeater = useCallback((on, powerMW) => useThermalStore.getState().setBreakawayHeater(on, powerMW), []);
  const setSolenoidCurrent = useCallback((currentA) => useThermalStore.getState().setSolenoidCurrentA(currentA), []);
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)
  const startSweep = useCallback(() => useThermalStore.getState().startSweep(), []);
  const stop = useCallback(() => useThermalStore.getState().stopSweep(), []);
  const resetBackend = useCallback(() => useThermalStore.getState().resetRun(), []);
  const recordPointOnServer = useCallback(() => send(CMD.RECORD_POINT, {}), [send]);

  const safeClose = useCallback((ws) => {
    if (!ws) return;
    ws.onopen = null;
    ws.onmessage = null;
    ws.onclose = null;
    ws.onerror = null;
    if (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN) {
      try {
        ws.close();
      } catch {
      }
    }
  }, []);

  const disconnect = useCallback(() => {
    manuallyClosedRef.current = true;
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    safeClose(wsRef.current);
    wsRef.current = null;
    useThermalStore.getState().clearTransport();
    useThermalStore.getState().setConnectionStatus("closed");
  }, [safeClose]);

  const reconnect = useCallback(() => {
    attemptRef.current = 0;
    connect();
  }, [connect]);

  useEffect(() => {
    connect();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        const ws = wsRef.current;
        if (!ws || ws.readyState === WebSocket.CLOSED) reconnect();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", reconnect);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", reconnect);
      manuallyClosedRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      safeClose(wsRef.current);
      wsRef.current = null;
      useThermalStore.getState().clearTransport();
    };
  }, [connect, reconnect, safeClose]);

  return {
    send,
    setBaseTemp,
    setGradientHeater,
    setBreakawayHeater,
    startSweep,
    stop,
    resetBackend,
    recordPointOnServer,
    disconnect,
    reconnect,
  };
}
