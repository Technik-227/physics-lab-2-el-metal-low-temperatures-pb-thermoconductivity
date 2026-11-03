import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  TABLE_TOP_Y,
  TABLE_WIDTH,
  TABLE_DEPTH,
  TABLE_THICKNESS,
  DEWAR_OUTER_RADIUS,
  DEWAR_BASE_Y,
  DEWAR_TOP_Y,
  DEWAR_FLOOR_Y,
  NECK_RADIUS,
  NECK_BASE_Y,
  NECK_TOP_Y,
  BLOCK_RADIUS,
  BLOCK_HEIGHT,
  BLOCK_BASE_Y,
  BLOCK_TOP_Y,
  ROD_RADIUS,
  ROD_BASE_Y,
  ROD_TOP_Y,
  ROD_LENGTH,
  TAP_LOWER_Y,
  TAP_UPPER_Y,
  GRADIENT_HEATER_Y,
  GRADIENT_HEATER_HEIGHT,
  BREAKAWAY_HEATER_Y,
  BREAKAWAY_HEATER_HEIGHT,
  SUPPORT_TUBE_RADIUS,
  SOLENOID_RADIUS,
  SOLENOID_HEIGHT,
  SOLENOID_CENTER_Y,
  SOLENOID_TURN_COUNT,
  SOLENOID_WIRE_RADIUS,
  SOLENOID_FLANGE_THICKNESS,
  MAX_SOLENOID_CURRENT_A,
  RENDER_ORDER,
  LEAD_COLORS,
  LAPTOP_TILT_DEG,
  VIEW_CAMERA_XZ,
  FIELD_H_MIN_OE,
  FIELD_H_MAX_OE,
  SWEEP_POINTS,
  PHASE,
  MAT_CRYOSTAT_SHELL_SOLID,
  MAT_CRYOSTAT_BASE_PLATE,
  MAT_BRASS_FITTING,
  MAT_COPPER,
  MAT_PB_ROD,
  MAT_HEATER_WIRE,
  MAT_SOLENOID_WIRE,
  MAT_SOLENOID_FORMER,
  MAT_GOLD_LEAD,
  MAT_INSTRUMENT_CASE,
  MAT_INSTRUMENT_FACE,
  MAT_TERMINAL,
  MAT_BASE_WOOD,
  MAT_FRAME_METAL,
  MAT_KEYCAP,
  MAT_LAPTOP_BODY,
  MAT_LAPTOP_BEZEL,
} from "./constants";
import { useSimStore } from "./store";
import {
  formatPowerMW,
  formatVoltageV,
  formatMicroVolt,
  formatCurrentMA,
  formatDeltaT,
  formatResistanceOhm,
} from "./units";
import { drawChartScreen } from "./canvasChart";
import { getTranslations, t as translate, unitLabel } from "./translations";
import { getChartSignature } from "./chartUtils";

const WIRE_Y = TABLE_TOP_Y + 0.007;
const TAU = Math.PI * 2;

const hash01 = (n) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const yawToward = ([x, z]) => Math.atan2(VIEW_CAMERA_XZ[0] - x, VIEW_CAMERA_XZ[1] - z);

function useCanvasTexture(w, h) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return { canvas, texture };
  }, [w, h]);
}

function RoutedWire({ points, color, radius = 0.0016 }) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    return new THREE.TubeGeometry(curve, Math.max(points.length * 12, 32), radius, 6, false);
  }, [points, radius]);
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial color={color} roughness={0.4} metalness={0.3} />
    </mesh>
  );
}

const INSTR_DIM = { w: 0.2, h: 0.11, d: 0.2 };
const makeInstr = (x, z) => ({ pos: [x, z], rotY: yawToward([x, z]), ...INSTR_DIM });
const INSTR = {
  gradient: makeInstr(-0.55, 0.12),
  breakaway: makeInstr(-0.55, -0.26),
  thermo: makeInstr(-0.32, 0.46),
  thermometer: makeInstr(0.08, 0.46),
  psu: makeInstr(0.12, -0.4),
};
const LAPTOP_POS = [0.5, TABLE_TOP_Y, 0.02];
const LAPTOP_ROT_Y = yawToward([LAPTOP_POS[0], LAPTOP_POS[2]]);

function terminalWorld(inst, side) {
  const [x, z] = inst.pos;
  const th = inst.rotY;
  const lx = side * inst.w * 0.28;
  const lz = -inst.d / 2 - 0.006;
  return [x + lx * Math.cos(th) + lz * Math.sin(th), TABLE_TOP_Y + 0.03, z - lx * Math.sin(th) + lz * Math.cos(th)];
}

