// The screenshot scenes behind ?shot=start|play|storm|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (chase the lowest ember, sidestep a shard closing in
// from above), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { FIELD } from './config.js';
import { EVENT_OVER, STEP } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const STORM_SECONDS = 12; // inside the 15 s storm, so the frame still says EMBER STORM
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** A no-op sound object: the screenshot scenes never make a sound. */
const silentSfx = {
  shoot() {},
  collect() {},
  explode() {},
  hit() {},
  nova() {},
  waveClear() {},
  gameOver() {},
};

/**
 * Where the autopilot wants to be: the lowest ember's x, unless a shard or
 * weaver is closing in from above, in which case the far side of it.
 * `dodge` false makes a careless pilot that flies straight into trouble —
 * that is the end scene.
 */
function autopilotTarget(state, dodge) {
  const p = state.player;
  if (dodge) {
    for (const f of state.fallers) {
      if (!f.active || f.kind === 'ember') continue;
      const dy = p.y - f.y;
      if (dy > 0 && dy < 260 && Math.abs(f.x - p.x) < 70) {
        return f.x < p.x ? p.x + 160 : p.x - 160;
      }
    }
  }
  let ember = null;
  for (const f of state.fallers) {
    if (f.active && f.kind === 'ember' && (ember === null || f.y > ember.y)) ember = f;
  }
  if (ember !== null) return ember.x;
  return FIELD.width / 2;
}

function autopilotMove(state, dodge) {
  const p = state.player;
  const target = autopilotTarget(state, dodge);
  const dx = target - p.x;
  if (dx > 14) return { moveX: 1, moveY: 0 };
  if (dx < -14) return { moveX: -1, moveY: 0 };
  return { moveX: 0, moveY: 0 };
}

/** Run the world forward `seconds` at the fixed step with the autopilot. */
function playForward(world, seconds, dodge) {
  let events = 0;
  for (let t = 0; t < seconds; t += SAMPLE) {
    const move = autopilotMove(world.state, dodge);
    events = world.step(SAMPLE, { ...move, pointer: { active: false }, nova: false }, silentSfx);
    if (events & EVENT_OVER) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Names: start, play, storm, end; anything else is
 * start. The storm scene fast-forwards to wave 5's ember storm.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'storm') {
    world.beginWave(5);
    playForward(world, STORM_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    playForward(world, END_LIMIT_SECONDS, false);
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  playForward(world, START_SECONDS, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
