import React from "react";
import { Environment, ContactShadows } from "@react-three/drei";
import { CryostatApparatus } from "./components3D";

export function Scene3D({ solenoidCurrentA = 0 }) {
  return (
    <>
      <ambientLight intensity={0.22} />
      <directionalLight
        position={[3, 5, 3]}
        intensity={2.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
        shadow-camera-left={-1.4}
        shadow-camera-right={1.4}
        shadow-camera-top={1.4}
        shadow-camera-bottom={-1.4}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={3}
      />
      <directionalLight position={[-2, 3, -2]} intensity={0.3} color="#a8c4f0" />
      <pointLight position={[0, 1.8, 1.2]} intensity={0.25} color="#8fd8ff" />

      <ContactShadows position={[0, 0.001, 0]} opacity={0.4} scale={4} blur={2} far={2} />
      <Environment preset="warehouse" />

      <CryostatApparatus solenoidCurrentA={solenoidCurrentA} />
    </>
  );
}
