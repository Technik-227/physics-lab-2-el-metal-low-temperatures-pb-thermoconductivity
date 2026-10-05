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
  START_SWEEP: "START_SWEEP",
  STOP: "STOP",
  RESET: "RESET",
  RECORD_POINT: "RECORD_POINT",
  SYNC_STATE: "SYNC_STATE",
};

export const EVT = {
  STATE: "STATE",
  DATA: "DATA",
  POINT_RECORDED: "POINT_RECORDED",
  SWEEP_COMPLETE: "SWEEP_COMPLETE",
  PHASE_CHANGE: "PHASE_CHANGE",
  ERROR: "ERROR",
};

<<<<<<< HEAD
// ── Temperature range ────────────────────────────────────────────────────
// The sample series is a set of HTSC (Pr-doped YBCO-type) samples measured from
// liquid-helium temperatures up to room temperature.
export const T_MIN_K = 5.0;
export const T_MAX_K = 300.0;
// Legacy export (highest zero-resistance Tc of the series). The chart no longer draws a
// static Tc guide - every sample has its own Tc, see SAMPLES below.
export const TC_K = 74;
export const HC0_OE = 306.0;

// Dense enough to resolve the steep superconducting drop, short enough to finish in ~1 min.
export const DEFAULT_SWEEP_STEP_K = 2.5;
export const DEFAULT_SWEEP_DWELL_S = 0.5;

// ── Heaters ──────────────────────────────────────────────────────────────
// Gradient heater is now driven by a target temperature (K), not power (mW).
// Breakaway heater is pinned to a constant 80 K (was 4.2 K) and is not adjustable.
export const BREAKAWAY_HEATER_TEMP_K = 80;

// The gradient heater setpoint starts at the breakaway temperature (zero drive) and can
// be raised up to T_MAX_K.
export const GRADIENT_HEATER_MIN_TEMP_K = BREAKAWAY_HEATER_TEMP_K;
export const GRADIENT_HEATER_MAX_TEMP_K = T_MAX_K;
export const DEFAULT_GRADIENT_HEATER_TEMP_K = GRADIENT_HEATER_MIN_TEMP_K;

// Gradient-heater power supply:  P = U_grad * I_grad, with U = sqrt(P * R_heater).
// The setpoint above the breakaway temperature maps linearly to supply power.
// P depends ONLY on the supply - never on whether the sample is normal or superconducting.
export const HEATER_RESISTANCE_OHM = 120;
export const HEATER_POWER_PER_K_W = 1.5e-5; // W per K of (T_gradient - T_breakaway)

// ── Applied field ────────────────────────────────────────────────────────
// The solenoid's applied field is now a fixed constant of 10 µA rather than
// a 0.00–1.00 A adjustable slider.
export const APPLIED_SOLENOID_CURRENT_UA = 10;
export const APPLIED_SOLENOID_CURRENT_A = APPLIED_SOLENOID_CURRENT_UA * 1e-6;
// H = k_solenoid * I_solenoid. H is an independent variable set by the solenoid supply
// and must NEVER collapse to 0 when the sample turns superconducting.
export const SOLENOID_OE_PER_A = 1.0e4; // calibrated coil constant: 10 uA -> 0.10 Oe
=======
export const T_MIN_K = 2.0;
export const T_MAX_K = 10.0;
export const TC_K = 7.2;
export const HC0_OE = 306.0;

export const DEFAULT_SWEEP_STEP_K = 0.5;
export const DEFAULT_SWEEP_DWELL_S = 2.5;

export const MAX_GRADIENT_POWER_MW = 20;
export const MAX_BREAKAWAY_POWER_MW = 45;
export const MAX_SOLENOID_CURRENT_A = 1.0;
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)

export const ECHO_HOLD_MS = 450;
export const SWEEP_MODE = {
  CONTINUOUS: "CONTINUOUS",
  DISCRETE: "DISCRETE",
};

export const TEMPERATURES_K = [4.2, 2.1];
export const SAFE_RAMP_RATE_A_PER_S = 0.5;
export const MIN_FIELD_STEP_KOE = 0.05;

export const PHYSICS_DT = 1 / 120;
export const MAX_SUBSTEPS_PER_FRAME = 8;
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
<<<<<<< HEAD
export const MAT_GOLD_LEAD = { color: "#f59e0b", metalness: 0.9, roughness: 0.2 };
export const MAT_BASE_WOOD = { color: "#2a1e11", metalness: 0.1, roughness: 0.75 };
export const MAT_SOLENOID_COIL = { color: "#aeb6c2", metalness: 0.55, roughness: 0.5 };
export const MAT_SOLENOID_COIL_ACTIVE = {
  color: "#5ec8ff",
  emissive: "#2f8fff",
  emissiveIntensity: 0.4,
  metalness: 0.4,
  roughness: 0.4,
};
export const MAT_LAPTOP_BODY = { color: "#c7ccd3", metalness: 0.6, roughness: 0.35 };
export const MAT_LAPTOP_KEYBOARD = { color: "#3a3f47", metalness: 0.3, roughness: 0.6 };
export const MAT_LAPTOP_BEZEL = { color: "#15171b", metalness: 0.4, roughness: 0.4 };

