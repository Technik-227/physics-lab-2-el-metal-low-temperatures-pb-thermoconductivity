import React, { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

import { useDomainLock } from "./Hooks/useDomainLock";
import { useSimStore } from "./store";
import { usePhysicsEngine } from "./Hooks/usePhysicsEngine";
import { Scene3D } from "./Scene3D";
import { Sidebar } from "./Components/Sidebar";
import { TermsModal } from "./Tabs/TermsModal";
import { SettingsModal } from "./Tabs/SettingsModal";
import { AboutModal } from "./Tabs/AboutModal";

import { T, S } from "./styles";
import { PHASE, HE_FILL_LEVEL } from "./constants";
import { TRANSLATIONS } from "./translations";

export default function Main() {
  useDomainLock();

  const { startSweep: engineStartSweep, runDiscreteStep, stopSim } = usePhysicsEngine();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const language = useSimStore((s) => s.language);
  const L = TRANSLATIONS[language] || TRANSLATIONS.en || {};

  // Store Selectors
  const phase = useSimStore((s) => s.phase);
  const temperatureK = useSimStore((s) => s.temperatureK);
  const rampRateAPerS = useSimStore((s) => s.rampRateAPerS);
  const fieldStepKOe = useSimStore((s) => s.fieldStepKOe);
  const sweepMode = useSimStore((s) => s.sweepMode);
  const fieldKOe = useSimStore((s) => s.fieldKOe);
  const currentA = useSimStore((s) => s.currentA);
  const voltageUxMV = useSimStore((s) => s.voltageUxMV);
  const resistivityRho = useSimStore((s) => s.resistivityRho);
  const resistivityBg = useSimStore((s) => s.resistivityBg);
  const elapsedTime = useSimStore((s) => s.elapsedTime);
  const dataset = useSimStore((s) => s.dataset);

  // Store Actions
  const setTemperature = useSimStore((s) => s.setTemperature);
  const setRampRate = useSimStore((s) => s.setRampRate);
  const setFieldStep = useSimStore((s) => s.setFieldStep);
  const setSweepMode = useSimStore((s) => s.setSweepMode);
  const startSweepStore = useSimStore((s) => s.startSweep);
  const recordPoint = useSimStore((s) => s.recordPoint);
  const clearDataset = useSimStore((s) => s.clearDataset);
  const clearQuench = useSimStore((s) => s.clearQuench);
  const resetStore = useSimStore((s) => s.reset);
  const buildStartSweepPayload = useSimStore((s) => s.buildStartSweepPayload);

  // Event Handlers
  const handleStartSweep = () => {
    const started = startSweepStore();
    if (started) {
      engineStartSweep(buildStartSweepPayload());
    }
  };

  const handleReset = () => {
    stopSim();
    resetStore();
  };

  const statusLabel =
    phase === PHASE.RAMPING
      ? L.statusRamping || "RAMPING"
      : phase === PHASE.MEASURING
      ? L.statusMeasuring || "MEASURING"
      : phase === PHASE.QUENCH_WARNING
      ? L.statusQuench || "QUENCH WARNING"
      : L.statusReady || "READY";

  const isActive = phase === PHASE.RAMPING || phase === PHASE.MEASURING;
  const isQuenched = phase === PHASE.QUENCH_WARNING;

  return (
    <div style={S.app}>
      {/* Header */}
      <header style={S.header} className="lab-header">
        <div style={S.accentBar} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: T.accent, marginBottom: 4 }}>
            {L.labNumber || "LAB 04"}
          </div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: "0.03em" }}>
            {L.appTitle || "Shubnikov–de Haas Effect"}
          </h1>
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => setTermsOpen(true)}
            style={{
              background: termsOpen ? T.input : "transparent",
              border: `1px solid ${T.borderMid}`,
              borderRadius: 6,
              color: T.textMut,
              fontSize: 12,
              padding: "6px 10px",
              cursor: "pointer",
            }}
          >
            {L.btnTerms || "📋 Terms"}
          </button>

          <button
            onClick={() => setAboutOpen(true)}
            style={{
              background: aboutOpen ? T.input : "transparent",
              border: `1px solid ${T.borderMid}`,
              borderRadius: 6,
              color: T.textMut,
              fontSize: 12,
              padding: "6px 10px",
              cursor: "pointer",
            }}
          >
            {L.btnAbout || "About"}
          </button>

          <button
            onClick={() => setSettingsOpen(true)}
            style={{
              background: settingsOpen ? T.input : "transparent",
              border: `1px solid ${T.borderMid}`,
              borderRadius: 6,
              color: T.textMut,
              fontSize: 12,
              padding: "6px 10px",
              cursor: "pointer",
            }}
          >
            {L.btnSettings || "Settings"}
          </button>
        </div>

        <div
          style={{
            padding: "4px 10px",
            borderRadius: 4,
            background: isQuenched ? "rgba(239,68,68,0.2)" : isActive ? "rgba(72,214,138,0.15)" : T.input,
            color: isQuenched ? T.red : isActive ? T.green : T.textDim,
            fontSize: 11,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          {statusLabel}
        </div>
      </header>

      <div style={S.main} className="lab-main">
        <Sidebar
          L={L}
          phase={phase}
          temperatureK={temperatureK}
          setTemperature={setTemperature}
          sweepMode={sweepMode}
          setSweepMode={setSweepMode}
          rampRateAPerS={rampRateAPerS}
          setRampRate={setRampRate}
          fieldStepKOe={fieldStepKOe}
          setFieldStep={setFieldStep}
          fieldKOe={fieldKOe}
          currentA={currentA}
          voltageUxMV={voltageUxMV}
          resistivityRho={resistivityRho}
          resistivityBg={resistivityBg}
          elapsedTime={elapsedTime}
          dataset={dataset}
          onStartSweep={handleStartSweep}
          onRunStep={runDiscreteStep}
          onReset={handleReset}
          onClearQuench={clearQuench}
          onRecordPoint={recordPoint}
          onClearDataset={clearDataset}
        />

        <div style={S.canvas} className="lab-canvas">
          <Canvas shadows camera={{ position: [0.8, 1.1, 0.8], fov: 40 }} style={{ background: "#141820" }}>
            <Scene3D phase={phase} heliumLevel={HE_FILL_LEVEL} highlightedPart={null} />
            <OrbitControls
              target={[0, 0.9, 0]}
              makeDefault
              minPolarAngle={0.1}
              maxPolarAngle={Math.PI / 2 + 0.1}
              maxDistance={3}
              minDistance={0.4}
            />
          </Canvas>
        </div>
      </div>

      <TermsModal isOpen={termsOpen} onClose={() => setTermsOpen(false)} />
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <Analytics />
      <SpeedInsights />
    </div>
  );
}