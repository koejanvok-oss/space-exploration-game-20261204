// boot.js — Last Light Cartographer: chart a sector around a fading star before its light dies.
// Owns the game state, the frame loop, player actions (scan, chart, route, skim) and the
// deterministic screenshot states (?shot=map|discovery|route|end, ?seed=<n>).

import { paintNebula, makeStarLayers, drawStarfield } from './starfield.js';
import { buildSector, drawStarAndLight, darkenBeyondLight, drawSite, updateComet, lightRadiusAt, STAR, MAP_W, MAP_H } from './star-map.js';
import { makeShip, stepShip, drawShip } from './ship.js';
import { makeScanner, fireScan, stepScanner, drawScanner } from './scanner.js';
import { makeRoute, selectRoute, refreshRoute, drawRoute, autopilotInput } from './route-planner.js';
import { makeLog, logEntry, showBanner, burstAt, stepLog, drawBursts, discoveryEffect } from './discovery-log.js';
import { drawTopBar, drawSidePanel, drawBanner, drawNearPrompt, drawStartScreen, drawEndScreen } from './hud.js';
import { attachInput, keys, consumeIntent, consumeClick, mouse } from './input.js';
import { discoveryChime, warningTick, routeConfirm, endSting } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
attachInput(canvas);

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot') || '';

const LIGHT_TOTAL = 300;
const WIN_TARGET = 10;
const THRUST_BURN = 3.4;      // fuel % per second of thrust
const DARK_DRAIN = 1.15;      // extra fuel % per second beyond the light
const SKIM_GAIN = 9;          // fuel % per second inside the corona
const HEAT_RATE = 26;         // heat % per second while skimming
const CHART_RANGE = 58;

function newGame() {
  const state = {
    mode: 'start', time: 0,
    sites: buildSector(seed),
    ship: makeShip(STAR.x - 120, STAR.y + 70, -0.5),
    scanner: makeScanner(),
    route: makeRoute(),
    log: makeLog(),
    fuel: 100, lightLeft: LIGHT_TOTAL, lightTotal: LIGHT_TOTAL,
    score: 0, burnFactor: 1, objective: null,
    nearSite: null, outsideLight: false,
    won: false, continued: false, endReason: '', endDetail: '',
    winTarget: WIN_TARGET, lowFuelWarned: false,
    sky: paintNebula(MAP_W, MAP_H),
    starLayers: makeStarLayers(MAP_W, MAP_H, seed),
  };
  logEntry(state.log, state.lightLeft, 'Chart opened. The star has five minutes of light left.', 'info');
  logEntry(state.log, state.lightLeft, 'Fourteen sites marked. Ten charts will save the sector.', 'info');
  return state;
}

let state = newGame();

function chartSite(site) {
  site.charted = true;
  const effect = discoveryEffect(site, state);
  state.score += site.points + effect.bonus;
  if (effect.fuelDelta) state.fuel = Math.min(100, state.fuel + effect.fuelDelta);
  logEntry(state.log, state.lightLeft, effect.logText, 'good');
  showBanner(state.log, effect.bannerTitle, effect.bannerDetail, 3.6);
  burstAt(state.log, site.x, site.y, site.palette[3]);
  discoveryChime();
  if (state.route.target === site) state.route = makeRoute();
  const charted = state.sites.filter((s) => s.charted).length;
  if (charted >= WIN_TARGET && !state.continued) {
    state.won = true;
    state.mode = 'end';
    endSting(true);
  }
}

function endGame(reason, detail) {
  state.mode = 'end';
  state.won = false;
  state.endReason = reason;
  state.endDetail = detail;
  logEntry(state.log, state.lightLeft, detail, 'warn');
  endSting(false);
}

function findNearSite() {
  let best = null; let bestDist = CHART_RANGE;
  for (const site of state.sites) {
    if (!site.revealed) continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    if (d < bestDist + site.r) { best = site; bestDist = d; }
  }
  return best;
}

function siteAtPoint(x, y) {
  for (const site of state.sites) {
    if (!site.revealed) continue;
    if (Math.hypot(site.x - x, site.y - y) <= site.r + 16) return site;
  }
  return null;
}

