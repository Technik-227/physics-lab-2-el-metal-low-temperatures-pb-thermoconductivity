import React from "react";
import { T, S, btnStyle } from "../styles";
import { useSimStore } from "../store";
import {
  PHASE,
  SWEEP_MODE,
  GRID_STEP_K,
  FIELD_H_OPTIONS,
  FIELD_H_MIN_OE,
  FIELD_H_MAX_OE,
  SOLENOID_OE_PER_AMP,
  ROD_DIAMETER_MM,
  TAP_GAP_MM,
  HELIUM_TEMPERATURE_K,
  SWEEP_START_K,
  SWEEP_END_K,
  SWEEP_POINTS,
  curveForField,
} from "../constants";
import { CURVE_INFO, curveLabel, formatFieldOe, curveTitle } from "../units";
import { t as translate, unitLabel } from "../translations";

const card = { background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 };

function ParamRow({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      <span style={{ fontSize: 11, color: T.textDim, letterSpacing: "0.04em" }}>{label}</span>
      {children}
    </div>
  );
}

function ChipGroup({ options, activeKey, onSelect, disabled, formatLabel, dotColor, getTitle }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {options.map((key) => {
        const active = key === activeKey;
        return (
          <button
            key={key}
            onClick={() => onSelect(key)}
            disabled={disabled}
            title={getTitle ? getTitle(key) : undefined}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 12px",
              borderRadius: 12,
              fontSize: 12,
              cursor: disabled ? "default" : "pointer",
              fontFamily: T.mono,
              border: `1px solid ${active ? T.accent : T.borderMid}`,
              background: active ? "rgba(74,158,255,0.15)" : T.input,
              color: active ? T.accent : T.textMut,
              opacity: disabled && !active ? 0.5 : 1,
            }}
          >
            {dotColor && <span style={{ width: 6, height: 6, borderRadius: "50%", background: dotColor(key), display: "inline-block" }} />}
            {formatLabel ? formatLabel(key) : key}
          </button>
        );
      })}
    </div>
  );
}

