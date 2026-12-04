// Veyl Reach — Salvage Runner: the ship and how it flies.
// One job: thrust, drift, rotation and fuel — the feel of the run.

import {
  SHIP_THRUST,
  SHIP_TURN_RATE,
  SHIP_BRAKE,
  SHIP_DRAG,
  SHIP_MAX_SPEED,
  FUEL_BURN_THRUST,
  FUEL_BURN_BRAKE,
  MAX_FUEL,
} from './config.js';

// makeShip puts the runner at the depot, nose toward open space, tank full.
export function makeShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: MAX_FUEL,
    thrusting: false,
    braking: false,
    radius: 14,
  };
}

// distanceBetween is the straight-line gap between two points.
export function distanceBetween(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// shipSpeed reads how fast the ship is drifting right now.
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// updateShip moves the ship one step: turn, thrust, brake, drift, burn fuel.
// `keys` is the live input state; `dt` is seconds since the last step.
export function updateShip(ship, keys, dt, world) {
  ship.thrusting = false;
  ship.braking = false;

  if (keys.left) ship.angle -= SHIP_TURN_RATE * dt;
  if (keys.right) ship.angle += SHIP_TURN_RATE * dt;

  const hasFuel = ship.fuel > 0;
  if (keys.thrust && hasFuel) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_THRUST * dt);
    ship.thrusting = true;
  }
  if (keys.brake && hasFuel) {
    const speed = shipSpeed(ship);
    if (speed > 1) {
      const cut = Math.min(speed, SHIP_BRAKE * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_BRAKE * dt);
    ship.braking = true;
  }

  // Drag is faint in the Reach: a burn keeps carrying you, so every route is a decision.
  const drag = 1 - SHIP_DRAG * dt;
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = shipSpeed(ship);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The chart ends at the Reach's edge: bounce softly back in.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > world.width - 20) { ship.x = world.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > world.height - 20) { ship.y = world.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Emberstar's glare eats fuel for any runner that flies too close.
  const starGap = distanceBetween(ship.x, ship.y, world.star.x, world.star.y);
  if (starGap < world.starHazardRadius) {
    ship.fuel = Math.max(0, ship.fuel - world.starHazardDrain * dt);
  }
  return starGap < world.starHazardRadius;
}

// dockedAt returns the station the ship is close enough to dock with, or null.
export function dockedAt(ship, system) {
  const station = system.sites.find((site) => site.kind === 'station');
  if (!station) return null;
  const gap = distanceBetween(ship.x, ship.y, station.x, station.y);
  return gap < station.radius + 60 ? station : null;
}
