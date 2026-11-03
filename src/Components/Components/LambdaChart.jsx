import React, { useCallback, useId, useMemo, useRef, useState } from "react";
import { T, S } from "../styles";
import { CURVE_IDS, PHASE, fieldForCurve, SWEEP_POINTS } from "../constants";
import { CURVE_INFO, LAMBDA_UNIT, curveLabel, curveTitle, lambdaSourceNote, formatLambda, formatPowerMW, formatMicroVolt, formatDeltaT, formatFieldOe } from "../units";
import { t as translate, unitLabel } from "../translations";
import {
  LT_X_MIN_K,
  LT_X_MAX_K,
  LT_X_TICKS,
  LAMBDA_Y_MIN,
  LAMBDA_Y_MAX,
  CHART_THEME as C,
  buildChartModel,
  formatTick,
  smoothPathD,
  seriesOffsetPx,
  markerRadius,
} from "../chartUtils";
import { useSimStore, recordedCount } from "../store";

const WIDTH = 480;
const HEIGHT = 340;
const MARGIN = { top: 16, right: 20, bottom: 46, left: 62 };
const X0 = MARGIN.left;
const X1 = WIDTH - MARGIN.right;
const Y0 = MARGIN.top;
const Y1 = HEIGHT - MARGIN.bottom;
const INNER_W = X1 - X0;
const INNER_H = Y1 - Y0;
const HIT_RADIUS = 14;

const MONO = T.mono || "monospace";

export function CurveSelector({ curve, onChange, disabled, counts = {}, visible = {}, onToggleVisible, L }) {
  const t = (key, vars) => translate(L, key, vars);
  return (
    <div role="group" aria-label={t("ariaCurveSelector")} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {CURVE_IDS.map((id) => {
        const info = CURVE_INFO[id];
        const active = id === curve;
        const shown = visible[id] !== false;
        const locked = disabled && !active;
        const n = counts[id] || 0;
        const name = curveLabel(L, id);
        const toggleText = `${shown ? t("hideCurve") : t("showCurve")} ${name}`;
        return (
          <span
            key={id}
            style={{
              display: "inline-flex",
              alignItems: "center",
              borderRadius: 999,
              overflow: "hidden",
              border: `${active ? 1.5 : 1}px ${shown ? "solid" : "dashed"} ${shown ? info.color : T.borderMid}`,
              background: active ? `${info.color}26` : T.input,
              opacity: shown ? 1 : 0.55,
            }}
          >
            <button
              type="button"
              aria-pressed={shown}
              aria-label={toggleText}
              title={toggleText}
              onClick={() => onToggleVisible && onToggleVisible(id)}
              style={{ background: "transparent", border: "none", padding: "4px 3px 4px 8px", cursor: "pointer", display: "inline-flex", alignItems: "center" }}
            >
              <span
                style={{
                  position: "relative",
                  boxSizing: "border-box",
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  background: shown ? info.color : "transparent",
                  border: `2px ${shown ? "solid" : "dashed"} ${info.color}`,
                  display: "inline-block",
                }}
              >
                {!shown && (
                  <span
                    style={{ position: "absolute", left: -3, right: -3, top: "50%", height: 2, marginTop: -3, background: info.color, borderRadius: 1, transform: "rotate(-45deg)" }}
                  />
                )}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={active}
              disabled={locked}
              onClick={() => onChange(id)}
              title={`${name} · H = ${fieldForCurve(id)} ${unitLabel(L, "Oe")} · ${curveTitle(L, id)}`}
              style={{
                background: "transparent",
                border: "none",
                padding: "4px 10px 4px 5px",
                fontFamily: MONO,
                fontSize: 11,
                fontWeight: active ? 700 : 500,
                color: active ? T.textPri : shown ? T.textMut : T.textDim,
                cursor: locked ? "default" : "pointer",
                opacity: locked ? 0.45 : 1,
                textDecoration: shown ? "none" : "line-through",
                whiteSpace: "nowrap",
              }}
            >
              {name} <span style={{ fontSize: 9, color: T.textDim }}>{n}</span>
            </button>
          </span>
        );
      })}
    </div>
  );
}