function ConstantsBox({ title, rows }) {
  return (
    <div
      role="group"
      aria-label={title}
      style={{ background: T.input, border: `1px solid ${T.border}`, borderRadius: 6, padding: "8px 10px", display: "flex", flexDirection: "column", gap: 6 }}
    >
      <span style={{ fontSize: 10, color: T.textDim, letterSpacing: "0.06em", textTransform: "uppercase" }}>{title}</span>
      {rows.map((r) => (
        <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontSize: 11, color: T.textMut }}>{r.label}</span>
          <span style={{ fontFamily: T.mono, fontSize: 12, fontWeight: 700, color: T.textPri, whiteSpace: "nowrap" }}>
            {r.value}
            <span style={{ fontSize: 10, fontWeight: 500, color: T.textDim, marginLeft: 4 }}>{r.unit}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function Sidebar({ L, onStartSweep, onRunStep, onReset, onFieldChange }) {
  const phase = useSimStore((s) => s.phase);
  const curve = useSimStore((s) => s.curve);
  const sweepMode = useSimStore((s) => s.sweepMode);
  const fieldH = useSimStore((s) => s.fieldH);
  const setFieldH = useSimStore((s) => s.setFieldH);
  const setSweepMode = useSimStore((s) => s.setSweepMode);
  const selectField = onFieldChange || setFieldH;
  const connected = useSimStore((s) => s.connectionStatus === "open");

  const t = (key, vars) => translate(L, key, vars);
  const unit = (u) => unitLabel(L, u);
  const info = CURVE_INFO[curve];
  const curveName = curveLabel(L, curve);
  const isIdle = phase === PHASE.IDLE;
  const isCooling = phase === PHASE.COOLING;
  const isMeasuring = phase === PHASE.MEASURING;
  const isDone = phase === PHASE.COMPLETED;
  const discrete = sweepMode === SWEEP_MODE.DISCRETE;
  const canChangeField = connected && (isIdle || isDone);

  const constantRows = [
    { label: t("constSolenoid"), value: String(SOLENOID_OE_PER_AMP), unit: t("unitOePerA") },
    { label: t("constRodDiameter"), value: ROD_DIAMETER_MM.toFixed(2), unit: unit("mm") },
    { label: t("constTapGap"), value: String(TAP_GAP_MM), unit: unit("mm") },
    { label: t("constHelium"), value: HELIUM_TEMPERATURE_K.toFixed(1), unit: unit("K") },
  ];

  const startLabel = isCooling
    ? t("btnCooling")
    : isDone
    ? t("btnDone")
    : !isIdle && !discrete
    ? t("btnMeasuring")
    : t("btnStartSweep");

  return (
    <aside
      style={{ ...S.sidebar, width: "auto", minWidth: 0, boxSizing: "border-box", overflowX: "hidden", overflowY: "auto" }}
      className="lab-sidebar"
    >
      <div style={card}>
        <div style={S.secTitle}>{t("secParams")}</div>

        <ConstantsBox title={t("labelConstants")} rows={constantRows} />

        <ParamRow label={`${t("labelFieldH")} — ${formatFieldOe(fieldH)} ${unit("Oe")}`}>
          <ChipGroup
            options={FIELD_H_OPTIONS}
            activeKey={fieldH}
            onSelect={selectField}
            disabled={!canChangeField}
            formatLabel={(h) => String(h)}
            dotColor={(h) => CURVE_INFO[curveForField(h)].color}
            getTitle={(h) => `${h} ${unit("Oe")} → ${curveLabel(L, curveForField(h))}`}
          />
          <span style={{ fontSize: 10, color: T.textDim }}>
            {t("hintFieldRange")} {FIELD_H_MIN_OE}–{FIELD_H_MAX_OE} {unit("Oe")}
          </span>
          <span style={{ fontSize: 11, color: T.textMut }}>
            {t("hintFieldCurve")}: <span style={{ color: info.color, fontFamily: T.mono, fontWeight: 700 }}>{curveName}</span>
          </span>
          <span style={{ fontSize: 10, color: T.textDim, lineHeight: 1.4 }}>{curveTitle(L, curve)}</span>
        </ParamRow>

        <ParamRow label={t("labelSweepMode")}>
          <ChipGroup
            options={[SWEEP_MODE.CONTINUOUS, SWEEP_MODE.DISCRETE]}
            activeKey={sweepMode}
            onSelect={setSweepMode}
            disabled={!connected || !isIdle}
            formatLabel={(m) => (m === SWEEP_MODE.CONTINUOUS ? t("modeContinuous") : t("modeDiscrete"))}
          />
          <span style={{ fontSize: 10, color: T.textDim, lineHeight: 1.4 }}>
            {t(discrete ? "sweepSummaryDiscrete" : "sweepSummaryAuto", {
              from: SWEEP_START_K.toFixed(1),
              to: SWEEP_END_K.toFixed(1),
              k: unit("K"),
              n: SWEEP_POINTS,
              step: GRID_STEP_K.toFixed(1),
            })}
          </span>
        </ParamRow>
      </div>

      {!connected && (
        <div style={{ fontSize: 11, color: "#ef4444", lineHeight: 1.5, padding: "0 4px" }}>{t("hintOffline")}</div>
      )}

      <div style={S.btnCol}>
        <button
          style={btnStyle("primary")}
          onClick={isIdle ? onStartSweep : onRunStep}
          disabled={!connected || (discrete ? !(isIdle || isMeasuring) : !isIdle)}
        >
          {discrete && isMeasuring ? `${t("btnRunStep")} (+${GRID_STEP_K.toFixed(1)} ${unit("K")})` : startLabel}
        </button>
        <button style={btnStyle("secondary")} onClick={onReset} disabled={!connected || isIdle}>
          {t("btnReset")}
        </button>
      </div>
    </aside>
  );
}
