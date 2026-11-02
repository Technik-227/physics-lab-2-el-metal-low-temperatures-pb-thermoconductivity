import React, { useMemo } from "react";
import { T, S, btnStyle } from "../styles";
import { CURVE_IDS, PHASE, SWEEP_POINTS } from "../constants";
import { useSimStore, recordedCount } from "../store";
import { tableToCsv, allTablesToCsv } from "../physicsEngine";
import { CURVE_INFO, RHO_UNIT, formatRho, formatVoltageMV, formatResistance, formatFieldOe } from "../units";
import { findPeak, curveHasPeak } from "../chartUtils";
import { t as translate, unitLabel } from "../translations";

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const PEAK_BG = "rgba(239, 68, 68, 0.2)";
const PEAK_FG = "#ef4444";

const cell = { padding: "5px 3px", borderBottom: `1px solid ${T.border}`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
const head = { textAlign: "left", padding: "4px 3px", color: T.textDim, borderBottom: `1px solid ${T.border}`, fontSize: 9, fontWeight: 600, whiteSpace: "nowrap" };

function TableTabs({ active, onChange, counts, L }) {
  const t = (key, vars) => translate(L, key, vars);
  return (
    <div role="tablist" aria-label={t("ariaTableTabs")} style={{ display: "flex", flexWrap: "wrap", gap: "4px 10px" }}>
      {CURVE_IDS.map((id) => {
        const info = CURVE_INFO[id];
        const on = id === active;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(id)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "3px 6px",
              background: on ? T.input : "transparent",
              border: "none",
              borderBottom: `2px solid ${on ? info.color : "transparent"}`,
              borderRadius: on ? "4px 4px 0 0" : 0,
              fontFamily: T.mono,
              fontSize: 10,
              color: on ? T.textPri : T.textMut,
              fontWeight: on ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: info.color, display: "inline-block" }} />
            {t("tableTab")} {id} ({counts[id] || 0})
          </button>
        );
      })}
    </div>
  );
}

export function MeasurementsTable({ L }) {
  const t = (key, vars) => translate(L, key, vars);
  const unit = (u) => unitLabel(L, u);

  const recorded = useSimStore((s) => s.recorded);
  const tableCurve = useSimStore((s) => s.tableCurve);
  const phase = useSimStore((s) => s.phase);
  const activeCurve = useSimStore((s) => s.curve);
  const setTableCurve = useSimStore((s) => s.setTableCurve);
  const clearRecorded = useSimStore((s) => s.clearRecorded);

  const info = CURVE_INFO[tableCurve];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rows = recorded[tableCurve] || [];
  const counts = useMemo(() => Object.fromEntries(CURVE_IDS.map((id) => [id, recordedCount(recorded, id)])), [recorded]);

  const peak = useMemo(() => {
    const hasPeak = curveHasPeak(tableCurve);
    const sweepingThis = (phase === PHASE.LOWERING_SAMPLE || phase === PHASE.MEASURING) && activeCurve === tableCurve;
    const sweepDone = rows.filter((p) => Number.isInteger(p.sweepIndex)).length >= SWEEP_POINTS;
    return hasPeak && sweepDone && !sweepingThis ? findPeak(rows) : null;
  }, [rows, tableCurve, phase, activeCurve]);

  const total = CURVE_IDS.reduce((n, id) => n + counts[id], 0);

  const columns = [
    { key: "#", label: "#", w: "7%" },
    { key: "T", label: t("colT"), w: "10%" },
    { key: "I", label: t("colI"), w: "12%" },
    { key: "H", label: t("colH"), w: "10%" },
    { key: "U", label: t("colU"), w: "20%" },
    { key: "R", label: t("colR"), w: "20%" },
    { key: "rho", label: t("colRhoH", { unit: unit(RHO_UNIT.symbol) }), w: "21%" },
  ];

  return (
    <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
      <div style={S.secTitle}>{t("secMeasurements")}</div>

      <TableTabs active={tableCurve} onChange={setTableCurve} counts={counts} L={L} />

      {peak && (
        <div style={{ fontFamily: T.mono, fontSize: 11, color: PEAK_FG, background: PEAK_BG, borderRadius: 4, padding: "4px 8px" }}>
          {t("tablePeak", { rho: formatRho(peak.rho), unit: unit(RHO_UNIT.symbol), T: peak.T.toFixed(2), k: unit("K") })}
        </div>
      )}

      {rows.length === 0 ? (
        <p style={{ fontSize: 11, color: T.textDim, margin: 0, lineHeight: 1.5 }}>
          {t("tableEmptyHint")}
        </p>
      ) : (
        <div style={{ overflowX: "auto", maxHeight: 280, overflowY: "auto" }}>
          <table style={{ width: "100%", minWidth: 380, borderCollapse: "collapse", fontFamily: T.mono, fontSize: 10, tableLayout: "fixed" }}>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key} style={{ ...head, width: c.w, position: "sticky", top: 0, background: T.card }}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const v = formatVoltageMV(p.voltageU);
                const r = formatResistance(p.resistanceR);
                const isPeak = peak !== null && peak.ids.has(p.id);
                const tone = (base) => (isPeak ? PEAK_FG : base);
                return (
                  <tr key={p.id} style={isPeak ? { background: PEAK_BG } : undefined} aria-label={isPeak ? t("ariaPeakRow") : undefined}>
                    <td style={{ ...cell, color: tone(T.textMut) }}>{p.id}</td>
                    <td style={{ ...cell, color: tone(T.textMut) }}>{p.T.toFixed(2)}</td>
                    <td style={{ ...cell, color: tone(T.textMut) }}>{p.currentI.toFixed(3)}</td>
                    <td style={{ ...cell, color: tone(T.textMut) }}>{formatFieldOe(p.fieldH)}</td>
                    <td style={{ ...cell, color: tone(T.textMut) }}>
                      {v.value} {unit(v.unit)}
                    </td>
                    <td style={{ ...cell, color: tone(T.textMut) }}>
                      {r.value} {unit(r.unit)}
                    </td>
                    <td style={{ ...cell, color: tone(info.color), fontWeight: isPeak ? 700 : 600 }}>{formatRho(p.resistivityRho)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          style={{ ...btnStyle("secondary"), fontSize: 12, flex: "1 1 130px" }}
          disabled={rows.length === 0}
          onClick={() => download(`sdh_table_${tableCurve}.csv`, tableToCsv(rows))}
        >
          {t("btnExportTable", { n: tableCurve })}
        </button>
        <button
          style={{ ...btnStyle("secondary"), fontSize: 12, flex: "1 1 100px" }}
          disabled={total === 0}
          onClick={() => download("sdh_all_tables.csv", allTablesToCsv(recorded))}
        >
          {t("btnExportAll")}
        </button>
        <button
          style={{ ...btnStyle("secondary"), fontSize: 12, flex: "1 1 100px" }}
          disabled={rows.length === 0}
          onClick={() => clearRecorded(tableCurve)}
        >
          {t("btnClear")}
        </button>
      </div>
    </div>
  );
}
