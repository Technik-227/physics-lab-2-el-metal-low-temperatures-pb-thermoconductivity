import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  PHASE,
  CRYOSTAT_BASE_Y,
  CRYOSTAT_HEIGHT,
  CRYOSTAT_TOP_Y,
  OUTER_JACKET_RADIUS,
  OUTER_JACKET_WALL,
  N2_SCREEN_RADIUS,
  HE_CHAMBER_RADIUS,
  NECK_RADIUS,
  NECK_HEIGHT,
  NECK_TOP_Y,
  FEEDTHROUGH_TUBE_RADIUS,
  FEEDTHROUGH_TUBE_HEIGHT,
  FEEDTHROUGH_TUBE_TOP_Y,
  SOLENOID_RADIUS,
  SOLENOID_WIRE_RADIUS,
  SOLENOID_TURNS,
  SOLENOID_HEIGHT,
  SOLENOID_CENTER_Y,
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
  LAPTOP_POSITION,
  LAPTOP_ROTATION_Y,
  LAPTOP_BASE_WIDTH,
  LAPTOP_BASE_DEPTH,
  LAPTOP_BASE_THICKNESS,
  LAPTOP_SCREEN_HEIGHT,
  LAPTOP_SCREEN_OPEN_ANGLE,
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
  MAT_SOLENOID_COIL,
  MAT_SOLENOID_COIL_ACTIVE,
  MAT_LAPTOP_BODY,
  MAT_LAPTOP_KEYBOARD,
  MAT_LAPTOP_BEZEL,
} from "./constants";
import {
  RT_X_MIN_K,
  RT_X_MAX_K,
  RT_X_TICKS,
  RHO_THEME as C,
  buildSeries,
  pointResistivityOhmCm,
  getResistivityScale,
  niceRange,
  formatTick,
  seriesOffsetPx,
  traceSmoothPath,
  markerRadius,
  RHO_EMPTY_Y_MAX,
} from "./chartUtils";
import { formatResistivityReadout } from "./units";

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

