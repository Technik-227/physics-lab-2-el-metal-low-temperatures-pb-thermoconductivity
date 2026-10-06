export const PHASE = {
  IDLE: "IDLE",
  MANUAL: "MANUAL",
  SWEEPING: "SWEEPING",
  MEASURING: "MEASURING",
  QUENCH_WARNING: "QUENCH_WARNING",
};

export const CMD = {
  SET_BASE_TEMP: "SET_BASE_TEMP",
  SET_GRADIENT_HEATER: "SET_GRADIENT_HEATER",
  SET_BREAKAWAY_HEATER: "SET_BREAKAWAY_HEATER",
  SET_SOLENOID_CURRENT: "SET_SOLENOID_CURRENT",
  SET_SAMPLE: "SET_SAMPLE",
  START_SWEEP: "START_SWEEP",
  STOP: "STOP",
  RESET: "RESET",
  RECORD_POINT: "RECORD_POINT",
  GET_CURVE: "GET_CURVE",
  SYNC_STATE: "SYNC_STATE",
};

export const EVT = {
  STATE: "STATE",
  DATA: "DATA",
  POINT_RECORDED: "POINT_RECORDED",
  ARRAY_BUFFER: "ARRAY_BUFFER",
  SWEEP_COMPLETE: "SWEEP_COMPLETE",
  PHASE_CHANGE: "PHASE_CHANGE",
  ERROR: "ERROR",
};

// ── Measurement domain: 0 K … 300 K, ΔT = 3 K, N = 100 recorded values per curve ──────────
// The sampled temperatures are T_i = T_MIN_K + i * T_STEP_K, i = 0 … 99  (0, 3, 6, …, 297 K);
// T_MAX_K is the axis limit. Keep these in sync with curvePointCount / curveStepK in thermal.go.
export const T_MIN_K = 0.0;
export const T_MAX_K = 300.0;
export const T_STEP_K = 3.0;
export const TOTAL_POINTS = 100; // (300 - 0) / 3
export const SWEEP_LAST_K = T_MIN_K + (TOTAL_POINTS - 1) * T_STEP_K; // 297 K

export const HC0_OE = 306.0;

// ── Resistivity curve series: 8 curves, one sample per run ───────────────────────────────
// rho(T) = S(T; Tc, dT) * rho_normal(T)
//   rho_normal(T) = rho0 + a*T + b*exp(-T/t0)         (mOhm*cm)
//   S(T; Tc, dT)  = 1 / (1 + exp(-(T - Tc)/dT))       (S = 1 for Tc = 0 K, i.e. non-superconducting)
// MUST match sampleConfigs in thermal.go. Units: mOhm*cm here; the back end streams Ohm*cm.
// Curve 6: rho0 = 30 reproduces the CSV dataset (the original table listed 20).
export const SAMPLES = [
  { id: 1, name: "Curve 1 (Metallic, Tc=90K)",      tc0: 90.0, rho0: 5.0,  a: 0.10, b: 0.0,    t0: 1.0,  width: 2.0 },
  { id: 2, name: "Curve 2 (Mild upturn, Tc=72K)",   tc0: 72.0, rho0: 10.0, a: 0.12, b: 15.0,   t0: 45.0, width: 2.0 },
  { id: 3, name: "Curve 3 (Small peak, Tc=58K)",    tc0: 58.0, rho0: 15.0, a: 0.14, b: 45.0,   t0: 35.0, width: 2.0 },
  { id: 4, name: "Curve 4 (Peak ≈50 mΩ·cm)",        tc0: 46.0, rho0: 20.0, a: 0.16, b: 120.0,  t0: 28.0, width: 2.0 },
  { id: 5, name: "Curve 5 (Peak ≈100 mΩ·cm)",       tc0: 35.0, rho0: 25.0, a: 0.18, b: 320.0,  t0: 22.0, width: 2.0 },
  { id: 6, name: "Curve 6 (Peak ≈200 mΩ·cm)",       tc0: 26.0, rho0: 30.0, a: 0.20, b: 950.0,  t0: 17.5, width: 2.0 },
  { id: 7, name: "Curve 7 (Peak ≈600 mΩ·cm)",       tc0: 17.0, rho0: 35.0, a: 0.22, b: 2800.0, t0: 14.5, width: 1.8 },
  { id: 8, name: "Curve 8 (Strongly Insulating)",   tc0: 0.0,  rho0: 40.0, a: 0.24, b: 6500.0, t0: 12.0, width: 2.0 },
];
export const TRANSITION_WIDTH_K = 2.0; // default dT (K); every curve carries its own width in SAMPLES
// Meter range. The series peaks at 6.54 Ohm*cm (Curve 8, T -> 0); MUST match rhoComplianceOhm in thermal.go.
export const RHO_COMPLIANCE_OHM_CM = 100.0;

