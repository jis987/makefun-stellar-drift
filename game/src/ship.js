// Stellar Drift — the survey ship: thrust, drift, fuel, and cargo.
// Physics is simple Newtonian motion with light drag, so a route is a decision:
// every burn costs fuel, and fuel is the mission's real budget.
import { CONFIG } from "./config.js";
import { clamp, angleLerp } from "./random.js";

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,      // facing up at launch
    fuel: CONFIG.FUEL_MAX,
    cargo: {},                // ore name -> units aboard
    cargoSold: 0,             // score already banked by selling ore
    thrusting: false,
    trail: [],                // fading engine-flame points for the renderer
  };
}

export function shipCargoTotal(ship) {
  return Object.values(ship.cargo).reduce((a, b) => a + b, 0);
}

export function updateShip(ship, input, dt) {
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const burning = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  ship.thrusting = burning;

  if (burning) {
    const len = Math.hypot(ax, ay);
    const nx = ax / len, ny = ay / len;
    ship.vx += nx * CONFIG.SHIP_THRUST * dt;
    ship.vy += ny * CONFIG.SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.FUEL_BURN_PER_SECOND * dt);
    // Face the thrust direction.
    ship.angle = angleLerp(ship.angle, Math.atan2(ny, nx), Math.min(1, dt * 10));
  }

  // Light drag keeps top speed sane without killing the drift feel.
  const drag = Math.exp(-CONFIG.SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * CONFIG.SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * CONFIG.SHIP_MAX_SPEED;
  }

  ship.x = clamp(ship.x + ship.vx * dt, 24, CONFIG.WORLD_W - 24);
  ship.y = clamp(ship.y + ship.vy * dt, 24, CONFIG.WORLD_H - 24);
  // Bumping the world's edge bleeds speed instead of stopping dead.
  if (ship.x <= 24 || ship.x >= CONFIG.WORLD_W - 24) ship.vx *= 0.4;
  if (ship.y <= 24 || ship.y >= CONFIG.WORLD_H - 24) ship.vy *= 0.4;

  // Life support always sips fuel; an empty tank means drifting, not dying.
  ship.fuel = Math.max(0, ship.fuel - CONFIG.FUEL_IDLE_DRAIN * dt);

  // Engine trail: the renderer draws the last few flame points.
  if (burning) {
    ship.trail.push({ x: ship.x, y: ship.y, life: 0.35 });
  }
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
}