function RoutedWire({ points, color = "#e8c25a", radius = 0.0018, renderOrder }) {
  const geometry = useMemo(() => {
    const vectors = points.map((p) => new THREE.Vector3(...p));
    const path = new THREE.CurvePath();
    for (let i = 0; i < vectors.length - 1; i++) {
      path.add(new THREE.LineCurve3(vectors[i], vectors[i + 1]));
    }
    return new THREE.TubeGeometry(path, Math.max(points.length * 12, 2), radius, 8, false);
  }, [points, radius]);

  return (
    <mesh geometry={geometry} castShadow renderOrder={renderOrder}>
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

// The coil glows whenever the solenoid supply delivers a current.
function SolenoidCoil({ position, energized = true, highlighted = false }) {
  const geometry = useMemo(() => {
    const segmentsPerTurn = 14;
    const totalSegments = SOLENOID_TURNS * segmentsPerTurn;
    const points = [];
    for (let i = 0; i <= totalSegments; i++) {
      const t = i / totalSegments;
      const angle = t * SOLENOID_TURNS * Math.PI * 2;
      const y = -SOLENOID_HEIGHT / 2 + t * SOLENOID_HEIGHT;
      points.push(new THREE.Vector3(Math.cos(angle) * SOLENOID_RADIUS, y, Math.sin(angle) * SOLENOID_RADIUS));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, totalSegments, SOLENOID_WIRE_RADIUS, 6, false);
  }, []);

  const mat = highlighted
    ? hlt(MAT_SOLENOID_COIL, true)
    : energized
    ? { ...MAT_SOLENOID_COIL_ACTIVE, emissiveIntensity: 0.3 }
    : MAT_SOLENOID_COIL;

  return (
    <mesh geometry={geometry} position={position} castShadow receiveShadow renderOrder={RENDER_ORDER.NECK_SOLENOID}>
      <meshStandardMaterial {...mat} />
    </mesh>
  );
}

export function ThermalCryostat({ highlighted = false, solenoidEnergized = false }) {
  const jacketMat = hlt(MAT_FROSTED_STEEL, highlighted);

  return (
    <group>
      {/* Outer vacuum jacket (stainless steel) */}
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

      {/* Cryostat Neck Cylinder */}
      <mesh position={[0, CRYOSTAT_TOP_Y + NECK_HEIGHT / 2, 0]} castShadow renderOrder={RENDER_ORDER.NECK_JACKET}>
        <cylinderGeometry args={[NECK_RADIUS, NECK_RADIUS, NECK_HEIGHT, 32, 1, true]} />
        <meshStandardMaterial {...jacketMat} side={THREE.DoubleSide} />
      </mesh>

      {/* Single Prominent Central Gold Vacuum Feedthrough Tube */}
      <mesh position={[0, CRYOSTAT_TOP_Y + FEEDTHROUGH_TUBE_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry
          args={[FEEDTHROUGH_TUBE_RADIUS, FEEDTHROUGH_TUBE_RADIUS, FEEDTHROUGH_TUBE_HEIGHT, 32]}
        />
        <meshStandardMaterial {...MAT_BRASS_FITTING} />
      </mesh>

      {/* Feedthrough Gold Collar Top Ring */}
      <mesh position={[0, FEEDTHROUGH_TUBE_TOP_Y, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[FEEDTHROUGH_TUBE_RADIUS * 1.5, FEEDTHROUGH_TUBE_RADIUS * 1.5, 0.008, 32]} />
        <meshStandardMaterial {...MAT_GOLD_LEAD} />
      </mesh>

      {/* Superconducting solenoid, wound inside the neck bore (energized when I > 0). */}
      <SolenoidCoil position={[0, SOLENOID_CENTER_Y, 0]} energized={solenoidEnergized} highlighted={highlighted} />

      <HollowRing
        position={[0, NECK_TOP_Y, 0]}
        height={0.012}
        innerRadius={NECK_RADIUS}
        outerRadius={NECK_RADIUS + 0.018}
        material={MAT_BRASS_FITTING}
      />

      {/* Vacuum gap glass layer */}
      <mesh position={[0, CRYOSTAT_BASE_Y + CRYOSTAT_HEIGHT / 2, 0]} renderOrder={RENDER_ORDER.VACUUM_JACKET}>
        <cylinderGeometry
          args={[OUTER_JACKET_RADIUS - OUTER_JACKET_WALL, OUTER_JACKET_RADIUS - OUTER_JACKET_WALL, CRYOSTAT_HEIGHT - 0.01, 40, 1, true]}
        />
        <meshPhysicalMaterial {...MAT_VACUUM_JACKET} side={THREE.DoubleSide} />
      </mesh>

      {/* Nitrogen radiation screen */}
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
      {/* Thermometer body attached to the copper block */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.004, 0.004, 0.016, 16]} />
        <meshStandardMaterial {...hlt(MAT_THERMOMETER_BODY, highlighted)} />
      </mesh>
      {/* Terminal gold connector node */}
      <mesh position={[0.008, 0, 0]}>
        <sphereGeometry args={[0.002, 12, 12]} />
        <meshStandardMaterial {...MAT_GOLD_LEAD} />
      </mesh>
    </group>
  );
}

function useSampleWirePoints() {
  return useMemo(() => {
    const upperTapY = SAMPLE_CENTER_Y + TAP_GAP_M / 2;
    const lowerTapY = SAMPLE_CENTER_Y - TAP_GAP_M / 2;

    const tubeExit = [0, FEEDTHROUGH_TUBE_TOP_Y, 0];

    return {
      upperTapY,
      lowerTapY,

      heaterLeadTopPts: [
        [0, GRADIENT_HEATER_Y + 0.01, 0],
        [0, FEEDTHROUGH_TUBE_TOP_Y, 0],
      ],
      heaterLeadBottomPts: [
        [0, BREAKAWAY_HEATER_Y - 0.01, 0],
        [0, CRYOSTAT_BASE_Y - 0.02, 0],
      ],

      thermocoupleUpperPts: [
        [SAMPLE_RADIUS, upperTapY, 0],
        [SAMPLE_RADIUS + 0.01, upperTapY, 0],
        [0, upperTapY + 0.03, 0],
        tubeExit,
      ],
      thermocoupleLowerPts: [
        [SAMPLE_RADIUS, lowerTapY, 0],
        [SAMPLE_RADIUS + 0.01, lowerTapY, 0],
        [0, lowerTapY + 0.03, 0],
        tubeExit,
      ],

      thermometerLeadPts: [
        [BLOCK_WIDTH / 2 + 0.008, SAMPLE_CENTER_Y, 0],
        [BLOCK_WIDTH / 2 + 0.012, SAMPLE_CENTER_Y + 0.02, 0],
        [0, SAMPLE_CENTER_Y + 0.05, 0],
        tubeExit,
      ],
    };
  }, []);
}

export function SampleAssembly({ gradientHeaterOn = false, breakawayHeaterOn = false, highlighted = null }) {
  const is = (name) => highlighted === name;
  const {
    upperTapY,
    lowerTapY,
    heaterLeadTopPts,
    heaterLeadBottomPts,
    thermocoupleUpperPts,
    thermocoupleLowerPts,
    thermometerLeadPts,
  } = useSampleWirePoints();

  return (
    <group>
      {/* Copper mounting block */}
      <mesh position={[0, BLOCK_CENTER_Y, 0]} castShadow receiveShadow>
        <boxGeometry args={[BLOCK_WIDTH, BLOCK_HEIGHT, BLOCK_DEPTH]} />
        <meshStandardMaterial {...hlt(MAT_COPPER_BLOCK, is("CopperBlock"))} />
      </mesh>

      {/* Lead sample rod (4.35mm diameter) */}
      <mesh position={[0, SAMPLE_CENTER_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[SAMPLE_RADIUS, SAMPLE_RADIUS, SAMPLE_LENGTH, 24]} />
        <meshStandardMaterial {...hlt(MAT_LEAD_SAMPLE, is("Sample"))} />
      </mesh>

      {/* Gradient heater (1) at top — now driven by a Kelvin setpoint */}
      <HeaterCoil position={[0, GRADIENT_HEATER_Y, 0]} active={gradientHeaterOn} highlighted={is("GradientHeater")} />
      {/* Breakaway heater (9) at bottom — fixed at the LHe bath temperature */}
      <HeaterCoil position={[0, BREAKAWAY_HEATER_Y, 0]} active={breakawayHeaterOn} highlighted={is("BreakawayHeater")} />

      {/* Differential thermocouple (14) taps, l = 50 mm apart along specimen */}
      {[upperTapY, lowerTapY].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[SAMPLE_RADIUS + 0.0006, 0.0009, 8, 20]} />
          <meshStandardMaterial {...MAT_THERMOCOUPLE_WIRE} />
        </mesh>
      ))}
      <RoutedWire points={thermocoupleUpperPts} color="#e8c25a" radius={0.0012} />
      <RoutedWire points={thermocoupleLowerPts} color="#e8c25a" radius={0.0012} />

      {/* Semiconductor Resistance Thermometer (12), mounted directly on copper block */}
      <SemiconductorThermometer
        position={[BLOCK_WIDTH / 2 + 0.004, SAMPLE_CENTER_Y, 0]}
        highlighted={is("Thermometer")}
      />
      <RoutedWire points={thermometerLeadPts} color="#9aa4b2" radius={0.001} />

      {/* Central routing for heaters */}
      <RoutedWire points={heaterLeadTopPts} color="#e8c25a" radius={0.0012} renderOrder={RENDER_ORDER.NECK_WIRES} />
      <RoutedWire points={heaterLeadBottomPts} color="#e8c25a" radius={0.0012} />
    </group>
  );
}

function useCanvasTexture(width = 256, height = 160) {
  const canvasRef = useRef(null);
  const textureRef = useRef(null);
  if (!canvasRef.current) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvasRef.current = canvas;
  }
  if (!textureRef.current) {
    textureRef.current = new THREE.CanvasTexture(canvasRef.current);
  }
  return { canvas: canvasRef.current, texture: textureRef.current };
}

function InstrumentScreen({ width, height, value, unit, label, history = [], accentColor = "#0284c7" }) {
  const { canvas, texture } = useCanvasTexture();
  const lastDrawRef = useRef(0);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (t - lastDrawRef.current < 0.08) return;
    lastDrawRef.current = t;

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#050b12";
    ctx.fillRect(0, 0, w, h);

    if (history.length > 1) {
      let min = Infinity;
      let max = -Infinity;
      for (const v of history) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const span = Math.max(max - min, 1e-6);
      ctx.beginPath();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3;
      history.forEach((v, i) => {
        const x = (i / (history.length - 1)) * w;
        const y = h * 0.62 - ((v - min) / span) * h * 0.4;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    ctx.fillStyle = accentColor;
    ctx.font = "700 42px monospace";
    ctx.fillText(value, 14, h * 0.34);

    ctx.fillStyle = "#7d8894";
    ctx.font = "500 18px monospace";
    ctx.fillText(unit, 14, h * 0.34 + 24);

    ctx.fillStyle = "#4b5563";
    ctx.font = "600 15px monospace";
    ctx.fillText(label, 14, h - 10);

    texture.needsUpdate = true;
  });

  return (
    <mesh>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

// Text + unit shown on an instrument display.
//  - quantity "resistivity": `value` is ρ in Ω·cm (or mΩ·cm when unit === "mΩ·cm"); the display
//    self-ranges: mΩ·cm up to 1000 mΩ·cm, Ω·cm above, scientific notation for extreme values.
//    A non-finite value (meter overload) reads "OVLD".
//  - any other quantity: fixed 2 decimals; very large magnitudes fall back to scientific notation
//    so the digits always fit on the 3D screen.
function formatInstrumentReadout(value, unit, quantity) {
  if (quantity === "resistivity") {
    if (!Number.isFinite(value)) return { text: "OVLD", unit: "" };
    const ohmCm = unit === "mΩ·cm" ? value * 1e-3 : value;
    const r = formatResistivityReadout(ohmCm);
    return { text: r.value, unit: r.unit };
  }
  if (!Number.isFinite(value)) return { text: "0.00", unit };
  if (Math.abs(value) >= 1e5) return { text: value.toExponential(2), unit };
  return { text: value.toFixed(2), unit };
}

function InstrumentBox({
  position,
  rotationY = 0,
  width = 0.14,
  height = 0.09,
  depth = INSTR_DEPTH,
  label,
  readoutColor = "#0284c7",
  highlighted = false,
  value = 0,
  unit = "",
  quantity = "generic",
  history = [],
}) {
  const [x, y, z] = position;
  const caseMat = hlt(MAT_INSTRUMENT_CASE, highlighted);
  const { text: displayValue, unit: displayUnit } = formatInstrumentReadout(value, unit, quantity);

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

      <group position={[0, height * 0.12, -depth / 2 - 0.0025]} rotation={[0, Math.PI, 0]}>
        <InstrumentScreen
          width={width * 0.72}
          height={height * 0.46}
          value={displayValue}
          unit={displayUnit}
          label={label}
          history={history}
          accentColor={readoutColor}
        />
      </group>

      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * width * 0.28, -height * 0.2, -depth / 2 - 0.006]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.012, 16]} />
          <meshStandardMaterial {...MAT_TERMINAL} />
        </mesh>
      ))}
    </group>
  );
}

