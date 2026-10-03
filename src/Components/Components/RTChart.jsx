import React, { useMemo } from "react";
import { T, S } from "../styles";
import { TC_K } from "../constants";
import {
  RT_X_MIN_K,
  RT_X_MAX_K,
  RT_X_TICKS,
  RHO_THEME as C,
  buildSeries,
  buildStateSegments,
  buildResistivityReference,
  pointResistivityOhmCm,
  normalResistivityAt,
  getResistivityScale,
  niceRange,
  formatTick,
  polylinePathD,
  smoothPathD,
  seriesOffsetPx,
} from "../chartUtils";

// One tall chart: the whole panel height now belongs to ρ(T).
const WIDTH = 480;
const HEIGHT = 340;
const MARGIN = { top: 16, right: 18, bottom: 46, left: 70 };
const X0 = MARGIN.left;
const X1 = WIDTH - MARGIN.right;
const Y0 = MARGIN.top;
const Y1 = HEIGHT - MARGIN.bottom;
const INNER_W = X1 - X0;
const INNER_H = Y1 - Y0;

const MONO = T.mono || "monospace";

// Grid, black L-shaped axes, outward major + minor ticks, tick labels, axis titles, Tc marker.
function ChartFrame({ range, x, y, unit }) {
  const xStep = RT_X_TICKS[1] - RT_X_TICKS[0];
  const xMinor = RT_X_TICKS.slice(0, -1).map((t) => t + xStep / 2);
  const yMinor = range.ticks.map((v) => v + range.step / 2).filter((v) => v < range.max);

  return (
    <>
      {/* light grid */}
      {range.ticks.map((v, i) => (
        <line key={`gy${i}`} x1={X0} x2={X1} y1={y(v)} y2={y(v)} stroke={C.grid} strokeWidth={1} />
      ))}
      {RT_X_TICKS.filter((t) => t > RT_X_MIN_K).map((t) => (
        <line key={`gx${t}`} x1={x(t)} x2={x(t)} y1={Y0} y2={Y1} stroke={C.grid} strokeWidth={1} />
      ))}

      {/* ticks (outward) */}
      {range.ticks.map((v, i) => (
        <line key={`ty${i}`} x1={X0 - 5} x2={X0} y1={y(v)} y2={y(v)} stroke={C.axis} strokeWidth={1.2} />
      ))}
      {yMinor.map((v, i) => (
        <line key={`tym${i}`} x1={X0 - 3} x2={X0} y1={y(v)} y2={y(v)} stroke={C.axis} strokeWidth={1} />
      ))}
      {RT_X_TICKS.map((t) => (
        <line key={`tx${t}`} x1={x(t)} x2={x(t)} y1={Y1} y2={Y1 + 5} stroke={C.axis} strokeWidth={1.2} />
      ))}
      {xMinor.map((t) => (
        <line key={`txm${t}`} x1={x(t)} x2={x(t)} y1={Y1} y2={Y1 + 3} stroke={C.axis} strokeWidth={1} />
      ))}

      {/* tick labels */}
      {RT_X_TICKS.map((t) => (
        <text key={`xl${t}`} x={x(t)} y={Y1 + 18} fontSize={10} fill={C.text} textAnchor="middle" fontFamily={MONO}>
          {t}
        </text>
      ))}
      {range.ticks.map((v, i) => (
        <text key={`yl${i}`} x={X0 - 9} y={y(v) + 3.5} fontSize={10} fill={C.text} textAnchor="end" fontFamily={MONO}>
          {formatTick(v, range.step)}
        </text>
      ))}

      {/* Tc marker */}
      {TC_K <= RT_X_MAX_K && TC_K >= RT_X_MIN_K && (
        <>
          <line x1={x(TC_K)} x2={x(TC_K)} y1={Y0} y2={Y1} stroke={C.tc} strokeDasharray="3 3" strokeWidth={1} opacity={0.55} />
          <text x={x(TC_K) + 4} y={Y0 + 10} fontSize={9} fill={C.tc} fontFamily={MONO}>
            Tc = {TC_K} K
          </text>
        </>
      )}

      {/* black axes */}
      <path d={`M ${X0} ${Y0} L ${X0} ${Y1} L ${X1} ${Y1}`} fill="none" stroke={C.axis} strokeWidth={1.5} strokeLinejoin="miter" />

      {/* axis titles */}
      <text x={(X0 + X1) / 2} y={HEIGHT - 8} fontSize={12} fill={C.text} textAnchor="middle" fontFamily={MONO}>
        T, K
      </text>
      <text transform={`translate(14 ${(Y0 + Y1) / 2}) rotate(-90)`} fontSize={12} fill={C.text} textAnchor="middle" fontFamily={MONO}>
        ρ ({unit})
      </text>
    </>
  );
}

// Text with a white halo so guide labels stay readable over lines.
function HaloText({ x, y, fill, children }) {
  return (
    <text x={x} y={y} fontSize={9.5} fill={fill} fontFamily={MONO} stroke={C.paper} strokeWidth={3} paintOrder="stroke" strokeLinejoin="round">
      {children}
    </text>
  );
}

