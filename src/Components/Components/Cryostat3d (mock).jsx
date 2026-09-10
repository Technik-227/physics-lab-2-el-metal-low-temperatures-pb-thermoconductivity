import React, { useMemo } from "react";
import * as THREE from "three";
import { PHASE } from "./constants";

/* ────────────────────────────────────────────────────────────────────────
   LOCAL GEOMETRY / MATERIAL CONSTANTS
   These are scoped to the cryostat scene for now. Once the physics core
   (constants.js) is built for this lab, the dimensional constants (DEWAR_*,
   SOLENOID_*, SAMPLE_*) should move there alongside the electrical/physical
   constants, the same way TUBE_* etc. live in the Stokes lab's constants.js.
   ──────────────────────────────────────────────────────────────────────── */

const BENCH_TOP_Y = 0.72; // matches TABLE_TOP_Y convention from the Stokes lab

// Dewar / cryostat vessel
const DEWAR_OUTER_RADIUS = 0.16;
const DEWAR_WALL = 0.012;
const DEWAR_HEIGHT = 0.42;
const DEWAR_BASE_Y = BENCH_TOP_Y;
const DEWAR_TOP_Y = DEWAR_BASE_Y + DEWAR_HEIGHT;

const VACUUM_GAP = 0.018; // annular vacuum jacket between outer wall and helium chamber
const HE_CHAMBER_RADIUS = DEWAR_OUTER_RADIUS - DEWAR_WALL - VACUUM_GAP;
const HE_FILL_LEVEL = 0.34; // helium fill height from the base of the chamber (m)

const NECK_RADIUS = 0.028;
const NECK_HEIGHT = 0.2;
const NECK_TOP_Y = DEWAR_TOP_Y + NECK_HEIGHT;

// Superconducting solenoid, immersed in the liquid-helium chamber
const SOLENOID_RADIUS = HE_CHAMBER_RADIUS * 0.55;
const SOLENOID_HEIGHT = 0.16;
const SOLENOID_CENTER_Y = DEWAR_BASE_Y + HE_FILL_LEVEL * 0.55;
const SOLENOID_TURN_COUNT = 26;
const SOLENOID_WIRE_RADIUS = 0.0022;

// Bi single-crystal sample, centered in the solenoid bore, l ⟂ H
const SAMPLE_LENGTH = 0.05; // l, along the vertical current axis
const SAMPLE_D1 = 0.008;
const SAMPLE_D2 = 0.008;
const SAMPLE_CENTER_Y = SOLENOID_CENTER_Y;

// Bench instrument boxes
const INSTR_DEPTH = 0.09;

const MAT_FROSTED_STEEL = { color: "#c7ced6", metalness: 0.85, roughness: 0.22 };
const MAT_BRASS_FITTING = { color: "#b8944a", metalness: 0.8, roughness: 0.32 };
const MAT_VACUUM_GLASS = {
  color: "#8fa3ad",
  transparent: true,
  opacity: 0.1,
  roughness: 0.05,
  metalness: 0,
  transmission: 0.9,
  ior: 1.05,
  depthWrite: false,
};
const MAT_LIQUID_HELIUM = {
  color: "#d0f0ff",
  transparent: true,
  roughness: 0.05,
  metalness: 0,
  ior: 1.02,
  transmission: 0.9,
  thickness: HE_CHAMBER_RADIUS * 2,
  depthWrite: false,
};
const MAT_SOLENOID_WIRE = { color: "#c98a2f", metalness: 0.75, roughness: 0.35 };
const MAT_GOLD_LEAD = { color: "#e8c25a", metalness: 0.9, roughness: 0.25 };
const MAT_BI_CRYSTAL = {
  color: "#5b6572",
  metalness: 0.55,
  roughness: 0.4,
  emissive: "#1a1e24",
  emissiveIntensity: 0.15,
};
const MAT_INSTRUMENT_CASE = { color: "#1c2128", metalness: 0.55, roughness: 0.45 };
const MAT_INSTRUMENT_FACE = { color: "#dbe1e8", roughness: 0.35 };
const MAT_TERMINAL = { color: "#8a8f99", metalness: 0.85, roughness: 0.3 };