function Marker({ x, y, color, sc, hot = false, base = 3.4 }) {
  const r = hot ? 5 : base;
  if (sc) {
    const d = r * 1.35;
    return <polygon points={`${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}`} fill={color} stroke={C.marker} strokeWidth={1} />;
  }
  return <circle cx={x} cy={y} r={r} fill={color} stroke={C.marker} strokeWidth={1} />;
}

function ChartFrame({ range, x, y, unitSymbol, kUnit }) {
  const xStep = LT_X_TICKS[1] - LT_X_TICKS[0];
  const xMinor = LT_X_TICKS.slice(0, -1).map((tk) => tk + xStep / 2);
  const yMinor = range.ticks.map((v) => v + range.step / 2).filter((v) => v < range.max);

  return (
    <>
      {range.ticks.map((v, i) => (
        <line key={`gy${i}`} x1={X0} x2={X1} y1={y(v)} y2={y(v)} stroke={C.grid} strokeWidth={1} />
      ))}
      {LT_X_TICKS.filter((tk) => tk > LT_X_MIN_K).map((tk) => (
        <line key={`gx${tk}`} x1={x(tk)} x2={x(tk)} y1={Y0} y2={Y1} stroke={C.grid} strokeWidth={1} />
      ))}

      {range.ticks.map((v, i) => (
        <line key={`ty${i}`} x1={X0 - 5} x2={X0} y1={y(v)} y2={y(v)} stroke={C.axis} strokeWidth={1.2} />
      ))}
      {yMinor.map((v, i) => (
        <line key={`tym${i}`} x1={X0 - 3} x2={X0} y1={y(v)} y2={y(v)} stroke={C.axis} strokeWidth={1} />
      ))}
      {LT_X_TICKS.map((tk) => (
        <line key={`tx${tk}`} x1={x(tk)} x2={x(tk)} y1={Y1} y2={Y1 + 5} stroke={C.axis} strokeWidth={1.2} />
      ))}
      {xMinor.map((tk) => (
        <line key={`txm${tk}`} x1={x(tk)} x2={x(tk)} y1={Y1} y2={Y1 + 3} stroke={C.axis} strokeWidth={1} />
      ))}

      {LT_X_TICKS.map((tk) => (
        <text key={`xl${tk}`} x={x(tk)} y={Y1 + 18} fontSize={10} fill={C.textMuted} textAnchor="middle" fontFamily={MONO}>
          {tk}
        </text>
      ))}
      {range.ticks.map((v, i) => (
        <text key={`yl${i}`} x={X0 - 9} y={y(v) + 3.5} fontSize={10} fill={C.textMuted} textAnchor="end" fontFamily={MONO}>
          {formatTick(v, range.step)}
        </text>
      ))}

      <path d={`M ${X0} ${Y0} L ${X0} ${Y1} L ${X1} ${Y1}`} fill="none" stroke={C.axis} strokeWidth={1.5} strokeLinejoin="miter" />

      <text x={(X0 + X1) / 2} y={HEIGHT - 8} fontSize={12} fill={C.text} textAnchor="middle" fontFamily={MONO}>
        T, {kUnit}
      </text>
      <text transform={`translate(14 ${(Y0 + Y1) / 2}) rotate(-90)`} fontSize={12} fill={C.text} textAnchor="middle" fontFamily={MONO}>
        λ, {unitSymbol}
      </text>
    </>
  );
}

function Tooltip({ hit, unitSymbol, L }) {
  const { series, p, x, y } = hit;
  const unit = (u) => unitLabel(L, u);
  const isPeak = Boolean(series.peak && series.peak.ids.has(p.id));
  const flipX = x > WIDTH * 0.58;
  const flipY = y < HEIGHT * 0.38;
  const pw = formatPowerMW(p.powerMW);
  const uv = formatMicroVolt(p.thermocoupleUV);
  const rows = [
    ["T", `${p.t.toFixed(2)} ${unit("K")}`],
    ["H", `${formatFieldOe(p.fieldH)} ${unit("Oe")}`],
    ["P", `${pw.value} ${unit(pw.unit)}`],
    ["ΔT", `${formatDeltaT(p.deltaTK)} ${unit("K")}`],
    ["U_tc", `${uv.value} ${unit(uv.unit)}`],
    ["λ", `${formatLambda(p.v)} ${unitSymbol}`],
  ];
  const color = series.color;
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
        borderLeft: `3px solid ${color}`,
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
      <div style={{ fontWeight: 700, color, marginBottom: 2 }}>{`${curveLabel(L, series.id)} · ${p.sc ? translate(L, "stateSC") : translate(L, "stateN")}`}</div>
      {isPeak && <div style={{ fontWeight: 700, color, marginBottom: 2 }}>{translate(L, "tooltipPeak")}</div>}
      {rows.map(([k, val]) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 14 }}>
          <span style={{ color: C.textMuted }}>{k}</span>
          <span>{val}</span>
        </div>
      ))}
    </div>
  );
}