function useBenchWirePoints({ v727Pos, v734Pos, v238Pos }) {
  return useMemo(() => {
    const tubeExit = [0, FEEDTHROUGH_TUBE_TOP_Y, 0];

    const heaterLoop = [
      tubeExit,
      [-0.08, FEEDTHROUGH_TUBE_TOP_Y + 0.04, -0.05],
      [v727Pos[0] + 0.03, v727Pos[1] + 0.08, v727Pos[2] - 0.02],
      [v727Pos[0], v727Pos[1] + 0.03, v727Pos[2]],
    ];

    const thermometerLoop = [
      tubeExit,
      [0.08, FEEDTHROUGH_TUBE_TOP_Y + 0.04, -0.05],
      [v734Pos[0] - 0.03, v734Pos[1] + 0.08, v734Pos[2] - 0.02],
      [v734Pos[0], v734Pos[1] + 0.03, v734Pos[2]],
    ];

    const thermocoupleLoop = [
      tubeExit,
      [0.06, FEEDTHROUGH_TUBE_TOP_Y + 0.03, 0.06],
      [v238Pos[0] - 0.02, v238Pos[1] + 0.08, v238Pos[2] - 0.03],
      [v238Pos[0], v238Pos[1] + 0.03, v238Pos[2]],
    ];

    return { heaterLoop, thermometerLoop, thermocoupleLoop };
  }, [v727Pos, v734Pos, v238Pos]);
}

