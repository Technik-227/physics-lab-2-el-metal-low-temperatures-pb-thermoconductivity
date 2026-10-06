import React, { useState, useEffect, useRef, useCallback } from "react";
import { T, S, btnStyle } from "../styles";
import {
  PHASE,
  T_MIN_K,
  T_MAX_K,
  GRADIENT_TEMP_MIN_K,
  GRADIENT_TEMP_MAX_K,
  BREAKAWAY_HEATER_TEMP_K,
  MAX_SOLENOID_CURRENT_A,
} from "../constants";
import { formatPower, formatResistance, formatResistivityReadout } from "../units";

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

function StaticValueBadge({ value }) {
  return (
    <span
      style={{
        alignSelf: "flex-start",
        fontFamily: T.mono,
        fontSize: 12,
        color: T.textMut,
        background: T.input,
        border: `1px solid ${T.borderMid}`,
        borderRadius: 4,
        padding: "3px 8px",
      }}
    >
      {value}
    </span>
  );
}

function GradientHeaterControl({ label, on, onToggle, tempK, onTempChange, minK, maxK, disabled = false, onBeginDrag, onEndDrag }) {
  const [localTemp, sliderProps] = useLiveSlider("gradientTempK", tempK, onTempChange, onBeginDrag, onEndDrag);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, opacity: disabled ? 0.5 : 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, color: T.textPri }}>{label}</span>
        <Toggle on={on} onChange={onToggle} disabled={disabled} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="range"
          min={minK}
          max={maxK}
          step={1}
          value={localTemp}
          disabled={!on || disabled}
          {...sliderProps}
          style={{ flex: 1 }}
        />
        <span style={{ fontFamily: T.mono, fontSize: 12, color: T.textMut, width: 56, textAlign: "right" }}>
          {localTemp.toFixed(0)} K
        </span>
      </div>
    </div>
  );
}

function BreakawayHeaterControl({ label, on, onToggle, disabled = false }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, opacity: disabled ? 0.5 : 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, color: T.textPri }}>{label}</span>
        <Toggle on={on} onChange={onToggle} disabled={disabled} />
      </div>
      <StaticValueBadge value={`${BREAKAWAY_HEATER_TEMP_K.toFixed(1)} K`} />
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

