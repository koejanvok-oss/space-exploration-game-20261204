// star-map.js — the sector: the fading star, its shrinking light, and every site worth reaching.
// Planets are drawn as places: gradient spheres lit from the star, atmosphere glow, surface hints.

import { mulberry32 } from './starfield.js';

export const MAP_W = 880;
export const MAP_H = 480;
export const STAR = { x: 440, y: 238, r: 30, coronaInner: 52, coronaOuter: 96 };

export const SITE_DEFS = [
  // id, name, kind, x, y, radius, palette [lit, mid, shadow, glow], chart points
  ['vesskar', 'Vesskar', 'gas', 612, 108, 27, ['#ffe3b3', '#e8a35c', '#7a4a6e', '#ffcf8a'], 140],
  ['pelagia', 'Pelagia', 'ocean', 196, 120, 21, ['#bdf3ff', '#2ea8d8', '#123a6e', '#7fdcff'], 120],
  ['cindrel', 'Cindrel', 'ember', 300, 330, 19, ['#ffd9a0', '#e05a2b', '#4a1420', '#ff9a5c'], 150],
  ['nivelle', 'Nivelle', 'ice', 128, 300, 19, ['#ffffff', '#a8d8f0', '#3a5a8a', '#cfeeff'], 130],
  ['verdance', 'Verdance', 'jungle', 560, 356, 21, ['#d8ffb0', '#3fae5a', '#14402e', '#9affc4'], 150],
  ['sahrel', 'Sahrel', 'desert', 720, 252, 20, ['#ffeec4', '#d8a04a', '#6e3a1e', '#ffd98a'], 160],
  ['fleet', 'The Hollow Fleet', 'derelict', 250, 196, 16, ['#e8f0ff', '#8aa0b8', '#2a3444', '#bcd4ff'], 180],
  ['ruins', "Cartographers' Vault", 'ruins', 650, 410, 17, ['#ffe9b0', '#c8a24a', '#4a3410', '#ffe28a'], 200],
  ['signal', 'The Repeating Voice', 'signal', 96, 88, 15, ['#d0fff4', '#2fd8c0', '#0e4a44', '#8affec'], 190],
  ['comet', 'Pale Comet Ilex', 'comet', 786, 84, 13, ['#ffffff', '#bfe8ff', '#4a6a9a', '#dff4ff'], 210],
  ['cache-a', 'Drift Cache A', 'cache', 368, 96, 12, ['#fff2c4', '#e8c84a', '#6e5510', '#ffe98a'], 90],
  ['cache-b', 'Far Cache B', 'cache', 806, 386, 12, ['#fff2c4', '#e8c84a', '#6e5510', '#ffe98a'], 170],
  ['observatory', 'Silent Observatory', 'observatory', 150, 420, 15, ['#e6dcff', '#8a7ad8', '#2e2456', '#c4b4ff'], 220],
  ['reef', 'The Amber Reef', 'reef', 796, 168, 16, ['#ffe6c4', '#e88a3a', '#5e2a10', '#ffb37a'], 230],
];

export function buildSector(seed) {
  const rand = mulberry32(seed * 104729 + 7);
  return SITE_DEFS.map(([id, name, kind, x, y, r, palette, points]) => {
    const jx = (rand() - 0.5) * 16;
    const jy = (rand() - 0.5) * 12;
    const hidden = id === 'observatory' || id === 'reef';
    return {
      id, name, kind, r, palette, points,
      x: x + jx, y: y + jy,
      baseX: x + jx, baseY: y + jy,
      hidden, revealed: !hidden,
      scanned: false, charted: false,
      scanNote: scanNoteFor(kind),
      driftPhase: rand() * Math.PI * 2,
    };
  });
}

function scanNoteFor(kind) {
  const notes = {
    gas: 'banded giant, ring system bright', ocean: 'open water, one continent chain',
    ember: 'lava seas, still cooling', ice: 'deep ice, bright polar cap',
    jungle: 'canopy world, river deltas', desert: 'dune seas, old riverbeds',
    derelict: 'cold hulls, one beacon alive', ruins: 'vault geometry, older than the star charts',
    signal: 'a voice repeating every 41 seconds', comet: 'bright tail, fast mover',
    cache: 'sealed fuel pods, full', observatory: 'a dome, lenses still tracking',
    reef: 'amber crystal growths, singing faintly',
  };
  return notes[kind] || 'uncharted';
}

