// starfield.js — the painted sky: layered nebula wisps and a three-depth starfield.
// Everything is drawn once into offscreen canvases so the frame loop stays cheap.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEBULA_WISPS = [
  // x, y, radius, colour, alpha — teal and violet dominate, amber warms the star side.
  [180, 90, 260, '64, 224, 208', 0.16],
  [700, 70, 300, '124, 92, 255', 0.17],
  [560, 420, 320, '38, 140, 220', 0.15],
  [120, 400, 240, '255, 170, 80', 0.10],
  [820, 300, 220, '255, 120, 180', 0.09],
  [400, 200, 380, '90, 60, 200', 0.12],
  [60, 230, 180, '40, 200, 170', 0.10],
  [760, 450, 200, '255, 190, 90', 0.08],
];

export function paintNebula(width, height) {
  const sky = document.createElement('canvas');
  sky.width = width; sky.height = height;
  const g = sky.getContext('2d');
  const base = g.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, '#0a1030');
  base.addColorStop(0.45, '#0d1440');
  base.addColorStop(1, '#060a24');
  g.fillStyle = base;
  g.fillRect(0, 0, width, height);
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, rgb, alpha] of NEBULA_WISPS) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    grad.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.45})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // A faint galactic dust band sweeping diagonally.
  g.save();
  g.translate(width / 2, height / 2);
  g.rotate(-0.42);
  const band = g.createLinearGradient(0, -90, 0, 90);
  band.addColorStop(0, 'rgba(180,200,255,0)');
  band.addColorStop(0.5, 'rgba(180,200,255,0.07)');
  band.addColorStop(1, 'rgba(180,200,255,0)');
  g.fillStyle = band;
  g.fillRect(-width, -90, width * 2, 180);
  g.restore();
  g.globalCompositeOperation = 'source-over';
  return sky;
}

export function makeStarLayers(width, height, seed) {
  const rand = mulberry32(seed * 7919 + 13);
  const layers = [];
  const counts = [150, 90, 45];
  const sizes = [1, 1.6, 2.4];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    for (let i = 0; i < counts[layer]; i++) {
      const warm = rand() > 0.78;
      stars.push({
        x: rand() * width,
        y: rand() * height,
        r: sizes[layer] * (0.6 + rand() * 0.8),
        phase: rand() * Math.PI * 2,
        colour: warm ? '#ffd9a0' : (rand() > 0.5 ? '#cfe8ff' : '#ffffff'),
      });
    }
    layers.push(stars);
  }
  return layers;
}

export function drawStarfield(ctx, sky, layers, time, driftX, driftY, width, height) {
  ctx.drawImage(sky, 0, 0);
  const depths = [0.4, 0.9, 1.7];
  for (let layer = 0; layer < layers.length; layer++) {
    const ox = -driftX * depths[layer];
    const oy = -driftY * depths[layer];
    for (const star of layers[layer]) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.colour;
      let x = (star.x + ox) % width; if (x < 0) x += width;
      let y = (star.y + oy) % height; if (y < 0) y += height;
      ctx.beginPath(); ctx.arc(x, y, star.r, 0, Math.PI * 2); ctx.fill();
      if (layer === 2 && star.r > 2.1) {
        ctx.globalAlpha = twinkle * 0.35;
        ctx.fillRect(x - star.r * 3, y - 0.5, star.r * 6, 1);
        ctx.fillRect(x - 0.5, y - star.r * 3, 1, star.r * 6);
      }
    }
  }
  ctx.globalAlpha = 1;
}
