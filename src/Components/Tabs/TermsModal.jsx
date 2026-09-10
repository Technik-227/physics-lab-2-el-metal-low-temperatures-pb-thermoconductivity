import React from "react";
import { T, btnStyle } from "../styles";

export function TermsModal({ isOpen, onClose }) {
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
          maxWidth: 500,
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
          Terms of Service & Intellectual Property Policy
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
            <strong style={{ color: T.textPri }}>1. Ownership of Intellectual Property</strong>
            <p style={{ margin: "4px 0 0 0", color: T.textDim }}>
              All code, 3D assets, simulation physics, models, user interface designs, and interactive elements within this application are the exclusive intellectual property of the project author(s) and V. N. Karazin Kharkiv National University.
            </p>
          </div>

          <div>
            <strong style={{ color: T.textPri }}>2. Prohibited Uses</strong>
            <p style={{ margin: "4px 0 0 0", color: T.textDim }}>
              Users are strictly prohibited from copying, reverse engineering, decompiling, redistributing, scraping, or re-hosting this application or any of its component code without prior written consent from the author.
            </p>
          </div>

          <div>
            <strong style={{ color: T.textPri }}>3. Permitted Academic Use</strong>
            <p style={{ margin: "4px 0 0 0", color: T.textDim }}>
              This application is made available solely for educational, academic, and non-commercial simulation purposes.
            </p>
          </div>

          <div>
            <strong style={{ color: T.textPri }}>4. Disclaimer</strong>
            <p style={{ margin: "4px 0 0 0", color: T.textDim }}>
              This simulation is provided "as is" without warranty of any kind. While built upon rigorous physical formulas, it should be used for educational reference.
            </p>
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