function hlt(baseMat, active) {
  if (!active) return baseMat;
  return { ...baseMat, emissive: "#00cfff", emissiveIntensity: 0.5 };
}

/* ── Reusable: hollow ring (annulus), e.g. dewar collar / flange ── */
function HollowRing({ position, height = 0.01, innerRadius, outerRadius, material, rotation = [Math.PI / 2, 0, 0] }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: 0.0006,
      bevelSize: 0.0006,
      bevelSegments: 3,
      curveSegments: 40,
    });
    geom.center();
    return geom;
  }, [height, innerRadius, outerRadius]);

  return (
    <mesh geometry={geometry} position={position} rotation={rotation} castShadow receiveShadow>
      <meshStandardMaterial {...material} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* ── Reusable: a wire/tube routed through a polyline of points ── */
function RoutedWire({ points, color = "#00cfff", radius = 0.0025 }) {
  const geometry = useMemo(() => {
    const vectors = points.map((p) => new THREE.Vector3(...p));
    const path = new THREE.CurvePath();
    for (let i = 0; i < vectors.length - 1; i++) {
      path.add(new THREE.LineCurve3(vectors[i], vectors[i + 1]));
    }
    return new THREE.TubeGeometry(path, Math.max(points.length * 12, 2), radius, 8, false);
  }, [points, radius]);

  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial color={color} roughness={0.4} metalness={0.3} />
    </mesh>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   SUPERCONDUCTING SOLENOID (Item 4)
   Modeled as a helical stack of toroidal windings so it reads as a coil
   rather than a solid tube, matching the level of geometric fidelity used
   for the Stokes lab's ruler/marker details.
   ──────────────────────────────────────────────────────────────────────── */
export function SuperconductingSolenoid({ highlighted = false }) {
  const h = highlighted;
  const turns = useMemo(() => {
    const arr = [];
    for (let i = 0; i < SOLENOID_TURN_COUNT; i++) {
      const t = i / (SOLENOID_TURN_COUNT - 1);
      arr.push(SOLENOID_CENTER_Y - SOLENOID_HEIGHT / 2 + t * SOLENOID_HEIGHT);
    }
    return arr;
  }, []);

  return (
    <group>
      {/* Coil bobbin (thin former the wire is wound on) */}
      <mesh position={[0, SOLENOID_CENTER_Y, 0]} castShadow>
        <cylinderGeometry
          args={[SOLENOID_RADIUS - SOLENOID_WIRE_RADIUS, SOLENOID_RADIUS - SOLENOID_WIRE_RADIUS, SOLENOID_HEIGHT, 40, 1, true]}
        />
        <meshStandardMaterial color="#2a2e35" metalness={0.2} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Windings */}
      {turns.map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[SOLENOID_RADIUS, SOLENOID_WIRE_RADIUS, 8, 48]} />
          <meshStandardMaterial {...hlt(MAT_SOLENOID_WIRE, h)} />
        </mesh>
      ))}

      {/* Top/bottom flanges */}
      {[SOLENOID_CENTER_Y - SOLENOID_HEIGHT / 2, SOLENOID_CENTER_Y + SOLENOID_HEIGHT / 2].map((y, i) => (
        <HollowRing
          key={i}
          position={[0, y, 0]}
          height={0.006}
          innerRadius={SOLENOID_RADIUS - SOLENOID_WIRE_RADIUS * 1.5}
          outerRadius={SOLENOID_RADIUS + SOLENOID_WIRE_RADIUS * 3}
          material={MAT_BRASS_FITTING}
        />
      ))}
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   BI SINGLE CRYSTAL SAMPLE + 4-PROBE LEADS (Item 3)
   Rectangular crystal (l × d1 × d2), current I along the vertical axis,
   field H horizontal (I ⟂ H). Four gold leads: two current leads at the
   ends, two Ux potential taps along the length.
   ──────────────────────────────────────────────────────────────────────── */
