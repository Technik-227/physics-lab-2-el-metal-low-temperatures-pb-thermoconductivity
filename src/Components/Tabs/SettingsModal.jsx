import React from "react";
import { T, btnStyle } from "../styles";
import { useThermalStore } from "../store";
import { TRANSLATIONS } from "../translations";

export function SettingsModal({ isOpen, onClose }) {
  const language = useThermalStore((s) => s.language);
  const setLanguage = useThermalStore((s) => s.setLanguage);
  const L = TRANSLATIONS[language] || TRANSLATIONS.en;

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 16,
      }}
    >
      <div
        style={{
          background: T.panel,
          borderRadius: 8,
          width: "100%",
          maxWidth: 400,
          display: "flex",
          flexDirection: "column",
          padding: 20,
          border: `1px solid ${T.borderMid}`,
          boxShadow: "0 12px 32px rgba(0,0,0,0.6)",
        }}
      >
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: T.accent,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            marginBottom: 16,
            borderBottom: `1px solid ${T.border}`,
            paddingBottom: 8,
          }}
        >
          {L.btnSettings}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
          <div style={{ fontSize: 11, color: T.textDim, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            {L.labelLanguage}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {["en", "uk"].map((code) => (
              <button
                key={code}
                onClick={() => setLanguage(code)}
                style={{
                  flex: 1,
                  padding: "8px 0",
                  borderRadius: 6,
                  fontSize: 13,
                  fontFamily: T.mono,
                  cursor: "pointer",
                  border: `1px solid ${language === code ? T.accent : T.borderMid}`,
                  background: language === code ? "rgba(74,158,255,0.15)" : T.input,
                  color: language === code ? T.accent : T.textMut,
                }}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={onClose}
          style={{
            ...btnStyle("primary"),
            alignSelf: "flex-end",
            padding: "6px 18px",
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
}