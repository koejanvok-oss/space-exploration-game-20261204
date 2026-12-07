// route-planner.js — click a site, read the fuel forecast, confirm the course.
// The forecast is the game in miniature: distance, burn, light left on arrival, and the verdict.

import { lightRadiusAt, STAR } from './star-map.js';

export const CRUISE_SPEED = 64;    // px/s the forecast assumes, acceleration and braking included
export const BURN_PER_PX = 0.045;  // fuel % per pixel at full tuning

export function makeRoute() {
  return { target: null, confirmed: false, forecast: null };
}

export function forecastRoute(state, site) {
  const ship = state.ship;
  const dist = Math.hypot(site.x - ship.x, site.y - ship.y);
  const eta = dist / CRUISE_SPEED;
  // Fuel: base burn plus the darkness surcharge for the share of the leg beyond the light edge.
  const lightNow = lightRadiusAt(state.lightLeft, state.lightTotal);
  const lightOnArrival = lightRadiusAt(Math.max(0, state.lightLeft - eta), state.lightTotal);
  const midX = (ship.x + site.x) / 2; const midY = (ship.y + site.y) / 2;
  const midDist = Math.hypot(midX - STAR.x, midY - STAR.y);
  const darkShare = midDist > (lightNow + lightOnArrival) / 2 ? 0.55 : 0.12;
  const fuelNeeded = dist * BURN_PER_PX * state.burnFactor * (1 + darkShare * 0.7);
  const fuelOnArrival = state.fuel - fuelNeeded;
  const lightLeftOnArrival = Math.max(0, state.lightLeft - eta);
  let verdict = 'SAFE COURSE';
  let tone = 'good';
  if (fuelOnArrival < 0) { verdict = 'STRANDING RISK'; tone = 'bad'; }
  else if (fuelOnArrival < 14) { verdict = 'TIGHT — SKIM OR CACHE FIRST'; tone = 'warn'; }
  else if (darkShare > 0.4) { verdict = 'BEYOND THE LIGHT — COSTLY'; tone = 'warn'; }
  return { dist, eta, fuelNeeded, fuelOnArrival, lightLeftOnArrival, darkShare, verdict, tone };
}

export function selectRoute(route, state, site) {
  route.target = site;
  route.confirmed = false;
  route.forecast = forecastRoute(state, site);
}

export function refreshRoute(route, state) {
  if (route.target && !route.target.charted) {
    route.forecast = forecastRoute(state, route.target);
  }
}

export function drawRoute(ctx, route, ship, time) {
  if (!route.target) return;
  const site = route.target;
  const confirmed = route.confirmed;
  ctx.strokeStyle = confirmed ? 'rgba(127, 240, 220, 0.95)' : 'rgba(255, 220, 140, 0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 7]);
  ctx.lineDashOffset = -time * 26;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(site.x, site.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Waypoint diamond at the destination.
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = confirmed ? '#7ff0dc' : '#ffd98a';
  ctx.lineWidth = 2;
  const s = site.r + 13;
  ctx.strokeRect(-s / 1.4, -s / 1.4, s * 1.42, s * 1.42);
  ctx.restore();
  // Distance tag midway.
  if (route.forecast) {
    const mx = (ship.x + site.x) / 2; const my = (ship.y + site.y) / 2;
    const text = `${Math.round(route.forecast.dist)}u · −${route.forecast.fuelNeeded.toFixed(0)}% fuel`;
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = 'rgba(6, 10, 28, 0.85)';
    ctx.fillRect(mx - w / 2, my - 22, w, 16);
    ctx.strokeStyle = 'rgba(127, 240, 220, 0.5)';
    ctx.strokeRect(mx - w / 2, my - 22, w, 16);
    ctx.fillStyle = '#d9fff6';
    ctx.fillText(text, mx, my - 10);
  }
}

// Gentle autopilot: steer toward the confirmed target, arrive slow. Any manual input cancels it.
export function autopilotInput(route, ship) {
  if (!route.target || !route.confirmed) return null;
  const site = route.target;
  const dx = site.x - ship.x; const dy = site.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return { thrust: false, left: false, right: false, brake: true, arrived: true };
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const speed = Math.hypot(ship.vx, ship.vy);
  return {
    thrust: Math.abs(diff) < 0.55 && speed < 150,
    left: diff < -0.06,
    right: diff > 0.06,
    brake: dist < 70 && speed > 70,
    arrived: false,
  };
}
