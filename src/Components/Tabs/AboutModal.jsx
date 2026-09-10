import React from "react";
import { T, btnStyle } from "../styles";
import { useThermalStore } from "../store";
import { TRANSLATIONS } from "../translations";

export function AboutModal({ isOpen, onClose }) {
  const language = useThermalStore((s) => s.language);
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
          maxWidth: 480,
          maxHeight: "80vh",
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
            marginBottom: 12,
            borderBottom: `1px solid ${T.border}`,
            paddingBottom: 8,
          }}
        >
          {L.aboutTitle}
        </div>

        <div
          style={{
            overflowY: "auto",
            color: T.textMut,
            fontSize: 12,
            lineHeight: 1.6,
            paddingRight: 8,
            marginBottom: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 600, color: T.textPri }}>{L.aboutDeveloperRole}</div>
            <div style={{ color: T.textMut, marginTop: 2, lineHeight: 1.4 }}>
              {L.aboutDeveloperDesc}
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 600, color: T.textPri }}>{L.aboutSupervisorRole}</div>
            <div style={{ color: T.textMut, marginTop: 2, lineHeight: 1.4 }}>
              {L.aboutSupervisorDesc}
            </div>
          </div>

          <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 8 }}>
            <span style={{ color: T.textDim }}>{L.aboutYear}: </span>
            <span style={{ color: T.textPri, fontFamily: T.mono }}>2026</span>
          </div>

          <div>
            <span style={{ color: T.textDim }}>{L.aboutContact}: </span>
            <a href="mailto:a.korniienko@student.karazin.ua" style={{ color: T.accent, textDecoration: "none", fontFamily: T.mono }}>
              a.korniienko@student.karazin.ua
            </a>,{" "}
            <a href="mailto:kornandr1906@gmail.com" style={{ color: T.accent, textDecoration: "none", fontFamily: T.mono }}>
              kornandr1906@gmail.com
            </a>
          </div>

          <div>
            <a href="mailto:vgr_27@ukr.net" style={{ color: T.accent, textDecoration: "none", fontFamily: T.mono }}>
              vgr_27@ukr.net
            </a>
          </div>
        </div>

        <button
          onClick={onClose}
          style={{
            ...btnStyle("primary"),
            alignSelf: "flex-end",
            width: "auto",
            padding: "6px 18px",
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
}