export const INSTR_DEPTH = 0.09;

// ── Multi-run recording ─────────────────────────────────────────────────
// Eight measurement sets ("tables") can be stored and overlaid at once. Run i measures
// sample i of the SAMPLES series below (curve "i" of the reference rho(T) figure).
export const RUN_COUNT = 8;

// High-contrast spectral accents for the dark scientific theme:
// electric blue, neon violet, cyan, emerald, coral, amber, pink, lime.
export const RUN_COLORS = ["#38bdf8", "#c084fc", "#22d3ee", "#34d399", "#fb7185", "#fbbf24", "#f472b6", "#a3e635"];

// ── Power display units ─────────────────────────────────────────────────
// Physics stays in SI (watts). These are used only when formatting for the UI.
export const W_TO_MW = 1e3;
export const W_TO_UW = 1e6;
// |P| below this threshold (1 mW) is shown in µW, otherwise in mW.
export const POWER_UW_THRESHOLD_W = 1e-3;
export const POWER_UNIT_MW = "mW";
export const POWER_UNIT_UW = "µW";

// ── HTSC sample series: rho(T) ───────────────────────────────────────────
// Normal-state (above the transition) resistivity of sample i, in mOhm*cm:
//     rho_n(T) = rho0 + a*T + b/T
// a*T is the high-temperature linear (pseudogap-like) branch, b/T the semiconducting
// upturn that grows with Pr doping. Between tc0 and tp the resistivity is rho_n(T) times a
// smooth step rising from 0 (at tc0, zero resistance) to 1 (at tp, onset of the drop).
// Sample 8 stays insulating down to the instrument limit (no transition: tc0 = tp = 0).
// Parameters are fitted to the eight reference curves (rho at 290 K and the low-T peak).
export const SAMPLES = [
  { id: 1, rho0: 0, a: 0.0677, b: 2427,  tc0: 74, tp: 95 },
  { id: 2, rho0: 0, a: 0.0937, b: 2269,  tc0: 71, tp: 88 },
  { id: 3, rho0: 0, a: 0.1171, b: 2331,  tc0: 68, tp: 82 },
  { id: 4, rho0: 0, a: 0.1409, b: 2651,  tc0: 64, tp: 78 },
  { id: 5, rho0: 0, a: 0.1591, b: 4600,  tc0: 45, tp: 50 },
  { id: 6, rho0: 0, a: 0.1673, b: 7682,  tc0: 36, tp: 42 },
  { id: 7, rho0: 0, a: 0.0825, b: 17712, tc0: 17, tp: 28 },
  { id: 8, rho0: 0, a: 0.02,   b: 30000, tc0: 0,  tp: 0 },
];

// Readout compliance: above this the resistance meter overloads ("OL") and the point
// cannot be plotted - this is why curve 8 of the reference figure starts at ~30 K.
export const RHO_COMPLIANCE_OHM_CM = 1.0; // = 1000 mOhm*cm

// ── Thermal model (lambda_s, Geilikman-Kresin) ──────────────────────────
export const LORENZ_NUMBER_W_OHM_K2 = 2.44e-8; // Wiedemann-Franz: lambda_e = L0 * T / rho
export const LAMBDA_PH_MAX_WMK = 8;            // lattice term: MAX * T / (T + T_HALF)
export const LAMBDA_PH_T_HALF_K = 50;
export const SC_GAP_RATIO = 1.764;             // Delta(0) / (kB * Tc), BCS
export const THERMOCOUPLE_UV_PER_K = 16;       // V2-38 sensitivity (uV per K of Delta T)

// true  -> resistance / state / P / Delta T streamed by the backend are trusted as-is
//          (a streamed zero never overrides a physically non-zero value).
// false -> the frontend sample model above is authoritative. Use this until the backend
//          streams the HTSC series (an explicit `rho` value is always trusted).
export const BACKEND_SAMPLE_MODEL = false;

// Physics stays in ohms; these are display-only helpers.
export const OHM_TO_MOHM = 1e3;
export const OHM_TO_UOHM = 1e6;
export const OHM_TO_NOHM = 1e9;
export const RESISTANCE_MOHM_THRESHOLD_OHM = 1e-3; // |R| >= 1 mOhm  -> mOhm
export const RESISTANCE_UOHM_THRESHOLD_OHM = 1e-6; // |R| >= 1 uOhm  -> uOhm, else nOhm
export const RESISTANCE_UNIT_OHM = "Ω";
export const RESISTANCE_UNIT_MOHM = "mΩ";
export const RESISTANCE_UNIT_UOHM = "µΩ";
export const RESISTANCE_UNIT_NOHM = "nΩ";
=======
export const MAT_GOLD_LEAD = { color: "#f59e0b" };
export const MAT_BASE_WOOD = { color: "#2a1e11", metalness: 0.1, roughness: 0.75 };


export const INSTR_DEPTH = 0.09;
>>>>>>> fed6e26 (fixed mismatch in front and back end communication)
