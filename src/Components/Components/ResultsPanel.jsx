import React from "react";
import { T, S } from "../styles";

export function ResultsPanel({ L, dataset }) {
  return (
    <section style={{ ...S.results, overflowY: "hidden" }}>
      <div style={S.secTitle}>{L.secMeasurements}</div>

      {dataset.length === 0 ? (
        <p style={{ fontSize: 12, color: T.textDim, lineHeight: 1.6, marginTop: 8 }}>{L.noResultsSidebar}</p>
      ) : (
        <div style={{ overflowY: "auto", flex: 1, minHeight: 0, marginTop: 8 }}>
          <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontFamily: T.mono, fontSize: 11 }}>
            <thead style={{ position: "sticky", top: 0, background: T.panel, zIndex: 1 }}>
              <tr>
                {[L.colId, L.colTemp, L.colPower, L.colDeltaT, L.colLambda, L.colState].map((h) => (
                  <th
                    key={h}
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
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dataset.map((r, i) => (
                <tr key={r.id}>
                  <td style={{ padding: "5px 6px", color: T.textMut, borderBottom: `1px solid ${T.border}` }}>{i + 1}</td>
                  <td style={{ padding: "5px 6px", color: T.textPri, borderBottom: `1px solid ${T.border}` }}>{r.temperatureK.toFixed(2)}</td>
                  <td style={{ padding: "5px 6px", color: T.textMut, borderBottom: `1px solid ${T.border}` }}>{r.powerMW.toFixed(2)}</td>
                  <td style={{ padding: "5px 6px", color: T.textMut, borderBottom: `1px solid ${T.border}` }}>{r.deltaTK.toFixed(4)}</td>
                  <td style={{ padding: "5px 6px", color: T.accent2, fontWeight: 700, borderBottom: `1px solid ${T.border}` }}>
                    {r.lambdaWmK.toFixed(2)}
                  </td>
                  <td
                    style={{
                      padding: "5px 6px",
                      color: r.state === "SC" ? T.accent2 : T.red,
                      fontWeight: 700,
                      borderBottom: `1px solid ${T.border}`,
                    }}
                  >
                    {r.state}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}