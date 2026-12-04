// Veyl Reach — Salvage Runner: keyboard and mouse.
// One job: read the player's hands and hand the game a clean state.

import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';

// makeInput returns a fresh input state: held keys, clicks and one-shot presses.
export function makeInput() {
  return {
    keys: { thrust: false, brake: false, left: false, right: false },
    pressed: new Set(),
    mouse: { x: VIEW_WIDTH / 2, y: VIEW_HEIGHT / 2, clicked: false, clickX: 0, clickY: 0 },
    anyKey: false,
  };
}

// bindInput wires the keyboard and mouse to the input state.
export function bindInput(input, canvas) {
  const keyMap = {
    ArrowUp: 'thrust',
    KeyW: 'thrust',
    ArrowDown: 'brake',
    KeyS: 'brake',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
  };

  window.addEventListener('keydown', (event) => {
    const action = keyMap[event.code];
    if (action) {
      input.keys[action] = true;
      event.preventDefault();
    }
    input.pressed.add(event.code);
    input.anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    const action = keyMap[event.code];
    if (action) input.keys[action] = false;
  });

  const readMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW_WIDTH / rect.width;
    const scaleY = VIEW_HEIGHT / rect.height;
    input.mouse.x = (event.clientX - rect.left) * scaleX;
    input.mouse.y = (event.clientY - rect.top) * scaleY;
  };
  canvas.addEventListener('mousemove', readMouse);
  canvas.addEventListener('mousedown', (event) => {
    readMouse(event);
    input.mouse.clicked = true;
    input.mouse.clickX = input.mouse.x;
    input.mouse.clickY = input.mouse.y;
    input.anyKey = true;
  });
}

// wasPressed reports a one-shot key press and clears it, so it fires once.
export function wasPressed(input, code) {
  if (!input.pressed.has(code)) return false;
  input.pressed.delete(code);
  return true;
}

// consumeClick reports a mouse click and clears it, so it fires once.
export function consumeClick(input) {
  if (!input.mouse.clicked) return null;
  input.mouse.clicked = false;
  return { x: input.mouse.clickX, y: input.mouse.clickY };
}

// clearPresses drops any queued one-shot presses (used on state changes).
export function clearPresses(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
  input.anyKey = false;
}
