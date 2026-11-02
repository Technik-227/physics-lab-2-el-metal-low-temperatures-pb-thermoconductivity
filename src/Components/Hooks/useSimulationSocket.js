import { useEffect } from "react";
import { useSimStore, setTransport } from "../store";
import { CMD, EVT } from "../constants";

const WS_PATH = "/ws/schubnikov";
const LOCAL_WS_URL = `ws://localhost:8080${WS_PATH}`;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1", ""]);
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 15000;
const GATE_TIMEOUT_MS = 2000;

const STATE_CMDS = new Set([CMD.SET_CURVE, CMD.SET_FIELD, CMD.START_SWEEP, CMD.STEP, CMD.STOP, CMD.RESET]);

const backoffMs = (attempt) => {
  const base = Math.min(BASE_DELAY_MS * 2 ** Math.min(attempt - 1, 10), MAX_DELAY_MS);
  return Math.round(base * (0.75 + Math.random() * 0.5));
};

const toWsScheme = (url) => url.replace(/^http(s?):/i, "ws$1:");

const ENV_READERS = [
  () => process.env.REACT_APP_THERMAL_WS_URL,
  () => import.meta.env.REACT_APP_THERMAL_WS_URL,
  () => import.meta.env.VITE_WS_URL,
];

function normalizeWsUrl(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw.trim().replace(/^["']+|["']+$/g, "");
  if (!cleaned) return "";
  let url;
  try {
    url = new URL(toWsScheme(cleaned));
  } catch {
    return "";
  }
  if (url.protocol !== "ws:" && url.protocol !== "wss:") return "";
  if (url.pathname === "" || url.pathname === "/") url.pathname = WS_PATH;
  return url.toString();
}

function readEnvUrl() {
  for (const read of ENV_READERS) {
    let value = "";
    try {
      value = read();
    } catch {
      value = "";
    }
    const url = normalizeWsUrl(value);
    if (url) return url;
  }
  return "";
}

export function resolveWsUrl() {
  const explicit = readEnvUrl();
  if (explicit) return explicit;
  if (typeof window === "undefined" || !window.location) return LOCAL_WS_URL;
  const { protocol, host, hostname } = window.location;
  if (LOCAL_HOSTS.has(hostname)) return LOCAL_WS_URL;
  return `${protocol === "https:" ? "wss:" : "ws:"}//${host}${WS_PATH}`;
}

export function useBackendLink() {
  useEffect(() => {
    const url = resolveWsUrl();
    if (!url) return undefined;

    const store = useSimStore.getState();
    let ws = null;
    let attempt = 0;
    let timer = null;
    let disposed = false;

    let seq = 0;
    let stateGate = 0;
    let gateAt = 0;

    const connect = () => {
      if (disposed) return;
      timer = null;
      store.setConnectionStatus("connecting");

      let sock;
      try {
        sock = new WebSocket(url);
      } catch {
        store.setConnectionStatus("closed");
        return;
      }
      ws = sock;
      const isCurrent = () => !disposed && ws === sock;

      const send = (type, payload) => {
        if (!isCurrent() || sock.readyState !== WebSocket.OPEN) return false;
        const n = seq + 1;
        try {
          sock.send(JSON.stringify({ type, payload, seq: n }));
        } catch {
          return false;
        }
        seq = n;
        if (STATE_CMDS.has(type)) {
          stateGate = n;
          gateAt = performance.now();
        }
        return true;
      };

      sock.onopen = () => {
        if (!isCurrent()) return;
        attempt = 0;
        seq = 0;
        stateGate = 0;
        setTransport(send);

        send(CMD.SET_FIELD, { fieldH: useSimStore.getState().fieldH });

        store.setConnectionStatus("open");
        store.setReconnectInfo({ attempt: 0 });
      };

      sock.onmessage = (ev) => {
        if (!isCurrent()) return;
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        if (!msg || msg.type !== EVT.STATE || !msg.payload || typeof msg.payload !== "object") return;

        const frame = msg.payload;
        if (typeof frame.ack === "number" && frame.ack < stateGate && performance.now() - gateAt < GATE_TIMEOUT_MS) {
          if (Array.isArray(frame.points) && frame.points.length) {
            useSimStore.getState().appendSweepPoints(frame.points, frame.curve);
          }
          return;
        }
        useSimStore.getState().applyServerFrame(frame);
      };

      sock.onclose = () => {
        if (ws !== sock) return;
        ws = null;
        setTransport(null);
        store.handleDisconnect();

        if (disposed) {
          store.setConnectionStatus("closed");
          return;
        }
        attempt += 1;
        store.setReconnectInfo({ attempt });
        store.setConnectionStatus("connecting");
        timer = setTimeout(connect, backoffMs(attempt));
      };

      sock.onerror = () => {
        try {
          sock.close();
        } catch {
        }
      };
    };

    const retryNow = () => {
      if (disposed || ws || timer === null) return;
      clearTimeout(timer);
      connect();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") retryNow();
    };

    window.addEventListener("online", retryNow);
    document.addEventListener("visibilitychange", onVisibility);

    connect();

    return () => {
      disposed = true;
      window.removeEventListener("online", retryNow);
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer);
      setTransport(null);
      const sock = ws;
      ws = null;
      if (sock) sock.close();
      store.setConnectionStatus("closed");
    };
  }, []);
}