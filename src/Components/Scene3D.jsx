import React from "react";
import { Environment, ContactShadows } from "@react-three/drei";
import { ThermalConductivityApparatus } from "./components3D";
import { TABLE_TOP_Y, PHASE } from "./constants";

export function Scene3D({
  phase = PHASE.IDLE,
  gradientHeaterOn = false,
  breakawayHeaterOn = false,
  highlightedPart = null,
  readouts = {},
  runs = [],
  solenoidCurrentA = 0,
}) {
  return (
    <>
      {/* ── Lighting ── */}
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[3, 5, 3]}
        intensity={1.5}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={20}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
      />
      <directionalLight position={[-2, 3, -2]} intensity={0.35} color="#a8c4f0" />
      <pointLight position={[0, 1.8, 1.2]} intensity={0.3} color="#8fd8ff" />

      <ContactShadows position={[0, TABLE_TOP_Y - 0.6, 0]} opacity={0.4} scale={4} blur={2} far={2} />
      <Environment preset="warehouse" />

      {/* ── Cryostat + neck solenoid + N2 screen + sample block + heaters +
           instrumentation + desktop laptop (live ρ(T) mirror of all 7 runs) ── */}
      <ThermalConductivityApparatus
        phase={phase}
        gradientHeaterOn={gradientHeaterOn}
        breakawayHeaterOn={breakawayHeaterOn}
        highlightedPart={highlightedPart}
        readouts={readouts}
        runs={runs}
        solenoidCurrentA={solenoidCurrentA}
      />
    </>
  );
}