function LambdaPlot({ model, L }) {
  const svgRef = useRef(null);
  const clipId = useId().replace(/:/g, "");
  const [hit, setHit] = useState(null);
  const { range, series, curveInfo, meta, sweeping } = model;
  const unitSymbol = unitLabel(L, meta.symbol);
  const kUnit = unitLabel(L, "K");

  const x = useCallback((tk) => X0 + ((tk - LT_X_MIN_K) / (LT_X_MAX_K - LT_X_MIN_K)) * INNER_W, []);
  const y = useCallback((v) => Y0 + INNER_H - ((v - LAMBDA_Y_MIN) / (LAMBDA_Y_MAX - LAMBDA_Y_MIN)) * INNER_H, []);

  const plotted = useMemo(() => {
    const list = series.map((s, si) => {
      const off = seriesOffsetPx(si, series.length);
      const pts = s.points.map((p) => ({ x: x(p.t), y: Math.min(Y1, y(p.v) + off), p }));
      const peakPt = s.peak ? pts.find((q) => q.p.id === s.peak.id) || null : null;
      return { series: s, pts, peakPt };
    });
    return list.sort((a, b) => Number(a.series.active) - Number(b.series.active));
  }, [series, x, y]);

  const newest = useMemo(() => {
    if (!sweeping) return null;
    const act = plotted.find((e) => e.series.active);
    return act && act.pts.length ? act.pts[act.pts.length - 1] : null;
  }, [plotted, sweeping]);

  const onMove = useCallback(
    (e) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) * WIDTH) / rect.width;
      const my = ((e.clientY - rect.top) * HEIGHT) / rect.height;
      let best = null;
      let bestD = HIT_RADIUS * HIT_RADIUS;
      for (const { series: s, pts } of plotted) {
        for (const q of pts) {
          const d = (q.x - mx) ** 2 + (q.y - my) ** 2;
          if (d <= bestD) {
            bestD = d;
            best = { series: s, p: q.p, x: q.x, y: q.y };
          }
        }
      }
      setHit(best);
    },
    [plotted],
  );

  const label = translate(L, "chartAria", { count: series.length, unit: unitSymbol, min: range.min, max: range.max, tmax: LT_X_MAX_K, k: kUnit });
  return (
    <div style={{ position: "relative", background: C.paper, borderRadius: 6, border: "1px solid rgba(148, 163, 184, 0.22)", overflow: "visible" }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={label}
        preserveAspectRatio="xMidYMid meet"
        style={{ width: "100%", height: "auto", aspectRatio: `${WIDTH} / ${HEIGHT}`, display: "block", borderRadius: 6, touchAction: "none" }}
        onPointerMove={onMove}
        onPointerLeave={() => setHit(null)}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={X0 - 8} y={Y0 - 8} width={INNER_W + 16} height={INNER_H + 16} />
          </clipPath>
        </defs>
        <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill={C.paper} />
        <ChartFrame range={range} x={x} y={y} unitSymbol={unitSymbol} kUnit={kUnit} />

        <line x1={X0} x2={X1} y1={y(0)} y2={y(0)} stroke={C.zeroLine} strokeWidth={1} />

        <g clipPath={`url(#${clipId})`}>
          {plotted.map(({ series: s, pts }) => (
            <g key={s.id}>
              {s.complete && pts.length >= 2 && (
                <path d={smoothPathD(pts, Y1)} fill="none" stroke={s.color} strokeWidth={s.active ? 2.2 : 1.7} strokeLinejoin="round" strokeLinecap="round" />
              )}
              {pts.map((q) => (
                <Marker key={`${s.id}-${q.p.id}`} x={q.x} y={q.y} color={s.color} sc={q.p.sc} base={markerRadius(pts.length)} />
              ))}
            </g>
          ))}

          {newest && (
            <g pointerEvents="none">
              <circle cx={newest.x} cy={newest.y} r={8} fill={curveInfo.color} fillOpacity={0.18} />
            </g>
          )}

          {hit && <Marker x={hit.x} y={hit.y} color={hit.series.color} sc={hit.p.sc} hot />}
        </g>
      </svg>
      {hit && <Tooltip hit={hit} unitSymbol={unitSymbol} L={L} />}
    </div>
  );
}