function routeUnder(top, inst, side) {
  const terminal = terminalWorld(inst, side);
  const [ex, , ez] = top[top.length - 1];
  const th = inst.rotY;
  const r = [Math.cos(th), -Math.sin(th)];
  const f = [Math.sin(th), Math.cos(th)];
  const [cx, cz] = inst.pos;
  const at = (a, b, y = WIRE_Y) => [cx + r[0] * a + f[0] * b, y, cz + r[1] * a + f[1] * b];

  const s = Math.sign((ex - cx) * r[0] + (ez - cz) * r[1]) || 1;
  const sb = Math.sign((ex - cx) * f[0] + (ez - cz) * f[1]) || 1;
  const lane = side > 0 ? 1 : 0;
  const out = inst.w / 2 + 0.04 + lane * 0.012;
  const way = [];
  if (sb > 0) way.push(at(s * out, inst.d / 2 + 0.04 + lane * 0.012));
  way.push(at(s * out, -inst.d / 2 - 0.03 - lane * 0.012));
  way.push([terminal[0] - f[0] * (0.035 + lane * 0.01), WIRE_Y + 0.012, terminal[2] - f[1] * (0.035 + lane * 0.01)]);

  const dx = way[0][0] - ex;
  const dz = way[0][2] - ez;
  const len = Math.hypot(dx, dz) || 1;
  return [
    ...top,
    [ex, WIRE_Y + 0.02, ez],
    [ex, WIRE_Y, ez],
    [ex + (dx / len) * 0.03, WIRE_Y, ez + (dz / len) * 0.03],
    ...way,
    terminal,
  ];
}

const SCR_W = 384;
const SCR_H = 160;
const HIST_LEN = 96;
const PHASE_CHIP = {
  [PHASE.IDLE]: { key: "chipStandby", color: "#64748b" },
  [PHASE.COOLING]: { key: "chipCooling", color: "#38bdf8" },
  [PHASE.MEASURING]: { key: "chipMeasuring", color: "#48d68a", measuring: true },
  [PHASE.COMPLETED]: { key: "chipDone", color: "#4a9eff" },
};