// ── 8 simultaneous curves (one run per sample) ────────────────────────────────────────────
export const RUN_COUNT = SAMPLES.length;
export const RUN_COLORS = [
  "#00f0ff", // 1: Electric Cyan
  "#ff2a85", // 2: Neon Magenta
  "#00ff66", // 3: Bright Lime
  "#ffb700", // 4: Amber Gold
  "#ff5533", // 5: Coral Red
  "#a855f7", // 6: Deep Violet
  "#3b82f6", // 7: Royal Blue
  "#e2e8f0", // 8: Pale Slate
];

// ── Sweep defaults ───────────────────────────────────────────────────────────────────────
export const DEFAULT_SWEEP_STEP_K = T_STEP_K;
export const DEFAULT_SWEEP_DWELL_S = 0.15;
export const ECHO_HOLD_MS = 450;

// ── Actuators / thermal model (identical to thermal.go) ──────────────────────────────────
export const MAX_SOLENOID_CURRENT_A = 1.0;
export const SOLENOID_OE_PER_A = 650.0;
export const APPLIED_SOLENOID_CURRENT_A = 0.0;

export const HEATER_RESISTANCE_OHM = 120.0;
export const HEATER_POWER_PER_K_W = 1.5e-5; // W per K of (T_gradient - T_breakaway)
export const BREAKAWAY_HEATER_TEMP_K = 80.0; // constant breakaway-heater temperature
export const GRADIENT_TEMP_MIN_K = BREAKAWAY_HEATER_TEMP_K;
export const GRADIENT_TEMP_MAX_K = 300.0;
export const DEFAULT_GRADIENT_HEATER_TEMP_K = GRADIENT_TEMP_MIN_K;

export const LORENZ_NUMBER_W_OHM_K2 = 2.44e-8;
export const LAMBDA_PH_MAX_WMK = 8.0;
export const LAMBDA_PH_T_HALF_K = 50.0;
export const SC_GAP_RATIO = 1.764;
export const THERMOCOUPLE_UV_PER_K = 16.0;

// Back end streams rho / R / P / dT itself (thermal.go). Local model is only the fallback.
export const BACKEND_SAMPLE_MODEL = true;

// ── Display units (see units.js) ─────────────────────────────────────────────────────────
export const W_TO_MW = 1e3;
export const W_TO_UW = 1e6;
export const POWER_UW_THRESHOLD_W = 1e-3;
export const POWER_UNIT_MW = "mW";
export const POWER_UNIT_UW = "µW";

export const OHM_TO_MOHM = 1e3;
export const OHM_TO_UOHM = 1e6;
export const OHM_TO_NOHM = 1e9;
export const RESISTANCE_MOHM_THRESHOLD_OHM = 1e-3;
export const RESISTANCE_UOHM_THRESHOLD_OHM = 1e-6;
export const RESISTANCE_UNIT_OHM = "Ω";
export const RESISTANCE_UNIT_MOHM = "mΩ";
export const RESISTANCE_UNIT_UOHM = "µΩ";
export const RESISTANCE_UNIT_NOHM = "nΩ";

export const TABLE_TOP_Y = 0.65;

export const OUTER_JACKET_RADIUS = 0.15;
export const OUTER_JACKET_WALL = 0.01;
export const CRYOSTAT_HEIGHT = 0.46;
export const CRYOSTAT_BASE_Y = TABLE_TOP_Y;
export const CRYOSTAT_TOP_Y = CRYOSTAT_BASE_Y + CRYOSTAT_HEIGHT;

export const N2_SCREEN_GAP = 0.014;
export const N2_SCREEN_RADIUS = OUTER_JACKET_RADIUS - OUTER_JACKET_WALL - N2_SCREEN_GAP;
export const N2_SCREEN_WALL = 0.006;

export const HE_CHAMBER_GAP = 0.012;
export const HE_CHAMBER_RADIUS = N2_SCREEN_RADIUS - N2_SCREEN_WALL - HE_CHAMBER_GAP;

export const NECK_RADIUS = 0.026;
export const NECK_HEIGHT = 0.18;
export const NECK_TOP_Y = CRYOSTAT_TOP_Y + NECK_HEIGHT;

export const FEEDTHROUGH_TUBE_RADIUS = 0.006;
export const FEEDTHROUGH_TUBE_HEIGHT = 0.22;
export const FEEDTHROUGH_TUBE_TOP_Y = NECK_TOP_Y + 0.06;

export const SOLENOID_RADIUS = NECK_RADIUS - 0.006;
export const SOLENOID_WIRE_RADIUS = 0.0014;
export const SOLENOID_TURNS = 26;
export const SOLENOID_HEIGHT = NECK_HEIGHT * 0.5;
export const SOLENOID_CENTER_Y = CRYOSTAT_TOP_Y + NECK_HEIGHT * 0.42;

export const BLOCK_WIDTH = 0.05;
export const BLOCK_HEIGHT = 0.09;
export const BLOCK_DEPTH = 0.05;
export const BLOCK_CENTER_Y = CRYOSTAT_BASE_Y + CRYOSTAT_HEIGHT * 0.42;

export const ROD_DIAMETER_MM = 4.35;
export const THERMOCOUPLE_GAP_MM = 50;