const SCREEN_TEX_W = 768;
const SCREEN_TEX_H = 452;
const EMPTY_RUNS = [];
const SCR_JITTER_PX = 2.2;

function drawRunLegend(ctx, runs, rightX, baseY) {
  ctx.font = "600 12px monospace";
  ctx.textAlign = "right";
  let cursor = rightX;
  for (let i = runs.length - 1; i >= 0; i--) {
    const run = runs[i];
    const label = `R${i + 1}`;
    ctx.globalAlpha = run.active ? 1 : 0.3;
    ctx.fillStyle = run.color;
    ctx.fillText(label, cursor, baseY);
    const tw = ctx.measureText(label).width;
    ctx.fillRect(cursor - tw - 12, baseY - 9, 8, 8);
    cursor -= tw + 12 + 10;
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}

function drawPanelFrame(ctx, box, { xMin, xMax, xTicks, range, unit }) {
  const { x0, y0, w, h } = box;
  const padL = 72;
  const padR = 18;
  const padT = 14;
  const padB = 46;
  const px0 = x0 + padL;
  const px1 = x0 + w - padR;
  const py0 = y0 + padT;
  const py1 = y0 + h - padB;
  const plotX = (t) => px0 + ((t - xMin) / (xMax - xMin)) * (px1 - px0);
  const plotY = (v) => py1 - ((v - range.min) / (range.max - range.min)) * (py1 - py0);
  const xStep = xTicks.length > 1 ? xTicks[1] - xTicks[0] : 1;

  ctx.lineWidth = 1;
  ctx.strokeStyle = C.grid;
  range.ticks.forEach((v) => {
    ctx.beginPath();
    ctx.moveTo(px0, plotY(v));
    ctx.lineTo(px1, plotY(v));
    ctx.stroke();
  });
  xTicks
    .filter((t) => t > xMin)
    .forEach((t) => {
      ctx.beginPath();
      ctx.moveTo(plotX(t), py0);
      ctx.lineTo(plotX(t), py1);
      ctx.stroke();
    });

  ctx.strokeStyle = C.axis;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  range.ticks.forEach((v) => {
    ctx.moveTo(px0 - 6, plotY(v));
    ctx.lineTo(px0, plotY(v));
  });
  xTicks.forEach((t) => {
    ctx.moveTo(plotX(t), py1);
    ctx.lineTo(plotX(t), py1 + 6);
  });
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  range.ticks.forEach((v) => {
    const m = v + range.step / 2;
    if (m < range.max) {
      ctx.moveTo(px0 - 3.5, plotY(m));
      ctx.lineTo(px0, plotY(m));
    }
  });
  xTicks.slice(0, -1).forEach((t) => {
    ctx.moveTo(plotX(t + xStep / 2), py1);
    ctx.lineTo(plotX(t + xStep / 2), py1 + 3.5);
  });
  ctx.stroke();

  ctx.fillStyle = C.textMuted;
  ctx.font = "12px monospace";
  ctx.textAlign = "right";
  range.ticks.forEach((v) => ctx.fillText(formatTick(v, range.step), px0 - 10, plotY(v) + 4));
  ctx.textAlign = "center";
  xTicks.forEach((t) => ctx.fillText(`${t}`, plotX(t), py1 + 20));

  // axes (drawn last so they sit on top of grid / ticks)
  ctx.strokeStyle = C.axis;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(px0, py0);
  ctx.lineTo(px0, py1);
  ctx.lineTo(px1, py1);
  ctx.stroke();
  ctx.lineWidth = 1;

  // axis titles
  ctx.fillStyle = C.text;
  ctx.font = "600 14px monospace";
  ctx.textAlign = "center";
  ctx.fillText("T, K", (px0 + px1) / 2, py1 + 40);
  ctx.save();
  ctx.translate(x0 + 14, (py0 + py1) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`ρ, ${unit}`, 0, 0);
  ctx.restore();
  ctx.textAlign = "left";

  return { px0, px1, py0, py1, plotX, plotY };
}

// Smooth monotone cubic spline through the registered points (see chartUtils.smoothSegments).
function strokeSmooth(ctx, pts, color, width = 2) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  traceSmoothPath(ctx, pts);
  ctx.stroke();
}

