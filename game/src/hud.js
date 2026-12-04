// Veyl Reach — Salvage Runner: the interface that fits the fiction.
// One job: HUD, discovery log, minimap, site panel and the title/summary screens.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  QUOTA_SALVAGE,
  MISSION_SECONDS,
  MAX_FUEL,
} from './config.js';
import { shipSpeed } from './ship.js';
import { visibleSites } from './world.js';

// formatClock turns seconds left into M:SS.
export function formatClock(secondsLeft) {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// drawHud paints the top bar: salvage and quota, clock, fuel and speed.
export function drawHud(ctx, ship, run) {
  ctx.fillStyle = 'rgba(5, 10, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 56);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`◆ ${run.salvage}`, 18, 36);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '13px monospace';
  ctx.fillText(`SALVAGE  /  QUOTA ${QUOTA_SALVAGE}`, 150, 34);
  const quotaWidth = 170;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(150, 42, quotaWidth, 6);
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(150, 42, quotaWidth * Math.min(1, run.salvage / QUOTA_SALVAGE), 6);

  ctx.textAlign = 'center';
  const clockLow = run.clock <= 60;
  ctx.fillStyle = clockLow ? '#ff8a7a' : '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(formatClock(run.clock), VIEW_WIDTH / 2, 36);
  ctx.fillStyle = clockLow ? '#ff8a7a' : '#cfe8ff';
  ctx.font = '12px monospace';
  ctx.fillText(clockLow ? 'CLOCK — LOW' : 'MISSION CLOCK', VIEW_WIDTH / 2, 50);

  ctx.textAlign = 'right';
  const fuelLow = ship.fuel <= 25;
  ctx.fillStyle = fuelLow ? '#ff8a7a' : '#9fd8ff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`FUEL ${Math.round(ship.fuel)}%`, VIEW_WIDTH - 18, 32);
  const fuelWidth = 190;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(VIEW_WIDTH - 18 - fuelWidth, 40, fuelWidth, 7);
  ctx.fillStyle = fuelLow ? '#ff6a5a' : '#5ec8e8';
  ctx.fillRect(VIEW_WIDTH - 18 - fuelWidth, 40, fuelWidth * (ship.fuel / MAX_FUEL), 7);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '12px monospace';
  ctx.fillText(`VEL ${Math.round(shipSpeed(ship))} SU/S`, VIEW_WIDTH - 18, 54);
  void MISSION_SECONDS;
}

// drawLogPanel paints the discovery log down the right edge.
export function drawLogPanel(ctx, run) {
  const panelX = VIEW_WIDTH - 308;
  const panelY = 68;
  const panelW = 292;
  const panelH = 196;
  ctx.fillStyle = 'rgba(5, 10, 20, 0.72)';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = 'rgba(159, 216, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW, panelH);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('▸ DISCOVERY LOG', panelX + 12, panelY + 20);
  ctx.font = '12px monospace';
  let y = panelY + 42;
  if (run.log.length === 0) {
    ctx.fillStyle = 'rgba(207, 232, 255, 0.65)';
    ctx.fillText('No finds yet. Scan a site', panelX + 12, y);
    ctx.fillText('(SPACE) to chart the Reach.', panelX + 12, y + 16);
  }
  for (const line of run.log.slice(0, 6)) {
    ctx.fillStyle = line.startsWith('DISCOVERY') ? '#ffe08a' : '#cfe8ff';
    wrapLogLine(ctx, line, panelX + 12, y, panelW - 24);
    y += 30;
  }
}

// wrapLogLine draws one log line, wrapped to two rows at most, never dropping words.
function wrapLogLine(ctx, line, x, y, maxWidth) {
  const words = line.split(' ');
  const rows = [];
  let row = '';
  for (const word of words) {
    const test = row === '' ? word : `${row} ${word}`;
    if (ctx.measureText(test).width > maxWidth && row !== '') {
      rows.push(row);
      row = word;
    } else {
      row = test;
    }
  }
  if (row !== '') rows.push(row);
  const shown = rows.slice(0, 2);
  if (rows.length > 2) shown[1] = `${shown[1].replace(/\.?$/, '')}…`;
  shown.forEach((text, index) => ctx.fillText(text, x, y + index * 14));
}

// drawMinimap paints the whole Reach in the corner: star, sites, caches and the ship.
export function drawMinimap(ctx, system, ship, world) {
  const mapW = 200;
  const mapH = 140;
  const mapX = 16;
  const mapY = VIEW_HEIGHT - mapH - 16;
  const scaleX = mapW / world.width;
  const scaleY = mapH / world.height;
  ctx.fillStyle = 'rgba(5, 10, 20, 0.72)';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = 'rgba(159, 216, 255, 0.35)';
  ctx.strokeRect(mapX + 0.5, mapY + 0.5, mapW, mapH);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(mapX + system.star.x * scaleX, mapY + system.star.y * scaleY, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const site of visibleSites(system)) {
    const sx = mapX + site.x * scaleX;
    const sy = mapY + site.y * scaleY;
    if (site.kind === 'station') {
      ctx.fillStyle = '#9fd8ff';
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
    } else if (site.kind === 'cache') {
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    } else {
      ctx.fillStyle = site.salvaged ? 'rgba(207, 232, 255, 0.4)' : site.scanned ? site.color : '#5a6a7a';
      ctx.beginPath();
      ctx.arc(sx, sy, site.scanned ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + ship.x * scaleX, mapY + ship.y * scaleY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + ship.x * scaleX, mapY + ship.y * scaleY, 5.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CHART — THE VEYL REACH', mapX + 4, mapY - 6);
}

// drawSitePanel paints the scanned site's card at the bottom centre.
export function drawSitePanel(ctx, site, ship, run) {
  if (!site) return;
  const panelW = 460;
  const panelH = 92;
  const panelX = (VIEW_WIDTH - panelW) / 2;
  const panelY = VIEW_HEIGHT - panelH - 28;
  ctx.fillStyle = 'rgba(5, 10, 20, 0.82)';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = site.salvaged ? 'rgba(159, 216, 255, 0.25)' : 'rgba(255, 224, 138, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW, panelH);
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(site.name.toUpperCase(), panelX + 14, panelY + 24);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '12px monospace';
  ctx.fillText(site.detail, panelX + 14, panelY + 42);
  const action = site.salvaged
    ? 'STRIPPED — NOTHING LEFT TO LIFT'
    : site.kind === 'station'
      ? 'DOCKED — PRESS E TO REFUEL (50 SALVAGE)'
      : `PRESS E TO LIFT ${site.salvage} SALVAGE`;
  ctx.fillStyle = site.salvaged ? 'rgba(207, 232, 255, 0.6)' : '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(action, panelX + 14, panelY + 64);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '11px monospace';
  ctx.fillText(`FUEL ${Math.round(ship.fuel)}%   SALVAGE ${run.salvage}   CLOCK ${formatClock(run.clock)}`, panelX + 14, panelY + 82);
}

// drawHintBar paints the controls along the bottom edge.
export function drawHintBar(ctx) {
  ctx.fillStyle = 'rgba(207, 232, 255, 0.75)';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('W/↑ THRUST    A/D TURN    S BRAKE    SPACE SCAN    E SALVAGE / DOCK    CLICK A SITE TO CHART A ROUTE', VIEW_WIDTH / 2, VIEW_HEIGHT - 8);
}

// drawTitleScreen paints the opening screen over the live starfield.
export function drawTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('A SALVAGE RUN IN A DERELICT STAR SYSTEM', VIEW_WIDTH / 2, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('VEYL REACH', VIEW_WIDTH / 2, 240);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '20px monospace';
  ctx.fillText('Chart the Reach. Scan its worlds. Lift the salvage.', VIEW_WIDTH / 2, 282);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '15px monospace';
  ctx.fillText(`Lift ${QUOTA_SALVAGE} salvage before the 6:00 clock runs out — and mind your fuel.`, VIEW_WIDTH / 2, 330);
  ctx.fillText('Every world hides a discovery. Discoveries change the next move.', VIEW_WIDTH / 2, 356);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_WIDTH / 2, 430);
  ctx.fillStyle = 'rgba(207, 232, 255, 0.8)';
  ctx.font = '13px monospace';
  ctx.fillText('W/↑ thrust · A/D turn · S brake · SPACE scan · E salvage · click a site to route', VIEW_WIDTH / 2, 480);
  ctx.fillText('Dock at Harborlight to refuel · Keep clear of Emberstar’s flare zone', VIEW_WIDTH / 2, 504);
}

// drawSummaryScreen paints the run's end: quota met, time out or stranded.
export function drawSummaryScreen(ctx, run) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.68)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  const won = run.outcome === 'complete';
  ctx.fillStyle = won ? '#ffe08a' : '#ff8a7a';
  ctx.font = 'bold 44px monospace';
  ctx.fillText(won ? 'CONTRACT COMPLETE' : run.outcome === 'timeout' ? 'CLOCK EXPIRED' : 'STRANDED IN THE REACH', VIEW_WIDTH / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px monospace';
  ctx.fillText(run.outcomeReason, VIEW_WIDTH / 2, 232);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = 'bold 15px monospace';
  const lines = [
    `SALVAGE LIFTED   ${run.salvage}  /  QUOTA ${QUOTA_SALVAGE}`,
    `SITES CHARTED    ${run.sitesCharted}`,
    `DISCOVERIES      ${run.discoveries}`,
    `TIME FLOWN       ${formatClock(Math.max(0, MISSION_SECONDS - run.clock))} OF 6:00`,
  ];
  let y = 300;
  for (const line of lines) {
    ctx.fillText(line, VIEW_WIDTH / 2, y);
    y += 30;
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_WIDTH / 2, 470);
}