const phaseChip = (L, phase) => {
  const chip = PHASE_CHIP[phase] || PHASE_CHIP[PHASE.IDLE];
  return { text: translate(L, chip.key), color: chip.color, measuring: Boolean(chip.measuring) };
};

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawInstrumentScreen(ctx, { label, color, chip, blink, text, unit, bar, spark, hist, left, right }) {
  const bg = ctx.createLinearGradient(0, 0, 0, SCR_H);
  bg.addColorStop(0, "#08151f");
  bg.addColorStop(1, "#03070c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SCR_W, SCR_H);
  ctx.fillStyle = "rgba(255,255,255,0.022)";
  for (let y = 0; y < SCR_H; y += 4) ctx.fillRect(0, y, SCR_W, 1);
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "left";
  ctx.font = "600 18px monospace";
  ctx.fillStyle = "#6b7a8c";
  ctx.fillText(label, 14, 28);
  ctx.font = "700 15px monospace";
  const cw = ctx.measureText(chip.text).width + 32;
  roundRectPath(ctx, SCR_W - 14 - cw, 9, cw, 24, 12);
  ctx.fillStyle = `${chip.color}2e`;
  ctx.fill();
  ctx.strokeStyle = chip.color;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = chip.color;
  ctx.globalAlpha = blink || !chip.measuring ? 1 : 0.25;
  ctx.beginPath();
  ctx.arc(SCR_W - 14 - cw + 12, 21, 4, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillText(chip.text, SCR_W - 14 - cw + 21, 26);

  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.font = "700 56px monospace";
  ctx.fillText(text, 14, 92);
  ctx.shadowBlur = 0;
  ctx.textAlign = "right";
  ctx.font = "600 24px monospace";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(unit, SCR_W - 14, 92);

  const fx = 14;
  const fw = SCR_W - 28;
  if (bar != null) {
    roundRectPath(ctx, fx, 106, fw, 10, 5);
    ctx.fillStyle = "rgba(148,163,184,0.22)";
    ctx.fill();
    if (bar > 0) {
      roundRectPath(ctx, fx, 106, Math.max(10, fw * Math.min(1, bar)), 10, 5);
      ctx.fillStyle = color;
      ctx.fill();
    }
  } else if (spark) {
    ctx.fillStyle = "rgba(148,163,184,0.10)";
    ctx.fillRect(fx, 100, fw, 28);
    if (hist.length >= 2) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const v of hist) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      const span = hi - lo || 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      hist.forEach((v, i) => {
        const x = fx + (i / (HIST_LEN - 1)) * fw;
        const y = 126 - ((v - lo) / span) * 24;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      const lx = fx + ((hist.length - 1) / (HIST_LEN - 1)) * fw;
      const ly = 126 - ((hist[hist.length - 1] - lo) / span) * 24;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2, 0, TAU);
      ctx.fill();
    }
  }

  ctx.font = "600 16px monospace";
  ctx.fillStyle = "#7d8894";
  ctx.textAlign = "left";
  ctx.fillText(left || "", 14, 150);
  ctx.textAlign = "right";
  ctx.fillText(right || "", SCR_W - 14, 150);
  ctx.textAlign = "left";
}

function InstrumentScreen({ width, height, labelKey, color, readout }) {
  const { canvas, texture } = useCanvasTexture(SCR_W, SCR_H);
  const mem = useRef({ disp: null, hist: [], lastPush: 0, sig: "", drawnAt: -1 });

  useFrame(({ clock }, dt) => {
    const m = mem.current;
    const now = clock.elapsedTime;
    const state = useSimStore.getState();
    const L = getTranslations(state.language);
    const r = readout(state, L);
    const live = state.phase === PHASE.MEASURING;

    if (m.disp === null || !Number.isFinite(m.disp)) m.disp = r.target;
    else {
      const diff = r.target - m.disp;
      if (Math.abs(diff) <= 1e-4 * Math.abs(r.target) + r.eps) m.disp = r.target;
      else m.disp += diff * (1 - Math.exp(-Math.min(dt, 0.1) / r.tau));
    }

    if (state.phase === PHASE.IDLE) m.hist.length = 0;
    else if (live && now - m.lastPush >= 0.12) {
      m.lastPush = now;
      m.hist.push(m.disp);
      if (m.hist.length > HIST_LEN) m.hist.shift();
    }

    const ripple = live && r.ripple && m.disp > r.eps ? r.ripple * (hash01(Math.floor(now * 8) + r.seed) - 0.5) : 0;
    const f = r.format(m.disp + ripple);
    const blink = live ? Math.floor(now * 2) % 2 : 1;
    const bar = r.bar == null ? null : Math.round(r.bar * 200) / 200;
    const tail = r.spark && m.hist.length ? m.hist[m.hist.length - 1] : 0;
    const label = translate(L, labelKey);
    const chip = phaseChip(L, state.phase);
    const sig = `${label}|${chip.text}|${f.text}|${f.unit}|${state.phase}|${blink}|${bar}|${r.left}|${r.right}|${m.hist.length}|${tail}`;
    if (sig === m.sig || now - m.drawnAt < 1 / 30) return;
    m.sig = sig;
    m.drawnAt = now;

    drawInstrumentScreen(canvas.getContext("2d"), {
      label,
      color,
      chip,
      blink,
      text: f.text,
      unit: f.unit,
      bar,
      spark: Boolean(r.spark),
      hist: m.hist,
      left: r.left,
      right: r.right,
    });
    texture.needsUpdate = true;
  });

  return (
    <mesh>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

const asText = (L, f) => ({ text: f.value, unit: unitLabel(L, f.unit) });
const vLine = (L, volts) => {
  const f = formatVoltageV(volts);
  return translate(L, "instVoltage", { v: f.value, u: unitLabel(L, f.unit) });
};

const READOUT = {
  gradient: (s, L) => ({
    target: s.gradientPowerMW,
    tau: 0.12,
    eps: 1e-5,
    seed: 11,
    ripple: 0.002 * s.gradientPowerMW,
    format: (v) => asText(L, formatPowerMW(v)),
    bar: s.gradientPowerMW / 6,
    left: vLine(L, s.gradientVoltageV),
    right: translate(L, "instCurrent", { i: formatCurrentMA(s.gradientCurrentMA) }),
  }),
  breakaway: (s, L) => ({
    target: s.breakawayPowerMW,
    tau: 0.2,
    eps: 1e-5,
    seed: 17,
    ripple: 0.002 * s.breakawayPowerMW,
    format: (v) => asText(L, formatPowerMW(v)),
    bar: s.breakawayPowerMW / 20,
    left: vLine(L, s.breakawayVoltageV),
    right: translate(L, "instCurrent", { i: formatCurrentMA(s.breakawayCurrentMA) }),
  }),
  thermo: (s, L) => ({
    target: s.thermocoupleUV,
    tau: 0.08,
    eps: 1e-4,
    seed: 23,
    format: (v) => asText(L, formatMicroVolt(v)),
    spark: true,
    left: translate(L, "instDeltaT", { d: formatDeltaT(s.deltaTK) }),
    right: translate(L, "instTemp", { t: s.temperatureK.toFixed(2) }),
  }),
  thermometer: (s, L) => ({
    target: s.temperatureK,
    tau: 0.1,
    eps: 1e-3,
    seed: 29,
    ripple: 0.002,
    format: (v) => ({ text: v.toFixed(3), unit: unitLabel(L, "K") }),
    bar: s.sweepRegistered / SWEEP_POINTS,
    left: translate(L, "instResistance", { r: formatResistanceOhm(s.thermometerOhm) }),
    right: translate(L, "instReg", { n: s.sweepRegistered, total: SWEEP_POINTS }),
  }),
  psu: (s, L) => ({
    target: s.fieldH,
    tau: 0.25,
    eps: 1e-3,
    seed: 37,
    format: (v) => ({ text: v.toFixed(1), unit: unitLabel(L, "Oe") }),
    bar: (s.fieldH - FIELD_H_MIN_OE) / (FIELD_H_MAX_OE - FIELD_H_MIN_OE),
    left: translate(L, "instCoil", { i: (s.solenoidCurrentA * 1000).toFixed(1) }),
    right: `${FIELD_H_MIN_OE}–${FIELD_H_MAX_OE} ${unitLabel(L, "Oe")}`,
  }),
};

function Instrument({ cfg, labelKey, color, readout }) {
  const { pos, rotY, w, h, d } = cfg;
  const faceH = h * 0.86;
  const scrW = w * 0.85;
  const scrH = scrW / (SCR_W / SCR_H);
  return (
    <group position={[pos[0], TABLE_TOP_Y + h / 2, pos[1]]} rotation={[0, rotY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial {...MAT_INSTRUMENT_CASE} />
      </mesh>
      <mesh position={[0, h * 0.036, d / 2 + 0.0005]}>
        <planeGeometry args={[w * 0.94, faceH]} />
        <meshStandardMaterial {...MAT_INSTRUMENT_FACE} />
      </mesh>
      <group position={[0, h * 0.11, d / 2 + 0.0015]}>
        <InstrumentScreen width={scrW} height={scrH} labelKey={labelKey} color={color} readout={readout} />
      </group>
      {[-1, 0, 1].map((k) => (
        <mesh key={k} position={[k * w * 0.16, -h * 0.34, d / 2 + 0.0025]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0045, 0.0045, 0.004, 14]} />
          <meshStandardMaterial color="#2a313b" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * w * 0.28, 0.03 - h / 2, -d / 2 - 0.003]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.005, 0.005, 0.012, 12]} />
          <meshStandardMaterial {...MAT_TERMINAL} />
        </mesh>
      ))}
    </group>
  );
}

const SCREEN_W = 1280;
const SCREEN_H = 720;
const LAPTOP_MIN_REDRAW_S = 1 / 30;

const KEY_ROWS = [
  { h: 0.72, keys: [1.25, ...Array(12).fill(1), 1.25], mod: [0, 13] },
  { h: 1, keys: [...Array(13).fill(1), 1.5], mod: [13] },
  { h: 1, keys: [1.5, ...Array(12).fill(1), 1], mod: [0] },
  { h: 1, keys: [1.75, ...Array(11).fill(1), 1.75], mod: [0, 12] },
  { h: 1, keys: [2.25, ...Array(10).fill(1), 2.25], mod: [0, 11] },
  { h: 1, keys: [1.5, 1.25, 1.25, 6.25, 1.25, 1.25, 1.75], mod: [0, 1, 2, 4, 5, 6] },
];

function makeKeycapGeometry() {
  const r = 0.14;
  const shape = new THREE.Shape();
  const a = 0.5;
  shape.moveTo(-a + r, -a);
  shape.lineTo(a - r, -a);
  shape.quadraticCurveTo(a, -a, a, -a + r);
  shape.lineTo(a, a - r);
  shape.quadraticCurveTo(a, a, a - r, a);
  shape.lineTo(-a + r, a);
  shape.quadraticCurveTo(-a, a, -a, a - r);
  shape.lineTo(-a, -a + r);
  shape.quadraticCurveTo(-a, -a, -a + r, -a);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function Keyboard({ width, y, z = 0 }) {
  const ref = useRef();
  const geometry = useMemo(makeKeycapGeometry, []);
  const keys = useMemo(() => {
    const pitch = width / 14.5;
    const gap = pitch * 0.09;
    const rowDepths = KEY_ROWS.map((r) => r.h * pitch);
    const total = rowDepths.reduce((a, b) => a + b, 0);
    const list = [];
    let zCursor = -total / 2;
    KEY_ROWS.forEach((row, ri) => {
      let xCursor = -width / 2;
      const rd = rowDepths[ri];
      row.keys.forEach((u, ki) => {
        const kw = u * pitch;
        const lift = (KEY_ROWS.length - 1 - ri) * 0.00022 + hash01(ri * 31 + ki) * 0.00012;
        list.push({
          x: xCursor + kw / 2,
          z: zCursor + rd / 2,
          w: kw - gap,
          d: rd - gap,
          h: 0.0032 + (ri === 0 ? -0.0006 : 0),
          lift,
          mod: row.mod.includes(ki),
        });
        xCursor += kw;
      });
      zCursor += rd;
    });
    return { list, total };
  }, [width]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const col = new THREE.Color();
    keys.list.forEach((k, i) => {
      pos.set(k.x, k.lift, k.z);
      scl.set(k.w, k.h, k.d);
      m.compose(pos, q, scl);
      mesh.setMatrixAt(i, m);
      col.set(k.mod ? "#2a2f38" : "#171a20");
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [keys]);

  const wellW = width + 0.008;
  const wellD = keys.total + 0.008;
  return (
    <group position={[0, y, z]}>
      <mesh position={[0, 0.0003, 0]} receiveShadow>
        <boxGeometry args={[wellW, 0.0008, wellD]} />
        <meshStandardMaterial color="#0b0d11" roughness={0.8} metalness={0.2} />
      </mesh>
      <instancedMesh ref={ref} args={[geometry, undefined, keys.list.length]} position={[0, 0.0006, 0]} castShadow frustumCulled={false}>
        <meshStandardMaterial {...MAT_KEYCAP} />
      </instancedMesh>
    </group>
  );
}

function Laptop3D() {
  const { canvas, texture } = useCanvasTexture(SCREEN_W, SCREEN_H);
  const key = useRef("");
  const drawnAt = useRef(-1);
  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    if (now - drawnAt.current < LAPTOP_MIN_REDRAW_S) return;
    const s = useSimStore.getState();
    const k = getChartSignature(s);
    if (k === key.current) return;
    key.current = k;
    drawnAt.current = now;
    drawChartScreen(canvas.getContext("2d"), SCREEN_W, SCREEN_H, s);
    texture.needsUpdate = true;
  });

  const bw = 0.32;
  const bd = 0.22;
  const bt = 0.013;
  const sh = 0.2;
  const lidT = 0.006;
  const tilt = (LAPTOP_TILT_DEG * Math.PI) / 180;
  const kbW = bw * 0.86;
  const screenW = bw * 0.91;
  const screenH = (screenW * 9) / 16;

  return (
    <group position={LAPTOP_POS} rotation={[0, LAPTOP_ROT_Y, 0]}>
      <RoundedBox args={[bw, bt, bd]} radius={0.003} smoothness={4} position={[0, bt / 2 + 0.001, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...MAT_LAPTOP_BODY} />
      </RoundedBox>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (bw / 2 - 0.02), 0.0005, sz * (bd / 2 - 0.02)]}>
          <cylinderGeometry args={[0.008, 0.008, 0.002, 12]} />
          <meshStandardMaterial color="#14161a" roughness={0.9} />
        </mesh>
      ))}

      <Keyboard width={kbW} y={bt + 0.001} z={-0.03} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (bw / 2 - 0.012), bt + 0.0012, -0.03]}>
          <boxGeometry args={[0.006, 0.0004, 0.09]} />
          <meshStandardMaterial color="#1a1d23" roughness={0.7} />
        </mesh>
      ))}
      <RoundedBox args={[bw * 0.3, 0.0012, bd * 0.24]} radius={0.0006} smoothness={3} position={[0, bt + 0.0016, bd / 2 - 0.045]} receiveShadow>
        <meshStandardMaterial color="#7d8590" roughness={0.3} metalness={0.4} />
      </RoundedBox>

      <mesh position={[0, bt + 0.004, -bd / 2 + 0.004]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.0045, 0.0045, bw * 0.86, 16]} />
        <meshStandardMaterial color="#1b1f26" metalness={0.6} roughness={0.4} />
      </mesh>

      <group position={[0, bt + 0.004, -bd / 2 + 0.004]} rotation={[-tilt, 0, 0]}>
        <RoundedBox args={[bw, sh, lidT]} radius={0.003} smoothness={4} position={[0, sh / 2, -lidT / 2]} castShadow>
          <meshStandardMaterial {...MAT_LAPTOP_BODY} />
        </RoundedBox>
        <mesh position={[0, sh / 2, 0.0005]}>
          <boxGeometry args={[bw - 0.002, sh - 0.002, 0.0015]} />
          <meshStandardMaterial {...MAT_LAPTOP_BEZEL} />
        </mesh>
        <mesh position={[0, sh / 2 + 0.002, 0.0015]}>
          <planeGeometry args={[screenW, screenH]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        <mesh position={[0, sh - 0.005, 0.0015]}>
          <circleGeometry args={[0.0013, 12]} />
          <meshBasicMaterial color="#2b3440" />
        </mesh>
      </group>
    </group>
  );
}