// Circle = normal-state point (T ≥ Tc), diamond = superconducting-state point (T < Tc).
function drawRunMarker(ctx, run, pt, sc, r = 3.6) {
  ctx.beginPath();
  if (sc) {
    const d = r * 1.4;
    ctx.moveTo(pt.x, pt.y - d);
    ctx.lineTo(pt.x + d, pt.y);
    ctx.lineTo(pt.x, pt.y + d);
    ctx.lineTo(pt.x - d, pt.y);
    ctx.closePath();
  } else {
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
  }
  ctx.fillStyle = run.color;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = C.marker;
  ctx.stroke();
  ctx.lineWidth = 1;
}

// ρ(T) = R(T) · A/L: x runs 0 … 300 K, y is anchored at 0 with a thin pad below. Only the
// registered points of each visible run and the spline through them are drawn.
function drawResistivityPanel(ctx, box, runs) {
  const scale = getResistivityScale(runs);
  const { series, maxValue } = buildSeries(runs, pointResistivityOhmCm, scale.factor);
  const range = niceRange(0, series.length ? maxValue : RHO_EMPTY_Y_MAX, 7, { padBottom: 0.05, tickMin: 0 });
  const f = drawPanelFrame(ctx, box, {
    xMin: RT_X_MIN_K,
    xMax: RT_X_MAX_K,
    xTicks: RT_X_TICKS,
    range,
    unit: scale.unit,
  });
  const yZero = f.plotY(0);

  // ρ = 0 baseline
  ctx.strokeStyle = C.zeroLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(f.px0, yZero);
  ctx.lineTo(f.px1, yZero);
  ctx.stroke();

  series.forEach(({ run, points }, si) => {
    const off = seriesOffsetPx(si, series.length, SCR_JITTER_PX);
    const pts = points.map((p) => ({ x: f.plotX(p.t), y: f.plotY(p.v) + off, sc: p.sc }));
    strokeSmooth(ctx, pts, run.color, 2);
    const r = markerRadius(pts.length, 3.6, 1.7);
    pts.forEach((q) => drawRunMarker(ctx, run, q, q.sc, r));
  });
  ctx.lineWidth = 1;

  if (series.length === 0) {
    ctx.fillStyle = C.textMuted;
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("no data — record a point or start a sweep", (f.px0 + f.px1) / 2, (f.py0 + f.py1) / 2 - 20);
    ctx.textAlign = "left";
  }
}

