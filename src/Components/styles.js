export const T = {
  bg: "#0f1218",
  panel: "#161b24",
  card: "#1a2029",
  input: "#20262f",
  border: "rgba(255,255,255,0.07)",
  borderMid: "rgba(255,255,255,0.14)",
  textPri: "#e8ecf1",
  textMut: "#aab2c0",
  textDim: "#6b7280",
  accent: "#4a9eff",
  accent2: "#00d4b0",
  green: "#48d68a",
  red: "#ef4444",
  mono: "'JetBrains Mono', 'SF Mono', Consolas, monospace",
};

export const S = {
  app: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    background: T.bg,
    color: T.textPri,
    fontFamily: "Inter, system-ui, sans-serif",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "14px 20px",
    borderBottom: `1px solid ${T.border}`,
    background: T.panel,
  },
  accentBar: { width: 4, alignSelf: "stretch", background: T.accent, borderRadius: 2 },
  main: { display: "flex", flex: 1, minHeight: 0 },
  sidebar: {
    width: 340,
    maxWidth: 340,
    padding: "16px 14px",
    display: "flex",
    flexDirection: "column",
    gap: 14,
    borderRight: `1px solid ${T.border}`,
    background: T.panel,
    overflowY: "auto",
  },
  canvas: { flex: 1, position: "relative" },
  results: {
    display: "flex",
    flexDirection: "column",
    background: T.card,
    borderRadius: 8,
    padding: "10px 12px",
    flex: 1,
    minHeight: 0,
  },
  secTitle: {
    fontSize: 10,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: T.textDim,
    borderBottom: `1px solid ${T.border}`,
    paddingBottom: 6,
  },
  btnCol: { display: "flex", flexDirection: "column", gap: 8 },
  liveGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  liveStat: {
    background: T.input,
    borderRadius: 6,
    padding: "8px 10px",
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
};

export function btnStyle(kind = "primary") {
  const base = {
    padding: "9px 14px",
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
    border: `1px solid ${T.borderMid}`,
    letterSpacing: "0.02em",
  };
  if (kind === "primary") {
    return { ...base, background: T.accent, color: "#04101f", border: "none" };
  }
  if (kind === "record") {
    return { ...base, background: "rgba(0,212,176,0.12)", color: T.accent2, borderColor: "rgba(0,212,176,0.3)" };
  }
  if (kind === "danger") {
    return { ...base, background: "rgba(239,68,68,0.14)", color: T.red, borderColor: "rgba(239,68,68,0.35)" };
  }
  return { ...base, background: T.input, color: T.textMut };
}

export function badgeStyle(tone = "neutral") {
  const base = {
    padding: "4px 10px",
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  };
  if (tone === "active") return { ...base, background: "rgba(72,214,138,0.15)", color: T.green };
  if (tone === "measuring") return { ...base, background: "rgba(74,158,255,0.15)", color: T.accent };
  if (tone === "danger") return { ...base, background: "rgba(239,68,68,0.18)", color: T.red };
  return { ...base, background: T.input, color: T.textDim };
}