function Table() {
  const legH = TABLE_TOP_Y - TABLE_THICKNESS;
  return (
    <group>
      <mesh position={[0, TABLE_TOP_Y - TABLE_THICKNESS / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[TABLE_WIDTH, TABLE_THICKNESS, TABLE_DEPTH]} />
        <meshStandardMaterial {...MAT_BASE_WOOD} />
      </mesh>
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (TABLE_WIDTH / 2 - 0.05), legH / 2, sz * (TABLE_DEPTH / 2 - 0.05)]} castShadow receiveShadow>
          <boxGeometry args={[0.05, legH, 0.05]} />
          <meshStandardMaterial {...MAT_FRAME_METAL} />
        </mesh>
      ))}
    </group>
  );
}

function vesselProfile({ radius, baseY, wallTopY, neckBaseY, neckTopY, neckRadius, fillet = 0.01 }) {
  const pts = [new THREE.Vector2(0.0005, baseY)];
  pts.push(new THREE.Vector2(radius - fillet, baseY));
  for (let i = 1; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector2(radius - fillet + Math.sin(a) * fillet, baseY + fillet - Math.cos(a) * fillet));
  }
  pts.push(new THREE.Vector2(radius, wallTopY));
  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    const s = i / steps;
    const e = s * 0.8 + 0.2 * s * s * (3 - 2 * s);
    pts.push(new THREE.Vector2(radius + (neckRadius - radius) * e, wallTopY + (neckBaseY - wallTopY) * s));
  }
  pts.push(new THREE.Vector2(neckRadius, neckTopY));
  return pts;
}

