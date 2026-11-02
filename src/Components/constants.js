export const TABLE_TOP_Y = 0.72;
export const BENCH_TOP_Y = TABLE_TOP_Y;
export const TABLE_WIDTH = 1.8;
export const TABLE_DEPTH = 1.2;
export const TABLE_THICKNESS = 0.04;

export const DEWAR_OUTER_RADIUS = 0.16;
export const DEWAR_WALL = 0.012;
export const DEWAR_HEIGHT = 0.42;
export const DEWAR_STANDOFF = 0.03;
export const DEWAR_BASE_Y = TABLE_TOP_Y + DEWAR_STANDOFF;
export const DEWAR_TOP_Y = DEWAR_BASE_Y + DEWAR_HEIGHT;

export const VACUUM_GAP = 0.018;
export const HE_CHAMBER_RADIUS = DEWAR_OUTER_RADIUS - DEWAR_WALL - VACUUM_GAP;
export const DEWAR_FLOOR_Y = DEWAR_BASE_Y;

export const NECK_RADIUS = 0.032;
export const SHOULDER_HEIGHT = 0.09;
export const NECK_STRAIGHT_HEIGHT = 0.12;
export const NECK_HEIGHT = SHOULDER_HEIGHT + NECK_STRAIGHT_HEIGHT;
export const NECK_BASE_Y = DEWAR_TOP_Y + SHOULDER_HEIGHT;
export const NECK_TOP_Y = NECK_BASE_Y + NECK_STRAIGHT_HEIGHT;

export const SOLENOID_RADIUS = 0.04;
export const SOLENOID_HEIGHT = 0.06;
export const SOLENOID_WIRE_RADIUS = 0.001;
export const SOLENOID_TURN_COUNT = 24;
export const SOLENOID_FLANGE_THICKNESS = 0.003;
export const SOLENOID_CENTER_Y = DEWAR_FLOOR_Y + SOLENOID_FLANGE_THICKNESS + SOLENOID_HEIGHT / 2;

export const SOLENOID_OE_PER_AMP = 1330;
export const SHUNT_RESISTANCE_OHM = 0.5;
export const HELIUM_TEMPERATURE_K = 4.2;

export const FIELD_H_MIN_OE = 7;
export const FIELD_H_MAX_OE = 14;
export const FIELD_H_STEP_OE = 1;
export const FIELD_H_OPTIONS = Array.from(
  { length: Math.round((FIELD_H_MAX_OE - FIELD_H_MIN_OE) / FIELD_H_STEP_OE) + 1 },
  (_, i) => FIELD_H_MIN_OE + i * FIELD_H_STEP_OE,
);
export const DEFAULT_FIELD_H = FIELD_H_MIN_OE;
export const MAX_SOLENOID_CURRENT_A = FIELD_H_MAX_OE / SOLENOID_OE_PER_AMP;

export const CRYSTAL_L = 0.014;
export const CRYSTAL_W = 0.006;
export const CRYSTAL_T = 0.004;
export const PIN_X = [-0.005, -0.0017, 0.0017, 0.005];
export const STAGE_POST_RADIUS = 0.005;
export const SAMPLE_REST_Y = SOLENOID_CENTER_Y;
export const PAD_TOP_Y = SAMPLE_REST_Y - CRYSTAL_T / 2;

export const NAPKIN_X = 0.26;
export const NAPKIN_Z = 0.3;
export const NAPKIN_SIZE = 0.1;
export const NAPKIN_TOP_Y = TABLE_TOP_Y + 0.003;
export const SAMPLE_START = [NAPKIN_X, NAPKIN_TOP_Y + CRYSTAL_T / 2, NAPKIN_Z];
export const HOVER_Y = NECK_TOP_Y + 0.08;
export const HOIST_Y = NECK_TOP_Y + 0.25;
export const HOIST_POST_Z = -0.24;
export const LOWER_SEGMENT_WEIGHTS = [0.22, 0.28];

export const T_MIN_K = 0;
export const T_MAX_K = 300;
export const SWEEP_POINTS = 100;
export const GRID_STEP_K = (T_MAX_K - T_MIN_K) / (SWEEP_POINTS - 1);
export const SWEEP_START_K = 0;

export const CURVE_IDS = [1, 2, 3, 4, 5, 6, 7, 8];
export const DEFAULT_CURVE = 1;