export function BismuthSample({ highlighted = false }) {
  const h = highlighted;
  const leadRadius = 0.0009;

  const currentLeadTopPts = [
    [0, SAMPLE_CENTER_Y + SAMPLE_LENGTH / 2, 0],
    [0, NECK_TOP_Y - 0.02, 0],
  ];
  const currentLeadBottomPts = [
    [0, SAMPLE_CENTER_Y - SAMPLE_LENGTH / 2, 0],
    [0, DEWAR_BASE_Y - 0.02, 0],
  ];

  const tapOffset = SAMPLE_LENGTH * 0.22;
  const uxTapUpperPts = [
    [SAMPLE_D1 / 2, SAMPLE_CENTER_Y + tapOffset, 0],
    [SAMPLE_D1 / 2 + 0.012, SAMPLE_CENTER_Y + tapOffset, 0],
    [SAMPLE_D1 / 2 + 0.012, NECK_TOP_Y - 0.03, 0],
  ];
  const uxTapLowerPts = [
    [SAMPLE_D1 / 2, SAMPLE_CENTER_Y - tapOffset, 0],
    [SAMPLE_D1 / 2 + 0.012, SAMPLE_CENTER_Y - tapOffset, 0],
    [SAMPLE_D1 / 2 + 0.012, NECK_TOP_Y - 0.03, 0],
  ];

  return (
    <group>
      {/* Crystal, oriented so its long axis (current I) is vertical, H is horizontal */}
      <mesh position={[0, SAMPLE_CENTER_Y, 0]} castShadow receiveShadow>
        <boxGeometry args={[SAMPLE_D1, SAMPLE_LENGTH, SAMPLE_D2]} />
        <meshStandardMaterial {...hlt(MAT_BI_CRYSTAL, h)} />
      </mesh>

      {/* Current leads (top / bottom) */}
      <RoutedWire points={currentLeadTopPts} color="#e8c25a" radius={leadRadius} />
      <RoutedWire points={currentLeadBottomPts} color="#e8c25a" radius={leadRadius} />

      {/* Ux potential taps */}
      <RoutedWire points={uxTapUpperPts} color="#e8c25a" radius={leadRadius} />
      <RoutedWire points={uxTapLowerPts} color="#e8c25a" radius={leadRadius} />

      {/* Small solder-blob contacts where leads meet the crystal */}
      {[
        [0, SAMPLE_CENTER_Y + SAMPLE_LENGTH / 2, 0],
        [0, SAMPLE_CENTER_Y - SAMPLE_LENGTH / 2, 0],
        [SAMPLE_D1 / 2, SAMPLE_CENTER_Y + tapOffset, 0],
        [SAMPLE_D1 / 2, SAMPLE_CENTER_Y - tapOffset, 0],
      ].map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.0016, 10, 10]} />
          <meshStandardMaterial {...MAT_GOLD_LEAD} />
        </mesh>
      ))}
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   CRYOSTAT DEWAR (double-walled vacuum vessel + liquid helium + neck)
   ──────────────────────────────────────────────────────────────────────── */
