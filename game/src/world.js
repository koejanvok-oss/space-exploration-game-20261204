// Veyl Reach — Salvage Runner: the star system itself.
// One job: the star, the sites worth reaching, and what each one hides.
// Every name, place and discovery here is original to this game.

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
} from './config.js';

// makeStarfield lays out the background stars once, so the sky is stable run to run.
export function makeStarfield(count, width, height) {
  const stars = [];
  let seed = 1337;
  const nextRandom = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: nextRandom() * width,
      y: nextRandom() * height,
      size: 0.6 + nextRandom() * 1.9,
      twinkle: nextRandom() * Math.PI * 2,
      tint: nextRandom() < 0.12 ? '#ffd9a0' : nextRandom() < 0.24 ? '#a8c8ff' : '#ffffff',
    });
  }
  return stars;
}

// buildSystem returns a fresh system: the star, the charted sites and the hidden caches
// that only a discovery can reveal.
export function buildSystem() {
  const star = {
    id: 'emberstar',
    name: 'Emberstar',
    kind: 'star',
    x: 2600,
    y: 1800,
    radius: 150,
  };

  const sites = [
    {
      id: 'harborlight',
      name: 'Harborlight Station',
      kind: 'station',
      x: 820,
      y: 1800,
      radius: 46,
      salvage: 0,
      color: '#9fd8ff',
      detail: 'Charter depot',
      scanned: false,
      salvaged: false,
      discovery: 'Harborlight refuels a docked runner for 50 salvage. The Charter keeps the lights on.',
      effect: 'refuel',
    },
    {
      id: 'ferrum',
      name: 'Ferrum-9',
      kind: 'planet',
      x: 1500,
      y: 1100,
      radius: 64,
      salvage: 120,
      color: '#c96f3f',
      detail: 'Rust-red forge world',
      scanned: false,
      salvaged: false,
      discovery: 'Old mining rigs still run their drills. Salvage here pays +25%.',
      effect: 'rich',
    },
    {
      id: 'reef',
      name: 'Glimmer Reef',
      kind: 'asteroids',
      x: 2150,
      y: 800,
      radius: 70,
      salvage: 180,
      color: '#b8c4d4',
      detail: 'Shattered belt, bright ore',
      scanned: false,
      salvaged: false,
      discovery: 'A cache beacon blinks in the reef dust. A hidden drift cache is marked on the chart.',
      effect: 'revealCache',
      cacheId: 'drift-cache',
    },
    {
      id: 'choir',
      name: 'The Pale Choir',
      kind: 'derelict',
      x: 3050,
      y: 950,
      radius: 78,
      salvage: 260,
      color: '#c9b8e8',
      detail: 'Silent fleet, nine hulls',
      scanned: false,
      salvaged: false,
      discovery: 'The fleet logs warn of Emberstar flare season: keep clear of the star. A manifest bonus is aboard.',
      effect: 'bonus',
      bonusSalvage: 40,
    },
    {
      id: 'maw',
      name: "Veyl's Maw",
      kind: 'gasgiant',
      x: 3800,
      y: 1600,
      radius: 110,
      salvage: 200,
      color: '#e8b45a',
      detail: 'Banded giant, storm scoops',
      scanned: false,
      salvaged: false,
      discovery: 'Storm scoops work here. Siphon one free full tank from the giant, once.',
      effect: 'siphon',
    },
    {
      id: 'spire',
      name: 'Ashen Spire',
      kind: 'moon',
      x: 3300,
      y: 2500,
      radius: 58,
      salvage: 240,
      color: '#8a8f98',
      detail: 'Volcanic moon, shielded vault',
      scanned: false,
      salvaged: false,
      discovery: 'A heat-shielded vault sits under the ash. Salvage here pays double.',
      effect: 'double',
    },
    {
      id: 'garden',
      name: 'The Quiet Garden',
      kind: 'planet',
      x: 2200,
      y: 2650,
      radius: 72,
      salvage: 300,
      color: '#7fc98a',
      detail: 'Terraformed ruin, overgrown',
      scanned: false,
      salvaged: false,
      discovery: 'A seed vault, intact. The Charter pays double for garden relics.',
      effect: 'double',
    },
    {
      id: 'kestrel',
      name: 'Wreck of the Kestrel',
      kind: 'derelict',
      x: 1200,
      y: 2600,
      radius: 66,
      salvage: 350,
      color: '#d4a0a0',
      detail: 'Capital wreck, split hull',
      scanned: false,
      salvaged: false,
      discovery: "The Kestrel's manifest marks one last cache, buried in the dark between the lanes.",
      effect: 'revealCache',
      cacheId: 'manifest-cache',
    },
  ];

  const caches = [
    {
      id: 'drift-cache',
      name: 'Drift Cache',
      kind: 'cache',
      x: 3050,
      y: 2100,
      radius: 26,
      salvage: 150,
      color: '#ffe08a',
      detail: 'Hidden supply pod',
      scanned: false,
      salvaged: false,
      hidden: true,
      discovery: 'A supply pod, sealed and full. 150 salvage, no questions asked.',
      effect: 'none',
    },
    {
      id: 'manifest-cache',
      name: 'Manifest Cache',
      kind: 'cache',
      x: 1850,
      y: 1500,
      radius: 26,
      salvage: 200,
      color: '#ffe08a',
      detail: 'The Kestrel’s last pod',
      scanned: false,
      salvaged: false,
      hidden: true,
      discovery: 'The manifest was right. 200 salvage, stowed where no scanner looks.',
      effect: 'none',
    },
  ];

  return {
    star,
    sites,
    caches,
    starfield: makeStarfield(420, WORLD_WIDTH, WORLD_HEIGHT),
  };
}

// findSite returns the charted site or cache with this id, or null.
export function findSite(system, id) {
  return system.sites.find((site) => site.id === id)
    ?? system.caches.find((cache) => cache.id === id)
    ?? null;
}

// visibleSites lists every site the chart shows: charted sites plus revealed caches.
export function visibleSites(system) {
  return [...system.sites, ...system.caches.filter((cache) => !cache.hidden)];
}

// siteSalvageValue works out what a site is really worth once its discovery applies.
export function siteSalvageValue(site) {
  if (site.effect === 'double') return site.salvage * 2;
  if (site.effect === 'rich') return Math.round(site.salvage * 1.25);
  return site.salvage;
}
