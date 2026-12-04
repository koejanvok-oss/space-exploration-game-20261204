// Veyl Reach — Salvage Runner: the numbers that tune the run.
// One job: every constant the game balances on, in one place.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3600;

// The run: reach the salvage quota before the clock or the tank runs out.
export const QUOTA_SALVAGE = 1500;
export const MISSION_SECONDS = 360;
export const START_FUEL = 100;
export const MAX_FUEL = 100;

// The ship: how hard it pushes, turns and slows, and what that costs.
export const SHIP_THRUST = 150;
export const SHIP_TURN_RATE = 3.4;
export const SHIP_BRAKE = 130;
export const SHIP_DRAG = 0.02;
export const SHIP_MAX_SPEED = 430;
export const FUEL_BURN_THRUST = 2.1;
export const FUEL_BURN_BRAKE = 0.8;
export const FUEL_COST_SCAN = 2;
export const REFUEL_COST_SALVAGE = 50;

// The scanner: how far it reaches and how long a sweep takes.
export const SCAN_RANGE = 480;
export const SCAN_SECONDS = 1.2;

// Salvage: how close you must be to lift a site's cargo.
export const SALVAGE_RANGE_PAD = 80;
export const SALVAGE_SECONDS = 1.0;

// The star: its glare costs fuel to fly through.
export const STAR_HAZARD_RADIUS = 300;
export const STAR_HAZARD_FUEL_DRAIN = 6;