function makeBrushedMap() {
  const w = 8;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  for (let y = 0; y < h; y++) {
    const v = 0.45 + 0.45 * (0.65 * hash01(y * 1.7 + 3) + 0.35 * hash01(y * 0.31 + 9));
    const g = Math.round(v * 255);
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(0, y, w, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

const CUT_CENTER_PHI = Math.PI / 4;
const CUT_HALF_ANGLE = 0.96;

function Dewar() {
  const cutaway = useSimStore((s) => s.shellCutaway);
  const R = DEWAR_OUTER_RADIUS;
  const feet = [Math.PI * 0.25, Math.PI * 0.92, Math.PI * 1.58];

  const brushedMap = useMemo(makeBrushedMap, []);
  const profile = useMemo(
    () => vesselProfile({ radius: R, baseY: DEWAR_BASE_Y, wallTopY: DEWAR_TOP_Y, neckBaseY: NECK_BASE_Y, neckTopY: NECK_TOP_Y, neckRadius: NECK_RADIUS }),
    [R],
  );
  const shellGeo = useMemo(
    () =>
      cutaway
        ? new THREE.LatheGeometry(profile, 96, CUT_CENTER_PHI + CUT_HALF_ANGLE, TAU - 2 * CUT_HALF_ANGLE)
        : new THREE.LatheGeometry(profile, 96),
    [profile, cutaway],
  );

  return (
    <group>
      <mesh geometry={shellGeo} castShadow receiveShadow>
        <meshStandardMaterial {...MAT_CRYOSTAT_SHELL_SOLID} roughnessMap={brushedMap} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[0, DEWAR_BASE_Y - 0.0066, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[R + 0.012, R + 0.012, 0.012, 64]} />
        <meshStandardMaterial {...MAT_CRYOSTAT_BASE_PLATE} />
      </mesh>
      {feet.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.13, TABLE_TOP_Y + 0.009, Math.sin(a) * 0.13]} castShadow receiveShadow>
          <cylinderGeometry args={[0.014, 0.016, 0.018, 16]} />
          <meshStandardMaterial {...MAT_FRAME_METAL} />
        </mesh>
      ))}
      <mesh position={[0, DEWAR_BASE_Y - 0.013, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.003, 24]} />
        <meshStandardMaterial {...MAT_BRASS_FITTING} />
      </mesh>

      <mesh position={[0, NECK_TOP_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[NECK_RADIUS + 0.007, 0.008, 12, 48]} />
        <meshStandardMaterial {...MAT_GOLD_LEAD} />
      </mesh>
    </group>
  );
}

