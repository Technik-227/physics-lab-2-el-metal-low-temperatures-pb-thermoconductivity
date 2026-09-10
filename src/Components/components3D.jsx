import React, { useMemo } from "react";
import * as THREE from "three";
import {
  PHASE,
  CRYOSTAT_BASE_Y,
  CRYOSTAT_HEIGHT,
  CRYOSTAT_TOP_Y,
  OUTER_JACKET_RADIUS,
  OUTER_JACKET_WALL,
  N2_SCREEN_RADIUS,
  N2_SCREEN_WALL,
  HE_CHAMBER_RADIUS,
  NECK_RADIUS,
  NECK_HEIGHT,
  NECK_TOP_Y,
  BLOCK_WIDTH,
  BLOCK_HEIGHT,
  BLOCK_DEPTH,
  BLOCK_CENTER_Y,
  SAMPLE_RADIUS,
  SAMPLE_LENGTH,
  SAMPLE_CENTER_Y,
  TAP_GAP_M,
  HEATER_RADIUS,
  GRADIENT_HEATER_Y,
  BREAKAWAY_HEATER_Y,
  INSTR_DEPTH,
  BENCH_TOP_Y,
  BENCH_WIDTH,
  BENCH_DEPTH,
  BENCH_TOP_THICKNESS,
  RENDER_ORDER,
  MAT_FRAME_METAL,
  MAT_BRASS_FITTING,
  MAT_FROSTED_STEEL,
  MAT_TERMINAL,
  MAT_INSTRUMENT_CASE,
  MAT_INSTRUMENT_FACE,
  MAT_GOLD_LEAD,
  MAT_BASE_WOOD,
  MAT_N2_SHIELD,
  MAT_VACUUM_JACKET,
  MAT_COPPER_BLOCK,
  MAT_LEAD_SAMPLE,
  MAT_HEATER_COIL,
  MAT_HEATER_COIL_ACTIVE,
  MAT_THERMOCOUPLE_WIRE,
  MAT_THERMOMETER_BODY,
} from "./constants";

function hlt(baseMat, active) {
  if (!active) return baseMat;
  return { ...baseMat, emissive: "#00cfff", emissiveIntensity: 0.5 };
}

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

function RoutedWire({ points, color = "#e8c25a", radius = 0.0018 }) {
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

function LabBench() {
  const w = BENCH_WIDTH,
    d = BENCH_DEPTH,
    topH = BENCH_TOP_THICKNESS,
    legH = BENCH_TOP_Y - topH;

  return (
    <group>
      <mesh position={[0, BENCH_TOP_Y - topH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, topH, d]} />
        <meshStandardMaterial {...MAT_BASE_WOOD} />
      </mesh>
      {[
        [-w / 2 + 0.05, -d / 2 + 0.05],
        [w / 2 - 0.05, -d / 2 + 0.05],
        [-w / 2 + 0.05, d / 2 - 0.05],
        [w / 2 - 0.05, d / 2 - 0.05],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, legH / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[0.04, legH, 0.04]} />
          <meshStandardMaterial {...MAT_FRAME_METAL} />
        </mesh>
      ))}
    </group>
  );
}

