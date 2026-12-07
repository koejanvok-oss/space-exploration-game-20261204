// ship.js — the cartographer's dart: thrust, turn and brake with drift, engine trail, velocity line.

import { MAP_W, MAP_H, STAR } from './star-map.js';

export function makeShip(x, y, angle) {
  return {
    x, y, vx: 0, vy: 0, angle,
    thrusting: false, braking: false,
    trail: [], heat: 0, skimming: false,
  };
}

const THRUST = 150;      // px/s^2
const TURN = 2.9;        // rad/s
const DRAG = 0.32;       // gentle drift damping per second
const BRAKE_DRAG = 2.6;
const MAX_SPEED = 215;

export function stepShip(ship, input, dt) {
  if (input.left) ship.angle -= TURN * dt;
  if (input.right) ship.angle += TURN * dt;
  ship.thrusting = !!input.thrust;
  ship.braking = !!input.brake;
  if (input.thrust) {
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
  }
  const drag = input.brake ? BRAKE_DRAG : DRAG;
  const damp = Math.max(0, 1 - drag * dt);
  ship.vx *= damp; ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft chart edges: the sector ends, the ship turns back.
  if (ship.x < 16) { ship.x = 16; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > MAP_W - 16) { ship.x = MAP_W - 16; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 16) { ship.y = 16; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > MAP_H - 16) { ship.y = MAP_H - 16; ship.vy = -Math.abs(ship.vy) * 0.5; }
  // The star itself pushes back.
  const dx = ship.x - STAR.x; const dy = ship.y - STAR.y;
  const dist = Math.hypot(dx, dy);
  if (dist < STAR.r + 10 && dist > 0) {
    ship.x = STAR.x + (dx / dist) * (STAR.r + 10);
    ship.y = STAR.y + (dy / dist) * (STAR.r + 10);
    ship.vx += (dx / dist) * 40 * dt * 10;
    ship.vy += (dy / dist) * 40 * dt * 10;
  }
  ship.skimming = dist >= STAR.coronaInner && dist <= STAR.coronaOuter;
  // Engine trail particles.
  if (ship.thrusting) {
    ship.trail.push({
      x: ship.x - Math.cos(ship.angle) * 12,
      y: ship.y - Math.sin(ship.angle) * 12,
      vx: -Math.cos(ship.angle) * 46 + (Math.random() - 0.5) * 22,
      vy: -Math.sin(ship.angle) * 46 + (Math.random() - 0.5) * 22,
      life: 0.55, maxLife: 0.55,
    });
  }
  for (let i = ship.trail.length - 1; i >= 0; i--) {
    const p = ship.trail[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life <= 0) ship.trail.splice(i, 1);
  }
  if (ship.trail.length > 140) ship.trail.splice(0, ship.trail.length - 140);
}

export function drawShip(ctx, ship, time) {
  // Trail: teal core cooling to amber.
  for (const p of ship.trail) {
    const t = p.life / p.maxLife;
    ctx.fillStyle = t > 0.55 ? `rgba(140, 255, 240, ${t * 0.8})` : `rgba(255, 180, 90, ${t * 0.75})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 1 + t * 3.2, 0, Math.PI * 2); ctx.fill();
  }
  // Velocity vector: where drift is taking you.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 14) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.x + ship.vx * 0.45, ship.y + ship.vy * 0.45);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.32, 1.32);
  // Engine glow.
  if (ship.thrusting) {
    const flicker = 12 + Math.sin(time * 34) * 3.5;
    const flame = ctx.createLinearGradient(-10, 0, -10 - flicker, 0);
    flame.addColorStop(0, 'rgba(170,255,246,0.95)');
    flame.addColorStop(0.5, 'rgba(80,220,255,0.6)');
    flame.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -3.4); ctx.lineTo(-10 - flicker, 0); ctx.lineTo(-10, 3.4);
    ctx.closePath(); ctx.fill();
  }
  // Sleek dart hull with swept wings and brass trim.
  const hull = ctx.createLinearGradient(-12, -8, 16, 8);
  hull.addColorStop(0, '#f4f8ff');
  hull.addColorStop(0.55, '#b9cbe4');
  hull.addColorStop(1, '#5f7898');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(2, -4.2);
  ctx.lineTo(-6, -11);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-7, -3);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-7, 3);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-6, 11);
  ctx.lineTo(2, 4.2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8c574'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(0, -2.6); ctx.lineTo(-8, 0); ctx.lineTo(0, 2.6); ctx.closePath(); ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#7ff0dc';
  ctx.beginPath(); ctx.ellipse(6, 0, 4.4, 2.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(7.4, -0.7, 1.6, 0.8, 0, 0, Math.PI * 2); ctx.fill();
  // Wingtip lights.
  ctx.fillStyle = Math.sin(time * 5) > 0 ? '#ff8a7a' : '#7a2e26';
  ctx.beginPath(); ctx.arc(-8, -9.4, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = Math.sin(time * 5) > 0 ? '#8affc4' : '#1e5e3a';
  ctx.beginPath(); ctx.arc(-8, 9.4, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (ship.skimming) {
    ctx.strokeStyle = 'rgba(255, 214, 130, 0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 20 + Math.sin(time * 6) * 2, 0, Math.PI * 2); ctx.stroke();
  }
}