function drawLaptopScreen(ctx, w, h, runs) {
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, w, h);

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = C.text;
  ctx.font = "600 15px monospace";
  ctx.fillText("ρ(T)  0–300 K", 12, 20);
  drawRunLegend(ctx, runs, w - 12, 20);

  // Single full-height graph panel for ρ(T)
  const fullBox = { x0: 10, y0: 30, w: w - 20, h: h - 40 };
  drawResistivityPanel(ctx, fullBox, runs);
}

function LaptopScreenTexture({ width, height, runs }) {
  const { canvas, texture } = useCanvasTexture(SCREEN_TEX_W, SCREEN_TEX_H);
  const drawnForRef = useRef(null);

  useEffect(() => {
    texture.anisotropy = 8; // keeps tick labels readable at oblique camera angles
    texture.colorSpace = THREE.SRGBColorSpace; // keeps the 8 palette colours true on the screen
    texture.needsUpdate = true;
  }, [texture]);

  useFrame(() => {
    // The store creates a new `runs` array on every change, so an identity
    // check is enough to skip redrawing when nothing has changed.
    if (drawnForRef.current === runs) return;
    drawnForRef.current = runs;
    drawLaptopScreen(canvas.getContext("2d"), canvas.width, canvas.height, runs);
    texture.needsUpdate = true;
  });

  return (
    <mesh>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

// ── Keyboard: instanced keycaps (one draw call for ~85 keys) ──────────────
// Row layouts in key units; every row sums to 15 units of width.
const KEY_ROWS = [
  { h: 0.72, keys: [1.5, ...Array(12).fill(1), 1.5] }, // Esc · F1–F12 · Del
  { h: 1, keys: [...Array(13).fill(1), 2] }, // number row + Backspace
  { h: 1, keys: [1.5, ...Array(12).fill(1), 1.5] }, // Tab row
  { h: 1, keys: [1.75, ...Array(11).fill(1), 2.25] }, // Caps · Enter
  { h: 1, keys: [2.25, ...Array(10).fill(1), 2.75] }, // Shifts
  { h: 1, keys: [1.25, 1, 1.25, 1.25, 6.25, 1.25, 1.25, 1.5] }, // Space row
];
const KEY_TOP_H = 0.0018;
const KEY_COLOR = "#2c3138";
const KEY_COLOR_MOD = "#22262c";

function buildKeyLayout(areaW) {
  const unit = areaW / 15;
  const gap = unit * 0.1;
  const keys = [];
  let cursorZ = 0;
  KEY_ROWS.forEach((row) => {
    const rowD = row.h * unit;
    let cursorX = -areaW / 2;
    row.keys.forEach((units) => {
      const kw = units * unit;
      keys.push({ x: cursorX + kw / 2, z: cursorZ + rowD / 2, w: kw - gap, d: rowD - gap, mod: units !== 1 });
      cursorX += kw;
    });
    cursorZ += rowD;
  });
  return { keys, depth: cursorZ };
}

function LaptopKeyboard({ areaWidth, position }) {
  const { keys, depth } = useMemo(() => buildKeyLayout(areaWidth), [areaWidth]);
  const meshRef = useRef(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    keys.forEach((k, i) => {
      dummy.position.set(k.x, 0, k.z - depth / 2);
      dummy.scale.set(k.w, KEY_TOP_H, k.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(k.mod ? KEY_COLOR_MOD : KEY_COLOR));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [keys, depth]);

  return (
    <instancedMesh ref={meshRef} args={[null, null, keys.length]} position={position} castShadow frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#ffffff" metalness={0.2} roughness={0.55} />
    </instancedMesh>
  );
}

function LaptopTouchpad({ width, depth, position, baseT }) {
  const rim = 0.0015;
  const rimH = 0.0009;
  const plateH = 0.0005;
  const [px, , pz] = position;
  return (
    <group position={[px, 0, pz]}>
      {/* Touchpad glass, sitting slightly below the surrounding rim so it reads as sunken */}
      <mesh position={[0, baseT + plateH / 2, 0]} receiveShadow>
        <boxGeometry args={[width, plateH, depth]} />
        <meshStandardMaterial color="#8d95a0" metalness={0.25} roughness={0.28} />
      </mesh>
      {/* Bevelled rim made of four thin bars */}
      {[
        [0, -(depth / 2 + rim / 2), width + rim * 2, rim],
        [0, depth / 2 + rim / 2, width + rim * 2, rim],
        [-(width / 2 + rim / 2), 0, rim, depth],
        [width / 2 + rim / 2, 0, rim, depth],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, baseT + rimH / 2, z]}>
          <boxGeometry args={[w, rimH, d]} />
          <meshStandardMaterial {...MAT_LAPTOP_KEYBOARD} />
        </mesh>
      ))}
    </group>
  );
}

export function Laptop({ position = LAPTOP_POSITION, rotationY = LAPTOP_ROTATION_Y, runs = EMPTY_RUNS }) {
  const baseW = LAPTOP_BASE_WIDTH;
  const baseD = LAPTOP_BASE_DEPTH;
  const baseT = LAPTOP_BASE_THICKNESS;
  const screenH = LAPTOP_SCREEN_HEIGHT;

  // Keyboard deck (plate) is 86 % of the base width; keys sit inside it.
  const deckW = baseW * 0.86;
  const keyAreaW = deckW - 0.006;
  const { depth: keysDepth } = useMemo(() => buildKeyLayout(keyAreaW), [keyAreaW]);
  const deckD = keysDepth + 0.006;
  const deckBackZ = -baseD / 2 + 0.013;
  const deckCenterZ = deckBackZ + deckD / 2;
  const deckT = 0.0012;

  const touchW = baseW * 0.3;
  const touchD = baseD * 0.28;
  const touchZ = deckBackZ + deckD + 0.0045 + touchD / 2 + 0.0015;

  const hingeZ = -baseD / 2 + 0.004;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Aluminium chassis */}
      <RoundedBox args={[baseW, baseT, baseD]} radius={0.0018} smoothness={3} position={[0, baseT / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...MAT_LAPTOP_BODY} />
      </RoundedBox>

      {/* Keyboard deck + keycaps */}
      <mesh position={[0, baseT + deckT / 2, deckCenterZ]} castShadow receiveShadow>
        <boxGeometry args={[deckW, deckT, deckD]} />
        <meshStandardMaterial {...MAT_LAPTOP_KEYBOARD} />
      </mesh>
      <LaptopKeyboard areaWidth={keyAreaW} position={[0, baseT + deckT + KEY_TOP_H / 2, deckCenterZ]} />

      {/* Touchpad centred below the keyboard */}
      <LaptopTouchpad width={touchW} depth={touchD} position={[0, 0, touchZ]} baseT={baseT} />

      {/* Cylindrical hinge barrel + end knuckles */}
      <group position={[0, baseT + 0.0015, hingeZ]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.0035, 0.0035, baseW * 0.74, 20]} />
          <meshStandardMaterial {...MAT_FRAME_METAL} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * baseW * 0.4, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.0042, 0.0042, baseW * 0.12, 20]} />
            <meshStandardMaterial {...MAT_LAPTOP_BODY} />
          </mesh>
        ))}
      </group>

      {/* Lid, tilted back at a natural laptop angle */}
      <group position={[0, baseT + 0.0015, hingeZ]} rotation={[-(Math.PI / 2 - LAPTOP_SCREEN_OPEN_ANGLE), 0, 0]}>
        {/* Outer aluminium shell */}
        <RoundedBox args={[baseW, screenH, 0.004]} radius={0.0016} smoothness={3} position={[0, screenH / 2 + 0.003, -0.0035]} castShadow>
          <meshStandardMaterial {...MAT_LAPTOP_BODY} />
        </RoundedBox>
        {/* Black front bezel */}
        <mesh position={[0, screenH / 2 + 0.003, -0.00075]} castShadow>
          <boxGeometry args={[baseW - 0.0006, screenH - 0.0006, 0.0015]} />
          <meshStandardMaterial {...MAT_LAPTOP_BEZEL} />
        </mesh>
        {/* Webcam */}
        <mesh position={[0, screenH * 0.985 + 0.003, 0.0004]}>
          <circleGeometry args={[0.0013, 16]} />
          <meshStandardMaterial color="#2a3a46" metalness={0.6} roughness={0.2} />
        </mesh>
        {/* Live graph display: slim side/top bezels, wider chin */}
        <group position={[0, screenH * 0.53 + 0.003, 0.0004]}>
          <LaptopScreenTexture width={baseW * 0.95} height={screenH * 0.88} runs={runs} />
        </group>
      </group>
    </group>
  );
}

