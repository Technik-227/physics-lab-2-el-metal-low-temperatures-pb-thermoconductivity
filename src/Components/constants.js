// ---------------------------------------------------------------------------
//  Lab 2 — Thermal conductivity of lead (Pb) in the normal and superconducting
//  states.  Geometry (metres, scene units) + experiment constants + protocol.
// ---------------------------------------------------------------------------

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

// --- Sample: Pb rod on a copper block --------------------------------------
export const ROD_DIAMETER_MM = 4.35;
export const TAP_GAP_MM = 50;
export const ROD_AREA_MM2 = (Math.PI * ROD_DIAMETER_MM ** 2) / 4;

export const BLOCK_RADIUS = 0.024;
export const BLOCK_HEIGHT = 0.04;
export const BLOCK_BASE_Y = DEWAR_FLOOR_Y + 0.006;
export const BLOCK_TOP_Y = BLOCK_BASE_Y + BLOCK_HEIGHT;

export const ROD_RADIUS = 0.0035;
export const ROD_BASE_Y = BLOCK_TOP_Y;
export const TAP_LOWER_Y = ROD_BASE_Y + 0.045;
export const TAP_UPPER_Y = TAP_LOWER_Y + TAP_GAP_MM / 1000;
export const ROD_TOP_Y = TAP_UPPER_Y + 0.045;
export const ROD_LENGTH = ROD_TOP_Y - ROD_BASE_Y;

export const GRADIENT_HEATER_Y = ROD_TOP_Y - 0.014;
export const GRADIENT_HEATER_HEIGHT = 0.016;
export const BREAKAWAY_HEATER_Y = BLOCK_BASE_Y + BLOCK_HEIGHT / 2;
export const BREAKAWAY_HEATER_HEIGHT = 0.026;
export const SUPPORT_TUBE_RADIUS = 0.006;

// --- Solenoid (coaxial with the rod, centred between the thermocouple taps) --
export const SOLENOID_RADIUS = 0.04;
export const SOLENOID_HEIGHT = 0.085;
export const SOLENOID_WIRE_RADIUS = 0.001;
export const SOLENOID_TURN_COUNT = 30;
export const SOLENOID_FLANGE_THICKNESS = 0.003;
export const SOLENOID_CENTER_Y = (TAP_LOWER_Y + TAP_UPPER_Y) / 2;

export const SOLENOID_OE_PER_AMP = 650;
export const HELIUM_TEMPERATURE_K = 4.2;
export const BATH_TEMPERATURE_K = HELIUM_TEMPERATURE_K;

// --- Measurement conditions ----------------------------------------------------
// The user-facing choice is a *condition*, not a raw field strength. Each condition
// is bound to one solenoid field (the value still sent to the server) and therefore
// to one curve. The order of CONDITION_ORDER defines the curve numbers:
//   Curve 1 = Normal (blue), Curve 2 = Superconducting (pink).
// Physics: with the solenoid off (H = 0) the lead rod is superconducting below the
// transition (Ks column of the dataset); the 300 Oe field suppresses
// superconductivity over the whole 0 ... 10 K range (Kn column).
// MUST match pbFieldOptions in thermal.go (index + 1 = curve id).
export const CONDITION = Object.freeze({ NORMAL: "normal", SUPERCONDUCTING: "superconducting" });
export const CONDITION_ORDER = Object.freeze([CONDITION.NORMAL, CONDITION.SUPERCONDUCTING]);
export const CONDITION_FIELD_H = Object.freeze({
  [CONDITION.NORMAL]: 300,
  [CONDITION.SUPERCONDUCTING]: 0,
});

// --- Field settings: each field value is one measurement curve ---------------
export const FIELD_H_OPTIONS = Object.freeze(CONDITION_ORDER.map((c) => CONDITION_FIELD_H[c]));
export const FIELD_H_MIN_OE = Math.min(...FIELD_H_OPTIONS);
export const FIELD_H_MAX_OE = Math.max(...FIELD_H_OPTIONS);
export const DEFAULT_FIELD_H = FIELD_H_OPTIONS[0]; // field of the default curve (1 = normal state)
export const MAX_SOLENOID_CURRENT_A = FIELD_H_MAX_OE / SOLENOID_OE_PER_AMP;

// --- Temperature sweep: the 100 knots of teploprovodnost_svintsa_K_T.csv ------
// T = 0.0 … 10.0 K, spacing 10/99 K ≈ 0.101 K. MUST match pbSweepPoints /
// pbSweepStartK / pbSweepEndK in thermal.go.
export const T_MIN_K = 0;
export const T_MAX_K = 10;
export const SWEEP_START_K = 0;
export const SWEEP_END_K = 10;
export const SWEEP_POINTS = 100;
export const GRID_STEP_K = (SWEEP_END_K - SWEEP_START_K) / (SWEEP_POINTS - 1);

export const CURVE_IDS = Object.freeze(FIELD_H_OPTIONS.map((_, i) => i + 1));
export const DEFAULT_CURVE = 1;

export const FIELD_TO_CURVE = Object.freeze(Object.fromEntries(FIELD_H_OPTIONS.map((h, i) => [h, i + 1])));
export const CURVE_TO_FIELD = Object.freeze(Object.fromEntries(FIELD_H_OPTIONS.map((h, i) => [i + 1, h])));
export const curveForField = (fieldH) => FIELD_TO_CURVE[fieldH] ?? DEFAULT_CURVE;
export const fieldForCurve = (curve) => CURVE_TO_FIELD[curve] ?? DEFAULT_FIELD_H;

// condition <-> field <-> curve
export const fieldForCondition = (condition) => CONDITION_FIELD_H[condition] ?? DEFAULT_FIELD_H;
export const curveForCondition = (condition) => curveForField(fieldForCondition(condition));
export const conditionForCurve = (curve) => CONDITION_ORDER[CURVE_IDS.indexOf(curve)] ?? CONDITION_ORDER[0];
export const conditionForField = (fieldH) => conditionForCurve(curveForField(fieldH));

export const CURVE_COLORS = {
  1: "#22d3ee",
  2: "#ec4899",
  3: "#22c55e",
  4: "#f59e0b",
  5: "#a855f7",
  6: "#f1f5f9",
};

export const PHASE = {
  IDLE: "IDLE",
  COOLING: "COOLING",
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

// --- Materials -------------------------------------------------------------
export const MAT_FROSTED_STEEL = { color: "#c7ced6", metalness: 0.85, roughness: 0.22 };
export const MAT_BRASS_FITTING = { color: "#b8944a", metalness: 0.8, roughness: 0.32 };
export const MAT_COPPER = { color: "#b87333", metalness: 0.9, roughness: 0.3 };
export const MAT_PB_ROD = { color: "#8b929c", metalness: 0.92, roughness: 0.34 };
export const MAT_SOLENOID_WIRE = { color: "#c98a2f", metalness: 0.75, roughness: 0.35 };
export const MAT_GOLD_LEAD = { color: "#e8c25a", metalness: 0.9, roughness: 0.25 };
export const MAT_HEATER_WIRE = { color: "#6b7280", metalness: 0.6, roughness: 0.4 };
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
  gradPlus: "#ef4444",
  gradMinus: "#fb7185",
  breakPlus: "#f97316",
  breakMinus: "#facc15",
  tcPlus: "#22c55e",
  tcMinus: "#3b82f6",
  thermPlus: "#e5e7eb",
  thermMinus: "#94a3b8",
  coilTop: "#f59e0b",
  coilBottom: "#fb7185",
};