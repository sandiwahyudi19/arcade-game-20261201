// EMBERFALL's rules: the player ship, falling embers and enemies, waves,
// scoring, combos, lives and the nova bomb. World holds no drawing and no
// input handling — step(dt, move, sfx) advances it one frame, and render.js
// draws whatever state it finds. `step` returns a bitmask of events so the
// caller can react (wave cleared, player hit, game over) without reading
// every field.
import { COMBO, EMBER, ENEMY, FIELD, PLAYER, WAVE } from './config.js';
import { makeRandom, randomSeed } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1 << 0;
export const EVENT_OVER = 1 << 1;
export const EVENT_WAVE_CLEAR = 1 << 2;
export const EVENT_NOVA = 1 << 3;

export const STEP = 1 / 60;

/** A falling thing: an ember to catch, or an enemy to shoot or dodge. */
function makeFaller(kind, x, y, speed, random) {
  const def = kind === 'ember' ? EMBER : ENEMY[kind];
  return {
    kind,
    x,
    y,
    radius: def.radius,
    hp: kind === 'ember' ? 1 : def.hp,
    points: kind === 'ember' ? def.points : def.points,
    speed,
    wobble: random.range(0, Math.PI * 2),
    wobbleSpeed: random.range(1.2, 2.6),
    wobbleAmp: kind === 'weaver' ? random.range(50, 90) : random.range(12, 30),
    spin: random.range(-1.5, 1.5),
    angle: 0,
    active: true,
  };
}

export class World {
  constructor(seed = randomSeed()) {
    this.random = makeRandom(seed);
    this.reset();
  }

  reset() {
    this.state = {
      score: 0,
      best: 0,
      lives: PLAYER.startLives,
      wave: 1,
      comboStep: 0,
      nova: PLAYER.startNova,
      time: 0,
      // The ship starts low and centred, nose up.
      player: {
        x: FIELD.width / 2,
        y: FIELD.height * 0.78,
        radius: PLAYER.radius,
        invulnerableUntil: 0,
        tilt: 0,
      },
      bullets: [],
      fallers: [],
      particles: [],
      floaters: [], // floating "+25" score popups
      shake: 0,
      fireCooldown: 0,
      spawnQueue: 0,
      spawnTimer: 0,
      storm: false,
      stormTimer: 0,
      embersCaught: 0,
      enemiesDown: 0,
    };
    this.stars = [];
    for (let i = 0; i < 90; i += 1) {
      this.stars.push({
        x: this.random.range(0, FIELD.width),
        y: this.random.range(0, FIELD.height),
        size: this.random.range(0.6, 2.2),
        twinkle: this.random.range(0, Math.PI * 2),
      });
    }
    this.beginWave(1);
  }

  get player() {
    return this.state.player;
  }

  /** Points for one catch or kill at the current combo, storm doubled. */
  pointsFor(base) {
    const mult = COMBO.steps[this.state.comboStep] * (this.state.storm ? 2 : 1);
    return base * mult;
  }

  beginWave(n) {
    const s = this.state;
    s.wave = n;
    s.storm = n % WAVE.stormEvery === 0;
    s.stormTimer = s.storm ? 15 : 0;
    s.spawnQueue = WAVE.baseEnemies + (n - 1) * WAVE.perWaveExtra;
    s.spawnTimer = 0.6;
    s.fallers = s.fallers.filter((f) => f.kind === 'ember');
  }

  spawnGap() {
    return Math.max(WAVE.spawnGapMin, WAVE.spawnGapStart - (this.state.wave - 1) * WAVE.spawnGapStep);
  }

  fallSpeed(base) {
    return base + (this.state.wave - 1) * WAVE.speedStep;
  }