// Chips (1 … 8 = Curve 1 … 8) that choose which run / sample receives newly recorded points and the next sweep.
function RunSelector({ runs, activeRunIndex, onSwitchRun, disabled = false }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {runs.map((run, i) => {
        const selected = i === activeRunIndex;
        return (
          <button
            key={run.id}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onSwitchRun(i)}
            title={`${run.label || run.name} — ${run.points.length} point(s)`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "4px 9px",
              borderRadius: 12,
              fontSize: 11,
              fontFamily: T.mono,
              cursor: disabled ? "default" : "pointer",
              opacity: disabled && !selected ? 0.5 : 1,
              color: selected ? T.textPri : T.textMut,
              background: selected ? `${run.color}22` : T.input,
              border: `${selected ? 1.5 : 1}px solid ${selected ? run.color : T.borderMid}`,
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: run.color, display: "inline-block" }} />
            {i + 1}
          </button>
        );
      })}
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
  gradientTempK,
  onSetGradientHeater,
  breakawayHeaterOn,
  onSetBreakawayHeater,
  solenoidCurrentA,
  onSetSolenoidCurrent,
  fieldOe,
  criticalFieldOe,
  isSuperconducting,
  deltaTK,
  powerW,
  resistanceOhm,
  rhoOhmCm,
  overload,
  sweepProgress = 0,
  runs,
  activeRunIndex,
  onSwitchRun,
  onStartSweep,
  onStop,
  onReset,
  onRecordPoint,
  onClearRun,
  onClearAllRuns,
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

  const activeRun = runs[activeRunIndex] || runs[0];
  const runsWithData = runs.reduce((n, r) => n + (r.points.length > 0 ? 1 : 0), 0);

  const power = formatPower(powerW);
  const resistance = formatResistance(resistanceOhm);
  // self-ranging: mΩ·cm up to 1000 mΩ·cm, then Ω·cm (scientific notation for extreme values)
  const rhoReadout = formatResistivityReadout(rhoOhmCm);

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
        <ParamRow label={`${L.labelBaseTemp} — ${localTargetTemp.toFixed(0)} K${isSweeping ? " (locked)" : ""}`}>
          {/* Locked once the sweep starts: the sweep owns the setpoint. */}
          <input
            type="range"
            min={T_MIN_K}
            max={T_MAX_K}
            step={1}
            value={localTargetTemp}
            disabled={isSweeping}
            {...tempSliderProps}
          />
        </ParamRow>
      </div>

      {/* ── Heaters ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={S.secTitle}>{L.secHeaters}</div>
        <GradientHeaterControl
          label={L.labelGradientHeater}
          on={gradientHeaterOn}
          onToggle={(on) => onSetGradientHeater(on, undefined)}
          tempK={gradientTempK}
          onTempChange={(v) => onSetGradientHeater(undefined, v)}
          minK={GRADIENT_TEMP_MIN_K}
          maxK={GRADIENT_TEMP_MAX_K}
          onBeginDrag={onBeginDrag}
          onEndDrag={onEndDrag}
        />
        <BreakawayHeaterControl
          label={L.labelBreakawayHeater}
          on={breakawayHeaterOn}
          onToggle={(on) => onSetBreakawayHeater(on)}
          disabled={isSweeping}
        />
      </div>

      {/* ── Applied field ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={S.secTitle}>{L.secField}</div>
        <ParamRow label={`${L.labelSolenoidCurrent} — ${localSolenoidCurrent.toFixed(2)} A`}>
          {/* Deliberately live during a sweep: the field is an independent axis. */}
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
          <LiveStat label={L.liveTemp} value={temperatureK.toFixed(2)} unit="K" accentColor={T.accent} />
          <LiveStat label={L.liveTarget} value={targetTemperatureK.toFixed(1)} unit="K" accentColor={T.textMut} />
          <LiveStat label={L.liveField} value={fieldOe.toFixed(2)} unit="Oe" accentColor={T.accent2} />
          <LiveStat label={L.liveCriticalField} value={criticalFieldOe.toFixed(1)} unit="Oe" accentColor={T.textMut} />
          <LiveStat label={L.liveDeltaT} value={deltaTK.toFixed(4)} unit="K" accentColor={T.textPri} />
          <LiveStat label={L.livePower || "P"} value={power.value} unit={power.unit} accentColor={T.textPri} />
          <LiveStat
            label={L.liveResistance || "R"}
            value={overload ? "OVLD" : resistance.value}
            unit={overload ? "" : resistance.unit}
            accentColor={overload ? T.red : T.green}
          />
          <LiveStat
            label={L.liveResistivity || "ρ"}
            value={overload ? "OVLD" : rhoReadout.value}
            unit={overload ? "" : rhoReadout.unit}
            accentColor={overload ? T.red : T.green}
          />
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
        <ParamRow label={`${L.labelRecordInto || "Record into"} — ${activeRun.label || activeRun.name}`}>
          <RunSelector runs={runs} activeRunIndex={activeRunIndex} onSwitchRun={onSwitchRun} disabled={isSweeping} />
        </ParamRow>
        <button style={btnStyle("record")} onClick={onRecordPoint}>
          {L.btnRecordPoint}
        </button>
      </div>

      {activeRun.points.length > 0 && (
        <button onClick={() => onClearRun(activeRunIndex)} style={{ ...btnStyle("secondary"), fontSize: 12 }}>
          {L.btnClear} — {activeRun.name}
        </button>
      )}
      {runsWithData > 1 && (
        <button onClick={onClearAllRuns} style={{ ...btnStyle("danger"), fontSize: 12 }}>
          {L.btnClearAll || "Clear all runs"}
        </button>
      )}
    </aside>
  );
}
