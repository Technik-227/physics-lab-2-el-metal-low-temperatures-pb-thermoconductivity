export const KB = 1.380649e-23;     
export const E_CHARGE = 1.602176634e-19;
export const HBAR = 1.054571817e-34;
export const ME = 9.1093837015e-31;

export const TABLE_TOP_Y = 0.72;
export const BENCH_TOP_Y = TABLE_TOP_Y;

export const DEWAR_OUTER_RADIUS = 0.16;
export const DEWAR_WALL = 0.012;
export const DEWAR_HEIGHT = 0.42;
export const DEWAR_BASE_Y = TABLE_TOP_Y;
export const DEWAR_TOP_Y = DEWAR_BASE_Y + DEWAR_HEIGHT;

export const VACUUM_GAP = 0.018;
export const HE_CHAMBER_RADIUS = DEWAR_OUTER_RADIUS - DEWAR_WALL - VACUUM_GAP;
export const HE_FILL_LEVEL = 0.34;

export const NECK_RADIUS = 0.028;
export const NECK_HEIGHT = 0.2;
export const NECK_TOP_Y = DEWAR_TOP_Y + NECK_HEIGHT;

export const SOLENOID_RADIUS = HE_CHAMBER_RADIUS * 0.55;
export const SOLENOID_HEIGHT = 0.16;
export const SOLENOID_CENTER_Y = DEWAR_BASE_Y + HE_FILL_LEVEL * 0.55;
export const SOLENOID_TURN_COUNT = 26;
export const SOLENOID_WIRE_RADIUS = 0.0022;

export const SAMPLE_LENGTH = 0.05;
export const SAMPLE_D1 = 0.008;
export const SAMPLE_D2 = 0.008;
export const SAMPLE_CENTER_Y = SOLENOID_CENTER_Y;

export const INSTR_DEPTH = 0.09;

export const RENDER_ORDER = {
  LIQUID_HELIUM: 1,
  VACUUM_GLASS: 2,
};

export const SOLENOID_OE_PER_AMP = 1330;  
export const MAX_FIELD_KOE = 15;
export const MAX_SOLENOID_CURRENT_A = (MAX_FIELD_KOE * 1000) / SOLENOID_OE_PER_AMP;

export const SAFE_RAMP_RATE_A_PER_S = 0.1; 
export const DEFAULT_RAMP_RATE_A_PER_S = 0.06;
export const DEFAULT_FIELD_STEP_KOE = 0.5;   
export const MIN_FIELD_STEP_KOE = 0.05;

export const SAMPLE_CURRENT_MA = 100;       
export const QUENCH_LOCKOUT_S = 5 * 60;

export const TEMPERATURES_K = [4.2, 2.1];
export const DEFAULT_TEMPERATURE_K = 4.2;

export const RHO0_OHM_CM = 1.0e-3;
export const ALPHA_BG = 3.2e-6;


export const FERMI_POCKETS = [
  { name: "L1", type: "electron", F_kOe: 46, mC_me: 0.021, C: 1.0, phase: 0 },
  { name: "L2", type: "electron", F_kOe: 39, mC_me: 0.021, C: 1.0, phase: (2 * Math.PI) / 3 },
  { name: "L3", type: "electron", F_kOe: 33, mC_me: 0.026, C: 1.0, phase: (4 * Math.PI) / 3 },
  { name: "T", type: "hole", F_kOe: 12, mC_me: 0.21, C: 1.6, phase: Math.PI / 6 },
];

export const DINGLE_TEMPERATURE_K = 1.2;

export const PHYSICS_DT = 1 / 60;
export const MAX_SUBSTEPS_PER_FRAME = 8;

export const PHASE = {
  IDLE: "IDLE",
  RAMPING: "RAMPING",
  MEASURING: "MEASURING",
  QUENCH_WARNING: "QUENCH_WARNING",
};

export const SWEEP_MODE = {
  CONTINUOUS: "continuous",
  DISCRETE: "discrete",
};

export const CMD = {
  SET_TEMP: "CMD_SET_TEMP",
  SET_CURRENT: "CMD_SET_CURRENT",
  START_SWEEP: "CMD_START_SWEEP",
  STOP: "CMD_STOP",
  RESET: "CMD_RESET",
};

export const EVT = {
  EMIT_DATA: "EMIT_DATA",
  QUENCH_WARNING: "QUENCH_WARNING",
  STATE: "STATE",
};

export const MAT_FROSTED_STEEL = { color: "#c7ced6", metalness: 0.85, roughness: 0.22 };
export const MAT_BRASS_FITTING = { color: "#b8944a", metalness: 0.8, roughness: 0.32 };
export const MAT_VACUUM_GLASS = {
  color: "#8fa3ad",
  transparent: true,
  opacity: 0.1,
  roughness: 0.05,
  metalness: 0,
  transmission: 0.9,
  ior: 1.05,
  depthWrite: false,
};
export const MAT_LIQUID_HELIUM = {
  color: "#d0f0ff",
  transparent: true,
  roughness: 0.05,
  metalness: 0,
  ior: 1.02,
  transmission: 0.9,
  thickness: HE_CHAMBER_RADIUS * 2,
  depthWrite: false,
};
export const MAT_SOLENOID_WIRE = { color: "#c98a2f", metalness: 0.75, roughness: 0.35 };
export const MAT_GOLD_LEAD = { color: "#e8c25a", metalness: 0.9, roughness: 0.25 };
export const MAT_BI_CRYSTAL = {
  color: "#5b6572",
  metalness: 0.55,
  roughness: 0.4,
  emissive: "#1a1e24",
  emissiveIntensity: 0.15,
};
export const MAT_INSTRUMENT_CASE = { color: "#1c2128", metalness: 0.55, roughness: 0.45 };
export const MAT_INSTRUMENT_FACE = { color: "#dbe1e8", roughness: 0.35 };
export const MAT_TERMINAL = { color: "#8a8f99", metalness: 0.85, roughness: 0.3 };
export const MAT_BASE_WOOD = { color: "#2a1e11", metalness: 0.1, roughness: 0.75 };
export const MAT_FRAME_METAL = { color: "#3a3f47", metalness: 0.6, roughness: 0.4 };