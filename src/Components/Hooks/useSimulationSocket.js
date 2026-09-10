import { useRef, useCallback, useEffect } from "react";
import { useThermalStore } from "../store";
import { CMD, EVT } from "../constants";

// Default backend WS endpoint. Override with VITE_THERMAL_WS_URL (Vite) or
// REACT_APP_THERMAL_WS_URL (CRA) in your environment for other deployments.
const DEFAULT_WS_URL = "ws://localhost:8080/ws";

function resolveWsUrl() {
  if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_THERMAL_WS_URL) {
    return import.meta.env.VITE_THERMAL_WS_URL;
  }
  if (typeof process !== "undefined" && process.env && process.env.REACT_APP_THERMAL_WS_URL) {
    return process.env.REACT_APP_THERMAL_WS_URL;
  }
  return DEFAULT_WS_URL;
}

const MAX_RECONNECT_ATTEMPTS = 8;
const BASE_BACKOFF_MS = 500;

export function useThermalSocket() {
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const attemptRef = useRef(0);
  const manuallyClosedRef = useRef(false);

  const connect = useCallback(() => {
    manuallyClosedRef.current = false;
    const url = resolveWsUrl();
    useThermalStore.getState().setConnectionStatus("connecting");

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      attemptRef.current = 0;
      useThermalStore.getState().setConnectionStatus("open");
      useThermalStore.getState().setReconnectInfo({ attempt: 0, max: MAX_RECONNECT_ATTEMPTS });
    };

    ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      const store = useThermalStore.getState();
      switch (msg.type) {
        case EVT.STATE:
        case EVT.DATA:
          store.applyServerFrame(msg.data);
          break;
        case EVT.POINT_RECORDED:
          store.addRecordedPoint(msg.data);
          break;
        case EVT.SWEEP_COMPLETE:
          // sweepActive will already have flipped false via the next EVT_DATA frame
          break;
        case EVT.PHASE_CHANGE:
          // telemetry (isSuperconducting) already arrives via EVT_DATA; this
          // event is available if you want to trigger a toast/highlight.
          break;
        default:
          break;
      }
    };

    ws.onclose = () => {
      useThermalStore.getState().setConnectionStatus("closed");
      wsRef.current = null;
      if (manuallyClosedRef.current) return;
      if (attemptRef.current >= MAX_RECONNECT_ATTEMPTS) return;

      const attempt = attemptRef.current + 1;
      attemptRef.current = attempt;
      useThermalStore.getState().setReconnectInfo({ attempt, max: MAX_RECONNECT_ATTEMPTS });

      const delay = BASE_BACKOFF_MS * Math.pow(2, attempt - 1);
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, []);

  const send = useCallback((type, data) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify({ type, data }));
    return true;
  }, []);

  const setBaseTemp = useCallback((temperatureK) => send(CMD.SET_BASE_TEMP, { temperatureK }), [send]);

  const setGradientHeater = useCallback((on, powerMW) => send(CMD.SET_GRADIENT_HEATER, { on, powerMW }), [send]);

  const setBreakawayHeater = useCallback((on, powerMW) => send(CMD.SET_BREAKAWAY_HEATER, { on, powerMW }), [send]);

  const setSolenoidCurrent = useCallback((currentA) => send(CMD.SET_SOLENOID_CURRENT, { currentA }), [send]);

  const startSweep = useCallback((payload) => send(CMD.START_SWEEP, payload), [send]);

  const stop = useCallback(() => send(CMD.STOP, {}), [send]);

  const resetBackend = useCallback(() => send(CMD.RESET, {}), [send]);

  const disconnect = useCallback(() => {
    manuallyClosedRef.current = true;
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    wsRef.current?.close();
  }, []);

  useEffect(() => {
    connect();
    return () => {
      manuallyClosedRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    setBaseTemp,
    setGradientHeater,
    setBreakawayHeater,
    setSolenoidCurrent,
    startSweep,
    stop,
    resetBackend,
    disconnect,
    reconnect: connect,
  };
}