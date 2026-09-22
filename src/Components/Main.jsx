import React, { useState, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

import { useThermalStore, selectInstrumentHistory } from "./store";
import { useThermalSocket } from "./Hooks/useSimulationSocket";
import { Scene3D } from "./Scene3D";
import { ControlPanel } from "../Components/Components/Controlpanel";
import { HardwareReadouts } from "../Components/Components/Hardwarereadouts";
import { LambdaChart } from "../Components/Components/Lambdachart";
import { ResultsPanel } from "../Components/Components/ResultsPanel";
import { TermsModal } from "./Tabs/TermsModal";
import { SettingsModal } from "./Tabs/SettingsModal";
import { AboutModal } from "./Tabs/AboutModal";

import { T, S } from "./styles";
import { PHASE } from "./constants";
import { TRANSLATIONS } from "./translations";

export default function ThermalConductivityLabMain() {
  useThermalSocket();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const language = useThermalStore((s) => s.language);
  const L = TRANSLATIONS[language] || TRANSLATIONS.en;

  const phase = useThermalStore((s) => s.phase);
  const connectionStatus = useThermalStore((s) => s.connectionStatus);
  const temperatureK = useThermalStore((s) => s.temperatureK);
  const targetTemperatureK = useThermalStore((s) => s.targetTemperatureK);
  const fieldOe = useThermalStore((s) => s.fieldOe);
  const criticalFieldOe = useThermalStore((s) => s.criticalFieldOe);
  const isSuperconducting = useThermalStore((s) => s.isSuperconducting);
  const gradientHeaterOn = useThermalStore((s) => s.gradientHeaterOn);
  const gradientPowerMW = useThermalStore((s) => s.gradientPowerMW);
  const breakawayHeaterOn = useThermalStore((s) => s.breakawayHeaterOn);
  const breakawayPowerMW = useThermalStore((s) => s.breakawayPowerMW);
  const solenoidCurrentA = useThermalStore((s) => s.solenoidCurrentA);
  const deltaTK = useThermalStore((s) => s.deltaTK);
  const lambdaWmK = useThermalStore((s) => s.lambdaWmK);
  const thermometerOhm = useThermalStore((s) => s.thermometerOhm);
  const thermometerCurrentUA = useThermalStore((s) => s.thermometerCurrentUA);
  const voltmeterV727mV = useThermalStore((s) => s.voltmeterV727mV);
  const voltmeterV734mV = useThermalStore((s) => s.voltmeterV734mV);
  const voltmeterV238uV = useThermalStore((s) => s.voltmeterV238uV);
  const sweepProgress = useThermalStore((s) => s.sweepProgress);
  const dataset = useThermalStore((s) => s.dataset);
  const liveHistory = useThermalStore((s) => s.liveHistory);

  const setTargetTemperatureK = useThermalStore((s) => s.setTargetTemperatureK);
  const setGradientHeater = useThermalStore((s) => s.setGradientHeater);
  const setBreakawayHeater = useThermalStore((s) => s.setBreakawayHeater);
  const setSolenoidCurrentA = useThermalStore((s) => s.setSolenoidCurrentA);
  const recordPoint = useThermalStore((s) => s.recordPoint);
  const clearDataset = useThermalStore((s) => s.clearDataset);
  const startSweep = useThermalStore((s) => s.startSweep);
  const stopSweep = useThermalStore((s) => s.stopSweep);
  const resetRun = useThermalStore((s) => s.resetRun);
  const beginParamDrag = useThermalStore((s) => s.beginParamDrag);
  const endParamDrag = useThermalStore((s) => s.endParamDrag);

  const statusLabel =
    phase === PHASE.SWEEPING ? L.statusSweeping : phase === PHASE.MANUAL ? L.statusManual : L.statusIdle;
  const isActive = phase !== PHASE.IDLE;

  const instrumentHistories = useMemo(
    () => selectInstrumentHistory({ liveHistory }),
    [liveHistory],
  );

  const instrumentReadouts = useMemo(
    () => ({
      v727: { value: voltmeterV727mV, unit: "mV", history: instrumentHistories.v727 },
      v734: { value: voltmeterV734mV, unit: "mV", history: instrumentHistories.v734 },
      v238: { value: voltmeterV238uV, unit: "µV", history: instrumentHistories.v238 },
    }),
    [voltmeterV727mV, voltmeterV734mV, voltmeterV238uV, instrumentHistories],
  );

  return (
    <div style={S.app}>
      <header style={S.header} className="lab-header">
        <div style={S.accentBar} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: T.accent, marginBottom: 4 }}>
            {L.labNumber}
          </div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: "0.03em" }}>{L.appTitle}</h1>
        </div>

        <div style={{ display: "flex", alignItems: "stretch", border: `1px solid ${T.borderMid}`, borderRadius: 6, overflow: "hidden", fontFamily: T.mono }}>
          <button onClick={() => setSettingsOpen(true)} style={{ background: settingsOpen ? T.input : "transparent", border: "none", borderRight: `1px solid ${T.borderMid}`, color: T.textMut, fontSize: 12, padding: "6px 12px", cursor: "pointer", whiteSpace: "nowrap" }}>
            {L.btnSettings ? `⚙ ${L.btnSettings}` : "⚙ Settings"}
          </button>
          <button onClick={() => setAboutOpen(true)} style={{ background: aboutOpen ? T.input : "transparent", border: "none", borderRight: `1px solid ${T.borderMid}`, color: T.textMut, fontSize: 12, padding: "6px 12px", cursor: "pointer", whiteSpace: "nowrap" }}>
            {L.btnAbout || "About the Project"}
          </button>
          <button onClick={() => setTermsOpen(true)} style={{ background: termsOpen ? T.input : "transparent", border: "none", color: T.textMut, fontSize: 12, padding: "6px 12px", cursor: "pointer", whiteSpace: "nowrap" }}>
            {L.btnTerms || "Terms of Service"}
          </button>
        </div>

        <div style={{ padding: "4px 10px", borderRadius: 4, background: isActive ? "rgba(72,214,138,0.15)" : T.input, color: isActive ? T.green : T.textDim, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          {statusLabel}
        </div>
      </header>

      <div style={S.main} className="lab-main">
        <ControlPanel
          L={L}
          phase={phase}
          connectionStatus={connectionStatus}
          temperatureK={temperatureK}
          targetTemperatureK={targetTemperatureK}
          onSetBaseTemp={setTargetTemperatureK}
          gradientHeaterOn={gradientHeaterOn}
          gradientPowerMW={gradientPowerMW}
          onSetGradientHeater={setGradientHeater}
          breakawayHeaterOn={breakawayHeaterOn}
          breakawayPowerMW={breakawayPowerMW}
          onSetBreakawayHeater={setBreakawayHeater}
          solenoidCurrentA={solenoidCurrentA}
          onSetSolenoidCurrent={setSolenoidCurrentA}
          fieldOe={fieldOe}
          criticalFieldOe={criticalFieldOe}
          isSuperconducting={isSuperconducting}
          deltaTK={deltaTK}
          lambdaWmK={lambdaWmK}
          sweepProgress={sweepProgress}
          dataset={dataset}
          onStartSweep={startSweep}
          onStop={stopSweep}
          onReset={resetRun}
          onRecordPoint={recordPoint}
          onClearDataset={clearDataset}
          onBeginDrag={beginParamDrag}
          onEndDrag={endParamDrag}
        />

        <div style={S.canvas} className="lab-canvas">
          <Canvas shadows camera={{ position: [0.8, 1.1, 0.8], fov: 40 }} style={{ background: "#141820" }}>
            <Scene3D
              phase={phase}
              gradientHeaterOn={gradientHeaterOn}
              breakawayHeaterOn={breakawayHeaterOn}
              highlightedPart={null}
              solenoidCurrentA={solenoidCurrentA}
              readouts={instrumentReadouts}
            />
            <OrbitControls target={[0, 0.9, 0]} makeDefault minPolarAngle={0.1} maxPolarAngle={Math.PI / 2 + 0.1} maxDistance={3} minDistance={0.4} />
          </Canvas>
        </div>

        <div className="lab-info" style={{ width: 380, maxWidth: 380, padding: "16px 14px", display: "flex", flexDirection: "column", gap: 14, borderLeft: `1px solid ${T.border}`, background: T.panel, overflowY: "auto" }}>
          <HardwareReadouts
            L={L}
            voltmeterV727mV={voltmeterV727mV}
            voltmeterV734mV={voltmeterV734mV}
            voltmeterV238uV={voltmeterV238uV}
            thermometerCurrentUA={thermometerCurrentUA}
            thermometerOhm={thermometerOhm}
            histories={instrumentHistories}
          />
          <LambdaChart L={L} dataset={dataset} />
          <ResultsPanel L={L} dataset={dataset} />
        </div>
      </div>

      <TermsModal isOpen={termsOpen} onClose={() => setTermsOpen(false)} />
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}