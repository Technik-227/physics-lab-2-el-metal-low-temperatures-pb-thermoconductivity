import React from "react";
import { T, S } from "../styles";

function Readout({ label, value, unit, color }) {
  return (
    <div style={S.liveStat}>
      <span style={{ fontSize: 10, color: T.textDim, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
      <span style={{ fontFamily: T.mono, fontSize: 16, fontWeight: 700, color: color || T.accent2 }}>
        {value}
        {unit ? <span style={{ fontSize: 11, color: T.textDim, marginLeft: 4 }}>{unit}</span> : null}
      </span>
    </div>
  );
}

export function HardwareReadouts({ L, voltmeterV727mV, voltmeterV734mV, voltmeterV238uV, thermometerCurrentUA, thermometerOhm }) {
  return (
    <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={S.secTitle}>{L.secReadouts}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <Readout label={L.readoutV727} value={voltmeterV727mV.toFixed(2)} unit="mV" color="#0284c7" />
        <Readout label={L.readoutV734} value={voltmeterV734mV.toFixed(2)} unit="mV" color={T.green} />
        <Readout label={L.readoutV238} value={voltmeterV238uV.toFixed(2)} unit="µV" color={T.accent2} />
        <Readout label={L.readoutThermCurrent} value={thermometerCurrentUA.toFixed(1)} unit="µA" color={T.textMut} />
      </div>
      <div style={{ fontSize: 10, color: T.textDim }}>
        R(thermometer) = {thermometerOhm.toFixed(0)} Ω
      </div>
    </div>
  );
}