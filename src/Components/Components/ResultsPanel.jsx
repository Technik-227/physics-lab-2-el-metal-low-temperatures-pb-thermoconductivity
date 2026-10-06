import React, { useMemo } from "react";
import { T, S, btnStyle } from "../styles";
import { formatResistanceIn, formatResistivityIn, formatPowerIn } from "../units";
import { getResistanceScale, getResistivityScale, getPowerScale, pointResistivityOhmCm } from "../chartUtils";

function downloadCsv(filename, text) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

const CSV_HEADER = ["run", "temperature_K", "resistance_ohm", "resistivity_ohm_cm", "field_Oe", "deltaT_K", "power_W", "state"];

function csvRows(run) {
  return run.points.map((p) => [
    run.name,
    Number.isFinite(p.temperatureK) ? p.temperatureK.toFixed(4) : "",
    p.overload ? "OL" : Number.isFinite(p.resistanceOhm) ? p.resistanceOhm.toExponential(6) : "",
    Number.isFinite(pointResistivityOhmCm(p)) ? pointResistivityOhmCm(p).toExponential(6) : p.overload ? "OL" : "",
    Number.isFinite(p.fieldOe) ? p.fieldOe.toFixed(4) : "",
    Number.isFinite(p.deltaTK) ? p.deltaTK.toFixed(5) : "",
    Number.isFinite(p.powerW) ? p.powerW.toExponential(6) : "",
    p.state || "",
  ]);
}

// ρ is stored in Ω·cm (back-end unit); the table column uses the shared chart unit (mΩ·cm).
const toCsv = (rows) => [CSV_HEADER, ...rows].map((r) => r.join(",")).join("\n");

const smallBtn = { ...btnStyle("secondary"), fontSize: 11, padding: "5px 10px" };

export function ResultsPanel({ L, runs, activeRunIndex = 0, onSwitchRun }) {
  const run = runs[activeRunIndex] || runs[0];
  const resistanceScale = useMemo(() => getResistanceScale(runs), [runs]);
  const resistivityScale = useMemo(() => getResistivityScale(runs), [runs]);
  const powerScale = useMemo(() => getPowerScale(runs), [runs]);
  const totalPoints = runs.reduce((n, r) => n + r.points.length, 0);
  const tableLabel = L.tableLabel || "Table";

  const columns = [
    { key: "temperatureK", header: "T", unit: "K", color: T.textPri, fmt: (p) => fmtNum(p.temperatureK, 1) },
    {
      key: "resistanceOhm",
      header: "R",
      unit: resistanceScale.unit,
      color: T.accent2,
      bold: true,
      fmt: (p) => (p.overload ? "OL" : formatResistanceIn(p.resistanceOhm, resistanceScale)),
    },
    {
      key: "resistivity",
      header: "ρ",
      unit: resistivityScale.unit,
      color: T.green,
      bold: true,
      fmt: (p) => (p.overload ? "OL" : formatResistivityIn(pointResistivityOhmCm(p), resistivityScale)),
    },
    { key: "deltaTK", header: "ΔT", unit: "K", color: T.textMut, fmt: (p) => fmtNum(p.deltaTK, 4) },
    { key: "powerW", header: "P", unit: powerScale.unit, color: T.textMut, fmt: (p) => formatPowerIn(p.powerW, powerScale) },
    { key: "state", header: L.colState || "State", color: T.textMut, fmt: (p) => p.state || "—" },
  ];

  return (
    <section style={{ ...S.results, overflowY: "hidden" }}>
      <div style={S.secTitle}>{L.secMeasurements}</div>

      {/* Table 1 … Table 8 (one per curve / run) */}
      <div role="tablist" style={{ display: "flex", gap: 4, marginTop: 8, flexWrap: "wrap" }}>
        {runs.map((r, i) => {
          const selected = i === activeRunIndex;
          return (
            <button
              key={r.id}
              role="tab"
              aria-selected={selected}
              onClick={() => onSwitchRun?.(i)}
              title={r.label || r.name}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "5px 8px",
                fontSize: 10,
                fontFamily: T.mono,
                cursor: "pointer",
                color: selected ? T.textPri : T.textDim,
                background: selected ? T.input : "transparent",
                border: `1px solid ${selected ? T.borderMid : "transparent"}`,
                borderBottom: `2px solid ${selected ? r.color : "transparent"}`,
                borderRadius: "4px 4px 0 0",
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: r.color, display: "inline-block" }} />
              {tableLabel} {i + 1}
              <span style={{ color: T.textDim }}>({r.points.length})</span>
            </button>
          );
        })}
      </div>

      {run.points.length === 0 ? (
        <p style={{ fontSize: 12, color: T.textDim, lineHeight: 1.6, marginTop: 8 }}>
          {activeRunIndex === 0 && totalPoints === 0
            ? L.noResultsSidebar
            : `${tableLabel} ${activeRunIndex + 1} is empty. Record a point or start a sweep to fill it.`}
        </p>
      ) : (
        <div style={{ overflowY: "auto", flex: 1, minHeight: 0, maxHeight: 360, marginTop: 8 }}>
          <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontFamily: T.mono, fontSize: 11 }}>
            <thead style={{ position: "sticky", top: 0, background: T.panel, zIndex: 1 }}>
              <tr>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    style={{
                      textAlign: "left",
                      padding: "5px 6px",
                      color: T.textDim,
                      borderBottom: `1px solid ${T.border}`,
                      fontSize: 9,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {c.header}
                    {c.unit ? <span style={{ textTransform: "none", marginLeft: 3 }}>({c.unit})</span> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {run.points.map((r) => (
                <tr key={r.id}>
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      title={
                        (c.key === "resistanceOhm" || c.key === "resistivity") && r.resistanceEstimated
                          ? "Modelled from ρ(T) = S(T)·ρ_normal(T)"
                          : undefined
                      }
                      style={{
                        padding: "5px 6px",
                        color: c.key === "state" ? (r.state === "SC" ? T.accent2 : T.red) : c.color,
                        fontWeight: c.bold ? 700 : 400,
                        fontStyle:
                          (c.key === "resistanceOhm" || c.key === "resistivity") && r.resistanceEstimated ? "italic" : "normal",
                        borderBottom: `1px solid ${T.border}`,
                      }}
                    >
                      {c.fmt(r)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <button
          style={{ ...smallBtn, opacity: run.points.length ? 1 : 0.5 }}
          disabled={run.points.length === 0}
          onClick={() => downloadCsv(`htsc-rho-table-${run.id}.csv`, toCsv(csvRows(run)))}
        >
          {L.btnExportCsv || "Export CSV"} ({tableLabel} {run.id})
        </button>
        <button
          style={{ ...smallBtn, opacity: totalPoints ? 1 : 0.5 }}
          disabled={totalPoints === 0}
          onClick={() => downloadCsv("htsc-rho-all-tables.csv", toCsv(runs.flatMap(csvRows)))}
        >
          {L.btnExportAll || "Export all"}
        </button>
      </div>
    </section>
  );
}

function fmtNum(v, decimals) {
  return typeof v === "number" && Number.isFinite(v) ? v.toFixed(decimals) : "—";
}
