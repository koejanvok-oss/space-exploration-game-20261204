// discovery-log.js — the ship's chart journal: timestamped entries, discovery banners,
// and the effects discoveries have on the next move.

export function makeLog() {
  return { entries: [], banner: null, bannerTimer: 0, bursts: [] };
}

export function stamp(lightLeft) {
  const total = Math.max(0, Math.ceil(lightLeft));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `T-${mm}:${ss}`;
}

export function logEntry(log, lightLeft, text, tone) {
  log.entries.push({ stamp: stamp(lightLeft), text, tone: tone || 'info' });
  if (log.entries.length > 40) log.entries.splice(0, log.entries.length - 40);
}

export function showBanner(log, title, detail, seconds) {
  log.banner = { title, detail, age: 0 };
  log.bannerTimer = seconds || 3.6;
}

export function burstAt(log, x, y, colour) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 26 + Math.random() * 66;
    log.bursts.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.85, maxLife: 0.85, colour,
    });
  }
}

export function stepLog(log, dt) {
  if (log.bannerTimer > 0) {
    log.bannerTimer -= dt;
    if (log.banner) log.banner.age += dt;
    if (log.bannerTimer <= 0) log.banner = null;
  }
  for (let i = log.bursts.length - 1; i >= 0; i--) {
    const p = log.bursts[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.96; p.vy *= 0.96;
    if (p.life <= 0) log.bursts.splice(i, 1);
  }
}

export function drawBursts(ctx, log) {
  for (const p of log.bursts) {
    const t = p.life / p.maxLife;
    ctx.globalAlpha = t;
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, 1 + t * 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// What charting a site does. Returns a summary the caller turns into log + banner + resources.
export function discoveryEffect(site, state) {
  switch (site.kind) {
    case 'derelict': {
      const revealed = state.sites.filter((s) => s.hidden && !s.revealed);
      for (const s of revealed) s.revealed = true;
      return {
        bannerTitle: 'CHART FRAGMENT RECOVERED',
        bannerDetail: 'The Hollow Fleet reveals 2 hidden sites — see the amber marks.',
        logText: 'Hollow Fleet charted. Fragment reveals Silent Observatory + Amber Reef.',
        fuelDelta: 0, bonus: 0, reveal: revealed.map((s) => s.name),
      };
    }
    case 'ruins':
      state.burnFactor = 0.75;
      return {
        bannerTitle: 'DRIVE TUNING FOUND',
        bannerDetail: "The Cartographers' Vault retunes your drive: fuel burn −25% for good.",
        logText: "Vault charted. Drive tuning fitted: fuel burn −25%.",
        fuelDelta: 0, bonus: 0,
      };
    case 'signal':
      state.objective = { kind: 'comet-dash', left: 75, done: false };
      return {
        bannerTitle: 'THE VOICE ANSWERS',
        bannerDetail: 'Timed objective: chart Pale Comet Ilex within 75s for +150 chart points.',
        logText: 'Repeating Voice charted. Objective: reach the comet in 75s (+150).',
        fuelDelta: 0, bonus: 0,
      };
    case 'comet': {
      let bonus = 0;
      let detail = 'Ilex charted — its tail is already fading into the dark.';
      if (state.objective && state.objective.kind === 'comet-dash' && !state.objective.done) {
        bonus = 150;
        state.objective.done = true;
        detail = 'Objective complete: +150 chart points. The voice falls silent, satisfied.';
      }
      return {
        bannerTitle: 'PALE COMET ILEX CHARTED',
        bannerDetail: detail,
        logText: bonus ? 'Comet charted in time. +150 objective bonus.' : 'Comet Ilex charted.',
        fuelDelta: 0, bonus,
      };
    }
    case 'cache': {
      const gain = site.id === 'cache-b' ? 38 : 26;
      return {
        bannerTitle: 'FUEL CACHE CLAIMED',
        bannerDetail: `Sealed pods aboard: +${gain}% fuel. The far road looks possible again.`,
        logText: `${site.name} claimed. +${gain}% fuel.`,
        fuelDelta: gain, bonus: 0,
      };
    }
    default:
      return {
        bannerTitle: `${site.name.toUpperCase()} CHARTED`,
        bannerDetail: `${site.scanNote}. +${site.points} chart points inked onto the sector chart.`,
        logText: `${site.name} charted. +${site.points} pts.`,
        fuelDelta: 0, bonus: 0,
      };
  }
}