function ShapeKey({ shape, label, color }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <svg width={12} height={10} viewBox="0 0 12 10">
        {shape === "line" ? (
          <line x1={0} y1={5} x2={12} y2={5} stroke={color} strokeWidth={1.8} />
        ) : shape === "diamond" ? (
          <polygon points="6,0.5 10.5,5 6,9.5 1.5,5" fill={color} />
        ) : shape === "ring" ? (
          <circle cx={6} cy={5} r={3.8} fill="none" stroke={color} strokeWidth={1.6} />
        ) : (
          <circle cx={6} cy={5} r={4} fill={color} />
        )}
      </svg>
      {label}
    </span>
  );
}

export function LambdaChart({ L, onCurveChange }) {
  const t = (key, vars) => translate(L, key, vars);
  const unit = (u) => unitLabel(L, u);

  const curve = useSimStore((s) => s.curve);
  const phase = useSimStore((s) => s.phase);
  const recorded = useSimStore((s) => s.recorded);
  const curveVisible = useSimStore((s) => s.curveVisible);
  const sweepRegistered = useSimStore((s) => s.sweepRegistered);
  const toggleCurveVisible = useSimStore((s) => s.toggleCurveVisible);

  const model = useMemo(
    () => buildChartModel({ curve, phase, recorded, curveVisible, sweepRegistered }),
    [curve, phase, recorded, curveVisible, sweepRegistered],
  );

  const counts = useMemo(() => Object.fromEntries(CURVE_IDS.map((id) => [id, recordedCount(recorded, id)])), [recorded]);
  const canSwitch = phase === PHASE.IDLE || phase === PHASE.COMPLETED;
  const info = CURVE_INFO[curve];
  const peaks = useMemo(() => model.series.filter((s) => s.peak), [model]);

  return (
    <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
      <div style={S.secTitle}>{t("secChartLambda")}</div>

      <CurveSelector
        curve={curve}
        onChange={onCurveChange}
        disabled={!canSwitch}
        counts={counts}
        visible={curveVisible}
        onToggleVisible={toggleCurveVisible}
        L={L}
      />

      <LambdaPlot model={model} L={L} />

      {(model.isEmpty || model.allHidden) && (
        <p style={{ fontSize: 11, color: T.textDim, margin: 0 }}>{t(model.allHidden ? "chartAllHidden" : "chartEmptyHintLambda")}</p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 10, color: T.textMut }}>
        <ShapeKey shape="circle" color={C.textMuted} label={t("legendRecorded")} />
        <ShapeKey shape="diamond" color={C.textMuted} label={t("stateSC")} />
        <ShapeKey shape="line" color={info.color} label={t("legendCurve", { n: SWEEP_POINTS })} />
        {peaks.length > 0 && <ShapeKey shape="ring" color={C.textMuted} label={t("legendPeak")} />}
      </div>

      {peaks.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontSize: 10, color: T.textDim, letterSpacing: "0.06em", textTransform: "uppercase" }}>{t("peaksTitle")}</div>
          {peaks.map((s) => (
            <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: MONO, fontSize: 11, color: s.color }}>
              <svg width={14} height={14} viewBox="0 0 14 14" aria-hidden="true">
                <circle cx={7} cy={7} r={5} fill="none" stroke={s.color} strokeWidth={2} />
              </svg>
              <span>
                {t("chartPeakRow", {
                  curve: curveLabel(L, s.id),
                  lambda: formatLambda(s.peak.lambda),
                  unit: unit(LAMBDA_UNIT.symbol),
                  T: s.peak.T.toFixed(2),
                  k: unit("K"),
                })}
              </span>
            </div>
          ))}
        </div>
      )}

      <div style={{ fontSize: 11, color: T.textDim }}>
        {curveLabel(L, curve)} · {curveTitle(L, curve)} · {lambdaSourceNote(L)}
      </div>
    </div>
  );
}

export const LTChart = LambdaChart;
