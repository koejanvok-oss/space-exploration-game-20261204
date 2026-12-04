// Veyl Reach — Salvage Runner: the few sounds the game makes.
// One job: tiny WebAudio blips for scan, salvage and discovery — no audio files.

// makeSound returns a small synth that stays silent until the player acts.
export function makeSound() {
  return { context: null, enabled: true };
}

// unlockSound creates the audio context on the first gesture (browsers require one).
export function unlockSound(sound) {
  if (sound.context) return;
  try {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (AudioContextClass) sound.context = new AudioContextClass();
  } catch {
    sound.context = null;
  }
}

// playTone sounds one note: a sine or triangle blip that slides between frequencies.
function playTone(sound, fromHz, toHz, seconds, type, gainValue) {
  if (!sound.context || !sound.enabled) return;
  try {
    const now = sound.context.currentTime;
    const oscillator = sound.context.createOscillator();
    const gain = sound.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(fromHz, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    oscillator.connect(gain);
    gain.connect(sound.context.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  } catch {
    // Sound is garnish: a failed blip never stops the game.
  }
}

// playScanPing is the sweep that answers: a rising ping.
export function playScanPing(sound) {
  playTone(sound, 520, 940, 0.35, 'sine', 0.12);
}

// playSalvageChime is the cargo clink: two notes, low then high.
export function playSalvageChime(sound) {
  playTone(sound, 660, 660, 0.12, 'triangle', 0.12);
  setTimeout(() => playTone(sound, 990, 990, 0.18, 'triangle', 0.12), 90);
}

// playDiscoverySting is the find that lands: three notes climbing.
export function playDiscoverySting(sound) {
  playTone(sound, 440, 440, 0.14, 'triangle', 0.12);
  setTimeout(() => playTone(sound, 554, 554, 0.14, 'triangle', 0.12), 110);
  setTimeout(() => playTone(sound, 659, 880, 0.3, 'triangle', 0.12), 220);
}

// playWarningBuzz is the low buzz when the star's glare bites.
export function playWarningBuzz(sound) {
  playTone(sound, 180, 120, 0.4, 'sawtooth', 0.07);
}