export function lightRadiusAt(lightLeft, lightTotal) {
  const t = Math.max(0, Math.min(1, lightLeft / lightTotal));
  return 118 + 330 * t;
}

export function updateComet(sites, time) {
  const comet = sites.find((s) => s.kind === 'comet');
  if (!comet) return;
  comet.x = comet.baseX + Math.sin(time * 0.11) * 34;
  comet.y = comet.baseY + Math.cos(time * 0.09) * 18;
}

export function drawStarAndLight(ctx, lightRadius, time) {
  const { x, y, r } = STAR;
  // Warm light pool inside the radius.
  const pool = ctx.createRadialGradient(x, y, 0, x, y, lightRadius);
  pool.addColorStop(0, 'rgba(255, 214, 130, 0.20)');
  pool.addColorStop(0.6, 'rgba(255, 190, 100, 0.09)');
  pool.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.arc(x, y, lightRadius, 0, Math.PI * 2); ctx.fill();
  // Corona rays, slowly turning.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.05);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const len = STAR.coronaOuter + Math.sin(time * 2 + i * 1.7) * 10;
    const grad = ctx.createLinearGradient(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * len, Math.sin(a) * len);
    grad.addColorStop(0, 'rgba(255,220,150,0.5)');
    grad.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
  // Corona skim band hint.
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.28)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 6]);
  ctx.beginPath(); ctx.arc(x, y, STAR.coronaOuter, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // Star body.
  const body = ctx.createRadialGradient(x - 8, y - 8, 2, x, y, r + 14);
  body.addColorStop(0, '#fffbe8');
  body.addColorStop(0.35, '#ffe9a8');
  body.addColorStop(0.7, '#ffb84d');
  body.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(x, y, r + 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.fill();
  // The light's edge: a brass cartographer's circle.
  ctx.strokeStyle = 'rgba(232, 197, 116, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([10, 6]);
  ctx.lineDashOffset = -time * 6;
  ctx.beginPath(); ctx.arc(x, y, lightRadius, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // Label sits on the lower-left arc, clear of the top bar and the planets.
  const la = Math.PI * 0.78;
  const lx = x + Math.cos(la) * lightRadius;
  const ly = y + Math.sin(la) * lightRadius;
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  const label = 'LIGHT EDGE — BEYOND THIS, FUEL DRAINS';
  const lw = ctx.measureText(label).width + 14;
  const clx = Math.max(lw / 2 + 6, Math.min(MAP_W - lw / 2 - 6, lx));
  const cly = Math.max(14, Math.min(MAP_H - 12, ly));
  ctx.fillStyle = 'rgba(6, 10, 28, 0.82)';
  ctx.fillRect(clx - lw / 2, cly - 9, lw, 16);
  ctx.strokeStyle = 'rgba(232, 197, 116, 0.5)';
  ctx.strokeRect(clx - lw / 2, cly - 9, lw, 16);
  ctx.fillStyle = 'rgba(255, 230, 170, 0.95)';
  ctx.fillText(label, clx, cly + 3);
}

export function darkenBeyondLight(ctx, lightRadius) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, MAP_W, MAP_H);
  ctx.arc(STAR.x, STAR.y, lightRadius, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(2, 4, 16, 0.42)';
  ctx.fill('evenodd');
  ctx.restore();
}

function planetGradient(ctx, site) {
  const [lit, mid, shadow] = site.palette;
  const dx = STAR.x - site.x; const dy = STAR.y - site.y;
  const len = Math.hypot(dx, dy) || 1;
  const lx = site.x + (dx / len) * site.r * 0.55;
  const ly = site.y + (dy / len) * site.r * 0.55;
  const grad = ctx.createRadialGradient(lx, ly, site.r * 0.1, site.x, site.y, site.r * 1.05);
  grad.addColorStop(0, lit);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, shadow);
  return grad;
}