function Solenoid({ currentA }) {
  const cutaway = useSimStore((s) => s.shellCutaway);

  const geometry = useMemo(() => {
    const perTurn = 12;
    const total = SOLENOID_TURN_COUNT * perTurn;
    const span = SOLENOID_HEIGHT - 2 * SOLENOID_WIRE_RADIUS;
    const pts = [];
    for (let i = 0; i <= total; i++) {
      const t = i / total;
      const a = t * SOLENOID_TURN_COUNT * TAU;
      pts.push(new THREE.Vector3(Math.cos(a) * SOLENOID_RADIUS, -span / 2 + t * span, Math.sin(a) * SOLENOID_RADIUS));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), total, SOLENOID_WIRE_RADIUS, 6, false);
  }, []);

  const flangeGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, SOLENOID_RADIUS + 0.012, 0, TAU, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, SOLENOID_RADIUS - 0.014, 0, TAU, true);
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: SOLENOID_FLANGE_THICKNESS, bevelEnabled: false, curveSegments: 48 });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  const k = Math.min(1, Math.max(0, currentA / MAX_SOLENOID_CURRENT_A));
  const on = currentA > 0;
  const yTop = SOLENOID_CENTER_Y + SOLENOID_HEIGHT / 2;
  const yBot = SOLENOID_CENTER_Y - SOLENOID_HEIGHT / 2;

  return (
    <group>
      <mesh geometry={geometry} position={[0, SOLENOID_CENTER_Y, 0]} castShadow>
        <meshStandardMaterial {...MAT_SOLENOID_WIRE} emissive="#38bdf8" emissiveIntensity={on ? 0.15 + 0.9 * k : 0} />
      </mesh>
      <mesh position={[0, SOLENOID_CENTER_Y, 0]} renderOrder={RENDER_ORDER.SOLENOID_OVERLAY}>
        <cylinderGeometry args={[SOLENOID_RADIUS - 0.003, SOLENOID_RADIUS - 0.003, SOLENOID_HEIGHT + SOLENOID_FLANGE_THICKNESS * 2, 48, 1, true]} />
        <meshStandardMaterial {...MAT_SOLENOID_FORMER} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={flangeGeo} position={[0, yBot - SOLENOID_FLANGE_THICKNESS, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...MAT_FRAME_METAL} />
      </mesh>
      <mesh geometry={flangeGeo} position={[0, yTop, 0]} castShadow receiveShadow>
        <meshStandardMaterial {...MAT_FRAME_METAL} />
      </mesh>
      <mesh position={[0, SOLENOID_CENTER_Y, 0]} renderOrder={RENDER_ORDER.SOLENOID_OVERLAY} visible={cutaway && on}>
        <cylinderGeometry args={[SOLENOID_RADIUS * 0.92, SOLENOID_RADIUS * 0.92, SOLENOID_HEIGHT, 40, 1, true]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.04 + 0.16 * k} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0, SOLENOID_CENTER_Y + 0.02, 0]} color="#38bdf8" intensity={cutaway && on ? 0.15 + 0.9 * k : 0} distance={0.3} decay={2} />
    </group>
  );
}

function Helix({ radius, height, turns, wireRadius, y, material, emissive, intensity }) {
  const geometry = useMemo(() => {
    const per = 12;
    const total = Math.round(turns * per);
    const span = height - 2 * wireRadius;
    const pts = [];
    for (let i = 0; i <= total; i++) {
      const t = i / total;
      const a = t * turns * TAU;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, -span / 2 + t * span, Math.sin(a) * radius));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), total, wireRadius, 6, false);
  }, [radius, height, turns, wireRadius]);
  return (
    <mesh geometry={geometry} position={[0, y, 0]} castShadow>
      <meshStandardMaterial {...material} emissive={emissive} emissiveIntensity={intensity} />
    </mesh>
  );
}