export function CryostatDewar({ highlighted = false, heliumLevel = HE_FILL_LEVEL }) {
  const h = highlighted;
  const outerMat = hlt(MAT_FROSTED_STEEL, h);

  return (
    <group>
      {/* Outer stainless vacuum jacket wall */}
      <mesh position={[0, DEWAR_BASE_Y + DEWAR_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[DEWAR_OUTER_RADIUS, DEWAR_OUTER_RADIUS, DEWAR_HEIGHT, 48, 1, true]} />
        <meshStandardMaterial {...outerMat} side={THREE.DoubleSide} />
      </mesh>

      {/* Base cap */}
      <mesh position={[0, DEWAR_BASE_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[DEWAR_OUTER_RADIUS, 48]} />
        <meshStandardMaterial {...outerMat} side={THREE.DoubleSide} />
      </mesh>

      {/* Rounded shoulder to the neck */}
      <mesh position={[0, DEWAR_TOP_Y - 0.01, 0]} castShadow>
        <cylinderGeometry args={[NECK_RADIUS + 0.01, DEWAR_OUTER_RADIUS, 0.05, 48]} />
        <meshStandardMaterial {...outerMat} />
      </mesh>

      {/* Neck (access port down into the sample space) */}
      <mesh position={[0, DEWAR_TOP_Y + NECK_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[NECK_RADIUS, NECK_RADIUS, NECK_HEIGHT, 32, 1, true]} />
        <meshStandardMaterial {...outerMat} side={THREE.DoubleSide} />
      </mesh>

      {/* Neck flange / head plate */}
      <HollowRing
        position={[0, NECK_TOP_Y, 0]}
        height={0.012}
        innerRadius={NECK_RADIUS}
        outerRadius={NECK_RADIUS + 0.02}
        material={MAT_BRASS_FITTING}
      />

      {/* Vacuum jacket window (semi-transparent, hints at the inner chamber) */}
      <mesh position={[0, DEWAR_BASE_Y + DEWAR_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[DEWAR_OUTER_RADIUS - DEWAR_WALL, DEWAR_OUTER_RADIUS - DEWAR_WALL, DEWAR_HEIGHT - 0.01, 40, 1, true]} />
        <meshPhysicalMaterial {...MAT_VACUUM_GLASS} side={THREE.DoubleSide} />
      </mesh>

      {/* Liquid helium chamber (inner wall + fill) */}
      <mesh position={[0, DEWAR_BASE_Y + HE_FILL_LEVEL / 2 + 0.01, 0]} renderOrder={1}>
        <cylinderGeometry args={[HE_CHAMBER_RADIUS, HE_CHAMBER_RADIUS, heliumLevel, 40]} />
        <meshPhysicalMaterial {...MAT_LIQUID_HELIUM} side={THREE.DoubleSide} />
      </mesh>

      {/* Mounting base ring on the bench */}
      <mesh position={[0, DEWAR_BASE_Y - 0.006, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[DEWAR_OUTER_RADIUS + 0.015, DEWAR_OUTER_RADIUS + 0.02, 0.012, 48]} />
        <meshStandardMaterial color="#2c2f36" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   BENCH INSTRUMENTS
   Generic box instrument with a digital readout face, reused for the
   sample-current supply (1), solenoid power supply (6) and voltmeter (7).
   ──────────────────────────────────────────────────────────────────────── */
function InstrumentBox({
  position,
  rotationY = 0,
  width = 0.14,
  height = 0.09,
  depth = INSTR_DEPTH,
  label,
  readoutColor = "#0284c7",
  readoutText = null,
  highlighted = false,
}) {
  const [x, y, z] = position;
  const caseMat = hlt(MAT_INSTRUMENT_CASE, highlighted);

  return (
    <group position={[x, y + height / 2, z]} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial {...caseMat} />
      </mesh>

      {/* Front face plate */}
      <mesh position={[0, height * 0.08, -depth / 2 - 0.001]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width * 0.92, height * 0.7]} />
        <meshStandardMaterial {...MAT_INSTRUMENT_FACE} />
      </mesh>

      {/* Digital display */}
      <mesh position={[0, height * 0.14, -depth / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width * 0.55, height * 0.22]} />
        <meshStandardMaterial color="#0f172a" emissive={readoutColor} emissiveIntensity={0.65} toneMapped={false} />
      </mesh>

      {/* Control knob */}
      <mesh position={[width * 0.28, -height * 0.18, -depth / 2 - 0.006]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.012, 20]} />
        <meshStandardMaterial color="#3a3f47" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Terminals (+ / -) */}
      <mesh position={[-width * 0.28, -height * 0.22, -depth / 2 - 0.006]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.012, 16]} />
        <meshStandardMaterial color="#ef4444" metalness={0.8} />
      </mesh>
      <mesh position={[-width * 0.28 + 0.02, -height * 0.22, -depth / 2 - 0.006]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.012, 16]} />
        <meshStandardMaterial color="#3b82f6" metalness={0.8} />
      </mesh>

      {label && (
        <mesh position={[0, -height * 0.42, -depth / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[width * 0.5, 0.012]} />
          <meshStandardMaterial color="#0d1117" />
        </mesh>
      )}
    </group>
  );
}

/* Standard resistor module — precision copper shunt box (Items 2 & 5) */
function StandardResistorBox({ position, rotationY = 0, highlighted = false }) {
  const [x, y, z] = position;
  const w = 0.06, h = 0.045, d = 0.06;

  return (
    <group position={[x, y + h / 2, z]} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial {...hlt({ color: "#8a5a2b", metalness: 0.6, roughness: 0.4 }, highlighted)} />
      </mesh>
      {/* Copper shunt bar visible on top */}
      <mesh position={[0, h / 2 + 0.002, 0]}>
        <boxGeometry args={[w * 0.7, 0.004, d * 0.3]} />
        <meshStandardMaterial color="#c98a2f" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Terminal posts */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * w * 0.32, h / 2 + 0.008, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.014, 12]} />
          <meshStandardMaterial {...MAT_TERMINAL} />
        </mesh>
      ))}
    </group>
  );
}

