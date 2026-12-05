// Stellar Drift — configuration: one place for every number the game balances on.
// All units are game units unless noted: distances in world units, time in seconds,
// fuel in units (100 = a full tank), resources in units of ore.
export const CONFIG = {
  // Canvas the game draws into (fixed internal resolution; CSS scales it).
  VIEW_W: 1280,
  VIEW_H: 800,

  // The star system is a rectangle of space the ship flies in.
  WORLD_W: 4200,
  WORLD_H: 3200,

  // Mission: chart every planet, bring home 120 Aetherium, before the clock ends.
  MISSION_SECONDS: 600,
  AETHERIUM_GOAL: 120,
  PLANETS_TO_CHART: 6,

  // Ship.
  SHIP_THRUST: 340,        // acceleration while a thrust key is held
  SHIP_MAX_SPEED: 420,
  SHIP_DRAG: 0.12,         // velocity kept per second while coasting (exponential)
  SHIP_RADIUS: 14,
  FUEL_MAX: 100,
  FUEL_BURN_PER_SECOND: 2.6,   // while thrusting
  FUEL_IDLE_DRAIN: 0.12,       // life support, always on
  FUEL_EMERGENCY_RATE: 6,      // trickle refuel while docked-and-empty is instant; drifting rescue
  SCAN_RANGE: 170,             // must be this close to a planet to scan it
  SCAN_SECONDS: 2.0,
  MINE_RANGE: 150,
  MINE_RATE: 6,                // ore units per second while mining
  DOCK_RANGE: 120,

  // Scoring.
  SCORE_PER_ORE: 10,
  SCORE_PER_CHART: 150,
  SCORE_PER_DISCOVERY: 200,
  SCORE_TIME_BONUS_PER_SECOND: 5, // leftover mission time on victory

  // Camera follows the ship; the view never leaves the world rectangle.
  CAMERA_SMOOTH: 5,

  // Log keeps the newest entries; the HUD shows the last few.
  LOG_SHOWN: 6,
  TOAST_SECONDS: 4,

  // Deterministic world for screenshots and replays: ?seed= picks it.
  DEFAULT_SEED: 20261204,
};