function step(dt) {
  state.time += dt;
  stepLog(state.log, dt);
  updateComet(state.sites, state.time);
  // Screenshot staging: keep the discovery burst alive so the still frame catches it.
  if (state.fxSite) {
    state.fxTimer = (state.fxTimer || 0) + dt;
    if (state.fxTimer > 1.3) {
      state.fxTimer = 0;
      burstAt(state.log, state.fxSite.x, state.fxSite.y, '#ffe28a');
    }
  }

  if (state.mode === 'start') {
    if (consumeIntent('confirm') || consumeClick()) {
      state.mode = 'play';
      logEntry(state.log, state.lightLeft, 'Launched. Fly, scan, chart — the light is already shrinking.', 'info');
    }
    return;
  }
  if (state.mode === 'end') {
    if (state.won && !state.continued && consumeIntent('continueCharting')) {
      state.continued = true;
      state.mode = 'play';
      logEntry(state.log, state.lightLeft, 'Chart complete — flying on for the remaining sites.', 'good');
      return;
    }
    if (consumeIntent('restart') || consumeClick()) {
      const sky = state.sky; const layers = state.starLayers;
      state = newGame();
      state.sky = sky; state.starLayers = layers;
      state.mode = 'play';
    }
    return;
  }

  // --- play ---
  state.lightLeft -= dt;
  if (state.objective && !state.objective.done) {
    state.objective.left -= dt;
    if (state.objective.left <= 0) {
      state.objective.done = true;
      logEntry(state.log, state.lightLeft, 'The comet outran the voice. Objective missed — chart on.', 'warn');
    }
  }

  // Clicks: plot routes.
  const click = consumeClick();
  if (click && click.x < MAP_W) {
    const site = siteAtPoint(click.x, click.y);
    if (site && !site.charted) {
      selectRoute(state.route, state, site);
      logEntry(state.log, state.lightLeft, `Course plotted to ${site.scanned ? site.name : 'an uncharted signal'}: −${state.route.forecast.fuelNeeded.toFixed(0)}% fuel.`, 'info');
    }
  }
  if (consumeIntent('confirm') && state.route.target) {
    state.route.confirmed = true;
    routeConfirm();
    logEntry(state.log, state.lightLeft, `Course set for ${state.route.target.scanned ? state.route.target.name : 'the uncharted signal'}.`, 'info');
  }

  // Steering: manual input cancels the autopilot.
  const manual = keys.thrustHeld || keys.leftHeld || keys.rightHeld || keys.brakeHeld;
  let input = { thrust: !!keys.thrustHeld, left: !!keys.leftHeld, right: !!keys.rightHeld, brake: !!keys.brakeHeld };
  if (manual && state.route.confirmed) state.route.confirmed = false;
  if (!manual) {
    const auto = autopilotInput(state.route, state.ship);
    if (auto) input = auto;
  }
  stepShip(state.ship, input, dt);

  // Fuel, light and heat.
  const lightRadius = lightRadiusAt(state.lightLeft, state.lightTotal);
  const starDist = Math.hypot(state.ship.x - STAR.x, state.ship.y - STAR.y);
  state.outsideLight = starDist > lightRadius;
  if (state.ship.thrusting) state.fuel -= THRUST_BURN * state.burnFactor * dt;
  if (state.outsideLight) state.fuel -= DARK_DRAIN * dt;
  if (state.ship.skimming) {
    state.fuel = Math.min(100, state.fuel + SKIM_GAIN * dt);
    state.ship.heat = Math.min(100, state.ship.heat + HEAT_RATE * dt);
    if (state.ship.heat >= 100) {
      state.fuel -= 6;
      state.ship.heat = 55;
      state.ship.vx += ((state.ship.x - STAR.x) / (starDist || 1)) * 90;
      state.ship.vy += ((state.ship.y - STAR.y) / (starDist || 1)) * 90;
      logEntry(state.log, state.lightLeft, 'Corona flare! Heat vented, −6% fuel. Skim in shorter passes.', 'warn');
      warningTick();
    }
  } else {
    state.ship.heat = Math.max(0, state.ship.heat - 16 * dt);
  }
  if (state.fuel < 20 && !state.lowFuelWarned) {
    state.lowFuelWarned = true;
    logEntry(state.log, state.lightLeft, 'Fuel under 20%. Skim the corona or find a cache.', 'warn');
    warningTick();
  }
  if (state.fuel > 35) state.lowFuelWarned = false;

  // Scan and chart.
  if (consumeIntent('scan')) fireScan(state.scanner, state);
  stepScanner(state.scanner, state, dt);
  state.nearSite = findNearSite();
  if (consumeIntent('interact') && state.nearSite) {
    const site = state.nearSite;
    if (site.charted) {
      logEntry(state.log, state.lightLeft, `${site.name} is already inked on the chart.`, 'info');
    } else if (!site.scanned) {
      logEntry(state.log, state.lightLeft, 'Too dark to chart blind — press SPACE to scan it first.', 'warn');
      warningTick();
    } else {
      chartSite(site);
    }
  }

  refreshRoute(state.route, state);
  if (state.route.target && state.route.target.charted) state.route = makeRoute();

  // Endings.
  if (state.mode === 'play') {
    if (state.fuel <= 0) {
      state.fuel = 0;
      endGame('STRANDED IN THE DARK', 'The tanks ran dry between sites. The chart ends where the fuel did.');
    } else if (state.lightLeft <= 0) {
      state.lightLeft = 0;
      endGame('THE LIGHT IS GONE', 'The star faded with sites still uncharted. The sector keeps its secrets.');
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const lightRadius = lightRadiusAt(state.lightLeft, state.lightTotal);
  drawStarfield(ctx, state.sky, state.starLayers, state.time, state.ship.x * 0.02, state.ship.y * 0.02, MAP_W, MAP_H);
  drawStarAndLight(ctx, lightRadius, state.time);
  drawRoute(ctx, state.route, state.ship, state.time);
  const hovered = siteAtPoint(mouse.x, mouse.y);
  for (const site of state.sites) {
    drawSite(ctx, site, state.time, site === hovered || site === state.route.target || site === state.nearSite);
  }
  darkenBeyondLight(ctx, lightRadius);
  drawScanner(ctx, state.scanner, state.sites);
  drawBursts(ctx, state.log);
  drawShip(ctx, state.ship, state.time);
  drawTopBar(ctx, state);
  drawNearPrompt(ctx, state);
  drawBanner(ctx, state, state.time);
  drawSidePanel(ctx, state);
  if (state.mode === 'start') drawStartScreen(ctx, state);
  if (state.mode === 'end') drawEndScreen(ctx, state);
}

// --- deterministic screenshot states -------------------------------------------------

function seedShot(name) {
  const byId = (id) => state.sites.find((s) => s.id === id);
  const mark = (id, scanned, charted) => { const s = byId(id); s.scanned = scanned; s.charted = charted; };
  state.mode = 'play';
  if (name === 'map') {
    state.lightLeft = 222; state.fuel = 68; state.score = 760;
    mark('pelagia', true, true); mark('cache-a', true, true); mark('vesskar', true, true);
    mark('fleet', true, true); mark('verdance', true, false); mark('sahrel', true, false);
    mark('cindrel', true, false); mark('nivelle', true, false);
    byId('observatory').revealed = true; byId('reef').revealed = true;
    state.ship = makeShip(508, 146, -0.62);
    state.ship.vx = 88; state.ship.vy = -52; state.ship.thrusting = true;
    for (let i = 0; i < 26; i++) {
      state.ship.trail.push({ x: 508 - i * 3.4, y: 146 + i * 2.1, vx: -30, vy: 18, life: 0.55 - i * 0.014, maxLife: 0.55 });
    }
    selectRoute(state.route, state, byId('sahrel'));
    state.route.confirmed = true;
    state.scanner.pulse = { x: state.ship.x, y: state.ship.y, r: 118, hit: new Set(['vesskar']) };
    state.scanner.answers.push({ siteId: 'vesskar', timer: 1.8 });
    state.log.entries = [];
    logEntry(state.log, 285, 'Pelagia charted. +120 pts.', 'good');
    logEntry(state.log, 262, 'Scan: Vesskar — banded giant, ring system bright; worth 140 pts.', 'scan');
    logEntry(state.log, 244, 'Hollow Fleet charted. Fragment reveals 2 hidden sites.', 'good');
    logEntry(state.log, 231, 'Scan: Sahrel — dune seas, old riverbeds; worth 160 pts.', 'scan');
    logEntry(state.log, 222, 'Course set for Sahrel: −11% fuel, light holds.', 'info');
  } else if (name === 'discovery') {
    state.lightLeft = 168; state.fuel = 54; state.score = 1180; state.burnFactor = 0.75;
    mark('pelagia', true, true); mark('vesskar', true, true); mark('fleet', true, true);
    mark('cache-a', true, true); mark('verdance', true, true); mark('ruins', true, true);
    mark('sahrel', true, false); mark('cindrel', true, false); mark('signal', true, false);
    byId('observatory').revealed = true; byId('reef').revealed = true;
    const ruins = byId('ruins');
    state.ship = makeShip(ruins.x - 34, ruins.y - 26, 0.7);
    state.ship.vx = 24; state.ship.vy = 16;
    state.nearSite = ruins;
    state.fxSite = ruins;
    burstAt(state.log, ruins.x, ruins.y, '#ffe28a');
    showBanner(state.log, 'DRIVE TUNING FOUND', "The Cartographers' Vault retunes your drive: fuel burn −25% for good.", 30);
    state.log.entries = [];
    logEntry(state.log, 210, 'Verdance charted. +150 pts.', 'good');
    logEntry(state.log, 188, 'Scan: Cartographers\' Vault — vault geometry, older than the charts.', 'scan');
    logEntry(state.log, 168, "Vault charted. Drive tuning fitted: fuel burn −25%.", 'good');
    logEntry(state.log, 168, 'Far Cache B now in reach on a single tank.', 'info');
  } else if (name === 'route') {
    state.lightLeft = 196; state.fuel = 41; state.score = 890;
    mark('pelagia', true, true); mark('vesskar', true, true); mark('fleet', true, true);
    mark('cache-b', true, false); mark('sahrel', true, false); mark('comet', true, false);
    mark('signal', true, true);
    state.objective = { kind: 'comet-dash', left: 52, done: false };
    state.ship = makeShip(STAR.x + 62, STAR.y - 48, -0.9);
    state.ship.vx = 30; state.ship.vy = -58; state.ship.thrusting = true;
    state.ship.skimming = true; state.ship.heat = 46;
    for (let i = 0; i < 20; i++) {
      state.ship.trail.push({ x: state.ship.x - i * 2.2, y: state.ship.y + i * 3.1, vx: -12, vy: 30, life: 0.5 - i * 0.016, maxLife: 0.5 });
    }
    selectRoute(state.route, state, byId('cache-b'));
    state.log.entries = [];
    logEntry(state.log, 240, 'Repeating Voice charted. Objective: reach the comet in 75s.', 'good');
    logEntry(state.log, 214, 'Fuel under 20% warned — turned back to skim the corona.', 'warn');
    logEntry(state.log, 196, 'Skimming stellar wind: fuel climbing, heat 46%.', 'scan');
    logEntry(state.log, 196, 'Course plotted to Far Cache B — read the forecast.', 'info');
  } else if (name === 'end') {
    state.lightLeft = 74; state.fuel = 33; state.score = 1960;
    const done = ['pelagia', 'vesskar', 'fleet', 'cache-a', 'verdance', 'ruins', 'sahrel', 'cindrel', 'signal', 'comet', 'cache-b'];
    for (const id of done) mark(id, true, true);
    mark('nivelle', true, false); mark('reef', true, false);
    byId('observatory').revealed = true; byId('reef').revealed = true;
    state.ship = makeShip(560, 300, -0.4);
    state.won = true; state.mode = 'end';
    state.log.entries = [];
    logEntry(state.log, 288, 'Pelagia charted. +120 pts.', 'good');
    logEntry(state.log, 264, 'Hollow Fleet charted. Fragment reveals 2 hidden sites.', 'good');
    logEntry(state.log, 231, 'Vesskar charted. +140 pts.', 'good');
    logEntry(state.log, 205, "Vault charted. Drive tuning fitted: fuel burn −25%.", 'good');
    logEntry(state.log, 178, 'Repeating Voice charted. Objective: reach the comet in 75s.', 'good');
    logEntry(state.log, 150, 'Sahrel charted beyond the light. +160 pts.', 'good');
    logEntry(state.log, 121, 'Cindrel charted. +150 pts.', 'good');
    logEntry(state.log, 96, 'Comet charted in time. +150 objective bonus.', 'good');
    logEntry(state.log, 80, 'Far Cache B claimed. +38% fuel.', 'good');
    logEntry(state.log, 74, 'Eleventh site inked. The chart is complete.', 'good');
  }
}

if (shot) seedShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
