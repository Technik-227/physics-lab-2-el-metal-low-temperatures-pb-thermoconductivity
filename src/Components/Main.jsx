import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

import { useDomainLock } from "./Hooks/useDomainLock";
import { useBackendLink } from "./Hooks/useSimulationSocket";
import { useSimStore } from "./store";
import { Scene3D } from "./Scene3D";
import { Sidebar } from "./Components/Sidebar";
import { ResultsPanel } from "./Components/ResultsPanel";
import { TermsModal } from "./Tabs/TermsModal";
import { SettingsModal } from "./Tabs/SettingsModal";
import { AboutModal } from "./Tabs/AboutModal";

import { T, S } from "./styles";
import { PHASE } from "./constants";
import { getTranslations, t as translate } from "./translations";

function useBreakpoint() {
  const read = () => {
    const w = typeof window === "undefined" ? 1440 : window.innerWidth;
    return w >= 1200 ? "wide" : w >= 900 ? "medium" : "narrow";
  };
  const [bp, setBp] = useState(read);
  useEffect(() => {
    const onResize = () => setBp(read());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return bp;
}

const GRID_COLUMNS = {
  wide: "minmax(260px, 300px) minmax(0, 1fr) minmax(360px, 440px)",
  medium: "minmax(220px, 250px) minmax(0, 1fr) minmax(300px, 340px)",
  narrow: "minmax(0, 1fr)",
};

const headerBtn = (open) => ({
  background: open ? T.input : "transparent",
  border: `1px solid ${T.borderMid}`,
  borderRadius: 6,
  color: T.textMut,
  fontSize: 12,
  padding: "6px 10px",
  cursor: "pointer",
});

export default function Main() {
  useDomainLock();
  useBackendLink();

  const breakpoint = useBreakpoint();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const language = useSimStore((s) => s.language);
  const L = getTranslations(language);

  useEffect(() => {
    document.title = L.appTitle;
    document.documentElement.lang = language;
  }, [L, language]);

  const phase = useSimStore((s) => s.phase);
  const shellCutaway = useSimStore((s) => s.shellCutaway);
  const setShellCutaway = useSimStore((s) => s.setShellCutaway);
  const solenoidCurrentA = useSimStore((s) => s.solenoidCurrentA);
  const connectionStatus = useSimStore((s) => s.connectionStatus);
  const reconnectInfo = useSimStore((s) => s.reconnectInfo);

  const startSweep = useSimStore((s) => s.startSweep);
  const stepSweep = useSimStore((s) => s.stepSweep);
  const reset = useSimStore((s) => s.reset);
  const setCurve = useSimStore((s) => s.setCurve);
  const setFieldH = useSimStore((s) => s.setFieldH);

  const statusLabel =
    phase === PHASE.LOWERING_SAMPLE
      ? L.statusLowering
      : phase === PHASE.MEASURING
      ? L.statusMeasuring
      : phase === PHASE.COMPLETED
      ? L.statusCompleted
      : L.statusReady;

  const isActive = phase === PHASE.LOWERING_SAMPLE || phase === PHASE.MEASURING;
  const isDone = phase === PHASE.COMPLETED;

  const linkLabel =
    connectionStatus === "open"
      ? L.linkServer
      : connectionStatus === "connecting"
      ? reconnectInfo.attempt > 0
        ? translate(L, "linkReconnecting", { attempt: reconnectInfo.attempt })
        : L.linkConnecting
      : L.linkOffline;
  const linkColor = connectionStatus === "open" ? T.green : connectionStatus === "connecting" ? T.accent : "#ef4444";

  return (
    <div style={S.app}>
      <header style={{ ...S.header, flexWrap: "wrap", rowGap: 8 }} className="lab-header">
        <div style={S.accentBar} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: T.accent, marginBottom: 4 }}>
            {L.labNumber}
          </div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: "0.03em" }}>
            {L.appTitle}
          </h1>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setTermsOpen(true)} style={headerBtn(termsOpen)}>
            {L.btnTerms}
          </button>
          <button onClick={() => setAboutOpen(true)} style={headerBtn(aboutOpen)}>
            {L.btnAbout}
          </button>
          <button onClick={() => setSettingsOpen(true)} style={headerBtn(settingsOpen)}>
            {L.btnSettings}
          </button>
        </div>

        <div style={{ fontSize: 10, color: linkColor, fontFamily: T.mono }}>{linkLabel}</div>

        <div
          style={{
            padding: "4px 10px",
            borderRadius: 4,
            background: isActive ? "rgba(72,214,138,0.15)" : isDone ? "rgba(74,158,255,0.15)" : T.input,
            color: isActive ? T.green : isDone ? T.accent : T.textDim,
            fontSize: 11,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          {statusLabel}
        </div>
      </header>

      <div
        style={{
          ...S.main,
          display: "grid",
          gridTemplateColumns: GRID_COLUMNS[breakpoint],
          gridTemplateRows: breakpoint === "narrow" ? "auto" : "minmax(0, 1fr)",
          minHeight: 0,
          ...(breakpoint === "narrow" ? { height: "auto", overflowY: "auto" } : { overflow: "hidden" }),
        }}
        className="lab-main"
      >
        <Sidebar L={L} onStartSweep={() => startSweep()} onRunStep={() => stepSweep()} onReset={() => reset()} onFieldChange={(h) => setFieldH(h)} />

        <div
          style={{
            ...S.canvas,
            position: "relative",
            minWidth: 0,
            minHeight: breakpoint === "narrow" ? "60vh" : 0,
            height: breakpoint === "narrow" ? "60vh" : undefined,
            overflow: "hidden",
          }}
          className="lab-canvas"
        >
          <Canvas shadows camera={{ position: [1.3, 1.5, 1.3], fov: 40 }} style={{ background: "#141820" }}>
            <Scene3D solenoidCurrentA={solenoidCurrentA} />
            <OrbitControls
              target={[0, 1.0, 0]}
              makeDefault
              minPolarAngle={0.1}
              maxPolarAngle={Math.PI / 2 + 0.1}
              maxDistance={3.5}
              minDistance={0.4}
            />
          </Canvas>

          <button
            type="button"
            aria-pressed={shellCutaway}
            onClick={() => setShellCutaway(!shellCutaway)}
            title={
              shellCutaway
                ? L.titleShellClosed
                : L.titleShellCutaway
            }
            style={{ ...headerBtn(shellCutaway), position: "absolute", left: 10, bottom: 10, background: "rgba(15,18,24,0.85)" }}
          >
            {shellCutaway ? L.btnShellClosed : L.btnShellCutaway}
          </button>
        </div>

        <ResultsPanel L={L} onCurveChange={(id) => setCurve(id)} />
      </div>

      <TermsModal isOpen={termsOpen} onClose={() => setTermsOpen(false)} />
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <Analytics />
      <SpeedInsights />
    </div>
  );
}