function drawSurfaceHints(ctx, site, time) {
  const { x, y, r, kind } = site;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  if (kind === 'gas') {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#fff2d8';
    ctx.fillRect(x - r, y - r * 0.55, r * 2, r * 0.22);
    ctx.fillRect(x - r, y + r * 0.05, r * 2, r * 0.3);
    ctx.fillStyle = '#b85c7a';
    ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.34, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else if (kind === 'ocean') {
    ctx.fillStyle = 'rgba(74, 190, 120, 0.85)';
    blob(ctx, x - r * 0.3, y - r * 0.2, r * 0.5);
    blob(ctx, x + r * 0.35, y + r * 0.3, r * 0.38);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.1, y - r * 0.55, r * 0.6, r * 0.14, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'ember') {
    ctx.strokeStyle = '#ffcf5c';
    ctx.lineWidth = 1.6;
    ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = 6;
    crack(ctx, x - r * 0.7, y + r * 0.4, x + r * 0.6, y - r * 0.3);
    crack(ctx, x - r * 0.2, y + r * 0.8, x + r * 0.5, y + r * 0.1);
    ctx.shadowBlur = 0;
  } else if (kind === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.82, r * 0.55, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.88, r * 0.4, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,150,210,0.7)'; ctx.lineWidth = 1.2;
    crack(ctx, x - r * 0.6, y, x + r * 0.4, y + r * 0.3);
  } else if (kind === 'jungle') {
    ctx.fillStyle = 'rgba(20, 110, 60, 0.8)';
    blob(ctx, x - r * 0.35, y + r * 0.25, r * 0.55);
    blob(ctx, x + r * 0.3, y - r * 0.3, r * 0.45);
    ctx.strokeStyle = 'rgba(140, 230, 255, 0.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x - r * 0.8, y - r * 0.1);
    ctx.quadraticCurveTo(x, y + r * 0.3, x + r * 0.8, y - r * 0.2); ctx.stroke();
  } else if (kind === 'desert') {
    ctx.strokeStyle = 'rgba(150, 90, 30, 0.55)'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x, y + i * r * 0.4 + r * 0.5, r * 0.9, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.9, r * 0.3, r * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'reef') {
    ctx.fillStyle = 'rgba(255, 210, 130, 0.9)';
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.4;
      const px = x + Math.cos(a) * r * 0.55; const py = y + Math.sin(a) * r * 0.45;
      ctx.beginPath();
      ctx.moveTo(px, py - 5); ctx.lineTo(px + 3, py + 3); ctx.lineTo(px - 3, py + 3);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  void time;
}

function blob(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.quadraticCurveTo(x - r * 0.4, y - r * 0.9, x + r * 0.3, y - r * 0.5);
  ctx.quadraticCurveTo(x + r, y - r * 0.1, x + r * 0.6, y + r * 0.5);
  ctx.quadraticCurveTo(x, y + r * 0.9, x - r * 0.7, y + r * 0.4);
  ctx.closePath(); ctx.fill();
}

function crack(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo((x1 + x2) / 2 + 3, (y1 + y2) / 2 - 4);
  ctx.lineTo((x1 + x2) / 2 - 2, (y1 + y2) / 2 + 5);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawSpecialSite(ctx, site, time) {
  const { x, y, r, kind } = site;
  if (kind === 'derelict') {
    for (let i = 0; i < 3; i++) {
      const a = time * 0.15 + i * 2.1;
      const hx = x + Math.cos(a) * r * 1.05; const hy = y + Math.sin(a) * r * 0.7;
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(a + 0.8);
      ctx.fillStyle = '#c3d2e6';
      ctx.fillRect(-11, -3.4, 22, 6.8);
      ctx.fillStyle = '#7e93b0';
      ctx.fillRect(-3, -7.5, 6, 15);
      ctx.fillStyle = '#e8f0ff';
      ctx.fillRect(6, -2, 5, 4);
      ctx.restore();
    }
    if (Math.sin(time * 3) > 0.4) {
      ctx.fillStyle = '#ff7a6e';
      ctx.beginPath(); ctx.arc(x + 8, y - 6, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'ruins') {
    ctx.strokeStyle = '#e8c574'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.1;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6);
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'signal') {
    for (let i = 0; i < 3; i++) {
      const rr = ((time * 14 + i * 9) % 27) + 4;
      ctx.strokeStyle = `rgba(110, 255, 230, ${0.75 - rr / 40})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#c8fff4';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'comet') {
    const tail = ctx.createLinearGradient(x, y, x - 74, y + 30);
    tail.addColorStop(0, 'rgba(210,245,255,0.95)');
    tail.addColorStop(0.4, 'rgba(150,215,255,0.45)');
    tail.addColorStop(1, 'rgba(140,200,255,0)');
    ctx.strokeStyle = tail; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 74, y + 30); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 56, y + 20); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const px = x - 12 - i * 11; const py = y + 5 + i * 4.4 + Math.sin(time * 3 + i) * 2;
      ctx.fillStyle = `rgba(210,240,255,${0.75 - i * 0.1})`;
      ctx.beginPath(); ctx.arc(px, py, 2.2 - i * 0.22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,235,255,0.55)';
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,190,240,0.8)';
    ctx.beginPath(); ctx.arc(x + 3, y + 3, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'cache') {
    ctx.fillStyle = '#e8c84a';
    ctx.fillRect(x - 6, y - 9, 12, 18);
    ctx.fillStyle = '#fff2c4';
    ctx.fillRect(x - 6, y - 9, 12, 4);
    ctx.fillStyle = '#6e5510';
    ctx.font = 'bold 9px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('F', x, y + 5);
    ctx.strokeStyle = 'rgba(255, 233, 138, 0.6)';
    ctx.beginPath(); ctx.arc(x, y, r + 3 + Math.sin(time * 2.4) * 1.5, 0, Math.PI * 2); ctx.stroke();
  } else if (kind === 'observatory') {
    ctx.strokeStyle = '#c4b4ff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y + 4, r * 0.8, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - r * 0.8, y + 4); ctx.lineTo(x + r * 0.8, y + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.4); ctx.lineTo(x + r * 0.7, y - r); ctx.stroke();
    ctx.fillStyle = '#e6dcff';
    ctx.beginPath(); ctx.arc(x + r * 0.7, y - r, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

const PLANET_KINDS = new Set(['gas', 'ocean', 'ember', 'ice', 'jungle', 'desert', 'reef']);

export function drawSite(ctx, site, time, highlighted) {
  if (!site.revealed) {
    // A hidden site is only a faint chart smudge until the fleet's fragment reveals it.
    ctx.fillStyle = 'rgba(200, 210, 240, 0.20)';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('· ? ·', site.x, site.y);
    return;
  }
  const { x, y, r } = site;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.1);
  glow.addColorStop(0, hexToRgba(site.palette[3], 0.30));
  glow.addColorStop(1, hexToRgba(site.palette[3], 0));
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, Math.PI * 2); ctx.fill();

  if (PLANET_KINDS.has(site.kind)) {
    ctx.fillStyle = planetGradient(ctx, site);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    drawSurfaceHints(ctx, site, time);
    ctx.strokeStyle = hexToRgba(site.palette[3], 0.75);
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    if (site.kind === 'gas') {
      ctx.strokeStyle = 'rgba(255, 226, 170, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.65, r * 0.42, -0.28, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 197, 116, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.95, r * 0.5, -0.28, 0, Math.PI * 2); ctx.stroke();
    }
  } else {
    // Non-planets get a soft chart disc, not a sphere, so their silhouettes read clearly.
    ctx.fillStyle = hexToRgba(site.palette[1], 0.22);
    ctx.beginPath(); ctx.arc(x, y, r * 0.95, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hexToRgba(site.palette[3], 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r * 0.95, 0, Math.PI * 2); ctx.stroke();
    drawSpecialSite(ctx, site, time);
  }

  if (site.charted) {
    ctx.strokeStyle = '#e8c574'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e8c574';
    ctx.beginPath(); ctx.arc(x + r + 4, y - r - 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#241a04'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + r + 1, y - r - 2); ctx.lineTo(x + r + 3.4, y - r + 0.6); ctx.lineTo(x + r + 7, y - r - 5);
    ctx.stroke();
  } else if (!site.scanned) {
    ctx.fillStyle = 'rgba(220, 235, 255, 0.85)';
    ctx.font = 'bold 11px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', x, y - r - 8);
  }
  if (highlighted) {
    ctx.strokeStyle = 'rgba(127, 240, 220, 0.95)'; ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(x, y, r + 11, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Name plate under the site.
  ctx.font = '11px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  const label = site.scanned || site.charted ? site.name : 'Uncharted signal';
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(6, 10, 28, 0.72)';
  ctx.fillRect(x - w / 2, y + r + 5, w, 15);
  ctx.strokeStyle = 'rgba(232, 197, 116, 0.35)';
  ctx.strokeRect(x - w / 2, y + r + 5, w, 15);
  ctx.fillStyle = site.charted ? '#ffe9a8' : '#dbeafe';
  ctx.fillText(label, x, y + r + 16);
}

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
