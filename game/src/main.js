// EMBERFALL — boot and game loop. The world advances on a fixed 1/60 s step
// so the game plays the same on any display; the renderer draws the state
// every animation frame. Screens: title -> play -> (pause) -> game over,
// and back to play on Enter or a click. A ?shot=start|play|storm|end URL
// stages one screenshot scene instead (see shots.js) and draws it once.
import { FIELD } from './config.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';
import { EVENT_HIT, EVENT_OVER, EVENT_WAVE_CLEAR, STEP, World } from './world.js';
import { Renderer, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'emberfall-best';

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const sfx = new Sfx();
const input = new Input(canvas);
const renderer = new Renderer(canvas);

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam >>> 0 : (Date.now() % 0xffffffff);
const world = new World(seed);

let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}
world.state.best = best;

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    world.state.best = best;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode or no storage: the best score just does not persist.
    }
  }
}

// --- screenshot scenes -----------------------------------------------------
// ?shot= stages a real game forward and draws one frozen frame, for the
// screenshots/ the entry hands in. No loop, no sound, no input.
const shotName = params.get('shot');
if (shotName !== null) {
  const staged = stageShot(shotName, world);
  renderer.draw(world, staged.screen, staged.best, true);
} else {
  // --- the live game ---------------------------------------------------------
  let screen = SCREEN_TITLE;
  let last = performance.now();
  let accumulator = 0;

  function startGame() {
    world.reset();
    world.state.best = best;
    screen = SCREEN_PLAY;
    input.read(); // swallow the click or keypress that started the game
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25; // a tab left in the background does not fast-forward

    const inputState = input.read();
    if (inputState.mute) sfx.toggleMute();
    if (inputState.anyKey || inputState.pointer.down) sfx.unlock();

    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      world.state.time += dt; // the title's blink and the starfield keep moving
      if (inputState.anyKey || inputState.pointer.down || inputState.enter) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (inputState.pause) {
        screen = SCREEN_PAUSE;
      } else {
        accumulator += dt;
        while (accumulator >= STEP) {
          accumulator -= STEP;
          const move = {
            moveX: inputState.moveX,
            moveY: inputState.moveY,
            pointer: inputState.pointer,
            nova: inputState.nova,
          };
          const events = world.step(STEP, move, sfx);
          if (events & EVENT_WAVE_CLEAR) {
            world.floater(world.state.player.x, world.state.player.y - 70, 'WAVE CLEAR  +250', '#ffb52e');
          }
          if (events & EVENT_OVER) {
            screen = SCREEN_OVER;
            saveBest();
            sfx.gameOver();
            break;
          }
        }
      }
    } else if (screen === SCREEN_PAUSE) {
      if (inputState.pause || inputState.anyKey) screen = SCREEN_PLAY;
    }

    renderer.draw(world, screen, best, sfx.muted);
  }

  requestAnimationFrame(frame);
}
