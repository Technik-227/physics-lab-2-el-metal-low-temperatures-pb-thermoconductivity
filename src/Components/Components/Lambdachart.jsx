import React, { useMemo, useState } from "react";
import { T, S } from "../styles";
import { T_MIN_K, T_MAX_K, TC_K } from "../constants";
import { normalLambda, supercondLambda } from "../physicsEngine.js";

const WIDTH = 480;
const HEIGHT = 240;
const MARGIN = { top: 14, right: 14, bottom: 30, left: 44 };
const FALLBACK_MAX_Y = 140;

function buildScales(maxY) {
  const innerW = WIDTH - MARGIN.left - MARGIN.right;
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (t) => MARGIN.left + ((t - T_MIN_K) / (T_MAX_K - T_MIN_K)) * innerW;
  const y = (lambda) => MARGIN.top + innerH - (lambda / maxY) * innerH;
  return { x, y, innerW, innerH };
}

function pathFor(points, x, y) {
  return points.map((p, i) => `${i === 0 ? "M" : "L"} ${x(p.t).toFixed(2)} ${y(p.lambda).toFixed(2)}`).join(" ");
}

function smoothPath(points) {
  if (points.length === 0) return "";
  if (points.length === 1) return "";
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}`;
  }
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function LambdaChart({ L, dataset }) {
  const [showModel, setShowModel] = useState(false);

  const nPoints = useMemo(
    () => dataset.filter((p) => p.state === "N").slice().sort((a, b) => a.temperatureK - b.temperatureK),
    [dataset],
  );
  const scPoints = useMemo(
    () => dataset.filter((p) => p.state === "SC").slice().sort((a, b) => a.temperatureK - b.temperatureK),
    [dataset],
  );

  const { modelNormal, modelSC } = useMemo(() => {
    if (!showModel) return { modelNormal: [], modelSC: [] };
    const nPts = [];
    for (let t = T_MIN_K; t <= T_MAX_K + 1e-9; t += 0.2) nPts.push({ t, lambda: normalLambda(t) });
    const scPts = [];
    const scMax = Math.min(TC_K, T_MAX_K);
    for (let t = T_MIN_K; t <= scMax + 1e-9; t += 0.2) scPts.push({ t, lambda: supercondLambda(t) });
    return { modelNormal: nPts, modelSC: scPts };
  }, [showModel]);

  const maxY = useMemo(() => {
    const datasetMax = dataset.reduce((m, p) => Math.max(m, p.lambdaWmK), 0);
    const modelMax = Math.max(0, ...modelNormal.map((p) => p.lambda), ...modelSC.map((p) => p.lambda));
    const observed = Math.max(datasetMax, modelMax);
    return (observed > 0 ? observed : FALLBACK_MAX_Y) * 1.15;
  }, [dataset, modelNormal, modelSC]);

  const { x, y } = buildScales(maxY);

  const xTicks = [2, 4, 6, 8, 10].filter((t) => t >= T_MIN_K && t <= T_MAX_K);
  const yTickCount = 4;
  const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) => (maxY / yTickCount) * i);

  const nTracePts = nPoints.map((p) => ({ x: x(p.temperatureK), y: y(p.lambdaWmK) }));
  const scTracePts = scPoints.map((p) => ({ x: x(p.temperatureK), y: y(p.lambdaWmK) }));

  const modelNormalPath = showModel ? pathFor(modelNormal, x, y) : "";
  const modelSCPath = showModel ? pathFor(modelSC, x, y) : "";

  const hasAnyData = dataset.length > 0;

  return (
    <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={S.secTitle}>{L.secChart}</div>
        <button
          onClick={() => setShowModel((v) => !v)}
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            padding: "3px 8px",
            borderRadius: 4,
            border: `1px solid ${showModel ? T.accent : T.borderMid}`,
            background: showModel ? "rgba(74,158,255,0.15)" : "transparent",
            color: showModel ? T.accent : T.textDim,
            cursor: "pointer",
          }}
        >
          {L.chartToggleModel || "Model overlay"}
        </button>
      </div>

      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ width: "100%", height: "auto", marginTop: 6 }}>
        {/* gridlines */}
        {yTicks.map((v, i) => (
          <line key={`gy${i}`} x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(v)} y2={y(v)} stroke={T.border} strokeWidth={1} />
        ))}

        {/* axes */}
        <line x1={MARGIN.left} y1={MARGIN.top} x2={MARGIN.left} y2={HEIGHT - MARGIN.bottom} stroke={T.borderMid} strokeWidth={1} />
        <line
          x1={MARGIN.left}
          y1={HEIGHT - MARGIN.bottom}
          x2={WIDTH - MARGIN.right}
          y2={HEIGHT - MARGIN.bottom}
          stroke={T.borderMid}
          strokeWidth={1}
        />

        {/* x tick labels */}
        {xTicks.map((t) => (
          <text key={`xt${t}`} x={x(t)} y={HEIGHT - MARGIN.bottom + 16} fontSize={10} fill={T.textDim} textAnchor="middle" fontFamily={T.mono}>
            {t}
          </text>
        ))}
        <text x={WIDTH / 2} y={HEIGHT - 4} fontSize={10} fill={T.textDim} textAnchor="middle">
          T (K)
        </text>

        {/* y tick labels */}
        {yTicks.map((v, i) => (
          <text key={`yt${i}`} x={MARGIN.left - 6} y={y(v) + 3} fontSize={9} fill={T.textDim} textAnchor="end" fontFamily={T.mono}>
            {v.toFixed(0)}
          </text>
        ))}

        {/* critical temperature marker */}
        {TC_K <= T_MAX_K && (
          <line x1={x(TC_K)} x2={x(TC_K)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} stroke={T.red} strokeDasharray="3 3" strokeWidth={1} opacity={0.5} />
        )}

        {/* Optional theoretical model overlay — off by default, so nothing
            is pre-drawn until the user explicitly asks to compare. */}
        {showModel && <path d={modelNormalPath} fill="none" stroke={T.accent} strokeWidth={1.5} strokeDasharray="5 4" opacity={0.55} />}
        {showModel && <path d={modelSCPath} fill="none" stroke="#5eead4" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.55} />}

        {/* Recorded-data traces: a line only appears once 2+ points of that
            state have been measured, smoothly fit through the actual data. */}
        {nTracePts.length >= 2 && <path d={smoothPath(nTracePts)} fill="none" stroke={T.red} strokeWidth={2} />}
        {scTracePts.length >= 2 && <path d={smoothPath(scTracePts)} fill="none" stroke={T.accent2} strokeWidth={2} />}

        {/* Scatter points appear first, as each measurement is taken */}
        {dataset.map((p) => (
          <circle
            key={p.id}
            cx={x(p.temperatureK)}
            cy={y(p.lambdaWmK)}
            r={3.5}
            fill={p.state === "SC" ? T.accent2 : T.red}
            stroke="#0f1218"
            strokeWidth={1}
          />
        ))}
      </svg>

      {!hasAnyData && (
        <p style={{ fontSize: 11, color: T.textDim, marginTop: 6 }}>
          {L.chartEmptyHint || "Run a sweep or record a point to start plotting λ(T)."}
        </p>
      )}

      {/* legend */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 6, fontSize: 10, color: T.textMut }}>
        <LegendSwatch color={T.red} label={L.chartLegendPointsN} />
        <LegendSwatch color={T.accent2} label={L.chartLegendPointsSC} />
        {showModel && <LegendSwatch color={T.accent} label={L.chartLegendN} line dashed />}
        {showModel && <LegendSwatch color="#5eead4" label={L.chartLegendSC} line dashed />}
      </div>
    </div>
  );
}

function LegendSwatch({ color, label, line = false, dashed = false }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      {line ? (
        <span
          style={{
            width: 14,
            height: dashed ? 0 : 2,
            borderTop: dashed ? `2px dashed ${color}` : "none",
            background: dashed ? "transparent" : color,
            display: "inline-block",
          }}
        />
      ) : (
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, display: "inline-block" }} />
      )}
      {label}
    </span>
  );
}