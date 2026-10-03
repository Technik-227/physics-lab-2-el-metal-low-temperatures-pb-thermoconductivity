import React, { useMemo, useRef, useState, useCallback } from "react";
import { T, S } from "../styles";
import { formatPower } from "../units";
import {
  RT_X_MIN_K,
  RT_X_MAX_K,
  RT_X_TICKS,
  RHO_THEME as C,
  buildSeries,
  getResistivityScale,
  pointResistivityOhmCm,
  niceRange,
  formatTick,
  smoothPathD,
  seriesOffsetPx,
} from "../chartUtils";

// ── geometry ──────────────────────────────────────────────────────────────
const WIDTH = 480;
const HEIGHT = 340;
const MARGIN = { top: 16, right: 20, bottom: 46, left: 62 };
const X0 = MARGIN.left;
const X1 = WIDTH - MARGIN.right;
const Y0 = MARGIN.top;
const Y1 = HEIGHT - MARGIN.bottom;
const INNER_W = X1 - X0;
const INNER_H = Y1 - Y0;
const HIT_RADIUS = 14; // px in viewBox units
const EMPTY_Y_MAX = 1000; // axis shown before any data exists (matches the reference figure)

const MONO = T.mono || "monospace";

// ── marker shapes ─────────────────────────────────────────────────────────
// Circle = resistive point (ρ > 0). Diamond = zero-resistance point (superconducting, ρ = 0).
function Marker({ x, y, color, sc, hot = false }) {
  const r = hot ? 5 : 3.4;
  if (sc) {
    const d = r * 1.35;
    return (
      <polygon
        points={`${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}`}
        fill={color}
        stroke={C.marker}
        strokeWidth={1}
      />
    );
  }
  return <circle cx={x} cy={y} r={r} fill={color} stroke={C.marker} strokeWidth={1} />;
}

// Grid, axes, outward major + minor ticks, tick labels and axis titles on the dark paper.
function ChartFrame({ range, x, y, unit }) {
  const xStep = RT_X_TICKS[1] - RT_X_TICKS[0];
  const xMinor = RT_X_TICKS.slice(0, -1).map((t) => t + xStep / 2);
  const yMinor = range.ticks.map((v) => v + range.step / 2).filter((v) => v < range.max);

  return (
    <>
      {/* grid */}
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

      {/* tick labels: plain numbers, units live in the axis titles */}
      {RT_X_TICKS.map((t) => (
        <text key={`xl${t}`} x={x(t)} y={Y1 + 18} fontSize={10} fill={C.textMuted} textAnchor="middle" fontFamily={MONO}>
          {t}
        </text>
      ))}
      {range.ticks.map((v, i) => (
        <text key={`yl${i}`} x={X0 - 9} y={y(v) + 3.5} fontSize={10} fill={C.textMuted} textAnchor="end" fontFamily={MONO}>
          {formatTick(v, range.step)}
        </text>
      ))}

      {/* axes */}
      <path d={`M ${X0} ${Y0} L ${X0} ${Y1} L ${X1} ${Y1}`} fill="none" stroke={C.axis} strokeWidth={1.5} strokeLinejoin="miter" />

      {/* axis titles */}
      <text x={(X0 + X1) / 2} y={HEIGHT - 8} fontSize={12} fill={C.text} textAnchor="middle" fontFamily={MONO}>
        T, K
      </text>
      <text transform={`translate(14 ${(Y0 + Y1) / 2}) rotate(-90)`} fontSize={12} fill={C.text} textAnchor="middle" fontFamily={MONO}>
        ρ, {unit}
      </text>
    </>
  );
}

function Tooltip({ hit, unit, rhoFactor }) {
  const { run, p, x, y } = hit;
  const power = formatPower(p.power, 3);
  const flipX = x > WIDTH * 0.58;
  const flipY = y < HEIGHT * 0.38;
  const rows = [
    ["T", `${p.t.toFixed(2)} K`],
    ["ρ", `${p.v.toFixed(p.v >= 100 ? 1 : 2)} ${unit}`],
    ["H", `${p.field.toFixed(2)} Oe`],
    ["P", `${power.value} ${power.unit}`],
    ["ΔT", `${p.deltaT.toFixed(4)} K`],
  ];
  return (
    <div
      style={{
        position: "absolute",
        left: `${(x / WIDTH) * 100}%`,
        top: `${(y / HEIGHT) * 100}%`,
        transform: `translate(${flipX ? "calc(-100% - 12px)" : "12px"}, ${flipY ? "10px" : "calc(-100% - 10px)"})`,
        pointerEvents: "none",
        background: C.tooltipBg,
        border: `1px solid ${C.tooltipBorder}`,
        borderLeft: `3px solid ${run.color}`,
        borderRadius: 6,
        padding: "6px 9px",
        fontFamily: MONO,
        fontSize: 11,
        lineHeight: 1.5,
        color: C.text,
        whiteSpace: "nowrap",
        boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
        zIndex: 5,
      }}
    >
      <div style={{ fontWeight: 700, color: run.color, marginBottom: 2 }}>
        {run.name} · {p.sc ? "SC" : "N"}
      </div>
      {rows.map(([k, v]) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 14 }}>
          <span style={{ color: C.textMuted }}>{k}</span>
          <span>{v}</span>
        </div>
      ))}
    </div>
  );
}

