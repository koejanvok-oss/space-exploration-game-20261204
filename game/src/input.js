// input.js — keyboard and mouse state, translated into named intents the game reads.

import { wakeAudio } from './audio.js';

export const keys = {
  thrust: false, left: false, right: false, brake: false,
  scan: false, interact: false, confirm: false, restart: false, continueCharting: false,
};

export const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

const KEYMAP = {
  KeyW: 'thrust', ArrowUp: 'thrust',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyS: 'brake', ArrowDown: 'brake',
  Space: 'scan',
  KeyE: 'interact',
  Enter: 'confirm',
  KeyR: 'restart',
  KeyC: 'continueCharting',
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    const name = KEYMAP[event.code];
    if (!name) return;
    if (event.code === 'Space') event.preventDefault();
    wakeAudio();
    if (!event.repeat) keys[name] = true;
    keys[name + 'Held'] = true;
  });
  window.addEventListener('keyup', (event) => {
    const name = KEYMAP[event.code];
    if (!name) return;
    keys[name] = false;
    keys[name + 'Held'] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    wakeAudio();
    const rect = canvas.getBoundingClientRect();
    mouse.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    mouse.clicked = true;
  });
}

// Edge-triggered intents are consumed once per press; held keys stay readable via *Held.
export function consumeIntent(name) {
  if (keys[name]) { keys[name] = false; return true; }
  return false;
}

export function consumeClick() {
  if (mouse.clicked) { mouse.clicked = false; return { x: mouse.clickX, y: mouse.clickY }; }
  return null;
}
