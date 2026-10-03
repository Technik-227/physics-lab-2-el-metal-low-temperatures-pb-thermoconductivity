import React from "react";
import { T, S } from "../styles";
import { formatResistance } from "../units";

function Sparkline({ data = [], color }) {
  if (!data || data.length < 2) return null;
  const w = 64;
  const h = 18;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min > 1e-15 ? max - min : 1;
  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const yPos = h - ((v - min) / span) * h;
      return `${x.toFixed(1)},${yPos.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width={w} height={h} style={{ display: "block", marginTop: 2 }}>
      <polyline points={points} fill="none" stroke={color} strokeWidth={1.5} />
    </svg>
  );
}

function Readout({ label, value, unit, color, history, style }) {
  return (
    <div style={{ ...S.liveStat, ...style }}>
      <span style={{ fontSize: 10, color: T.textDim, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
      <span style={{ fontFamily: T.mono, fontSize: 16, fontWeight: 700, color: color || T.accent2 }}>
        {value}
        {unit ? <span style={{ fontSize: 11, color: T.textDim, marginLeft: 4 }}>{unit}</span> : null}
      </span>
      <Sparkline data={history} color={color || T.accent2} />
    </div>
  );
}

export function HardwareReadouts({
  L,
  voltmeterV727mV,
  voltmeterV734mV,
  voltmeterV238uV,
  thermometerCurrentUA,
  thermometerOhm,
  resistanceOhm = 0,
  histories = {},
}) {
  const resistance = formatResistance(resistanceOhm);
  return (
    <div style={{ background: T.card, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={S.secTitle}>{L.secReadouts}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <Readout label={L.readoutV727} value={voltmeterV727mV.toFixed(2)} unit="mV" color="#0284c7" history={histories.v727} />
        <Readout label={L.readoutV734} value={voltmeterV734mV.toFixed(2)} unit="mV" color={T.green} history={histories.v734} />
        <Readout label={L.readoutV238} value={voltmeterV238uV.toFixed(2)} unit="µV" color={T.accent2} history={histories.v238} />
        <Readout label={L.readoutThermCurrent} value={thermometerCurrentUA.toFixed(1)} unit="µA" color={T.textMut} />
        <Readout
          label={L.readoutResistance || "Sample resistance R"}
          value={resistance.value}
          unit={resistance.unit}
          color={T.green}
          history={histories.resistance}
          style={{ gridColumn: "span 2" }}
        />
      </div>
      <div style={{ fontSize: 10, color: T.textDim }}>
        R(thermometer) = {thermometerOhm.toFixed(0)} Ω
      </div>
    </div>
  );
}