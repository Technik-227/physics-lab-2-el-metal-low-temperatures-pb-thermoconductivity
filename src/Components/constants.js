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

export const T_MIN_K = 2.0;
export const T_MAX_K = 10.0;
export const TC_K = 7.2;
export const HC0_OE = 306.0;

export const DEFAULT_SWEEP_STEP_K = 0.5;
export const DEFAULT_SWEEP_DWELL_S = 2.5;

export const MAX_GRADIENT_POWER_MW = 20;
export const MAX_BREAKAWAY_POWER_MW = 45;
export const MAX_SOLENOID_CURRENT_A = 1.0;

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

export const HEATER_RADIUS = SAMPLE_RADIUS * 2.4;
export const GRADIENT_HEATER_Y = SAMPLE_CENTER_Y + SAMPLE_LENGTH / 2 + 0.006;
export const BREAKAWAY_HEATER_Y = SAMPLE_CENTER_Y - SAMPLE_LENGTH / 2 - 0.006;

export const BENCH_TOP_Y = TABLE_TOP_Y;
export const BENCH_WIDTH = 1.3;
export const BENCH_DEPTH = 0.8;
export const BENCH_TOP_THICKNESS = 0.03;

export const RENDER_ORDER = {
  N2_SCREEN: 1,
  VACUUM_JACKET: 2,
  NECK_SOLENOID: 0,
  NECK_WIRES: 0,
  NECK_JACKET: 1,
};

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

export const INSTR_DEPTH = 0.09;