export function ThermalConductivityApparatus({
  phase = PHASE.IDLE,
  gradientHeaterOn = false,
  breakawayHeaterOn = false,
  highlightedPart = null,
  readouts = {},
  runs = [],
  solenoidCurrentA = 0,
}) {
  const is = (name) => highlightedPart === name;

  const v727Pos = [-0.32, CRYOSTAT_BASE_Y, -0.2];
  const v734Pos = [0.3, CRYOSTAT_BASE_Y, -0.18];
  const v238Pos = [0.28, CRYOSTAT_BASE_Y, 0.2];
  const rhoPos = [0.52, CRYOSTAT_BASE_Y, 0.02];

  const { heaterLoop, thermometerLoop, thermocoupleLoop } = useBenchWirePoints({ v727Pos, v734Pos, v238Pos });

  return (
    <group>
      <LabBench />

      <ThermalCryostat highlighted={is("Cryostat")} solenoidEnergized={solenoidCurrentA > 0} />
      <SampleAssembly gradientHeaterOn={gradientHeaterOn} breakawayHeaterOn={breakawayHeaterOn} highlighted={highlightedPart} />

      <InstrumentBox
        position={v727Pos}
        rotationY={Math.PI * 0.15}
        label="V7-27"
        readoutColor="#0284c7"
        value={readouts.v727?.value ?? 0}
        unit={readouts.v727?.unit ?? "mV"}
        history={readouts.v727?.history ?? []}
        highlighted={is("V727")}
      />
      <InstrumentBox
        position={v734Pos}
        rotationY={-Math.PI * 0.25}
        label="V7-34"
        readoutColor="#48d68a"
        value={readouts.v734?.value ?? 0}
        unit={readouts.v734?.unit ?? "mV"}
        history={readouts.v734?.history ?? []}
        highlighted={is("V734")}
      />
      <InstrumentBox
        position={v238Pos}
        rotationY={Math.PI * 0.85}
        width={0.15}
        height={0.1}
        label="V2-38"
        readoutColor="#00d4b0"
        value={readouts.v238?.value ?? 0}
        unit={readouts.v238?.unit ?? "µV"}
        history={readouts.v238?.history ?? []}
        highlighted={is("V238")}
      />

      {/* ρ-meter (shown once the app supplies readouts.rho): self-ranging mΩ·cm / Ω·cm / sci. notation */}
      {readouts.rho && (
        <InstrumentBox
          position={rhoPos}
          rotationY={Math.PI * 0.8}
          label="ρ-METER"
          readoutColor="#ffb700"
          quantity="resistivity"
          value={readouts.rho.value ?? 0}
          unit={readouts.rho.unit ?? "Ω·cm"}
          history={readouts.rho.history ?? []}
          highlighted={is("Rho")}
        />
      )}

      {/* Desktop laptop mirroring the ρ(T) sidebar chart (all 8 curves) */}
      <Laptop runs={runs} />

      {/* Fan-out wires from single central tube exit to each laboratory bench instrument */}
      <RoutedWire points={heaterLoop} color={gradientHeaterOn ? "#ff6a3d" : "#e8c25a"} radius={0.0016} />
      <RoutedWire points={thermometerLoop} color="#9aa4b2" radius={0.0014} />
      <RoutedWire points={thermocoupleLoop} color="#00d4b0" radius={0.0014} />
    </group>
  );
}
