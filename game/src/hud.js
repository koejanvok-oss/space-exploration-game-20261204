// hud.js — the cartographer's instruments: brass-and-teal panels, resource bars,
// the route forecast card, the discovery log, banners and the end-of-light summary.

import { MAP_W } from './star-map.js';
import { stamp } from './discovery-log.js';

export const PANEL_X = MAP_W;
export const PANEL_W = 400;
const INK = '#0a1028';
const BRASS = '#e8c574';
const TEAL = '#7ff0dc';
const PALE = '#dbeafe';
const SERIF = 'Georgia, "Times New Roman", serif';
const MONO = 'ui-monospace, Menlo, Consolas, monospace';

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 12, 32, 0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(232, 197, 116, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  // Corner ticks, like a chart plate.
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  const t = 9;
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * t, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * t);
    ctx.stroke();
  }
}

function rule(ctx, x, y, w) {
  ctx.strokeStyle = 'rgba(232, 197, 116, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
}

function bar(ctx, x, y, w, frac, colour, label, value) {
  ctx.font = `10px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(219, 234, 254, 0.85)';
  ctx.fillText(label, x, y - 3);
  ctx.textAlign = 'right';
  ctx.fillStyle = colour;
  ctx.fillText(value, x + w, y - 3);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 9);
  ctx.strokeStyle = 'rgba(232, 197, 116, 0.4)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 8);
  ctx.textAlign = 'left';
}

export function fmtClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function drawTopBar(ctx, state) {
  panelBox(ctx, 10, 8, 430, 44);
  ctx.textAlign = 'left';
  ctx.fillStyle = BRASS;
  ctx.font = `15px ${SERIF}`;
  ctx.fillText('LAST LIGHT CARTOGRAPHER', 22, 27);
  ctx.fillStyle = PALE;
  ctx.font = `10px ${MONO}`;
  const objective = state.objective && !state.objective.done
    ? `OBJECTIVE: chart the comet in ${fmtClock(state.objective.left)} (+150)`
    : `Chart ${state.winTarget} sites before the star fades`;
  ctx.fillText(objective, 22, 43);
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAL;
  ctx.font = `bold 15px ${MONO}`;
  ctx.fillText(`${state.score} pts`, 428, 28);
  ctx.font = `9px ${MONO}`;
  ctx.fillStyle = 'rgba(219,234,254,0.8)';
  ctx.fillText('CHART POINTS', 428, 42);
}

export function drawSidePanel(ctx, state) {
  const x = PANEL_X;
  ctx.fillStyle = INK;
  ctx.fillRect(x, 0, PANEL_W, 480);
  const grad = ctx.createLinearGradient(x, 0, x + PANEL_W, 480);
  grad.addColorStop(0, 'rgba(124, 92, 255, 0.10)');
  grad.addColorStop(1, 'rgba(64, 224, 208, 0.06)');
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, PANEL_W, 480);
  ctx.strokeStyle = 'rgba(232, 197, 116, 0.6)';
  ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, 480); ctx.stroke();

  const ix = x + 16;
  const iw = PANEL_W - 32;
  let y = 14;
  ctx.textAlign = 'left';
  ctx.fillStyle = BRASS;
  ctx.font = `16px ${SERIF}`;
  ctx.fillText('SECTOR CHART — THE DYING STAR', ix, y + 12);
  y += 26;
  rule(ctx, ix, y, iw);
  y += 16;
  const fuelColour = state.fuel < 20 ? '#ff8a7a' : state.fuel < 40 ? '#ffd98a' : TEAL;
  bar(ctx, ix, y, iw, state.fuel / 100, fuelColour, 'FUEL', `${Math.round(state.fuel)}%${state.ship.skimming ? '  ▲ SKIMMING' : ''}`);
  y += 28;
  const charted = state.sites.filter((s) => s.charted).length;
  bar(ctx, ix, y, iw, charted / state.sites.length, BRASS, 'CHART', `${charted}/${state.sites.length} sites · ${Math.round((charted / state.sites.length) * 100)}%`);
  y += 28;
  const lightColour = state.lightLeft < 45 ? '#ff8a7a' : '#ffd98a';
  bar(ctx, ix, y, iw, state.lightLeft / state.lightTotal, lightColour, 'LIGHT REMAINING', `${fmtClock(state.lightLeft)} until dark`);
  y += 26;
  if (state.ship.skimming || state.ship.heat > 4) {
    bar(ctx, ix, y, iw, state.ship.heat / 100, '#ff9a5c', 'CORONA HEAT', `${Math.round(state.ship.heat)}% — refuelling`);
    y += 26;
  }
  ctx.font = `10px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(219,234,254,0.9)';
  const drive = state.burnFactor < 1 ? 'drive tuned (−25% burn)' : 'drive standard';
  const outside = state.outsideLight ? ' · BEYOND LIGHT: fuel draining' : '';
  ctx.fillText(`${drive}${outside}`, ix, y + 4);
  y += 14;
  rule(ctx, ix, y, iw);
  y += 10;

  // Route forecast card.
  panelBox(ctx, ix, y, iw, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = BRASS;
  ctx.font = `12px ${SERIF}`;
  ctx.fillText('ROUTE FORECAST', ix + 10, y + 18);
  const route = state.route;
  if (route.target && route.forecast) {
    const f = route.forecast;
    ctx.font = `11px ${MONO}`;
    ctx.fillStyle = PALE;
    ctx.fillText(`→ ${route.target.name}  (${Math.round(f.dist)}u)`, ix + 10, y + 36);
    ctx.fillText(`fuel needed −${f.fuelNeeded.toFixed(0)}%  ·  arrive with ${Math.max(0, f.fuelOnArrival).toFixed(0)}%`, ix + 10, y + 53);
    ctx.fillText(`ETA ${fmtClock(f.eta)}  ·  light on arrival ${fmtClock(f.lightLeftOnArrival)}`, ix + 10, y + 70);
    ctx.fillStyle = f.tone === 'good' ? '#8affc4' : f.tone === 'warn' ? '#ffd98a' : '#ff8a7a';
    ctx.font = `bold 11px ${MONO}`;
    ctx.fillText(f.verdict, ix + 10, y + 88);
    ctx.fillStyle = 'rgba(219,234,254,0.85)';
    ctx.font = `10px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(route.confirmed ? 'COURSE SET — flying' : 'ENTER: set course', ix + iw - 10, y + 88);
    ctx.textAlign = 'left';
  } else {
    ctx.font = `11px ${MONO}`;
    ctx.fillStyle = 'rgba(219,234,254,0.8)';
    ctx.fillText('Click any site on the chart to', ix + 10, y + 40);
    ctx.fillText('plot a course and read its cost.', ix + 10, y + 57);
    ctx.fillText('Skim the corona ring to refuel.', ix + 10, y + 80);
  }
  y += 116;

  // Discovery log.
  ctx.fillStyle = BRASS;
  ctx.font = `12px ${SERIF}`;
  ctx.fillText('DISCOVERY LOG', ix, y + 4);
  y += 12;
  rule(ctx, ix, y, iw);
  y += 8;
  const visible = state.log.entries.slice(-8);
  ctx.font = `10.5px ${MONO}`;
  ctx.textAlign = 'left';
  for (const entry of visible) {
    const colour = entry.tone === 'good' ? '#8affc4'
      : entry.tone === 'warn' ? '#ffb37a'
      : entry.tone === 'scan' ? TEAL : PALE;
    const lines = wrapText(ctx, entry.text, iw - 54).slice(0, 2);
    ctx.fillStyle = 'rgba(232,197,116,0.9)';
    ctx.fillText(entry.stamp, ix, y + 10);
    ctx.fillStyle = colour;
    lines.forEach((line, i) => ctx.fillText(line, ix + 54, y + 10 + i * 13));
    y += lines.length * 13 + 5;
    if (y > 424) break;
  }

  // Controls footer.
  const cy = 480 - 34;
  rule(ctx, ix, cy - 8, iw);
  ctx.textAlign = 'left';
  ctx.font = `10px ${MONO}`;
  ctx.fillStyle = 'rgba(219,234,254,0.92)';
  ctx.fillText('W thrust · A/D turn · S brake · SPACE scan', ix, cy + 6);
  ctx.fillText('E chart site · click site: route · ENTER: fly it · R restart', ix, cy + 20);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawBanner(ctx, state, time) {
  const banner = state.log.banner;
  if (!banner) return;
  const w = 560; const h = 66;
  const x = (MAP_W - w) / 2;
  const slide = Math.min(1, (banner.age || 0) * 4);
  const y = 58 - (1 - slide) * 18;
  panelBox(ctx, x, y, w, h);
  ctx.fillStyle = 'rgba(232, 197, 116, 0.16)';
  ctx.fillRect(x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = BRASS;
  ctx.font = `bold 17px ${SERIF}`;
  ctx.fillText(banner.title, MAP_W / 2, y + 24);
  ctx.fillStyle = PALE;
  ctx.font = `11.5px ${MONO}`;
  const lines = wrapText(ctx, banner.detail, w - 30);
  ctx.fillText(lines[0] || '', MAP_W / 2, y + 42);
  if (lines[1]) ctx.fillText(lines[1], MAP_W / 2, y + 57);
  void time;
}

export function drawNearPrompt(ctx, state) {
  const near = state.nearSite;
  if (!near || state.mode !== 'play') return;
  const ship = state.ship;
  const text = near.charted
    ? `${near.name} — charted ✓`
    : !near.scanned
      ? `${near.name}? Press SPACE to scan it first`
      : `Press E to chart ${near.name} (+${near.points} pts)`;
  ctx.font = `bold 12px ${MONO}`;
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 20;
  const x = Math.max(10, Math.min(MAP_W - w - 10, ship.x - w / 2));
  const y = Math.max(56, ship.y - 58);
  panelBox(ctx, x, y, w, 24);
  ctx.fillStyle = TEAL;
  ctx.fillText(text, x + w / 2, y + 16);
}

export function drawStartScreen(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.55)';
  ctx.fillRect(0, 0, MAP_W, 480);
  const w = 620; const h = 300;
  const x = (MAP_W - w) / 2; const y = 90;
  panelBox(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = BRASS;
  ctx.font = `30px ${SERIF}`;
  ctx.fillText('LAST LIGHT CARTOGRAPHER', MAP_W / 2, y + 52);
  ctx.fillStyle = PALE;
  ctx.font = `13px ${MONO}`;
  const lines = [
    'A star is dying. Its light shrinks by the minute,',
    'and fourteen sites wait in the dark around it.',
    'Chart ten before the light goes out.',
    '',
    'W thrust · A/D turn · S brake · SPACE scan',
    'E chart a scanned site · click a site to plot a route',
    'ENTER flies the route. Skim the corona to refuel —',
    'but watch the heat. Beyond the light, fuel drains.',
    '',
    'Press ENTER or click to launch.',
  ];
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? TEAL : PALE;
    ctx.fillText(line, MAP_W / 2, y + 92 + i * 20);
  });
  void state;
}

export function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.45)';
  ctx.fillRect(0, 0, MAP_W, 480);
  const w = 600; const h = 320;
  const x = (MAP_W - w) / 2; const y = 80;
  panelBox(ctx, x, y, w, h);
  const charted = state.sites.filter((s) => s.charted);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? '#8affc4' : '#ffb37a';
  ctx.font = `28px ${SERIF}`;
  ctx.fillText(state.won ? 'THE CHART IS COMPLETE' : state.endReason, MAP_W / 2, y + 50);
  ctx.fillStyle = PALE;
  ctx.font = `13px ${MONO}`;
  ctx.fillText(state.won
    ? 'Ten sites inked before the light died. The sector will be remembered.'
    : state.endDetail, MAP_W / 2, y + 76);
  const rows = [
    ['Sites charted', `${charted.length} / ${state.sites.length}`],
    ['Chart points', `${state.score}`],
    ['Light remaining', fmtClock(state.lightLeft)],
    ['Fuel remaining', `${Math.round(state.fuel)}%`],
    ['Discoveries logged', `${state.log.entries.length}`],
  ];
  ctx.font = `13px ${MONO}`;
  rows.forEach(([label, value], i) => {
    const ry = y + 112 + i * 26;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(219,234,254,0.85)';
    ctx.fillText(label, x + 90, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = BRASS;
    ctx.fillText(value, x + w - 90, ry);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = PALE;
  ctx.font = `11px ${MONO}`;
  const names = charted.map((s) => s.name).join(' · ') || 'no sites charted';
  const wrapped = wrapText(ctx, names, w - 80);
  wrapped.slice(0, 2).forEach((line, i) => ctx.fillText(line, MAP_W / 2, y + 252 + i * 16));
  ctx.fillStyle = TEAL;
  ctx.font = `bold 13px ${MONO}`;
  ctx.fillText(state.won && !state.continued ? 'C: keep charting for score · R: new sector' : 'Press R or click to chart a new sector', MAP_W / 2, y + h - 18);
  void stamp;
}
