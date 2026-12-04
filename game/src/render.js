// Veyl Reach — Salvage Runner: everything the game draws in space.
// One job: stars, planets, the ship, thrust, scan rings and salvage sparks —
// all drawn in code, no images.

import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { shipSpeed } from './ship.js';

// makeParticles returns an empty particle list for thrust and salvage sparks.
export function makeParticles() {
  return [];
}

// spawnThrustParticles puffs exhaust behind the ship while it burns.
export function spawnThrustParticles(particles, ship) {
  const backX = ship.x - Math.cos(ship.angle) * 18;
  const backY = ship.y - Math.sin(ship.angle) * 18;
  for (let i = 0; i < 2; i += 1) {
    particles.push({
      x: backX + (Math.random() - 0.5) * 6,
      y: backY + (Math.random() - 0.5) * 6,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      life: 0.5 + Math.random() * 0.3,
      maxLife: 0.8,
      size: 2 + Math.random() * 3,
      color: Math.random() < 0.5 ? '#ffb347' : '#ff7a3c',
    });
  }
}

// spawnSalvageParticles bursts gold sparks where cargo comes aboard.
export function spawnSalvageParticles(particles, x, y) {
  for (let i = 0; i < 26; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 160;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.7 + Math.random() * 0.5,
      maxLife: 1.2,
      size: 2 + Math.random() * 3,
      color: Math.random() < 0.6 ? '#ffe08a' : '#ffffff',
    });
  }
}

// updateParticles ages every particle and drops the dead ones.
export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 0.6 * dt;
    p.vy *= 1 - 0.6 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

// drawStarfield paints the parallax sky: two layers of stars over deep space.
export function drawStarfield(ctx, camera, starfield, time) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const star of starfield) {
    const depth = star.size > 1.8 ? 0.35 : 0.6;
    const sx = star.x - camera.x * depth;
    const sy = star.y - camera.y * depth;
    if (sx < -4 || sx > VIEW_WIDTH + 4 || sy < -4 || sy > VIEW_HEIGHT + 4) continue;
    const twinkle = 0.65 + 0.35 * Math.sin(time * 1.7 + star.twinkle);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = star.tint;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

// drawStar paints Emberstar: a burning disc, its glare and its danger ring.
export function drawStar(ctx, star, hazardRadius, time) {
  const pulse = 1 + 0.02 * Math.sin(time * 2);
  const glow = ctx.createRadialGradient(star.x, star.y, star.radius * 0.4, star.x, star.y, star.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 120, 40, 0.18)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createRadialGradient(
    star.x - star.radius * 0.25, star.y - star.radius * 0.25, star.radius * 0.1,
    star.x, star.y, star.radius * pulse,
  );
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.55, '#ffb347');
  body.addColorStop(1, '#e85d1f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 120, 60, 0.35)';
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(star.x, star.y, hazardRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 170, 90, 0.8)';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERSTAR — FLARE ZONE', star.x, star.y - hazardRadius - 10);
}