  /** Pick what falls next: storms rain embers, other waves mix enemies in. */
  spawnOne() {
    const s = this.state;
    const x = this.random.range(30, FIELD.width - 30);
    if (s.storm) {
      s.fallers.push(makeFaller('ember', x, -20, this.fallSpeed(EMBER.fallSpeed), this.random));
      return;
    }
    const roll = this.random.next();
    if (roll < 0.42) {
      s.fallers.push(makeFaller('ember', x, -20, this.fallSpeed(EMBER.fallSpeed), this.random));
    } else if (roll < 0.72) {
      s.fallers.push(makeFaller('shard', x, -24, this.fallSpeed(ENEMY.shard.speed), this.random));
    } else if (roll < 0.92) {
      s.fallers.push(makeFaller('weaver', x, -24, this.fallSpeed(ENEMY.weaver.speed), this.random));
    } else {
      s.fallers.push(makeFaller('comet', this.random.pick([40, FIELD.width - 40]), -20, this.fallSpeed(ENEMY.comet.speed), this.random));
    }
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.random.range(0, Math.PI * 2);
      const v = this.random.range(speed * 0.3, speed);
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: this.random.range(0.35, 0.8),
        maxLife: 0.8,
        size: this.random.range(2, 5),
        color,
      });
    }
  }

  floater(x, y, text, color) {
    this.state.floaters.push({ x, y, text, color, life: 0.9 });
  }

  /** The nova bomb: every enemy on screen bursts into points at once. */
  fireNova(sfx) {
    const s = this.state;
    if (s.nova <= 0) return EVENT_NONE;
    s.nova -= 1;
    let gained = 0;
    for (const f of s.fallers) {
      if (!f.active || f.kind === 'ember') continue;
      f.active = false;
      gained += this.pointsFor(f.points);
      this.burst(f.x, f.y, ENEMY[f.kind].color, 14, 260);
    }
    s.score += gained;
    if (gained > 0) this.floater(s.player.x, s.player.y - 40, `NOVA +${gained}`, '#37e6ff');
    s.shake = 14;
    sfx.nova();
    return EVENT_NOVA;
  }

  /** One frame. `move` is { moveX, moveY, pointer, nova } from input.js. */
  step(dt, move, sfx) {
    const s = this.state;
    let events = EVENT_NONE;
    s.time += dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 30);

    // --- the ship -----------------------------------------------------------
    const p = s.player;
    const px = p.x;
    const py = p.y;
    if (move.moveX !== 0 || move.moveY !== 0) {
      p.x += move.moveX * PLAYER.speed * dt;
      p.y += move.moveY * PLAYER.speed * dt;
      p.tilt = move.moveX * 0.35;
    } else if (move.pointer.active && (move.pointer.down || move.pointer.x !== px || move.pointer.y !== py)) {
      // Mouse and touch steer by gliding toward the pointer.
      const dx = move.pointer.x - p.x;
      const dy = move.pointer.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const stepLen = Math.min(dist, PLAYER.speed * 1.15 * dt);
        p.x += (dx / dist) * stepLen;
        p.y += (dy / dist) * stepLen;
        p.tilt = Math.max(-0.4, Math.min(0.4, (dx / dist) * 0.4));
      }
    } else {
      p.tilt *= 0.9;
    }
    p.x = Math.max(p.radius, Math.min(FIELD.width - p.radius, p.x));
    p.y = Math.max(90, Math.min(FIELD.height - p.radius - 8, p.y));

    // --- auto-fire ----------------------------------------------------------
    s.fireCooldown -= dt;
    if (s.fireCooldown <= 0) {
      s.fireCooldown = PLAYER.fireInterval;
      s.bullets.push({ x: p.x - 8, y: p.y - 18, vy: -PLAYER.bulletSpeed, active: true });
      s.bullets.push({ x: p.x + 8, y: p.y - 18, vy: -PLAYER.bulletSpeed, active: true });
      sfx.shoot();
    }
    if (move.nova) events |= this.fireNova(sfx);

    // --- spawning -----------------------------------------------------------
    if (s.storm) {
      s.stormTimer -= dt;
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        s.spawnTimer = 0.22;
        this.spawnOne();
      }
      if (s.stormTimer <= 0) {
        s.storm = false;
        s.spawnQueue = 0;
      }
    } else if (s.spawnQueue > 0) {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        s.spawnTimer = this.spawnGap();
        s.spawnQueue -= 1;
        this.spawnOne();
      }
    }

    // --- bullets -------------------------------------------------------------
    for (const b of s.bullets) {
      if (!b.active) continue;
      b.y += b.vy * dt;
      if (b.y < -10) b.active = false;
    }

    // --- fallers: drift down, wobble, spin ----------------------------------
    for (const f of s.fallers) {
      if (!f.active) continue;
      f.y += f.speed * dt;
      f.wobble += f.wobbleSpeed * dt;
      f.angle += f.spin * dt;
      f.x += Math.sin(f.wobble) * f.wobbleAmp * dt;
      if (f.kind === 'comet') f.x += (f.x < FIELD.width / 2 ? 1 : -1) * 60 * dt;
      if (f.y > FIELD.height + 30) {
        f.active = false;
        if (f.kind === 'ember') s.comboStep = 0; // a missed ember breaks the combo
      }
    }

    // --- bullets vs fallers ----------------------------------------------------
    for (const b of s.bullets) {
      if (!b.active) continue;
      for (const f of s.fallers) {
        if (!f.active || f.kind === 'ember') continue;
        const dx = b.x - f.x;
        const dy = b.y - f.y;
        if (dx * dx + dy * dy < (f.radius + 4) * (f.radius + 4)) {
          b.active = false;
          f.hp -= 1;
          this.burst(b.x, b.y, ENEMY[f.kind].color, 4, 160);
          if (f.hp <= 0) {
            f.active = false;
            s.enemiesDown += 1;
            const gained = this.pointsFor(f.points);
            s.score += gained;
            this.floater(f.x, f.y, `+${gained}`, ENEMY[f.kind].color);
            this.burst(f.x, f.y, ENEMY[f.kind].color, 18, 300);
            sfx.explode();
          }
          break;
        }
      }
    }

    // --- player vs fallers ------------------------------------------------------
    const vulnerable = s.time > p.invulnerableUntil;
    for (const f of s.fallers) {
      if (!f.active) continue;
      const dx = p.x - f.x;
      const dy = p.y - f.y;
      const rr = p.radius + f.radius - 4;
      if (dx * dx + dy * dy >= rr * rr) continue;
      if (f.kind === 'ember') {
        f.active = false;
        s.embersCaught += 1;
        const gained = this.pointsFor(EMBER.points);
        s.score += gained;
        s.comboStep = Math.min(COMBO.steps.length - 1, s.comboStep + 1);
        this.floater(f.x, f.y, `+${gained}`, EMBER.color);
        this.burst(f.x, f.y, EMBER.color, 10, 200);
        sfx.collect(s.comboStep);
      } else if (vulnerable) {
        f.active = false;
        s.lives -= 1;
        s.comboStep = 0;
        s.shake = 16;
        p.invulnerableUntil = s.time + PLAYER.invulnerableSeconds;
        this.burst(p.x, p.y, '#ff3b6b', 26, 340);
        this.burst(f.x, f.y, ENEMY[f.kind].color, 14, 260);
        sfx.hit();
        events |= EVENT_HIT;
        if (s.lives <= 0) {
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    // --- particles and floaters -------------------------------------------------
    for (const pt of s.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
    }
    s.particles = s.particles.filter((pt) => pt.life > 0);
    for (const fl of s.floaters) {
      fl.life -= dt;
      fl.y -= 42 * dt;
    }
    s.floaters = s.floaters.filter((fl) => fl.life > 0);
    s.bullets = s.bullets.filter((b) => b.active);
    s.fallers = s.fallers.filter((f) => f.active);

    // --- wave cleared? ------------------------------------------------------------
    if (!s.storm && s.spawnQueue === 0 && s.fallers.every((f) => f.kind === 'ember') && s.fallers.length === 0) {
      s.score += WAVE.clearBonus;
      if (s.wave % 3 === 0) s.nova = Math.min(5, s.nova + 1);
      sfx.waveClear();
      events |= EVENT_WAVE_CLEAR;
      this.beginWave(s.wave + 1);
    }
    return events;
  }
}