export const SAMPLE_RADIUS = (ROD_DIAMETER_MM / 1000) / 2;
export const SAMPLE_LENGTH = (THERMOCOUPLE_GAP_MM / 1000) * 1.6;
export const SAMPLE_CENTER_Y = BLOCK_CENTER_Y;
export const TAP_GAP_M = THERMOCOUPLE_GAP_MM / 1000;
export const SAMPLE_CROSS_SECTION_M2 = Math.PI * SAMPLE_RADIUS * SAMPLE_RADIUS;

// rho = R * A / l   (R in Ohm, A in cm^2, l in cm -> rho in Ohm*cm)
export const TAP_GAP_CM = THERMOCOUPLE_GAP_MM / 10; // l = 5.0 cm
export const SAMPLE_RADIUS_CM = ROD_DIAMETER_MM / 20; // r = 0.2175 cm

export const HEATER_RADIUS = SAMPLE_RADIUS * 2.4;
export const GRADIENT_HEATER_Y = SAMPLE_CENTER_Y + SAMPLE_LENGTH / 2 + 0.006;
export const BREAKAWAY_HEATER_Y = SAMPLE_CENTER_Y - SAMPLE_LENGTH / 2 - 0.006;

export const BENCH_TOP_Y = TABLE_TOP_Y;
export const BENCH_WIDTH = 1.3;
export const BENCH_DEPTH = 0.8;
export const BENCH_TOP_THICKNESS = 0.03;

export const LAPTOP_POSITION = [BENCH_WIDTH * 0.28-0.8, BENCH_TOP_Y, BENCH_DEPTH * 0.3];
export const LAPTOP_ROTATION_Y = -Math.PI * 2;
export const LAPTOP_BASE_WIDTH = 0.22;
export const LAPTOP_BASE_DEPTH = 0.15;
export const LAPTOP_BASE_THICKNESS = 0.008;
export const LAPTOP_SCREEN_HEIGHT = 0.14;
export const LAPTOP_SCREEN_OPEN_ANGLE = Math.PI * 0.42;

export const RENDER_ORDER = {
  N2_SCREEN: 1,
  VACUUM_JACKET: 2,
  NECK_SOLENOID: 0,
  NECK_WIRES: 0,
  NECK_JACKET: 1,
};

// ── 3D Materials ──
export const MAT_N2_SHIELD = { color: "#d7dee6", metalness: 0.88, roughness: 0.18 };
export const MAT_VACUUM_JACKET = {
  color: "#8fa3ad",
  transparent: true,
  opacity: 0.08,
  roughness: 0.05,
  metalness: 0,
  transmission: 0.92,
  ior: 1.05,
  depthWrite: false,
};

export const MAT_COPPER_BLOCK = { color: "#b5651d", metalness: 0.85, roughness: 0.3 };
export const MAT_LEAD_SAMPLE = { color: "#6b7280", metalness: 0.7, roughness: 0.45 };
export const MAT_HEATER_COIL = { color: "#c98a2f", metalness: 0.7, roughness: 0.4 };
export const MAT_HEATER_COIL_ACTIVE = { color: "#ff6a3d", emissive: "#ff6a3d", emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.35 };
export const MAT_THERMOCOUPLE_WIRE = { color: "#e8c25a", metalness: 0.85, roughness: 0.3 };
export const MAT_THERMOMETER_BODY = { color: "#252930", metalness: 0.7, roughness: 0.3 };
export const MAT_FRAME_METAL = { color: "#606870", metalness: 0.8, roughness: 0.3 };
export const MAT_BRASS_FITTING = { color: "#d4af37", metalness: 0.85, roughness: 0.35 };
export const MAT_FROSTED_STEEL = { color: "#8a95a5", metalness: 0.7, roughness: 0.4 };
export const MAT_TERMINAL = { color: "#1e293b", metalness: 0.5, roughness: 0.3 };
export const MAT_INSTRUMENT_CASE = { color: "#1f2937", metalness: 0.4, roughness: 0.5 };
export const MAT_INSTRUMENT_FACE = { color: "#111827", metalness: 0.2, roughness: 0.8 };
export const MAT_GOLD_LEAD = { color: "#f59e0b" };
export const MAT_BASE_WOOD = { color: "#2a1e11", metalness: 0.1, roughness: 0.75 };
export const MAT_SOLENOID_COIL = { color: "#b87333", metalness: 0.8, roughness: 0.35 };
export const MAT_SOLENOID_COIL_ACTIVE = { color: "#ffb36b", emissive: "#ff8a3d", emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.35 };
export const MAT_LAPTOP_BODY = { color: "#aeb4bc", metalness: 0.85, roughness: 0.35 };
export const MAT_LAPTOP_KEYBOARD = { color: "#1b1e23", metalness: 0.3, roughness: 0.6 };
export const MAT_LAPTOP_BEZEL = { color: "#0b0d10", metalness: 0.2, roughness: 0.7 };


export const INSTR_DEPTH = 0.09;