export function ThermalCryostat({ highlighted = false }) {
  const jacketMat = hlt(MAT_FROSTED_STEEL, highlighted);

  return (
    <group>
      {/* Outer vacuum jacket (stainless) */}
      <mesh position={[0, CRYOSTAT_BASE_Y + CRYOSTAT_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[OUTER_JACKET_RADIUS, OUTER_JACKET_RADIUS, CRYOSTAT_HEIGHT, 48, 1, true]} />
        <meshStandardMaterial {...jacketMat} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, CRYOSTAT_BASE_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[OUTER_JACKET_RADIUS, 48]} />
        <meshStandardMaterial {...jacketMat} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, CRYOSTAT_TOP_Y - 0.01, 0]} castShadow>
        <cylinderGeometry args={[NECK_RADIUS + 0.012, OUTER_JACKET_RADIUS, 0.05, 48]} />
        <meshStandardMaterial {...jacketMat} />
      </mesh>
      <mesh position={[0, CRYOSTAT_TOP_Y + NECK_HEIGHT / 2, 0]} castShadow>
        <cylinderGeometry args={[NECK_RADIUS, NECK_RADIUS, NECK_HEIGHT, 32, 1, true]} />
        <meshStandardMaterial {...jacketMat} side={THREE.DoubleSide} />
      </mesh>
      <HollowRing
        position={[0, NECK_TOP_Y, 0]}
        height={0.012}
        innerRadius={NECK_RADIUS}
        outerRadius={NECK_RADIUS + 0.018}
        material={MAT_BRASS_FITTING}
      />

      {/* Vacuum gap glass (mostly transparent, just enough to suggest the void) */}
      <mesh position={[0, CRYOSTAT_BASE_Y + CRYOSTAT_HEIGHT / 2, 0]} renderOrder={RENDER_ORDER.VACUUM_JACKET}>
        <cylinderGeometry
          args={[OUTER_JACKET_RADIUS - OUTER_JACKET_WALL, OUTER_JACKET_RADIUS - OUTER_JACKET_WALL, CRYOSTAT_HEIGHT - 0.01, 40, 1, true]}
        />
        <meshPhysicalMaterial {...MAT_VACUUM_JACKET} side={THREE.DoubleSide} />
      </mesh>

      {/* 80K nitrogen radiation screen — polished aluminum cylinder floating
          in the vacuum space (not visible from outside the opaque jacket in
          normal operation — matches how the SdH lab's own dewar wall hides
          its interior too — but modeled for correctness / future cutaway
          camera modes). */}
      <mesh position={[0, CRYOSTAT_BASE_Y + CRYOSTAT_HEIGHT * 0.52, 0]} renderOrder={RENDER_ORDER.N2_SCREEN} castShadow receiveShadow>
        <cylinderGeometry
          args={[N2_SCREEN_RADIUS, N2_SCREEN_RADIUS, CRYOSTAT_HEIGHT * 0.72, 40, 1, true, 0, Math.PI * 1.5]}
        />
        <meshStandardMaterial {...MAT_N2_SHIELD} side={THREE.DoubleSide} />
      </mesh>
      <HollowRing
        position={[0, CRYOSTAT_BASE_Y + CRYOSTAT_HEIGHT * 0.52 + CRYOSTAT_HEIGHT * 0.36, 0]}
        height={0.008}
        innerRadius={HE_CHAMBER_RADIUS + 0.004}
        outerRadius={N2_SCREEN_RADIUS}
        material={MAT_N2_SHIELD}
      />

      {/* Base flange */}
      <mesh position={[0, CRYOSTAT_BASE_Y - 0.006, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[OUTER_JACKET_RADIUS + 0.015, OUTER_JACKET_RADIUS + 0.02, 0.012, 48]} />
        <meshStandardMaterial color="#2c2f36" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

function HeaterCoil({ position, radius = HEATER_RADIUS, active = false, highlighted = false }) {
  const mat = highlighted ? hlt(MAT_HEATER_COIL, true) : active ? MAT_HEATER_COIL_ACTIVE : MAT_HEATER_COIL;
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius, 0.0018, 8, 32]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} castShadow>
        <torusGeometry args={[radius * 0.82, 0.0018, 8, 32]} />
        <meshStandardMaterial {...mat} />
      </mesh>
    </group>
  );
}

function SemiconductorThermometer({ position, highlighted = false }) {
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.0035, 0.0035, 0.014, 16]} />
        <meshStandardMaterial {...hlt(MAT_THERMOMETER_BODY, highlighted)} />
      </mesh>
      <mesh position={[0, 0, 0.009]}>
        <sphereGeometry args={[0.0022, 10, 10]} />
        <meshStandardMaterial {...MAT_GOLD_LEAD} />
      </mesh>
    </group>
  );
}

