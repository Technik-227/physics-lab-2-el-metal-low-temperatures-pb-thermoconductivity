import React from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

import { useThermalStore } from "./store";
import { useThermalSocket } from "./useThermalSocket";
import { Scene3D } from "./Scene3D";
import { ControlPanel } from "./ControlPanel";
import { HardwareReadouts } from "./HardwareReadouts";
import { LambdaChart } from "./LambdaChart";
import { ResultsPanel } from "./ResultsPanel";

import { T, S } from "../styles";
import { PHASE } from "./constants";
import { TRANSLATIONS } from "./translations";

export default function ThermalConductivityLabMain() {
  const socket = useThermalSocket();

  const language = useThermalStore((s) => s.language);
  const L = TRANSLATIONS[language] || TRANSLATIONS.en;

  // Telemetry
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
  const thermocoupleUV = useThermalStore((s) => s.thermocoupleUV);
  const thermometerOhm = useThermalStore((s) => s.thermometerOhm);
  const thermometerCurrentUA = useThermalStore((s) => s.thermometerCurrentUA);
  const voltmeterV727mV = useThermalStore((s) => s.voltmeterV727mV);
  const voltmeterV734mV = useThermalStore((s) => s.voltmeterV734mV);
  const voltmeterV238uV = useThermalStore((s) => s.voltmeterV238uV);
  const elapsedTime = useThermalStore((s) => s.elapsedTime);
  const dataset = useThermalStore((s) => s.dataset);

  // Client-side actions
  const recordPoint = useThermalStore((s) => s.recordPoint);
  const clearDataset = useThermalStore((s) => s.clearDataset);
  const buildSetBaseTempPayload = useThermalStore((s) => s.buildSetBaseTempPayload);
  const buildStartSweepPayload = useThermalStore((s) => s.buildStartSweepPayload);

  // ── Handlers: mutate local optimistic state is unnecessary here — the
  // Go backend is authoritative, so these just forward commands over the
  // socket and let the next EVT_DATA frame update the store. ─────────────
  const handleSetBaseTemp = (t) => socket.setBaseTemp(buildSetBaseTempPayload(t).temperatureK);
  const handleSetGradientHeater = (on, powerMW) => socket.setGradientHeater(on, powerMW);
  const handleSetBreakawayHeater = (on, powerMW) => socket.setBreakawayHeater(on, powerMW);
  const handleSetSolenoidCurrent = (a) => socket.setSolenoidCurrent(a);
  const handleStartSweep = () => socket.startSweep(buildStartSweepPayload());
  const handleStop = () => socket.stop();
  const handleReset = () => socket.resetBackend();

  const statusLabel =
    phase === PHASE.SWEEPING ? L.statusSweeping : phase === PHASE.MANUAL ? L.statusManual : L.statusIdle;
  const isActive = phase !== PHASE.IDLE;

  return (
    <div style={S.app}>
      {/* Header */}
      <header style={S.header} className="lab-header">
        <div style={S.accentBar} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: T.accent, marginBottom: 4 }}>
            {L.labNumber}
          </div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: "0.03em" }}>{L.appTitle}</h1>
        </div>

        <div
          style={{
            padding: "4px 10px",
            borderRadius: 4,
            background: isActive ? "rgba(72,214,138,0.15)" : T.input,
            color: isActive ? T.green : T.textDim,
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
        <ControlPanel
          L={L}
          phase={phase}
          connectionStatus={connectionStatus}
          temperatureK={temperatureK}
          targetTemperatureK={targetTemperatureK}
          onSetBaseTemp={handleSetBaseTemp}
          gradientHeaterOn={gradientHeaterOn}
          gradientPowerMW={gradientPowerMW}
          onSetGradientHeater={handleSetGradientHeater}
          breakawayHeaterOn={breakawayHeaterOn}
          breakawayPowerMW={breakawayPowerMW}
          onSetBreakawayHeater={handleSetBreakawayHeater}
          solenoidCurrentA={solenoidCurrentA}
          onSetSolenoidCurrent={handleSetSolenoidCurrent}
          fieldOe={fieldOe}
          criticalFieldOe={criticalFieldOe}
          isSuperconducting={isSuperconducting}
          deltaTK={deltaTK}
          lambdaWmK={lambdaWmK}
          elapsedTime={elapsedTime}
          dataset={dataset}
          onStartSweep={handleStartSweep}
          onStop={handleStop}
          onReset={handleReset}
          onRecordPoint={recordPoint}
          onClearDataset={clearDataset}
        />

        <div style={S.canvas} className="lab-canvas">
          <Canvas shadows camera={{ position: [0.8, 1.1, 0.8], fov: 40 }} style={{ background: "#141820" }}>
            <Scene3D phase={phase} gradientHeaterOn={gradientHeaterOn} breakawayHeaterOn={breakawayHeaterOn} highlightedPart={null} />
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

        <div
          style={{
            width: 380,
            maxWidth: 380,
            padding: "16px 14px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
            borderLeft: `1px solid ${T.border}`,
            background: T.panel,
            overflowY: "auto",
          }}
        >
          <HardwareReadouts
            L={L}
            voltmeterV727mV={voltmeterV727mV}
            voltmeterV734mV={voltmeterV734mV}
            voltmeterV238uV={voltmeterV238uV}
            thermometerCurrentUA={thermometerCurrentUA}
            thermometerOhm={thermometerOhm}
          />
          <LambdaChart L={L} dataset={dataset} />
          <ResultsPanel L={L} dataset={dataset} />
        </div>
      </div>
    </div>
  );
}