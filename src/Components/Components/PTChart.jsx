import React, { useMemo } from "react";
import { T, S } from "../styles";
import { T_MIN_K, T_MAX_K, TC_K } from "../constants";
import { X_TICKS, buildSeries, niceScale, formatTick, smoothPathD, getPowerScale } from "../chartUtils";

const WIDTH = 480;
const HEIGHT = 170;
const MARGIN = { top: 12, right: 14, bottom: 26, left: 52 };
const INNER_W = WIDTH - MARGIN.left - MARGIN.right;
const INNER_H = HEIGHT - MARGIN.top - MARGIN.bottom;

const x = (t) => MARGIN.left + ((t - T_MIN_K) / (T_MAX_K - T_MIN_K)) * INNER_W;

function MiniTraceChart({ title, unit, runs, valueKey, factor = 1 }) {
  const { series, maxValue } = useMemo(() => buildSeries(runs, valueKey, factor), [runs, valueKey, factor]);
  const scale = useMemo(() => niceScale(maxValue * 1.04, 4), [maxValue]);
  const y = (v) => MARGIN.top + INNER_H - (v / scale.max) * INNER_H;
  const xTicks = X_TICKS.filter((t) => t >= T_MIN_K && t <= T_MAX_K);

  return (
    <div>
      <div style={{ fontSize: 10, color: T.textDim, marginBottom: 2, letterSpacing: "0.04em" }}>
        {title} <span style={{ color: T.textMut }}>({unit})</span>
      </div>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ width: "100%", height: "auto" }}>
        {scale.ticks.map((v, i) => (
          <line key={`gy${i}`} x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(v)} y2={y(v)} stroke={T.border} strokeWidth={1} />
        ))}

        <line x1={MARGIN.left} y1={MARGIN.top} x2={MARGIN.left} y2={HEIGHT - MARGIN.bottom} stroke={T.borderMid} strokeWidth={1} />
        <line x1={MARGIN.left} y1={HEIGHT - MARGIN.bottom} x2={WIDTH - MARGIN.right} y2={HEIGHT - MARGIN.bottom} stroke={T.borderMid} strokeWidth={1} />

        {xTicks.map((t) => (
          <text key={`xt${t}`} x={x(t)} y={HEIGHT - MARGIN.bottom + 14} fontSize={9} fill={T.textDim} textAnchor="middle" fontFamily={T.mono}>
            {t}
          </text>
        ))}
        <text x={WIDTH / 2} y={HEIGHT - 4} fontSize={9} fill={T.textDim} textAnchor="middle">
          T (K)
        </text>

        {scale.ticks.map((v, i) => (
          <text key={`yt${i}`} x={MARGIN.left - 6} y={y(v) + 3} fontSize={9} fill={T.textDim} textAnchor="end" fontFamily={T.mono}>
            {formatTick(v, scale.step)}
          </text>
        ))}

        {TC_K <= T_MAX_K && (
          <line x1={x(TC_K)} x2={x(TC_K)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} stroke={T.red} strokeDasharray="3 3" strokeWidth={1} opacity={0.4} />
        )}

        {/* One overlay per visible run, drawn in that run's colour */}
        {series.map(({ run, points }) => {
          const pts = points.map((p) => ({ x: x(p.t), y: y(p.v) }));
          return (
            <g key={run.id}>
              {pts.length >= 2 && <path d={smoothPathD(pts)} fill="none" stroke={run.color} strokeWidth={2} />}
              {points.map((p, i) => (
                <circle
                  key={`${run.id}-${p.id}`}
                  cx={pts[i].x}
                  cy={pts[i].y}
                  r={3}
                  // filled = superconducting, hollow = normal state
                  fill={p.sc ? run.color : "#0f1218"}
                  stroke={p.sc ? "#0f1218" : run.color}
                  strokeWidth={p.sc ? 1 : 1.5}
                />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function RunLegend({ runs, activeRunIndex, onToggleRun, L }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {runs.map((run, i) => {
        const isActive = i === activeRunIndex;
        const hasData = run.points.length > 0;
        return (
          <button
            key={run.id}
            type="button"
            onClick={() => onToggleRun?.(i)}
            aria-pressed={run.active}
            title={`${run.active ? "Hide" : "Show"} ${run.name}${isActive ? " (recording target)" : ""}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "3px 8px",
              borderRadius: 12,
              fontSize: 10,
              fontFamily: T.mono,
              cursor: "pointer",
              color: run.active ? T.textPri : T.textDim,
              background: isActive ? `${run.color}22` : "transparent",
              border: `${isActive ? 1.5 : 1}px ${run.active ? "solid" : "dashed"} ${run.active ? run.color : T.borderMid}`,
              opacity: run.active ? 1 : 0.6,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: run.active ? run.color : "transparent",
                border: `1.5px solid ${run.color}`,
                display: "inline-block",
              }}
            />
            {run.name}
            <span style={{ color: hasData ? T.textMut : T.textDim }}>{run.points.length}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PTChart({ L, runs, activeRunIndex = 0, onToggleRun }) {
  const hasAnyData = runs.some((r) => r.points.length > 0);
  // One shared µW / mW unit for every visible run, so curves stay comparable.
  const powerScale = useMemo(() => getPowerScale(runs), [runs]);

  return (
    <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={S.secTitle}>{L.secChart}</div>

      <RunLegend runs={runs} activeRunIndex={activeRunIndex} onToggleRun={onToggleRun} L={L} />

      <MiniTraceChart title="ΔT(T)" unit="K" runs={runs} valueKey="deltaTK" />
      <MiniTraceChart title="P(T)" unit={powerScale.unit} runs={runs} valueKey="powerW" factor={powerScale.factor} />

      {!hasAnyData && (
        <p style={{ fontSize: 11, color: T.textDim, margin: 0 }}>
          {L.chartEmptyHint || "Run a sweep or record a point to start plotting ΔT(T) and P(T)."}
        </p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 10, color: T.textMut }}>
        <MarkerKey filled label={L.chartLegendPointsSC || "Superconducting"} />
        <MarkerKey label={L.chartLegendPointsN || "Normal state"} />
      </div>
    </div>
  );
}

function MarkerKey({ filled = false, label }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: filled ? T.textMut : "transparent",
          border: `1.5px solid ${T.textMut}`,
          display: "inline-block",
        }}
      />
      {label}
    </span>
  );
}