/* Junction / commutation box (Item 8) — routes Ux, Un, Un'' to the voltmeter */
function JunctionBox({ position, rotationY = 0, highlighted = false }) {
  const [x, y, z] = position;
  const w = 0.05, h = 0.03, d = 0.05;

  return (
    <group position={[x, y + h / 2, z]} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial {...hlt({ color: "#2c2f36", metalness: 0.65, roughness: 0.35 }, highlighted)} />
      </mesh>
      {[-1, 0, 1].map((s) => (
        <mesh key={s} position={[s * w * 0.3, h / 2 + 0.006, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.012, 10]} />
          <meshStandardMaterial {...MAT_TERMINAL} />
        </mesh>
      ))}
    </group>
  );
}

/* ────────────────────────────────────────────────────────────────────────
   CIRCUIT WIRING
   Color-coded routes between the bench instruments and the cryostat head,
   following the block diagram: sample-current loop (red), solenoid loop
   (blue), potential-tap loop to the voltmeter (cyan).
   ──────────────────────────────────────────────────────────────────────── */
function useCircuitWirePoints({ sampleSupplyPos, resistorPos, solenoidSupplyPos, voltmeterPos, junctionPos }) {
  return useMemo(() => {
    const neckX = 0;
    const neckZ = 0;

    const sampleCurrentLoop = [
      sampleSupplyPos,
      [sampleSupplyPos[0], sampleSupplyPos[1] + 0.02, sampleSupplyPos[2]],
      [resistorPos[0], resistorPos[1] + 0.02, resistorPos[2]],
      resistorPos,
      [neckX + 0.03, DEWAR_BASE_Y - 0.02, neckZ + 0.03],
      [neckX, DEWAR_BASE_Y - 0.02, neckZ],
    ];

    const solenoidLoop = [
      solenoidSupplyPos,
      [solenoidSupplyPos[0], solenoidSupplyPos[1] + 0.05, solenoidSupplyPos[2]],
      [neckX - 0.05, DEWAR_TOP_Y + 0.05, neckZ - 0.05],
      [neckX - 0.01, NECK_TOP_Y, neckZ - 0.01],
    ];

    const potentialLoop = [
      junctionPos,
      [junctionPos[0], junctionPos[1] + 0.03, junctionPos[2]],
      [voltmeterPos[0], voltmeterPos[1] + 0.03, voltmeterPos[2]],
      voltmeterPos,
    ];

    const junctionToNeck = [
      [neckX + 0.015, NECK_TOP_Y - 0.03, neckZ],
      junctionPos,
    ];

    return { sampleCurrentLoop, solenoidLoop, potentialLoop, junctionToNeck };
  }, [sampleSupplyPos, resistorPos, solenoidSupplyPos, voltmeterPos, junctionPos]);
}