function useSampleWirePoints() {
  return useMemo(() => {
    const upperTapY = SAMPLE_CENTER_Y + TAP_GAP_M / 2;
    const lowerTapY = SAMPLE_CENTER_Y - TAP_GAP_M / 2;

    return {
      upperTapY,
      lowerTapY,
      currentLeadTopPts: [
        [0, GRADIENT_HEATER_Y + 0.01, 0],
        [0, NECK_TOP_Y - 0.02, 0],
      ],
      currentLeadBottomPts: [
        [0, BREAKAWAY_HEATER_Y - 0.01, 0],
        [0, CRYOSTAT_BASE_Y - 0.02, 0],
      ],
      thermocoupleUpperPts: [
        [SAMPLE_RADIUS, upperTapY, 0],
        [SAMPLE_RADIUS + 0.014, upperTapY, 0],
        [SAMPLE_RADIUS + 0.014, NECK_TOP_Y - 0.03, 0],
      ],
      thermocoupleLowerPts: [
        [SAMPLE_RADIUS, lowerTapY, 0],
        [SAMPLE_RADIUS + 0.014, lowerTapY, 0],
        [SAMPLE_RADIUS + 0.014, NECK_TOP_Y - 0.03, 0],
      ],
      thermometerLeadPts: [
        [0, SAMPLE_CENTER_Y, SAMPLE_RADIUS + 0.006],
        [0.016, SAMPLE_CENTER_Y, SAMPLE_RADIUS + 0.006],
        [0.016, NECK_TOP_Y - 0.03, 0],
      ],
    };
  }, []);
}

export function SampleAssembly({ gradientHeaterOn = false, breakawayHeaterOn = false, highlighted = null }) {
  const is = (name) => highlighted === name;
  const { upperTapY, lowerTapY, currentLeadTopPts, currentLeadBottomPts, thermocoupleUpperPts, thermocoupleLowerPts, thermometerLeadPts } =
    useSampleWirePoints();

  return (
    <group>
      {/* Copper mounting block */}
      <mesh position={[0, BLOCK_CENTER_Y, 0]} castShadow receiveShadow>
        <boxGeometry args={[BLOCK_WIDTH, BLOCK_HEIGHT, BLOCK_DEPTH]} />
        <meshStandardMaterial {...hlt(MAT_COPPER_BLOCK, is("CopperBlock"))} />
      </mesh>

      {/* Lead sample rod, 4.35mm diameter, running through the block */}
      <mesh position={[0, SAMPLE_CENTER_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[SAMPLE_RADIUS, SAMPLE_RADIUS, SAMPLE_LENGTH, 24]} />
        <meshStandardMaterial {...hlt(MAT_LEAD_SAMPLE, is("Sample"))} />
      </mesh>

      {/* Gradient heater (top) */}
      <HeaterCoil position={[0, GRADIENT_HEATER_Y, 0]} active={gradientHeaterOn} highlighted={is("GradientHeater")} />
      {/* Breakaway heater (bottom) */}
      <HeaterCoil position={[0, BREAKAWAY_HEATER_Y, 0]} active={breakawayHeaterOn} highlighted={is("BreakawayHeater")} />

      {/* Differential thermocouple taps, 50mm apart along the rod */}
      {[upperTapY, lowerTapY].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[SAMPLE_RADIUS + 0.0006, 0.0009, 8, 20]} />
          <meshStandardMaterial {...MAT_THERMOCOUPLE_WIRE} />
        </mesh>
      ))}
      <RoutedWire points={thermocoupleUpperPts} color="#e8c25a" radius={0.0012} />
      <RoutedWire points={thermocoupleLowerPts} color="#e8c25a" radius={0.0012} />

      {/* Semiconductor resistance thermometer, mounted mid-block */}
      <SemiconductorThermometer position={[0, SAMPLE_CENTER_Y, SAMPLE_RADIUS + 0.006]} highlighted={is("Thermometer")} />
      <RoutedWire points={thermometerLeadPts} color="#9aa4b2" radius={0.001} />

      {/* Current + heater leads up to the neck */}
      <RoutedWire points={currentLeadTopPts} color="#e8c25a" radius={0.0012} />
      <RoutedWire points={currentLeadBottomPts} color="#e8c25a" radius={0.0012} />
    </group>
  );
}