const THERMOMETER_POS = [0.014, BLOCK_TOP_Y + 0.004, 0];
const THERMOMETER_HALF = 0.006;

function RodAssembly() {
  const gradK = useSimStore((s) => Math.round(Math.min(1, s.gradientPowerMW / 6) * 10) / 10);
  const breakK = useSimStore((s) => Math.round(Math.min(1, s.breakawayPowerMW / 20) * 10) / 10);
  const rodMid = (ROD_BASE_Y + ROD_TOP_Y) / 2;
  const tubeTop = NECK_TOP_Y + 0.06;
  const tubeLen = tubeTop - ROD_TOP_Y;
  const feet = [0, 1, 2].map((i) => (i * TAU) / 3 + 0.4);

  return (
    <group>
      {feet.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.016, DEWAR_FLOOR_Y + 0.003, Math.sin(a) * 0.016]} castShadow>
          <cylinderGeometry args={[0.004, 0.004, 0.006, 12]} />
          <meshStandardMaterial {...MAT_FRAME_METAL} />
        </mesh>
      ))}

      {/* copper block (thermal anchor) with breakaway heater */}
      <mesh position={[0, BLOCK_BASE_Y + BLOCK_HEIGHT / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[BLOCK_RADIUS, BLOCK_RADIUS, BLOCK_HEIGHT, 40]} />
        <meshStandardMaterial {...MAT_COPPER} />
      </mesh>
      <Helix
        radius={BLOCK_RADIUS + 0.0015}
        height={BREAKAWAY_HEATER_HEIGHT}
        turns={10}
        wireRadius={0.0007}
        y={BREAKAWAY_HEATER_Y}
        material={MAT_HEATER_WIRE}
        emissive="#f97316"
        intensity={breakK > 0 ? 0.25 + 1.1 * breakK : 0}
      />

      {/* carbon thermometer on the block */}
      <mesh position={THERMOMETER_POS} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.0035, 0.0035, THERMOMETER_HALF * 1.6, 12]} />
        <meshStandardMaterial color="#7a4e2a" roughness={0.7} metalness={0.1} />
      </mesh>

      {/* lead rod */}
      <mesh position={[0, rodMid, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[ROD_RADIUS, ROD_RADIUS, ROD_LENGTH, 32]} />
        <meshStandardMaterial {...MAT_PB_ROD} />
      </mesh>

      {/* differential thermocouple taps */}
      {[TAP_LOWER_Y, TAP_UPPER_Y].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[ROD_RADIUS + 0.0007, 0.0007, 8, 24]} />
          <meshStandardMaterial {...MAT_GOLD_LEAD} />
        </mesh>
      ))}

      {/* gradient heater */}
      <Helix
        radius={ROD_RADIUS + 0.0012}
        height={GRADIENT_HEATER_HEIGHT}
        turns={8}
        wireRadius={0.0006}
        y={GRADIENT_HEATER_Y}
        material={MAT_HEATER_WIRE}
        emissive="#ef4444"
        intensity={gradK > 0 ? 0.25 + 1.2 * gradK : 0}
      />

      {/* suspension tube through the neck */}
      <mesh position={[0, ROD_TOP_Y + tubeLen / 2, 0]} castShadow>
        <cylinderGeometry args={[SUPPORT_TUBE_RADIUS, SUPPORT_TUBE_RADIUS, tubeLen, 20]} />
        <meshStandardMaterial {...MAT_FRAME_METAL} />
      </mesh>
      <mesh position={[0, ROD_TOP_Y + 0.004, 0]} castShadow>
        <cylinderGeometry args={[0.011, 0.011, 0.008, 24]} />
        <meshStandardMaterial {...MAT_BRASS_FITTING} />
      </mesh>
      <mesh position={[0, NECK_TOP_Y + 0.016, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[NECK_RADIUS + 0.014, NECK_RADIUS + 0.014, 0.012, 40]} />
        <meshStandardMaterial {...MAT_BRASS_FITTING} />
      </mesh>
    </group>
  );
}

const COIL_LEAD_R = SOLENOID_RADIUS + 0.016;
const COIL_LEAD_Z = 0.006;
const deg = (d) => (d * Math.PI) / 180;

// route a lead from a component down to the dewar floor at radius r / angle a
function dropLead(from, angle, r, sag = 0.008) {
  const floor = DEWAR_FLOOR_Y;
  const [fx, fy, fz] = from;
  const cx = Math.cos(angle);
  const sz = Math.sin(angle);
  const yMid = Math.min(fy - 0.004, Math.max(floor + 0.012, fy - 0.02));
  return [
    from,
    [(fx + r * cx) / 2, fy - sag, (fz + r * sz) / 2],
    [r * cx, yMid, r * sz],
    [r * cx, (yMid + floor) / 2, r * sz],
    [r * cx, floor + 0.004, r * sz],
  ];
}

