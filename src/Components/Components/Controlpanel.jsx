import React, { useState, useEffect } from "react";
import { T, S, btnStyle } from "../styles";
import { PHASE, T_MIN_K, T_MAX_K } from "../constants";

function ParamRow({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={{ fontSize: 11, color: T.textDim, letterSpacing: "0.04em" }}>{label}</span>
      {children}
    </div>
  );
}

function Toggle({ on, onChange, activeColor = T.accent2 }) {
  return (
    <button
      onClick={() => onChange(!on)}
      style={{
        width: 40,
        height: 22,
        borderRadius: 11,
        border: `1px solid ${on ? activeColor : T.borderMid}`,
        background: on ? `${activeColor}33` : T.input,
        position: "relative",
        cursor: "pointer",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 2,
          left: on ? 20 : 2,
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: on ? activeColor : T.textDim,
          transition: "left 0.15s ease",
        }}
      />
    </button>
  );
}

function HeaterControl({ label, on, onToggle, powerMW, onPowerChange, maxMW, unit = "mW", disabled = false }) {
  const [localPower, setLocalPower] = useState(powerMW);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isDragging) {
      setLocalPower(powerMW);
    }
  }, [powerMW, isDragging]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, opacity: disabled ? 0.5 : 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, color: T.textPri }}>{label}</span>
        <Toggle on={on} onChange={disabled ? () => {} : onToggle} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="range"
          min={0}
          max={maxMW}
          step={maxMW / 100}
          value={localPower}
          disabled={!on || disabled}
          onMouseDown={() => setIsDragging(true)}
          onTouchStart={() => setIsDragging(true)}
          onChange={(e) => {
            const val = parseFloat(e.target.value) || 0;
            setLocalPower(val);
            onPowerChange(val);
          }}
          onMouseUp={() => setIsDragging(false)}
          onTouchEnd={() => setIsDragging(false)}
          style={{ flex: 1 }}
        />
        <span style={{ fontFamily: T.mono, fontSize: 12, color: T.textMut, width: 56, textAlign: "right" }}>
          {localPower.toFixed(1)} {unit}
        </span>
      </div>
    </div>
  );
}