/* ────────────────────────────────────────────────────────────────────────
   TOP-LEVEL SCENE ASSEMBLY
   ──────────────────────────────────────────────────────────────────────── */
export function CryostatApparatus({
  phase = PHASE?.IDLE ?? "idle",
  heliumLevel = HE_FILL_LEVEL,
  highlightedPart = null,
}) {
  const is = (name) => highlightedPart === name;

  // Bench layout — instruments arranged around the cryostat, mirroring the
  // block-diagram numbering (1 sample supply, 2/5 resistors, 6 solenoid
  // supply, 7 voltmeter, 8 junction box). The cryostat (3/4) sits centered.
  const sampleSupplyPos = [-0.36, BENCH_TOP_Y, -0.2];
  const resistorAPos = [-0.24, BENCH_TOP_Y, -0.22];
  const resistorBPos = [0.3, BENCH_TOP_Y, -0.05];
  const solenoidSupplyPos = [0.4, BENCH_TOP_Y, -0.18];
  const voltmeterPos = [0.28, BENCH_TOP_Y, 0.2];
  const junctionPos = [0.08, BENCH_TOP_Y, 0.28];

  const { sampleCurrentLoop, solenoidLoop, potentialLoop, junctionToNeck } = useCircuitWirePoints({
    sampleSupplyPos,
    resistorPos: resistorAPos,
    solenoidSupplyPos,
    voltmeterPos,
    junctionPos,
  });

  return (
    <group>
      {/* Cryostat + solenoid + sample, centered at origin */}
      <CryostatDewar highlighted={is("Dewar")} heliumLevel={heliumLevel} />
      <SuperconductingSolenoid highlighted={is("Solenoid")} />
      <BismuthSample highlighted={is("Sample")} />

      {/* Bench instruments */}
      <InstrumentBox
        position={sampleSupplyPos}
        rotationY={Math.PI * 0.15}
        label="I sample 100mA"
        readoutColor="#0284c7"
        highlighted={is("SampleSupply")}
      />
      <StandardResistorBox position={resistorAPos} rotationY={Math.PI * 0.15} highlighted={is("ResistorA")} />
      <StandardResistorBox position={resistorBPos} rotationY={-Math.PI * 0.2} highlighted={is("ResistorB")} />
      <InstrumentBox
        position={solenoidSupplyPos}
        rotationY={-Math.PI * 0.25}
        width={0.16}
        height={0.11}
        label="I solenoid"
        readoutColor={phase === "QUENCH_WARNING" ? "#ef4444" : "#48d68a"}
        highlighted={is("SolenoidSupply")}
      />
      <InstrumentBox
        position={voltmeterPos}
        rotationY={Math.PI * 0.85}
        width={0.15}
        height={0.1}
        label="V7-34"
        readoutColor="#00d4b0"
        highlighted={is("Voltmeter")}
      />
      <JunctionBox position={junctionPos} rotationY={Math.PI * 0.85} highlighted={is("Junction")} />

      {/* Circuit wiring */}
      <RoutedWire points={sampleCurrentLoop} color="#ef4444" radius={0.0025} />
      <RoutedWire points={solenoidLoop} color="#3b82f6" radius={0.0028} />
      <RoutedWire points={potentialLoop} color="#00d4b0" radius={0.0022} />
      <RoutedWire points={junctionToNeck} color="#00d4b0" radius={0.0022} />
    </group>
  );
}