// drawPlanet paints one site: a world that reads as a place, by its kind.
export function drawPlanet(ctx, site, time) {
  const { x, y, radius: r } = site;
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
  if (site.kind === 'gasgiant') {
    grad.addColorStop(0, '#f7d08a');
    grad.addColorStop(0.5, '#e8b45a');
    grad.addColorStop(1, '#8a5a1f');
  } else if (site.kind === 'station') {
    grad.addColorStop(0, '#cfe8ff');
    grad.addColorStop(0.6, '#7fa8c9');
    grad.addColorStop(1, '#33475c');
  } else {
    grad.addColorStop(0, site.color);
    grad.addColorStop(0.7, site.color);
    grad.addColorStop(1, '#101018');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (site.kind === 'gasgiant') {
    ctx.strokeStyle = 'rgba(255, 220, 160, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140, 80, 20, 0.55)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.25, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
    ctx.fillRect(x - r * 0.9, y - r * 0.15, r * 1.8, 4);
    ctx.fillRect(x - r * 0.7, y + r * 0.45, r * 1.4, 3);
  }

  if (site.kind === 'planet' || site.kind === 'moon') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    const craters = site.kind === 'moon' ? 7 : 4;
    for (let i = 0; i < craters; i += 1) {
      const a = (i / craters) * Math.PI * 2 + site.x * 0.01;
      const cx = x + Math.cos(a) * r * 0.5;
      const cy = y + Math.sin(a) * r * 0.45;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (site.kind === 'asteroids') {
    ctx.fillStyle = '#d8dee8';
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      const rockR = 7 + ((i * 37) % 11);
      const rx = x + Math.cos(a) * r * 0.75;
      const ry = y + Math.sin(a) * r * 0.7;
      ctx.beginPath();
      ctx.arc(rx, ry, rockR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 224, 138, 0.9)';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (site.kind === 'derelict') {
    ctx.strokeStyle = '#e8ddff';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const a = -0.5 + i * 0.55;
      const hx = x + Math.cos(a) * r * 0.55;
      const hy = y + Math.sin(a) * r * 0.55;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(a + 1.2);
      ctx.strokeRect(-16, -4, 32, 8);
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(24, -5);
      ctx.lineTo(24, 5);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    const blink = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.3));
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ff6a6a';
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y - r * 0.4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (site.kind === 'station') {
    ctx.strokeStyle = '#dcefff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe08a';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HARBORLIGHT', x, y + r + 16);
  }

  if (site.kind === 'cache') {
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r + 6 + 2 * Math.sin(time * 3), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe08a';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('◆', x, y + 5);
  }

  // A stripped site is greyed out; an uncharted one wears a question mark.
  if (site.salvaged) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.45)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!site.scanned && site.kind !== 'station') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', x, y - r - 12);
  }
}

// drawShip paints the runner: a swept hull, a lit cockpit and a live flame.
export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = 16 + 8 * Math.sin(time * 40) + Math.random() * 6;
    const flameGrad = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    flameGrad.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    flameGrad.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    flameGrad.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe8f2';
  ctx.strokeStyle = '#7fa8c9';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -11);
  ctx.lineTo(-14, -5);
  ctx.lineTo(-14, 5);
  ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2b4a63';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-2, -5);
  ctx.lineTo(-2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// drawScanRing paints the expanding sweep while a scan runs.
export function drawScanRing(ctx, scan, time) {
  if (!scan.active || !scan.site) return;
  const site = scan.site;
  const progress = Math.min(1, scan.progress);
  const ringR = site.radius + 10 + progress * 130;
  ctx.strokeStyle = `rgba(120, 220, 255, ${0.9 - progress * 0.5})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(site.x, site.y, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 220, 255, 0.5)';
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#aee6ff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${site.name.toUpperCase()} ${Math.round(progress * 100)}%`, site.x, site.y - site.radius - 24);
  void time;
}

// drawSalvageRing paints the lift progress over a site being stripped.
export function drawSalvageRing(ctx, salvageOp) {
  if (!salvageOp.active || !salvageOp.site) return;
  const site = salvageOp.site;
  ctx.strokeStyle = '#ffe08a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, salvageOp.progress));
  ctx.stroke();
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`LIFTING CARGO ${Math.round(salvageOp.progress * 100)}%`, site.x, site.y - site.radius - 24);
}

// drawParticles paints thrust exhaust and salvage sparks.
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// drawNavLine draws the dashed route to the clicked target, with its distance.
export function drawNavLine(ctx, ship, target) {
  if (!target) return;
  ctx.strokeStyle = 'rgba(159, 216, 255, 0.6)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const gap = Math.hypot(target.x - ship.x, target.y - ship.y);
  const midX = (ship.x + target.x) / 2;
  const midY = (ship.y + target.y) / 2;
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${target.name.toUpperCase()} — ${Math.round(gap)} SU`, midX, midY - 10);
}

// drawSiteLabels names every charted site on the map.
export function drawSiteLabels(ctx, sites) {
  ctx.textAlign = 'center';
  for (const site of sites) {
    if (site.kind === 'station') continue;
    if (!site.scanned) continue;
    ctx.fillStyle = site.salvaged ? 'rgba(207, 232, 255, 0.45)' : '#cfe8ff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(site.name.toUpperCase(), site.x, site.y + site.radius + 18);
    ctx.fillStyle = site.salvaged ? 'rgba(255, 224, 138, 0.4)' : '#ffe08a';
    ctx.font = '11px monospace';
    const tag = site.salvaged ? 'STRIPPED' : `${site.salvage} SALVAGE`;
    ctx.fillText(tag, site.x, site.y + site.radius + 34);
  }
}

export { shipSpeed };