function useLeads() {
  return useMemo(() => {
    const floor = DEWAR_FLOOR_Y;
    const yTop = SOLENOID_CENTER_Y + SOLENOID_HEIGHT / 2;
    const yBot = SOLENOID_CENTER_Y - SOLENOID_HEIGHT / 2;
    const rh = ROD_RADIUS + 0.0012;
    const rb = BLOCK_RADIUS + 0.0015;
    const rt = ROD_RADIUS + 0.0007;

    const specs = [
      { from: [rh, GRADIENT_HEATER_Y + GRADIENT_HEATER_HEIGHT / 2, 0], a: deg(20), r: 0.03, inst: INSTR.gradient, side: -1, color: LEAD_COLORS.gradPlus },
      { from: [rh, GRADIENT_HEATER_Y - GRADIENT_HEATER_HEIGHT / 2, 0], a: deg(56), r: 0.031, inst: INSTR.gradient, side: 1, color: LEAD_COLORS.gradMinus },
      { from: [-rt, TAP_UPPER_Y, 0], a: deg(92), r: 0.03, inst: INSTR.thermo, side: -1, color: LEAD_COLORS.tcPlus },
      { from: [-rt, TAP_LOWER_Y, 0], a: deg(128), r: 0.031, inst: INSTR.thermo, side: 1, color: LEAD_COLORS.tcMinus },
      { from: [THERMOMETER_POS[0], THERMOMETER_POS[1], THERMOMETER_HALF], a: deg(164), r: 0.03, inst: INSTR.thermometer, side: -1, color: LEAD_COLORS.thermPlus, sag: -0.002 },
      { from: [THERMOMETER_POS[0], THERMOMETER_POS[1], -THERMOMETER_HALF], a: deg(200), r: 0.031, inst: INSTR.thermometer, side: 1, color: LEAD_COLORS.thermMinus, sag: -0.002 },
      { from: [rb, BREAKAWAY_HEATER_Y + BREAKAWAY_HEATER_HEIGHT / 2, 0], a: deg(236), r: 0.03, inst: INSTR.breakaway, side: -1, color: LEAD_COLORS.breakPlus, sag: 0.002 },
      { from: [rb, BREAKAWAY_HEATER_Y - BREAKAWAY_HEATER_HEIGHT / 2, 0], a: deg(272), r: 0.031, inst: INSTR.breakaway, side: 1, color: LEAD_COLORS.breakMinus, sag: 0.002 },
    ];
    const component = specs.map((s) => ({
      points: routeUnder(dropLead(s.from, s.a, s.r, s.sag ?? 0.008), s.inst, s.side),
      color: s.color,
      radius: 0.0013,
    }));

    const coilTop = [
      [SOLENOID_RADIUS, yTop - 0.0025, 0],
      [SOLENOID_RADIUS + 0.008, yTop - 0.0025, 0.002],
      [COIL_LEAD_R, yTop - 0.0035, COIL_LEAD_Z * 0.7],
      [COIL_LEAD_R, floor + 0.02, COIL_LEAD_Z],
      [COIL_LEAD_R, floor + 0.004, COIL_LEAD_Z],
    ];
    const coilBottom = [
      [SOLENOID_RADIUS, yBot + 0.0025, 0],
      [SOLENOID_RADIUS + 0.008, yBot + 0.0025, -0.002],
      [COIL_LEAD_R, yBot + 0.0025, -COIL_LEAD_Z * 0.7],
      [COIL_LEAD_R, floor + 0.004, -COIL_LEAD_Z],
    ];
    const coil = [
      { points: routeUnder(coilTop, INSTR.psu, 1), color: LEAD_COLORS.coilTop, radius: 0.0016 },
      { points: routeUnder(coilBottom, INSTR.psu, -1), color: LEAD_COLORS.coilBottom, radius: 0.0016 },
    ];
    return [...component, ...coil];
  }, []);
}

function CoilBushings() {
  return (
    <>
      {[COIL_LEAD_Z, -COIL_LEAD_Z].map((z) => (
        <mesh key={z} position={[COIL_LEAD_R, DEWAR_BASE_Y - 0.005, z]} castShadow>
          <cylinderGeometry args={[0.0045, 0.0045, 0.014, 16]} />
          <meshStandardMaterial {...MAT_BRASS_FITTING} />
        </mesh>
      ))}
    </>
  );
}

export function CryostatApparatus({ solenoidCurrentA = 0 }) {
  const leads = useLeads();
  return (
    <group>
      <Table />

      <Dewar />
      <Solenoid currentA={solenoidCurrentA} />
      <RodAssembly />
      <CoilBushings />

      {leads.map((l, i) => (
        <RoutedWire key={i} points={l.points} color={l.color} radius={l.radius} />
      ))}

      <Instrument cfg={INSTR.gradient} labelKey="instGradient" color="#f87171" readout={READOUT.gradient} />
      <Instrument cfg={INSTR.breakaway} labelKey="instBreakaway" color="#fb923c" readout={READOUT.breakaway} />
      <Instrument cfg={INSTR.thermo} labelKey="instThermo" color="#48d68a" readout={READOUT.thermo} />
      <Instrument cfg={INSTR.thermometer} labelKey="instThermometer" color="#fbbf24" readout={READOUT.thermometer} />
      <Instrument cfg={INSTR.psu} labelKey="instPsu" color="#38bdf8" readout={READOUT.psu} />

      <Laptop3D />
    </group>
  );
}