// ── ρ(T) ───────────────────────────────────────────────────────────────────
// ρ = R · A/L. The unit (mΩ·cm / µΩ·cm / nΩ·cm) is shared by every visible run.
function ResistivityChart({ runs }) {
  const scale = useMemo(() => getResistivityScale(runs), [runs]);
  const { series, maxValue } = useMemo(
    () => buildSeries(runs, pointResistivityOhmCm, scale.factor),
    [runs, scale.factor],
  );
  const ref = useMemo(() => buildResistivityReference(scale.factor), [scale.factor]);
  const refMax = ref.normal[ref.normal.length - 1].v;
  // Anchored at 0: ticks never go negative, and a thin bottom pad keeps the ρ = 0 trace
  // (superconducting state) visible just above the x axis instead of hidden under it.
  const range = useMemo(
    () => niceRange(0, Math.max(maxValue, refMax), 7, { padBottom: 0.05, tickMin: 0 }),
    [maxValue, refMax],
  );

  const x = (t) => X0 + ((t - RT_X_MIN_K) / (RT_X_MAX_K - RT_X_MIN_K)) * INNER_W;
  const y = (v) => Y0 + INNER_H - ((v - range.min) / (range.max - range.min)) * INNER_H;
  const toPts = (arr) => arr.map((p) => ({ x: x(p.t), y: y(p.v) }));
  const normalAt = (t) => normalResistivityAt(t, scale.factor);

  return (
    <div style={{ background: C.paper, borderRadius: 6, border: "1px solid #d1d5db", overflow: "hidden" }}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ width: "100%", height: "auto", display: "block" }}>
        <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill={C.paper} />
        <ChartFrame range={range} x={x} y={y} unit={scale.unit} />

        {/* ρ = 0 baseline */}
        <line x1={X0} x2={X1} y1={y(0)} y2={y(0)} stroke={C.zeroLine} strokeWidth={1} />

        {/* Schematic guides: normal metal (→ residual ρ0 at 0 K) vs superconductor (ρ → 0 at Tc) */}
        <path d={smoothPathD(toPts(ref.normal))} fill="none" stroke={C.guideNormal} strokeWidth={1.3} strokeDasharray="5 4" opacity={0.7} />
        <path d={smoothPathD(toPts(ref.scAbove))} fill="none" stroke={C.guideSC} strokeWidth={1.3} strokeDasharray="2 3" opacity={0.7} />
        <line x1={x(ref.scZero[0].t)} x2={x(ref.scZero[1].t)} y1={y(0)} y2={y(0)} stroke={C.guideSC} strokeWidth={1.3} strokeDasharray="2 3" opacity={0.7} />
        <line x1={x(ref.drop.t)} x2={x(ref.drop.t)} y1={y(ref.drop.from)} y2={y(ref.drop.to)} stroke={C.guideSC} strokeWidth={1.3} strokeDasharray="2 3" opacity={0.7} />
        <HaloText x={x(0.3)} y={y(normalAt(0.3)) - 9} fill={C.guideNormal}>
          Normal state (residual ρ₀ at 0 K)
        </HaloText>
        <HaloText x={x(3.2)} y={y(0) - 9} fill={C.guideSC}>
          Superconductor: ρ = 0
        </HaloText>

        {/* One overlay per visible run: solid segments, a vertical drop at Tc, dark circular markers */}
        {series.map(({ run, points }, si) => {
          const off = seriesOffsetPx(si, series.length);
          const { segments, jumps } = buildStateSegments(points, normalAt);
          const P = (p) => ({ x: x(p.t), y: y(p.v) + off });
          return (
            <g key={run.id}>
              {segments.map(
                (seg, k) =>
                  seg.points.length >= 2 && (
                    <path key={k} d={polylinePathD(seg.points.map(P))} fill="none" stroke={run.color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
                  ),
              )}
              {jumps.map((j, k) => (
                <line key={`j${k}`} x1={x(j.t)} x2={x(j.t)} y1={y(j.from) + off} y2={y(j.to) + off} stroke={run.color} strokeWidth={1.8} />
              ))}
              {points.map((p) => {
                const c = P(p);
                return <circle key={`${run.id}-${p.id}`} cx={c.x} cy={c.y} r={3.3} fill={C.marker} stroke={run.color} strokeWidth={1.5} />;
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function RunLegend({ runs, activeRunIndex, onToggleRun }) {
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

export function RTChart({ L, runs, activeRunIndex = 0, onToggleRun }) {
  const hasAnyData = runs.some((r) => r.points.length > 0);

  return (
    <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={S.secTitle}>{L.secChartRho || "ρ(T): electrical resistivity"}</div>

      <RunLegend runs={runs} activeRunIndex={activeRunIndex} onToggleRun={onToggleRun} />

      <ResistivityChart runs={runs} />

      {!hasAnyData && (
        <p style={{ fontSize: 11, color: T.textDim, margin: 0 }}>
          {L.chartEmptyHintRho || "Run a sweep or record a point to start plotting ρ(T)."}
        </p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 10, color: T.textMut }}>
        <MarkerKey label={L.chartLegendMeasured || "Measured point"} />
        <LineKey color={C.guideNormal} dash="5 4" label={L.chartLegendRefN || "Normal metal"} />
        <LineKey color={C.guideSC} dash="2 3" label={L.chartLegendRefSC || "Superconductor"} />
      </div>
    </div>
  );
}

function MarkerKey({ label }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: C.marker,
          border: `1.5px solid ${T.textMut}`,
          display: "inline-block",
        }}
      />
      {label}
    </span>
  );
}

function LineKey({ color, dash, label }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <svg width={18} height={4}>
        <line x1={0} x2={18} y1={2} y2={2} stroke={color} strokeWidth={1.5} strokeDasharray={dash} />
      </svg>
      {label}
    </span>
  );
}
