import React, { useState, useEffect, useRef, useCallback } from "react";
import { T, S, btnStyle } from "../styles";
import {
  PHASE,
  T_MIN_K,
  T_MAX_K,
  MAX_GRADIENT_POWER_MW,
  MAX_BREAKAWAY_POWER_MW,
  MAX_SOLENOID_CURRENT_A,
} from "../constants";

function useLiveSlider(field, value, onCommit, onBeginDrag, onEndDrag) {
  const [local, setLocal] = useState(value);
  const draggingRef = useRef(false);
  const valueRef = useRef(value);

  valueRef.current = value;

  useEffect(() => {
    if (!draggingRef.current) setLocal(value);
  }, [value]);

  useEffect(() => {
    const release = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      onEndDrag?.(field);
      setLocal(valueRef.current);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
      if (draggingRef.current) {
        draggingRef.current = false;
        onEndDrag?.(field);
      }
    };
  }, [field, onEndDrag]);

  const handlePointerDown = useCallback(() => {
    if (draggingRef.current) return;
    draggingRef.current = true;
    onBeginDrag?.(field);
  }, [field, onBeginDrag]);

  const handleChange = useCallback(
    (event) => {
      const parsed = parseFloat(event.target.value);
      const next = Number.isFinite(parsed) ? parsed : 0;
      setLocal(next);
      onCommit(next);
    },
    [onCommit],
  );

  return [local, { onPointerDown: handlePointerDown, onChange: handleChange }];
}

function ParamRow({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={{ fontSize: 11, color: T.textDim, letterSpacing: "0.04em" }}>{label}</span>
      {children}
    </div>
  );
}

function Toggle({ on, onChange, activeColor = T.accent2, disabled = false }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={() => !disabled && onChange(!on)}
      style={{
        width: 40,
        height: 22,
        borderRadius: 11,
        border: `1px solid ${on ? activeColor : T.borderMid}`,
        background: on ? `${activeColor}33` : T.input,
        position: "relative",
        cursor: disabled ? "default" : "pointer",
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

function HeaterControl({
  label,
  field,
  on,
  onToggle,
  powerMW,
  onPowerChange,
  maxMW,
  unit = "mW",
  disabled = false,
  onBeginDrag,
  onEndDrag,
}) {
  const [localPower, sliderProps] = useLiveSlider(field, powerMW, onPowerChange, onBeginDrag, onEndDrag);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, opacity: disabled ? 0.5 : 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, color: T.textPri }}>{label}</span>
        <Toggle on={on} onChange={onToggle} disabled={disabled} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="range"
          min={0}
          max={maxMW}
          step={maxMW / 100}
          value={localPower}
          disabled={!on || disabled}
          {...sliderProps}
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
  sweepProgress = 0,
  dataset,
  onStartSweep,
  onStop,
  onReset,
  onRecordPoint,
  onClearDataset,
  onBeginDrag,
  onEndDrag,
}) {
  const isSweeping = phase === PHASE.SWEEPING;
  const isOffline = connectionStatus !== "open";

  const [localTargetTemp, tempSliderProps] = useLiveSlider(
    "targetTemperatureK",
    targetTemperatureK,
    onSetBaseTemp,
    onBeginDrag,
    onEndDrag,
  );

  const [localSolenoidCurrent, currentSliderProps] = useLiveSlider(
    "solenoidCurrentA",
    solenoidCurrentA,
    onSetSolenoidCurrent,
    onBeginDrag,
    onEndDrag,
  );

  const solenoidEnergized = solenoidCurrentA > 0;

  return (
    <aside style={S.sidebar} className="lab-sidebar">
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
            {...tempSliderProps}
          />
        </ParamRow>
      </div>

      {/* ── Heaters ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={S.secTitle}>{L.secHeaters}</div>
        <HeaterControl
          label={L.labelGradientHeater}
          field="gradientPowerMW"
          on={gradientHeaterOn}
          onToggle={(on) => onSetGradientHeater(on, undefined)}
          powerMW={gradientPowerMW}
          onPowerChange={(v) => onSetGradientHeater(undefined, v)}
          maxMW={MAX_GRADIENT_POWER_MW}
          onBeginDrag={onBeginDrag}
          onEndDrag={onEndDrag}
        />
        <HeaterControl
          label={L.labelBreakawayHeater}
          field="breakawayPowerMW"
          on={breakawayHeaterOn}
          onToggle={(on) => onSetBreakawayHeater(on, undefined)}
          powerMW={breakawayPowerMW}
          onPowerChange={(v) => onSetBreakawayHeater(undefined, v)}
          maxMW={MAX_BREAKAWAY_POWER_MW}
          disabled={isSweeping}
          onBeginDrag={onBeginDrag}
          onEndDrag={onEndDrag}
        />
      </div>

      {/* ── Applied field ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={S.secTitle}>{L.secField}</div>
          {solenoidEnergized && (
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: T.accent,
                background: "rgba(74,158,255,0.15)",
                padding: "2px 7px",
                borderRadius: 4,
              }}
            >
              {L.solenoidEnergized || "Coil energized"}
            </span>
          )}
        </div>
        <ParamRow label={`${L.labelSolenoidCurrent} — ${localSolenoidCurrent.toFixed(2)} A`}>
          {/* Deliberately live during a sweep: the field is an independent
              axis of the measurement, and the server now applies it on the
              next tick without interrupting the ramp. */}
          <input
            type="range"
            min={0}
            max={MAX_SOLENOID_CURRENT_A}
            step={0.01}
            value={localSolenoidCurrent}
            {...currentSliderProps}
          />
        </ParamRow>
      </div>

      {/* ── Actions ── */}
      <div style={S.btnCol}>
        <button style={btnStyle("primary")} onClick={onStartSweep} disabled={isSweeping || isOffline}>
          {L.btnStartSweep}
        </button>
        <button style={btnStyle("secondary")} onClick={onStop} disabled={!isSweeping}>
          {L.btnStop}
        </button>
        <button style={btnStyle("secondary")} onClick={onReset}>
          {L.btnReset}
        </button>
        {isSweeping && (
          <div style={{ height: 3, borderRadius: 2, background: T.input, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${Math.round(sweepProgress * 100)}%`, background: T.accent }} />
          </div>
        )}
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