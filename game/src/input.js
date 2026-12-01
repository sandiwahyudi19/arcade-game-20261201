// Keyboard, mouse and touch input for EMBERFALL, kept in one place. The game
// reads a plain object each frame: { moveX, moveY, nova, pause, mute, anyKey,
// pointer } — no event handling leaks into world.js or render.js.
//
// Controls: arrows or WASD to fly, mouse move to steer, touch drag to fly,
// Space / click / double-tap for the nova bomb, P or Esc to pause, M to mute,
// Enter to start or restart.
import { FIELD } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointer = { x: FIELD.width / 2, y: FIELD.height * 0.78, active: false, down: false };
    this.novaQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.anyKeyQueued = false;
    this.touchMode = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
      if (event.repeat) return;
      this.keys.add(event.key.toLowerCase());
      this.anyKeyQueued = true;
      if (event.key === ' ') this.novaQueued = true;
      if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') this.pauseQueued = true;
      if (event.key === 'm' || event.key === 'M') this.muteQueued = true;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
      this.pointer.y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
      this.pointer.active = true;
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.touchMode = event.pointerType === 'touch';
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
      this.pointer.y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
      this.pointer.active = true;
      this.pointer.down = true;
      this.anyKeyQueued = true;
    });
    canvas.addEventListener('pointerup', () => {
      this.pointer.down = false;
    });
    canvas.addEventListener('dblclick', () => {
      this.novaQueued = true;
    });
    // A plain click (mouse) fires the nova too, so mouse-only players can bomb.
    canvas.addEventListener('click', (event) => {
      if (event.detail === 1) this.novaQueued = true;
    });
  }

  /** The frame's input, and clears the one-shot queues. */
  read() {
    let moveX = 0;
    let moveY = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) moveX -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) moveX += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) moveY -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) moveY += 1;
    const out = {
      moveX,
      moveY,
      pointer: { ...this.pointer },
      nova: this.novaQueued,
      pause: this.pauseQueued,
      mute: this.muteQueued,
      anyKey: this.anyKeyQueued,
      enter: this.keys.has('enter'),
      touchMode: this.touchMode,
    };
    this.novaQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.anyKeyQueued = false;
    return out;
  }
}
