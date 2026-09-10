import React from "react";
import { T, S, btnStyle } from "../styles";
import { PHASE, SWEEP_MODE, TEMPERATURES_K, SAFE_RAMP_RATE_A_PER_S, MIN_FIELD_STEP_KOE } from "../constants";

function ParamRow({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={{ fontSize: 11, color: T.textDim, letterSpacing: "0.04em" }}>{label}</span>
      {children}
    </div>
  );
}

function ChipGroup({ options, activeKey, onSelect, disabled, formatLabel }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {options.map((key) => {
        const active = key === activeKey;
        return (
          <button
            key={key}
            onClick={() => onSelect(key)}
            disabled={disabled}
            style={{
              padding: "4px 12px",
              borderRadius: 12,
              fontSize: 12,
              cursor: disabled ? "default" : "pointer",
              fontFamily: T.mono,
              border: `1px solid ${active ? T.accent : T.borderMid}`,
              background: active ? "rgba(74,158,255,0.15)" : T.input,
              color: active ? T.accent : T.textMut,
            }}
          >
            {formatLabel ? formatLabel(key) : key}
          </button>
        );
      })}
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

export function Sidebar({
  L,
  phase,
  temperatureK,
  setTemperature,
  sweepMode,
  setSweepMode,
  rampRateAPerS,
  setRampRate,
  fieldStepKOe,
  setFieldStep,
  fieldKOe,
  currentA,
  voltageUxMV,
  resistivityRho,
  resistivityBg,
  elapsedTime,
  dataset,
  onStartSweep,
  onRunStep,
  onReset,
  onClearQuench,
  onRecordPoint,
  onClearDataset,
}) {
  const isIdle = phase === PHASE.IDLE;
  const isQuenched = phase === PHASE.QUENCH_WARNING;
  const isBusy = !isIdle && !isQuenched;
  const rhoRatio = resistivityBg > 0 ? resistivityRho / resistivityBg : 0;

  return (
    <aside style={S.sidebar}>
      {/* ── Cryostat ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={S.secTitle}>{L.secCryostat}</div>
        <ParamRow label={L.labelTemperature}>
          <ChipGroup
            options={TEMPERATURES_K}
            activeKey={temperatureK}
            onSelect={setTemperature}
            disabled={!isIdle}
            formatLabel={(k) => (k === 4.2 ? L.temp42 : L.temp21)}
          />
        </ParamRow>
      </div>

      {/* ── Field sweep ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={S.secTitle}>{L.secSweep}</div>
        <ParamRow label={L.labelSweepMode}>
          <ChipGroup
            options={[SWEEP_MODE.CONTINUOUS, SWEEP_MODE.DISCRETE]}
            activeKey={sweepMode}
            onSelect={setSweepMode}
            disabled={!isIdle}
            formatLabel={(m) => (m === SWEEP_MODE.CONTINUOUS ? L.modeContinuous : L.modeDiscrete)}
          />
        </ParamRow>

        {sweepMode === SWEEP_MODE.CONTINUOUS ? (
          <ParamRow label={`${L.labelRampRate} — ${rampRateAPerS.toFixed(2)} A/s`}>
            <input
              type="range"
              min={0.01}
              max={SAFE_RAMP_RATE_A_PER_S}
              step={0.01}
              value={rampRateAPerS}
              disabled={!isIdle}
              onChange={(e) => setRampRate(parseFloat(e.target.value))}
            />
          </ParamRow>
        ) : (
          <ParamRow label={`${L.labelFieldStep} — ${fieldStepKOe.toFixed(2)} kOe`}>
            <input
              type="range"
              min={MIN_FIELD_STEP_KOE}
              max={0.5}
              step={0.05}
              value={fieldStepKOe}
              disabled={!isIdle}
              onChange={(e) => setFieldStep(parseFloat(e.target.value))}
            />
          </ParamRow>
        )}
      </div>

      {/* ── Actions ── */}
      <div style={S.btnCol}>
        {isQuenched ? (
          <button style={btnStyle("danger")} onClick={onClearQuench}>
            {L.btnClearQuench}
          </button>
        ) : sweepMode === SWEEP_MODE.CONTINUOUS ? (
          <button style={btnStyle("primary")} onClick={onStartSweep} disabled={!isIdle}>
            {L.btnStartSweep}
          </button>
        ) : (
          <>
            <button style={btnStyle("primary")} onClick={isIdle ? onStartSweep : onRunStep} disabled={fieldKOe >= 15 && !isIdle}>
              {isIdle ? L.btnStartSweep : L.btnRunStep}
            </button>
          </>
        )}
        <button style={btnStyle("secondary")} onClick={onReset} disabled={isIdle}>
          {L.btnReset}
        </button>
      </div>

      {/* ── Live readout ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={S.secTitle}>{L.secLive}</div>
        <div style={S.liveGrid}>
          <LiveStat label={L.liveField} value={fieldKOe.toFixed(2)} accentColor={T.accent} />
          <LiveStat label={L.liveCurrent} value={currentA.toFixed(3)} accentColor={T.accent2} />
          <LiveStat label={L.liveUx} value={voltageUxMV.toFixed(3)} accentColor={T.textPri} />
          <LiveStat label={L.liveRho} value={rhoRatio.toFixed(3)} accentColor={T.green} />
        </div>
        <button style={btnStyle("record")} onClick={onRecordPoint} disabled={isBusy === false && !isIdle ? false : fieldKOe <= 0}>
          {L.btnRecordPoint}
        </button>
      </div>

      {/* ── Measurements Table ── */}
      <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div style={S.secTitle}>{L.secMeasurements}</div>
        {dataset.length === 0 ? (
          <p style={{ fontSize: 12, color: T.textDim, marginTop: 8 }}>{L.noResultsSidebar}</p>
        ) : (
          <div style={{ overflowY: "auto", flex: 1, marginTop: 8 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: T.mono, fontSize: 10, tableLayout: "fixed" }}>
              <thead>
                <tr>
                  <th style={{ width: "15%", textAlign: "left", padding: "4px 2px", color: T.textDim, borderBottom: `1px solid ${T.border}`, fontSize: 9, textTransform: "uppercase" }}>
                    {L.colId}
                  </th>
                  <th style={{ width: "30%", textAlign: "left", padding: "4px 2px", color: T.textDim, borderBottom: `1px solid ${T.border}`, fontSize: 9, textTransform: "uppercase" }}>
                    {L.colField}
                  </th>
                  <th style={{ width: "30%", textAlign: "left", padding: "4px 2px", color: T.textDim, borderBottom: `1px solid ${T.border}`, fontSize: 9, textTransform: "uppercase" }}>
                    {L.colInvField}
                  </th>
                  <th style={{ width: "25%", textAlign: "left", padding: "4px 2px", color: T.textDim, borderBottom: `1px solid ${T.border}`, fontSize: 9, textTransform: "uppercase" }}>
                    {L.colRho}
                  </th>
                </tr>
              </thead>
              <tbody>
                {dataset.map((p) => (
                  <tr key={p.id}>
                    <td style={{ padding: "5px 2px", color: T.textMut, borderBottom: `1px solid ${T.border}` }}>{p.id}</td>
                    <td style={{ padding: "5px 2px", color: T.textMut, borderBottom: `1px solid ${T.border}` }}>{p.fieldKOe.toFixed(2)}</td>
                    <td style={{ padding: "5px 2px", color: T.textMut, borderBottom: `1px solid ${T.border}` }}>{p.invFieldKOe.toFixed(3)}</td>
                    <td style={{ padding: "5px 2px", color: T.accent, borderBottom: `1px solid ${T.border}`, fontWeight: 600 }}>
                      {(p.resistivityBg > 0 ? p.resistivityRho / p.resistivityBg : 0).toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {dataset.length > 0 && (
          <button onClick={onClearDataset} style={{ ...btnStyle("secondary"), marginTop: 8, fontSize: 12 }}>
            {L.btnClear}
          </button>
        )}
      </div>
    </aside>
  );
}