// Veyl Reach — Salvage Runner: scanning, salvage and the discovery log.
// One job: what a scan answers, what a site pays, and what the log remembers.

import {
  SCAN_RANGE,
  SCAN_SECONDS,
  SALVAGE_RANGE_PAD,
  SALVAGE_SECONDS,
  FUEL_COST_SCAN,
  REFUEL_COST_SALVAGE,
  MAX_FUEL,
  MISSION_SECONDS,
} from './config.js';
import { distanceBetween, shipSpeed } from './ship.js';
import { siteSalvageValue, findSite } from './world.js';

// makeRunState holds everything one run tracks: salvage, fuel, clock, log and finds.
export function makeRunState() {
  return {
    salvage: 0,
    clock: MISSION_SECONDS,
    log: [],
    sitesCharted: 0,
    discoveries: 0,
    siphonUsed: false,
    outcome: null,
    outcomeReason: '',
    strandedTimer: 0,
    flareWarned: false,
  };
}

// addLog writes a line to the discovery log, newest first, capped at eight.
export function addLog(run, text) {
  run.log.unshift(text);
  if (run.log.length > 8) run.log.length = 8;
}

// nearestSiteInRange finds the closest visible site inside a distance, or null.
export function nearestSiteInRange(ship, system, maxRange) {
  let best = null;
  let bestGap = Infinity;
  for (const site of system.sites) {
    if (site.kind === 'station') continue;
    const gap = distanceBetween(ship.x, ship.y, site.x, site.y) - site.radius;
    if (gap < maxRange && gap < bestGap) {
      best = site;
      bestGap = gap;
    }
  }
  for (const cache of system.caches) {
    if (cache.hidden) continue;
    const gap = distanceBetween(ship.x, ship.y, cache.x, cache.y) - cache.radius;
    if (gap < maxRange && gap < bestGap) {
      best = cache;
      bestGap = gap;
    }
  }
  return best;
}

// startScan begins a sweep of a site the ship can reach, or returns why it cannot.
export function startScan(ship, system, run, scan) {
  if (scan.active) return 'SCAN RUNNING';
  const site = nearestSiteInRange(ship, system, SCAN_RANGE);
  if (!site) return 'NO SITE IN SCAN RANGE';
  if (site.scanned) return `${site.name.toUpperCase()} ALREADY CHARTED`;
  if (ship.fuel < FUEL_COST_SCAN) return 'NOT ENOUGH FUEL TO SCAN';
  ship.fuel -= FUEL_COST_SCAN;
  scan.active = true;
  scan.progress = 0;
  scan.site = site;
  scan.seconds = SCAN_SECONDS;
  return null;
}

// finishScan charts the site, writes its discovery to the log and applies its effect.
export function finishScan(system, run, scan) {
  const site = scan.site;
  scan.active = false;
  scan.site = null;
  site.scanned = true;
  run.sitesCharted += 1;
  run.discoveries += 1;
  addLog(run, `SCAN: ${site.name} — ${site.detail}.`);
  addLog(run, `DISCOVERY: ${site.discovery}`);
  if (site.effect === 'revealCache' && site.cacheId) {
    const cache = findSite(system, site.cacheId);
    if (cache) {
      cache.hidden = false;
      addLog(run, `CHART: ${cache.name} marked — ${cache.salvage} salvage, ${Math.round(cache.x)}, ${Math.round(cache.y)}.`);
    }
  }
  if (site.effect === 'bonus') {
    run.salvage += site.bonusSalvage;
    addLog(run, `MANIFEST BONUS: +${site.bonusSalvage} salvage from the fleet stores.`);
  }
  return site;
}

// startSalvage begins lifting a scanned site's cargo, or returns why it cannot.
export function startSalvage(ship, system, run, salvageOp) {
  if (salvageOp.active) return 'SALVAGE RUNNING';
  const site = nearestSiteInRange(ship, system, SALVAGE_RANGE_PAD);
  if (!site) return 'TOO FAR — FLY CLOSER TO A SITE';
  if (site.kind === 'station') return 'THAT IS THE DEPOT — DOCK TO REFUEL';
  if (!site.scanned) return `${site.name.toUpperCase()} IS UNCHARTED — SCAN IT FIRST`;
  if (site.salvaged) return `${site.name.toUpperCase()} IS ALREADY STRIPPED`;
  salvageOp.active = true;
  salvageOp.progress = 0;
  salvageOp.site = site;
  salvageOp.seconds = SALVAGE_SECONDS;
  return null;
}

// finishSalvage banks the site's salvage and logs what the run earned.
export function finishSalvage(run, salvageOp) {
  const site = salvageOp.site;
  salvageOp.active = false;
  salvageOp.site = null;
  const value = siteSalvageValue(site);
  site.salvaged = true;
  run.salvage += value;
  addLog(run, `SALVAGE: +${value} from ${site.name} (total ${run.salvage}).`);
  return value;
}

// refuelAtStation tops the tank up at the depot for salvage, or returns why it cannot.
export function refuelAtStation(ship, run) {
  if (ship.fuel >= MAX_FUEL) return 'TANK ALREADY FULL';
  if (run.salvage < REFUEL_COST_SALVAGE) return `REFUEL NEEDS ${REFUEL_COST_SALVAGE} SALVAGE — YOU HOLD ${run.salvage}`;
  run.salvage -= REFUEL_COST_SALVAGE;
  ship.fuel = MAX_FUEL;
  addLog(run, `REFUEL: tank full at Harborlight (−${REFUEL_COST_SALVAGE} salvage).`);
  return null;
}

// siphonFromGiant takes the Maw's one free tank, or returns why it cannot.
export function siphonFromGiant(ship, run) {
  if (run.siphonUsed) return 'THE SCOOPS ARE DRY — ONE SIPHON PER RUN';
  if (ship.fuel >= MAX_FUEL) return 'TANK ALREADY FULL';
  run.siphonUsed = true;
  ship.fuel = MAX_FUEL;
  addLog(run, 'SIPHON: storm scoops drank deep — tank full, free.');
  return null;
}

// updateRunClock ticks the mission clock down and settles win, timeout and stranded ends.
export function updateRunClock(run, ship, dt, quota) {
  run.clock -= dt;
  const timeLeft = Math.max(0, run.clock);
  if (run.salvage >= quota) {
    run.outcome = 'complete';
    run.outcomeReason = `Quota met: ${run.salvage} salvage charted and lifted. The Charter pays out.`;
    return run.outcome;
  }
  if (timeLeft <= 0) {
    run.outcome = 'timeout';
    run.outcomeReason = `The clock ran out at ${run.salvage} of ${quota} salvage. The Reach keeps the rest.`;
    return run.outcome;
  }
  if (ship.fuel <= 0 && shipSpeed(ship) < 5) {
    run.strandedTimer += dt;
    if (run.strandedTimer > 5) {
      run.outcome = 'stranded';
      run.outcomeReason = 'Tank dry, drift dead. A rescue tug bills the Charter for the tow.';
      return run.outcome;
    }
  } else {
    run.strandedTimer = 0;
  }
  return null;
}
