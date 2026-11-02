import React from "react";
import { T, S } from "../styles";
import { ResistivityChart } from "./ResistivityChart";
import { MeasurementsTable } from "./MeasurementsTable";

export function ResultsPanel({ L, onCurveChange }) {
  return (
    <aside
      style={{
        ...S.sidebar,
        width: "auto",
        minWidth: 0,
        boxSizing: "border-box",
        overflowX: "hidden",
        overflowY: "auto",
        borderRight: "none",
        borderLeft: `1px solid ${T.border}`,
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
      className="lab-results"
    >
      <ResistivityChart L={L} onCurveChange={onCurveChange} />
      <MeasurementsTable L={L} />
    </aside>
  );
}