// ── ρ(T) plot ──────────────────────────────────────────────────────────────
// ρ = R · A/L. One unit (mΩ·cm by default) is shared by every visible run. Only measured
// points and the spline through them are drawn - no reference curves or Tc guides.
function ResistivityPlot({ runs, activeRunIndex }) {
  const svgRef = useRef(null);
  const [hit, setHit] = useState(null);

  const scale = useMemo(() => getResistivityScale(runs), [runs]);
  const { series, maxValue } = useMemo(
    () => buildSeries(runs, pointResistivityOhmCm, scale.factor),
    [runs, scale.factor],
  );
  // Anchored at 0 with a thin bottom pad so the ρ = 0 branch stays visible above the x axis.
  const range = useMemo(
    () => niceRange(0, series.length ? maxValue : EMPTY_Y_MAX, 6, { padBottom: 0.04, tickMin: 0 }),
    [series.length, maxValue],
  );

  const x = (t) => X0 + ((t - RT_X_MIN_K) / (RT_X_MAX_K - RT_X_MIN_K)) * INNER_W;
  const y = (v) => Y0 + INNER_H - ((v - range.min) / (range.max - range.min)) * INNER_H;

  // Screen-space geometry, active run drawn last (on top).
  const plotted = useMemo(() => {
    const list = series.map(({ run, points }, si) => {
      const off = seriesOffsetPx(si, series.length);
      const pts = points.map((p) => ({ x: x(p.t), y: y(p.v) + off, p }));
      return { run, pts };
    });
    return list.slice().sort((a, b) => (a.run.id === runs[activeRunIndex]?.id ? 1 : b.run.id === runs[activeRunIndex]?.id ? -1 : 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, range, activeRunIndex]);

  const onMove = useCallback(
    (e) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) * WIDTH) / rect.width;
      const my = ((e.clientY - rect.top) * HEIGHT) / rect.height;
      let best = null;
      let bestD = HIT_RADIUS * HIT_RADIUS;
      for (const { run, pts } of plotted) {
        for (const q of pts) {
          const d = (q.x - mx) ** 2 + (q.y - my) ** 2;
          if (d <= bestD) {
            bestD = d;
            best = { run, p: q.p, x: q.x, y: q.y };
          }
        }
      }
      setHit(best);
    },
    [plotted],
  );

  return (
    <div
      style={{
        position: "relative",
        background: C.paper,
        borderRadius: 6,
        border: "1px solid rgba(148, 163, 184, 0.22)",
        overflow: "visible",
      }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ width: "100%", height: "auto", display: "block", borderRadius: 6 }}
        onPointerMove={onMove}
        onPointerLeave={() => setHit(null)}
      >
        <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill={C.paper} />
        <ChartFrame range={range} x={x} y={y} unit={scale.unit} />

        {/* ρ = 0 baseline */}
        <line x1={X0} x2={X1} y1={y(0)} y2={y(0)} stroke={C.zeroLine} strokeWidth={1} />

        {/* One spline + marker sequence per visible run */}
        {plotted.map(({ run, pts }) => (
          <g key={run.id}>
            {pts.length >= 2 && (
              <path
                d={smoothPathD(pts)}
                fill="none"
                stroke={run.color}
                strokeWidth={run.id === runs[activeRunIndex]?.id ? 2.2 : 1.7}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {pts.map((q) => (
              <Marker key={`${run.id}-${q.p.id}`} x={q.x} y={q.y} color={run.color} sc={q.p.sc} />
            ))}
          </g>
        ))}

        {hit && <Marker x={hit.x} y={hit.y} color={hit.run.color} sc={hit.p.sc} hot />}
      </svg>
      {hit && <Tooltip hit={hit} unit={scale.unit} rhoFactor={scale.factor} />}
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

function ShapeKey({ diamond = false, label }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <svg width={10} height={10} viewBox="0 0 10 10">
        {diamond ? (
          <polygon points="5,0.5 9.5,5 5,9.5 0.5,5" fill={C.textMuted} />
        ) : (
          <circle cx={5} cy={5} r={4} fill={C.textMuted} />
        )}
      </svg>
      {label}
    </span>
  );
}

/** Sidebar panel: run legend + dark ρ(T) multicurve chart. */
export function ResistivityChart({ L, runs, activeRunIndex = 0, onToggleRun }) {
  const hasAnyData = runs.some((r) => r.points.length > 0);

  return (
    <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={S.secTitle}>{L.secChartRho || "ρ(T): electrical resistivity"}</div>

      <RunLegend runs={runs} activeRunIndex={activeRunIndex} onToggleRun={onToggleRun} />

      <ResistivityPlot runs={runs} activeRunIndex={activeRunIndex} />

      {!hasAnyData && (
        <p style={{ fontSize: 11, color: T.textDim, margin: 0 }}>
          {L.chartEmptyHintRho || "Run a sweep or record a point to start plotting ρ(T)."}
        </p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 10, color: T.textMut }}>
        <ShapeKey label={L.chartLegendMeasured || "Measured point (ρ > 0)"} />
        <ShapeKey diamond label={L.chartLegendZeroR || "Zero resistance (ρ = 0)"} />
      </div>
    </div>
  );
}

// Backwards-compatible name used by the previous Main.jsx.
export const RTChart = ResistivityChart;
