// EMBERFALL — tuning and look. One place holds every number the game runs on,
// so the balance (speeds, spawn rates, points, wave ramp) can be tuned without
// touching the rules in world.js or the drawing in render.js.
export const FIELD = { width: 1280, height: 800 };

// The play field is the whole canvas; the HUD is drawn over the top strip.
export const HUD = { height: 64 };

export const PLAYER = {
  radius: 16,
  speed: 460, // pixels per second
  fireInterval: 0.14, // seconds between auto-fire shots
  bulletSpeed: 720,
  invulnerableSeconds: 2.0,
  startLives: 3,
  startNova: 3,
};

export const ENEMY = {
  shard: { radius: 15, hp: 1, points: 50, speed: 150, color: '#ff3b6b' },
  weaver: { radius: 18, hp: 2, points: 100, speed: 110, color: '#b45cff' },
  comet: { radius: 14, hp: 3, points: 300, speed: 340, color: '#37e6ff' },
};

export const EMBER = {
  radius: 11,
  points: 25,
  fallSpeed: 120,
  color: '#ffb52e',
};

// A wave spawns this many enemies, plus a few more each wave, and the gap
// between spawns shrinks as the waves climb.
export const WAVE = {
  baseEnemies: 10,
  perWaveExtra: 4,
  spawnGapStart: 0.9, // seconds
  spawnGapMin: 0.28,
  spawnGapStep: 0.05,
  speedStep: 12, // extra px/s of fall speed per wave
  clearBonus: 250,
  stormEvery: 5, // every 5th wave is an ember storm: embers only, double points
};

// Combo: each ember caught in a row without letting one fall raises the
// multiplier one step; a missed ember or a hit drops it back to x1.
export const COMBO = { steps: [1, 2, 3, 4, 5, 6, 7, 8] };

export const COLORS = {
  backgroundTop: '#0b0620',
  backgroundBottom: '#160a33',
  grid: 'rgba(120, 90, 255, 0.10)',
  star: 'rgba(255, 255, 255, 0.8)',
  text: '#f4f1ff',
  dimText: '#a99ed6',
  accent: '#ffb52e',
  danger: '#ff3b6b',
  panel: 'rgba(10, 6, 32, 0.82)',
  panelBorder: 'rgba(150, 120, 255, 0.45)',
};