function InstrumentBox({ position, rotationY = 0, width = 0.14, height = 0.09, depth = INSTR_DEPTH, label, readoutColor = "#0284c7", highlighted = false }) {
  const [x, y, z] = position;
  const caseMat = hlt(MAT_INSTRUMENT_CASE, highlighted);

  return (
    <group position={[x, y + height / 2, z]} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial {...caseMat} />
      </mesh>
      <mesh position={[0, height * 0.08, -depth / 2 - 0.001]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width * 0.92, height * 0.7]} />
        <meshStandardMaterial {...MAT_INSTRUMENT_FACE} />
      </mesh>
      <mesh position={[0, height * 0.14, -depth / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width * 0.55, height * 0.22]} />
        <meshStandardMaterial color="#0f172a" emissive={readoutColor} emissiveIntensity={0.65} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * width * 0.28, -height * 0.2, -depth / 2 - 0.006]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.012, 16]} />
          <meshStandardMaterial {...MAT_TERMINAL} />
        </mesh>
      ))}
      {label && (
        <mesh position={[0, -height * 0.42, -depth / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[width * 0.5, 0.012]} />
          <meshStandardMaterial color="#0d1117" />
        </mesh>
      )}
    </group>
  );
}

function useBenchWirePoints({ v727Pos, v734Pos, v238Pos }) {
  return useMemo(() => {
    const neckTop = [0, NECK_TOP_Y, 0];

    const heaterLoop = [
      neckTop,
      [neckTop[0] - 0.06, NECK_TOP_Y + 0.05, neckTop[2] - 0.06],
      [v727Pos[0] + 0.04, v727Pos[1] + 0.09, v727Pos[2] - 0.02],
      [v727Pos[0], v727Pos[1] + 0.03, v727Pos[2]],
    ];

    const thermometerLoop = [
      neckTop,
      [neckTop[0] + 0.05, NECK_TOP_Y + 0.05, neckTop[2] - 0.05],
      [v734Pos[0] - 0.03, v734Pos[1] + 0.09, v734Pos[2] - 0.02],
      [v734Pos[0], v734Pos[1] + 0.03, v734Pos[2]],
    ];

    const thermocoupleLoop = [
      neckTop,
      [neckTop[0] + 0.04, NECK_TOP_Y + 0.05, neckTop[2] + 0.06],
      [v238Pos[0] - 0.02, v238Pos[1] + 0.09, v238Pos[2] - 0.03],
      [v238Pos[0], v238Pos[1] + 0.03, v238Pos[2]],
    ];

    return { heaterLoop, thermometerLoop, thermocoupleLoop };
  }, [v727Pos, v734Pos, v238Pos]);
}

export function ThermalConductivityApparatus({ phase = PHASE.IDLE, gradientHeaterOn = false, breakawayHeaterOn = false, highlightedPart = null }) {
  const is = (name) => highlightedPart === name;

  const v727Pos = [-0.32, CRYOSTAT_BASE_Y, -0.2];
  const v734Pos = [0.3, CRYOSTAT_BASE_Y, -0.18];
  const v238Pos = [0.28, CRYOSTAT_BASE_Y, 0.2];

  const { heaterLoop, thermometerLoop, thermocoupleLoop } = useBenchWirePoints({ v727Pos, v734Pos, v238Pos });

  return (
    <group>
      <LabBench />

      <ThermalCryostat highlighted={is("Cryostat")} />
      <SampleAssembly gradientHeaterOn={gradientHeaterOn} breakawayHeaterOn={breakawayHeaterOn} highlighted={highlightedPart} />

      <InstrumentBox position={v727Pos} rotationY={Math.PI * 0.15} label="V7-27" readoutColor="#0284c7" highlighted={is("V727")} />
      <InstrumentBox position={v734Pos} rotationY={-Math.PI * 0.25} label="V7-34" readoutColor="#48d68a" highlighted={is("V734")} />
      <InstrumentBox position={v238Pos} rotationY={Math.PI * 0.85} width={0.15} height={0.1} label="V2-38" readoutColor="#00d4b0" highlighted={is("V238")} />

      {/* Wiring from the cryostat neck out to each instrument */}
      <RoutedWire points={heaterLoop} color={gradientHeaterOn ? "#ff6a3d" : "#e8c25a"} radius={0.0016} />
      <RoutedWire points={thermometerLoop} color="#9aa4b2" radius={0.0014} />
      <RoutedWire points={thermocoupleLoop} color="#00d4b0" radius={0.0014} />
    </group>
  );
}