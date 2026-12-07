// audio.js — small WebAudio bleeps: scan ping, discovery chime, warning tick, engine hush.
// The context is created on the first input so browsers never block it.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
}

export function scanPing() { tone(880, 0.35, 'sine', 0.5, 1320); }
export function scanAnswer() { tone(1175, 0.18, 'triangle', 0.35); setTimeout(() => tone(1568, 0.22, 'triangle', 0.3), 90); }
export function discoveryChime() {
  tone(659, 0.25, 'triangle', 0.4);
  setTimeout(() => tone(880, 0.3, 'triangle', 0.4), 110);
  setTimeout(() => tone(1319, 0.45, 'sine', 0.35), 230);
}
export function warningTick() { tone(196, 0.12, 'square', 0.18); }
export function routeConfirm() { tone(523, 0.14, 'triangle', 0.3, 784); }
export function endSting(win) {
  if (win) { discoveryChime(); setTimeout(() => tone(1760, 0.6, 'sine', 0.3), 380); }
  else { tone(330, 0.7, 'sawtooth', 0.22, 110); }
}
