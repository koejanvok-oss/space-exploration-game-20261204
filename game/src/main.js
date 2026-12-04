// Veyl Reach — Salvage Runner: the entry point.
// One job: own the loop, the states and the camera, and wire the modules together.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  STAR_HAZARD_RADIUS,
  STAR_HAZARD_FUEL_DRAIN,
  QUOTA_SALVAGE,
  SCAN_RANGE,
} from './config.js';
import { buildSystem, visibleSites, findSite } from './world.js';
import { makeShip, updateShip, dockedAt, distanceBetween } from './ship.js';
import {
  makeRunState,
  addLog,
  nearestSiteInRange,
  startScan,
  finishScan,
  startSalvage,
  finishSalvage,
  refuelAtStation,
  siphonFromGiant,
  updateRunClock,
} from './scan.js';
import { makeInput, bindInput, wasPressed, consumeClick, clearPresses } from './input.js';
import {
  makeSound,
  unlockSound,
  playScanPing,
  playSalvageChime,
  playDiscoverySting,
  playWarningBuzz,
} from './audio.js';
import {
  makeParticles,
  spawnThrustParticles,
  spawnSalvageParticles,
  updateParticles,
  drawStarfield,
  drawStar,
  drawPlanet,
  drawShip,
  drawScanRing,
  drawSalvageRing,
  drawParticles,
  drawNavLine,
  drawSiteLabels,
} from './render.js';
import {
  drawHud,
  drawLogPanel,
  drawMinimap,
  drawSitePanel,
  drawHintBar,
  drawTitleScreen,
  drawSummaryScreen,
  formatClock,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const system = buildSystem();
const world = {
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
  star: system.star,
  starHazardRadius: STAR_HAZARD_RADIUS,
  starHazardDrain: STAR_HAZARD_FUEL_DRAIN,
};
const station = system.sites.find((site) => site.kind === 'station');
const ship = makeShip(station.x + 140, station.y + 60);
const run = makeRunState();
const input = makeInput();
const sound = makeSound();
const particles = makeParticles();
const scan = { active: false, progress: 0, site: null, seconds: 0 };
const salvageOp = { active: false, progress: 0, site: null, seconds: 0 };

let phase = 'title';
let camera = { x: 0, y: 0, scale: 1 };
let navTarget = null;
let time = 0;
let lastTimestamp = 0;
let notice = '';
let noticeTimer = 0;
let shotThrust = false;
let shotHoldScan = false;

bindInput(input, canvas);

// setNotice flashes a short message under the HUD.
function setNotice(text) {
  notice = text;
  noticeTimer = 3;
}

// resetRun starts a fresh run from the depot with a clean log.
function resetRun() {
  const fresh = makeRunState();
  run.salvage = fresh.salvage;
  run.clock = fresh.clock;
  run.log = fresh.log;
  run.sitesCharted = fresh.sitesCharted;
  run.discoveries = fresh.discoveries;
  run.siphonUsed = fresh.siphonUsed;
  run.outcome = fresh.outcome;
  run.outcomeReason = fresh.outcomeReason;
  run.strandedTimer = fresh.strandedTimer;
  run.flareWarned = fresh.flareWarned;
  const rebuilt = buildSystem();
  system.star = rebuilt.star;
  system.sites = rebuilt.sites;
  system.caches = rebuilt.caches;
  system.starfield = rebuilt.starfield;
  ship.x = station.x + 140;
  ship.y = station.y + 60;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = -Math.PI / 2;
  ship.fuel = 100;
  scan.active = false;
  scan.site = null;
  salvageOp.active = false;
  salvageOp.site = null;
  navTarget = null;
  particles.length = 0;
  addLog(run, 'LAUNCH: Runner cleared Harborlight. The Reach is open.');
  addLog(run, `CONTRACT: lift ${QUOTA_SALVAGE} salvage before the clock runs out.`);
}

// applyShot composes a real gameplay state for a screenshot: the game's own
// state, set through its own functions, rendered by its own code.
function applyShot(shot) {
  phase = 'playing';
  if (shot === 'cover') {
    // Zoomed out so the frame holds three worlds, the star and the runner at once.
    camera.scale = 0.62;
    ship.x = 2500;
    ship.y = 1300;
    ship.vx = 130;
    ship.vy = -45;
    ship.angle = -0.35;
    ship.fuel = 68;
    ship.thrusting = true;
    shotThrust = true;
    run.salvage = 640;
    run.clock = 252;
    const ferrum = findSite(system, 'ferrum');
    const reef = findSite(system, 'reef');
    const choir = findSite(system, 'choir');
    ferrum.scanned = true;
    ferrum.salvaged = true;
    reef.scanned = true;
    reef.salvaged = true;
    choir.scanned = true;
    run.sitesCharted = 3;
    run.discoveries = 3;
    addLog(run, 'DISCOVERY: A cache beacon blinks in the reef dust.');
    addLog(run, 'SALVAGE: +180 from Glimmer Reef (total 640).');
    addLog(run, 'SCAN: The Pale Choir — Silent fleet, nine hulls.');
    navTarget = choir;
  } else if (shot === 'scan') {
    ship.x = 2400;
    ship.y = 980;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = 81;
    run.salvage = 300;
    run.clock = 288;
    const reef = findSite(system, 'reef');
    reef.scanned = true;
    run.sitesCharted = 1;
    run.discoveries = 1;
    scan.active = true;
    scan.site = reef;
    scan.progress = 0.35;
    scan.seconds = 1.2;
    // Hold the sweep mid-ring so the screenshot catches the scan answering.
    shotHoldScan = true;
    addLog(run, 'DISCOVERY: A cache beacon blinks in the reef dust.');
    addLog(run, 'SCAN: Glimmer Reef — Shattered belt, bright ore.');
    navTarget = reef;
  } else if (shot === 'dock') {
    ship.x = station.x + 80;
    ship.y = station.y + 30;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.PI;
    ship.fuel = 22;
    run.salvage = 850;
    run.clock = 190;
    const ferrum = findSite(system, 'ferrum');
    const reef = findSite(system, 'reef');
    const choir = findSite(system, 'choir');
    ferrum.scanned = true;
    ferrum.salvaged = true;
    reef.scanned = true;
    reef.salvaged = true;
    choir.scanned = true;
    run.sitesCharted = 3;
    run.discoveries = 3;
    addLog(run, 'SALVAGE: +260 from The Pale Choir (total 850).');
    addLog(run, 'DISCOVERY: The fleet logs warn of Emberstar flare season.');
    addLog(run, 'FUEL LOW — dock at Harborlight to refuel.');
    navTarget = station;
  } else if (shot === 'summary') {
    phase = 'summary';
    run.salvage = 1620;
    run.clock = 34;
    run.sitesCharted = 6;
    run.discoveries = 6;
    run.outcome = 'complete';
    run.outcomeReason = 'Quota met: 1620 salvage charted and lifted. The Charter pays out.';
    const ferrum = findSite(system, 'ferrum');
    const reef = findSite(system, 'reef');
    const choir = findSite(system, 'choir');
    const maw = findSite(system, 'maw');
    const spire = findSite(system, 'spire');
    const garden = findSite(system, 'garden');
    for (const site of [ferrum, reef, choir, maw, spire, garden]) {
      site.scanned = true;
      site.salvaged = true;
    }
    ship.x = 2200;
    ship.y = 2650;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = 41;
    addLog(run, 'SALVAGE: +600 from The Quiet Garden (total 1620).');
    addLog(run, 'CONTRACT COMPLETE — quota met.');
  }
}

// updateCamera keeps the ship framed and the view inside the Reach.
function updateCamera(dt) {
  const viewW = VIEW_WIDTH / camera.scale;
  const viewH = VIEW_HEIGHT / camera.scale;
  const targetX = ship.x - viewW / 2;
  const targetY = ship.y - viewH / 2;
  const ease = 1 - Math.pow(0.001, dt);
  camera.x += (targetX - camera.x) * ease;
  camera.y += (targetY - camera.y) * ease;
  camera.x = Math.max(0, Math.min(WORLD_WIDTH - viewW, camera.x));
  camera.y = Math.max(0, Math.min(WORLD_HEIGHT - viewH, camera.y));
}

// updatePlaying runs one step of the run: fly, scan, salvage, dock, tick the clock.
function updatePlaying(dt) {
  const inFlare = updateShip(ship, input.keys, dt, world);
  if (inFlare && !run.flareWarned) {
    run.flareWarned = true;
    addLog(run, 'WARNING: Emberstar flare zone — fuel burning fast. Pull away.');
    playWarningBuzz(sound);
    setNotice('FLARE ZONE — FUEL BURNING FAST');
  }
  if (ship.thrusting) spawnThrustParticles(particles, ship);
  if (shotThrust) {
    ship.thrusting = true;
    spawnThrustParticles(particles, ship);
  }
  updateParticles(particles, dt);

  if (scan.active && scan.site && !shotHoldScan) {
    scan.progress += dt / scan.seconds;
    if (scan.progress >= 1) {
      const site = finishScan(system, run, scan);
      playDiscoverySting(sound);
      if (site.kind === 'cache') setNotice(`${site.name.toUpperCase()} CHARTED`);
    }
  }
  if (salvageOp.active && salvageOp.site) {
    salvageOp.progress += dt / salvageOp.seconds;
    if (salvageOp.progress >= 1) {
      const site = salvageOp.site;
      const value = finishSalvage(run, salvageOp);
      spawnSalvageParticles(particles, site.x, site.y);
      playSalvageChime(sound);
      void value;
    }
  }

  if (wasPressed(input, 'Space')) {
    unlockSound(sound);
    const problem = startScan(ship, system, run, scan);
    if (problem) setNotice(problem);
    else playScanPing(sound);
  }
  if (wasPressed(input, 'KeyE')) {
    unlockSound(sound);
    const stationHere = dockedAt(ship, system);
    if (stationHere) {
      const problem = refuelAtStation(ship, run);
      setNotice(problem ?? 'TANK FULL — 50 SALVAGE PAID');
      if (!problem) playSalvageChime(sound);
    } else {
      const maw = findSite(system, 'maw');
      const nearMaw = maw && distanceBetween(ship.x, ship.y, maw.x, maw.y) < maw.radius + 90 && maw.scanned;
      if (nearMaw) {
        const problem = siphonFromGiant(ship, run);
        setNotice(problem ?? 'SIPHON COMPLETE — TANK FULL, FREE');
        if (!problem) playSalvageChime(sound);
      } else {
        const problem = startSalvage(ship, system, run, salvageOp);
        if (problem) setNotice(problem);
      }
    }
  }

  const click = consumeClick(input);
  if (click) {
    unlockSound(sound);
    const worldX = click.x / camera.scale + camera.x;
    const worldY = click.y / camera.scale + camera.y;
    let picked = null;
    let pickedGap = Infinity;
    for (const site of visibleSites(system)) {
      const gap = distanceBetween(worldX, worldY, site.x, site.y) - site.radius;
      if (gap < 30 && gap < pickedGap) {
        picked = site;
        pickedGap = gap;
      }
    }
    if (picked) {
      navTarget = picked;
      setNotice(`ROUTE CHARTED — ${picked.name.toUpperCase()}`);
    } else {
      navTarget = null;
    }
  }

  const outcome = updateRunClock(run, ship, dt, QUOTA_SALVAGE);
  if (outcome) {
    phase = 'summary';
    if (outcome === 'complete') playDiscoverySting(sound);
    else playWarningBuzz(sound);
  }
  if (noticeTimer > 0) noticeTimer -= dt;
  updateCamera(dt);
}

// drawPlaying paints the run: space, sites, ship, HUD and panels.
function drawPlaying() {
  ctx.save();
  drawStarfield(ctx, camera, system.starfield, time);
  ctx.scale(camera.scale, camera.scale);
  ctx.translate(-camera.x, -camera.y);
  drawStar(ctx, system.star, STAR_HAZARD_RADIUS, time);
  for (const site of visibleSites(system)) drawPlanet(ctx, site, time);
  drawNavLine(ctx, ship, navTarget);
  drawScanRing(ctx, scan, time);
  drawSalvageRing(ctx, salvageOp);
  drawParticles(ctx, particles);
  drawShip(ctx, ship, time);
  drawSiteLabels(ctx, visibleSites(system));
  ctx.restore();

  drawHud(ctx, ship, run);
  drawLogPanel(ctx, run);
  drawMinimap(ctx, system, ship, world);
  // The site card and the controls belong to live play, not to the run summary.
  if (phase === 'playing') {
    const nearby = nearestSiteInRange(ship, system, SCAN_RANGE);
    const stationHere = dockedAt(ship, system);
    drawSitePanel(ctx, stationHere ?? nearby, ship, run);
    drawHintBar(ctx);
  }
  if (noticeTimer > 0) {
    ctx.fillStyle = '#ffe08a';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(notice, VIEW_WIDTH / 2, 78);
  }
}

// drawFrame paints the current phase.
function drawFrame() {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (phase === 'title') {
    drawStarfield(ctx, camera, system.starfield, time);
    ctx.save();
    ctx.scale(camera.scale, camera.scale);
    ctx.translate(-camera.x, -camera.y);
    drawStar(ctx, system.star, STAR_HAZARD_RADIUS, time);
    for (const site of visibleSites(system)) drawPlanet(ctx, site, time);
    drawShip(ctx, ship, time);
    ctx.restore();
    drawTitleScreen(ctx);
  } else if (phase === 'summary') {
    drawPlaying();
    drawSummaryScreen(ctx, run);
  } else {
    drawPlaying();
  }
}

// frame is the loop: advance time, update the phase, paint.
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0);
  lastTimestamp = timestamp;
  time += dt;

  if (phase === 'title') {
    camera.x = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, ship.x - VIEW_WIDTH / 2));
    camera.y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, ship.y - VIEW_HEIGHT / 2));
    if (wasPressed(input, 'Enter') || wasPressed(input, 'NumpadEnter') || input.anyKey) {
      if (input.anyKey) {
        unlockSound(sound);
        phase = 'playing';
        resetRun();
        clearPresses(input);
      }
    }
    const click = consumeClick(input);
    if (click) {
      unlockSound(sound);
      phase = 'playing';
      resetRun();
      clearPresses(input);
    }
  } else if (phase === 'playing') {
    updatePlaying(dt);
  } else if (phase === 'summary') {
    updateParticles(particles, dt);
    if (wasPressed(input, 'KeyR')) {
      phase = 'title';
      resetRun();
      clearPresses(input);
    }
    const click = consumeClick(input);
    if (click) {
      phase = 'title';
      resetRun();
      clearPresses(input);
    }
  }
  drawFrame();
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  applyShot(shot);
} else {
  addLog(run, 'LAUNCH: Runner cleared Harborlight. The Reach is open.');
  addLog(run, `CONTRACT: lift ${QUOTA_SALVAGE} salvage before the clock runs out.`);
}
requestAnimationFrame(frame);
