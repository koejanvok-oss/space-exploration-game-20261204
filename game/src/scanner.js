// scanner.js — the SPACE pulse: an expanding ring that asks the dark what is there,
// and the answers that come back into the discovery log.

import { logEntry } from './discovery-log.js';
import { scanPing, scanAnswer } from './audio.js';

export const SCAN_RANGE = 225;
export const SCAN_COOLDOWN = 3.5;

export function makeScanner() {
  return { pulse: null, cooldown: 0, answers: [] };
}

export function fireScan(scanner, state) {
  if (scanner.cooldown > 0 || scanner.pulse) return false;
  scanner.pulse = { x: state.ship.x, y: state.ship.y, r: 6, hit: new Set() };
  scanner.cooldown = SCAN_COOLDOWN;
  scanPing();
  logEntry(state.log, state.lightLeft, 'Scan pulse sent into the dark…', 'scan');
  return true;
}

export function stepScanner(scanner, state, dt) {
  if (scanner.cooldown > 0) scanner.cooldown -= dt;
  for (let i = scanner.answers.length - 1; i >= 0; i--) {
    scanner.answers[i].timer -= dt;
    if (scanner.answers[i].timer <= 0) scanner.answers.splice(i, 1);
  }
  const pulse = scanner.pulse;
  if (!pulse) return;
  pulse.r += 260 * dt;
  let answered = false;
  for (const site of state.sites) {
    if (!site.revealed || pulse.hit.has(site.id)) continue;
    const dist = Math.hypot(site.x - pulse.x, site.y - pulse.y);
    if (dist <= pulse.r && dist <= SCAN_RANGE) {
      pulse.hit.add(site.id);
      answered = true;
      scanner.answers.push({ siteId: site.id, timer: 2.2 });
      if (!site.scanned) {
        site.scanned = true;
        const worth = site.kind === 'cache' ? 'fuel pods full' : `worth ${site.points} pts`;
        logEntry(state.log, state.lightLeft, `Scan: ${site.name} — ${site.scanNote}; ${worth}.`, 'scan');
      } else if (!site.charted) {
        logEntry(state.log, state.lightLeft, `Scan: ${site.name} answers again — fly close, press E to chart.`, 'scan');
      }
    }
  }
  if (answered) scanAnswer();
  if (pulse.r >= SCAN_RANGE) {
    if (pulse.hit.size === 0) {
      logEntry(state.log, state.lightLeft, 'Scan: nothing answered. The dark keeps its counsel.', 'warn');
    }
    scanner.pulse = null;
  }
}

export function drawScanner(ctx, scanner, sites) {
  const pulse = scanner.pulse;
  if (pulse) {
    const fade = 1 - pulse.r / SCAN_RANGE;
    ctx.strokeStyle = `rgba(127, 240, 220, ${0.25 + fade * 0.65})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(127, 240, 220, ${fade * 0.3})`;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(pulse.x, pulse.y, pulse.r - 8, 0, Math.PI * 2); ctx.stroke();
  }
  // Sites that just answered flash a reply ring.
  for (const answer of scanner.answers) {
    const site = sites.find((s) => s.id === answer.siteId);
    if (!site) continue;
    const t = answer.timer / 2.2;
    ctx.strokeStyle = `rgba(160, 255, 240, ${t * 0.9})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(site.x, site.y, site.r + 10 + (1 - t) * 14, 0, Math.PI * 2); ctx.stroke();
  }
}
