import React from "react";
import { T, S, btnStyle } from "../styles";

export function ResultsPanel({ L, results, onClear }) {
  const avgS =
    results.length > 1 ? (results.reduce((sum, r) => sum + r.s, 0) / results.length) * 100 : null;
  const avgV0 =
    results.length > 1 ? results.reduce((sum, r) => sum + r.v0, 0) / results.length : null;

  return (
    <section style={{ ...S.results, overflowY: "hidden" }}>
      <div style={S.secTitle}>{L.secMeasurements}</div>

      {results.length === 0 ? (
        <p style={{ fontSize: 12, color: T.textDim, lineHeight: 1.6 }}>{L.noResults}</p>
      ) : (
        <>
          <div style={{ overflowY: "auto", flex: 1, minHeight: 0 }}>
            <table style={{ width: "100%", tableLayout: "fixed",borderCollapse: "collapse", fontFamily: T.mono, fontSize: 11 }}>
              <thead style={{ position: "sticky", top: 0, background: T.panel, zIndex: 1 }}>
                <tr>
                  {["#", L.colS, L.colV0].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "5px 8px",
                        color: T.textDim,
                        borderBottom: `1px solid ${T.border}`,
                        fontSize: 9,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}>
                    <td style={{ padding: "5px 8px", color: T.textMut, borderBottom: `1px solid ${T.border}` }}>
                      {i + 1}
                    </td>
                    <td
                      style={{
                        padding: "5px 8px",
                        color: T.accent2,
                        fontWeight: 700,
                        borderBottom: `1px solid ${T.border}`,
                      }}
                    >
                      {(r.s * 100).toFixed(2)}
                    </td>
                    <td
                      style={{
                        padding: "5px 8px",
                        color: T.accent,
                        fontWeight: 700,
                        borderBottom: `1px solid ${T.border}`,
                      }}
                    >
                      {r.v0.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>

              {avgS !== null && (
                <tfoot>
                  <tr>
                    <td
                      style={{
                        padding: "5px 8px",
                        color: T.textPri,
                        borderTop: `1px solid ${T.borderMid}`,
                        fontWeight: 700,
                        fontSize: 9,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {L.colAvgS}
                    </td>
                    <td
                      style={{
                        padding: "5px 8px",
                        color: T.accent2,
                        fontWeight: 700,
                        borderTop: `1px solid ${T.borderMid}`,
                      }}
                    >
                      {avgS.toFixed(2)}
                    </td>
                    <td
                      style={{
                        padding: "5px 8px",
                        color: T.accent,
                        fontWeight: 700,
                        borderTop: `1px solid ${T.borderMid}`,
                      }}
                    >
                      {avgV0.toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          <button onClick={onClear} style={{ ...btnStyle("secondary"), marginTop: 8, fontSize: 12, padding: "6px 12px", flexShrink: 0 }}>
            {L.btnClear}
          </button>
        </>
      )}
    </section>
  );
}