function LiveStat({ label, value, unit, accentColor }) {
  return (
    <div style={S.liveStat}>
      <span style={{ fontSize: 10, color: T.textDim, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
      <span style={{ fontFamily: T.mono, fontSize: 15, fontWeight: 700, color: accentColor || T.textPri }}>
        {value}
        {unit ? <span style={{ fontSize: 11, color: T.textDim, marginLeft: 4 }}>{unit}</span> : null}
      </span>
    </div>
  );
}

export function ControlPanel({
  L,
  phase,
  connectionStatus,
  temperatureK,
  targetTemperatureK,
  onSetBaseTemp,
  gradientHeaterOn,
  gradientPowerMW,
  onSetGradientHeater,
  breakawayHeaterOn,
  breakawayPowerMW,
  onSetBreakawayHeater,
  solenoidCurrentA,
  onSetSolenoidCurrent,
  fieldOe,
  criticalFieldOe,
  isSuperconducting,
  deltaTK,
  lambdaWmK,
  elapsedTime,
  dataset,
  onStartSweep,
  onStop,
  onReset,
  onRecordPoint,
  onClearDataset,
}) {
  const isSweeping = phase === PHASE.SWEEPING;

  // Local drag tracking for cryostat temperature
  const [localTargetTemp, setLocalTargetTemp] = useState(targetTemperatureK);
  const [isDraggingTemp, setIsDraggingTemp] = useState(false);

  // Local drag tracking for solenoid current
  const [localSolenoidCurrent, setLocalSolenoidCurrent] = useState(solenoidCurrentA);
  const [isDraggingCurrent, setIsDraggingCurrent] = useState(false);

  useEffect(() => {
    if (!isDraggingTemp) setLocalTargetTemp(targetTemperatureK);
  }, [targetTemperatureK, isDraggingTemp]);

  useEffect(() => {
    if (!isDraggingCurrent) setLocalSolenoidCurrent(solenoidCurrentA);
  }, [solenoidCurrentA, isDraggingCurrent]);

  return (
    <aside style={S.sidebar} className="lab-sidebar">
      {/* Connection badge */}
      <div
        style={{
          alignSelf: "flex-start",
          padding: "3px 8px",
          borderRadius: 4,
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: connectionStatus === "open" ? T.green : connectionStatus === "connecting" ? T.accent : T.red,
          background: T.input,
        }}
      >
        {connectionStatus === "open" ? L.connOpen : connectionStatus === "connecting" ? L.connConnecting : L.connClosed}
      </div>

      {/* ── Cryostat / target temperature ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={S.secTitle}>{L.secCryostat}</div>
        <ParamRow label={`${L.labelBaseTemp} — ${localTargetTemp.toFixed(2)} K`}>
          <input
            type="range"
            min={T_MIN_K}
            max={T_MAX_K}
            step={0.1}
            value={localTargetTemp}
            disabled={isSweeping}
            onMouseDown={() => setIsDraggingTemp(true)}
            onTouchStart={() => setIsDraggingTemp(true)}
            onChange={(e) => {
              const val = parseFloat(e.target.value) || T_MIN_K;
              setLocalTargetTemp(val);
              onSetBaseTemp(val);
            }}
            onMouseUp={() => setIsDraggingTemp(false)}
            onTouchEnd={() => setIsDraggingTemp(false)}
          />
        </ParamRow>
      </div>

      {/* ── Heaters ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={S.secTitle}>{L.secHeaters}</div>
        <HeaterControl
          label={L.labelGradientHeater}
          on={gradientHeaterOn}
          onToggle={(on) => onSetGradientHeater(on, gradientPowerMW)}
          powerMW={gradientPowerMW}
          onPowerChange={(v) => onSetGradientHeater(gradientHeaterOn, v)}
          maxMW={20}
        />
        <HeaterControl
          label={L.labelBreakawayHeater}
          on={breakawayHeaterOn}
          onToggle={(on) => onSetBreakawayHeater(on, breakawayPowerMW)}
          powerMW={breakawayPowerMW}
          onPowerChange={(v) => onSetBreakawayHeater(breakawayHeaterOn, v)}
          maxMW={45}
          disabled={isSweeping}
        />
      </div>

      {/* ── Applied field ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={S.secTitle}>{L.secField}</div>
        <ParamRow label={`${L.labelSolenoidCurrent} — ${localSolenoidCurrent.toFixed(2)} A`}>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={localSolenoidCurrent}
            disabled={isSweeping}
            onMouseDown={() => setIsDraggingCurrent(true)}
            onTouchStart={() => setIsDraggingCurrent(true)}
            onChange={(e) => {
              const val = parseFloat(e.target.value) || 0;
              setLocalSolenoidCurrent(val);
              onSetSolenoidCurrent(val);
            }}
            onMouseUp={() => setIsDraggingCurrent(false)}
            onTouchEnd={() => setIsDraggingCurrent(false)}
          />
        </ParamRow>
      </div>

      {/* ── Actions ── */}
      <div style={S.btnCol}>
        <button style={btnStyle("primary")} onClick={onStartSweep} disabled={isSweeping}>
          {L.btnStartSweep}
        </button>
        <button style={btnStyle("secondary")} onClick={onStop} disabled={!isSweeping}>
          {L.btnStop}
        </button>
        <button style={btnStyle("secondary")} onClick={onReset}>
          {L.btnReset}
        </button>
      </div>

      {/* ── Live readout ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={S.secTitle}>{L.secLive}</div>
        <div style={S.liveGrid}>
          <LiveStat label={L.liveTemp} value={temperatureK.toFixed(3)} accentColor={T.accent} />
          <LiveStat label={L.liveTarget} value={targetTemperatureK.toFixed(2)} accentColor={T.textMut} />
          <LiveStat label={L.liveField} value={fieldOe.toFixed(1)} accentColor={T.accent2} />
          <LiveStat label={L.liveCriticalField} value={criticalFieldOe.toFixed(1)} accentColor={T.textMut} />
          <LiveStat label={L.liveDeltaT} value={deltaTK.toFixed(4)} accentColor={T.textPri} />
          <LiveStat label={L.liveLambda} value={lambdaWmK.toFixed(2)} accentColor={T.green} />
        </div>
        <div
          style={{
            padding: "4px 10px",
            borderRadius: 4,
            textAlign: "center",
            background: isSuperconducting ? "rgba(0,212,176,0.15)" : "rgba(239,68,68,0.15)",
            color: isSuperconducting ? T.accent2 : T.red,
            fontSize: 11,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          {isSuperconducting ? L.stateSC : L.stateN}
        </div>
        <button style={btnStyle("record")} onClick={onRecordPoint} disabled={lambdaWmK <= 0}>
          {L.btnRecordPoint}
        </button>
      </div>

      {dataset.length > 0 && (
        <button onClick={onClearDataset} style={{ ...btnStyle("secondary"), fontSize: 12 }}>
          {L.btnClear}
        </button>
      )}
    </aside>
  );
}