export const FIELD_TO_CURVE = Object.freeze({ 7: 1, 8: 2, 9: 3, 10: 4, 11: 5, 12: 6, 13: 7, 14: 8 });
export const CURVE_TO_FIELD = Object.freeze(Object.fromEntries(Object.entries(FIELD_TO_CURVE).map(([h, c]) => [c, Number(h)])));
export const curveForField = (fieldH) => FIELD_TO_CURVE[fieldH] ?? DEFAULT_CURVE;
export const fieldForCurve = (curve) => CURVE_TO_FIELD[curve] ?? DEFAULT_FIELD_H;

export const CURVE_META = {
  1: { titleKey: "curveTitleTwoRegime", tp: 92 },
  2: { titleKey: "curveTitleTwoRegime", tp: 82 },
  3: { titleKey: "curveTitleTwoRegime", tp: 72 },
  4: { titleKey: "curveTitleTwoRegime", tp: 65 },
  5: { titleKey: "curveTitleTwoRegime", tp: 48 },
  6: { titleKey: "curveTitleTwoRegime", tp: 38 },
  7: { titleKey: "curveTitleColossal", tp: 28 },
  8: { titleKey: "curveTitleNoPeak", tp: 0 },
};
export const CURVE_COLORS = {
  1: "#22d3ee",
  2: "#ec4899",
  3: "#22c55e",
  4: "#f59e0b",
  5: "#f97316",
  6: "#a855f7",
  7: "#3b82f6",
  8: "#f1f5f9",
};

export const PHASE = {
  IDLE: "IDLE",
  LOWERING_SAMPLE: "LOWERING_SAMPLE",
  MEASURING: "MEASURING",
  COMPLETED: "COMPLETED",
};

export const SWEEP_MODE = {
  CONTINUOUS: "continuous",
  DISCRETE: "discrete",
};

export const CMD = {
  SET_CURVE: "CMD_SET_CURVE",
  SET_FIELD: "CMD_SET_FIELD",
  START_SWEEP: "CMD_START_SWEEP",
  STEP: "CMD_STEP",
  STOP: "CMD_STOP",
  RESET: "CMD_RESET",
};
export const EVT = { STATE: "STATE" };

export const RENDER_ORDER = { SOLENOID_OVERLAY: 1 };

export const MAT_FROSTED_STEEL = { color: "#c7ced6", metalness: 0.85, roughness: 0.22 };
export const MAT_BRASS_FITTING = { color: "#b8944a", metalness: 0.8, roughness: 0.32 };
export const MAT_SOLENOID_WIRE = { color: "#c98a2f", metalness: 0.75, roughness: 0.35 };
export const MAT_GOLD_LEAD = { color: "#e8c25a", metalness: 0.9, roughness: 0.25 };
export const MAT_BI_CRYSTAL = { color: "#b9a8c4", metalness: 0.92, roughness: 0.2 };
export const MAT_BI_STEP = { color: "#d8a9a0", metalness: 0.92, roughness: 0.25 };
export const MAT_NAPKIN = { color: "#f2efe8", roughness: 0.95, metalness: 0 };
export const MAT_INSTRUMENT_CASE = { color: "#1c2128", metalness: 0.55, roughness: 0.45 };
export const MAT_INSTRUMENT_FACE = { color: "#dbe1e8", roughness: 0.35 };
export const MAT_TERMINAL = { color: "#8a8f99", metalness: 0.85, roughness: 0.3 };
export const MAT_BASE_WOOD = { color: "#2a1e11", metalness: 0.1, roughness: 0.75 };
export const MAT_FRAME_METAL = { color: "#3a3f47", metalness: 0.6, roughness: 0.4 };
export const MAT_CRYOSTAT_SHELL_SOLID = { color: "#cfd5dc", metalness: 1.0, roughness: 0.5, envMapIntensity: 1.1 };
export const MAT_CRYOSTAT_BASE_PLATE = { color: "#2c2f36", metalness: 0.6, roughness: 0.4 };
export const MAT_SOLENOID_FORMER = { color: "#3b4a52", metalness: 0.3, roughness: 0.6, transparent: true, opacity: 0.5, depthWrite: false };
export const MAT_KEYCAP = { color: "#ffffff", metalness: 0.15, roughness: 0.55 };
export const LAPTOP_TILT_DEG = 30;
export const VIEW_CAMERA_XZ = [1.3, 1.3];
export const MAT_LAPTOP_BODY = { color: "#9aa3ad", metalness: 0.8, roughness: 0.35 };
export const MAT_LAPTOP_BEZEL = { color: "#0b0e12", metalness: 0.2, roughness: 0.6 };

export const LEAD_COLORS = {
  iPlus: "#ef4444",
  iMinus: "#3b82f6",
  vPlus: "#facc15",
  vMinus: "#22c55e",
  coilTop: "#f59e0b",
  coilBottom: "#fb7185",
};
