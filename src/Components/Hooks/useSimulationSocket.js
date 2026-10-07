// useSimulationSocket.js

import { useRef, useCallback, useEffect } from "react";
import { useThermalStore } from "../store";
import { CMD, EVT } from "../constants";

const DEFAULT_WS_URL = "ws://localhost:8080/ws/thermal";

function resolveWsUrl() {
  let rawUrl = process.env.REACT_APP_THERMAL_WS_URL || "";

  if (!rawUrl) {
    console.warn("REACT_APP_THERMAL_WS_URL is undefined. Falling back to default:", DEFAULT_WS_URL);
    return DEFAULT_WS_URL;
  }

  let formattedUrl = rawUrl.trim();

  if (formattedUrl.startsWith("https://")) {
    formattedUrl = formattedUrl.replace("https://", "wss://");
  } else if (formattedUrl.startsWith("http://")) {
    formattedUrl = formattedUrl.replace("http://", "ws://");
  } else if (!formattedUrl.startsWith("wss://") && !formattedUrl.startsWith("ws://")) {
    formattedUrl = "wss://" + formattedUrl;
  }

  try {
    const urlObj = new URL(formattedUrl);
    if (urlObj.pathname === "/" || urlObj.pathname === "") {
      urlObj.pathname = "/ws/thermal";
    }
    return urlObj.toString();
  } catch {
    if (!formattedUrl.includes("/ws/thermal")) {
      formattedUrl = formattedUrl.replace(/\/$/, "") + "/ws/thermal";
    }
    return formattedUrl;
  }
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
    useThermalStore.getState().setConnectionStatus("connecting");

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
          store.applyServerFrame(body ?? msg);
          break;
        case EVT.ARRAY_BUFFER:
          store.applyCurveBuffer({
            data: typeof msg.data === "string" ? msg.data : body,
            aux: msg.aux,
            meta: msg.meta,
          });
          break;
        case "POINT":
        case EVT.POINT_RECORDED:
          store.addRecordedPoint(body);
          break;
        case EVT.PHASE_CHANGE:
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
  const setGradientHeater = useCallback((on, tempK) => useThermalStore.getState().setGradientHeater(on, tempK), []);
  const setBreakawayHeater = useCallback((on) => useThermalStore.getState().setBreakawayHeater(on), []);
  const setSolenoidCurrent = useCallback((currentA) => useThermalStore.getState().setSolenoidCurrentA(currentA), []);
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
    setSolenoidCurrent,
    startSweep,
    stop,
    resetBackend,
    recordPointOnServer,
    disconnect,
    reconnect,
  };
}