// Everything EMBERFALL shows: the neon canyon background, the ship, the
// falling embers and enemies, particles, floating score popups, the HUD
// (score at the top, lives in a corner, wave number) and the title, pause
// and game-over screens. All drawing is plain canvas 2D with glow.
import { COLORS, EMBER, ENEMY, FIELD, HUD, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -6, -6, -14, 0, -7);
  ctx.bezierCurveTo(6, -14, 11, -6, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff3b6b' : 'rgba(255, 59, 107, 0.18)';
  ctx.shadowColor = filled ? '#ff3b6b' : 'transparent';
  ctx.shadowBlur = filled ? 12 : 0;
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, x, y, tilt, invulnerable, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  if (invulnerable && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.35;
  // Engine flame.
  const flame = 14 + Math.sin(time * 32) * 5;
  ctx.beginPath();
  ctx.moveTo(-7, 14);
  ctx.lineTo(0, 14 + flame);
  ctx.lineTo(7, 14);
  ctx.closePath();
  ctx.fillStyle = '#ffb52e';
  ctx.shadowColor = '#ffb52e';
  ctx.shadowBlur = 16;
  ctx.fill();
  // Hull: a swept dart.
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(14, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fillStyle = '#eaf6ff';
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fillStyle = '#37e6ff';
  ctx.shadowBlur = 0;
  ctx.fill();
  // Cockpit.
  ctx.beginPath();
  ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#0b0620';
  ctx.fill();
  ctx.restore();
}

function drawEmber(ctx, f, time) {
  const pulse = 1 + Math.sin(time * 6 + f.wobble) * 0.12;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
  ctx.fillStyle = EMBER.color;
  ctx.shadowColor = EMBER.color;
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, f.radius * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3c4';
  ctx.shadowBlur = 0;
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  ctx.beginPath();
  ctx.moveTo(0, -f.radius);
  ctx.lineTo(f.radius * 0.8, 0);
  ctx.lineTo(0, f.radius);
  ctx.lineTo(-f.radius * 0.8, 0);
  ctx.closePath();
  ctx.fillStyle = ENEMY.shard.color;
  ctx.shadowColor = ENEMY.shard.color;
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -f.radius * 0.5);
  ctx.lineTo(f.radius * 0.4, 0);
  ctx.lineTo(0, f.radius * 0.5);
  ctx.lineTo(-f.radius * 0.4, 0);
  ctx.closePath();
  ctx.fillStyle = '#ffd7e2';
  ctx.shadowBlur = 0;
  ctx.fill();
  ctx.restore();
}

function drawWeaver(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(Math.sin(f.wobble) * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, -f.radius);
  ctx.lineTo(f.radius, f.radius * 0.8);
  ctx.lineTo(-f.radius, f.radius * 0.8);
  ctx.closePath();
  ctx.fillStyle = ENEMY.weaver.color;
  ctx.shadowColor = ENEMY.weaver.color;
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.shadowBlur = 0;
  ctx.fill();
  ctx.restore();
}

function drawComet(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, f.y);
  const tail = 26 + Math.sin(time * 10) * 6;
  const gradient = ctx.createLinearGradient(0, tail, 0, 0);
  gradient.addColorStop(0, 'rgba(55, 230, 255, 0)');
  gradient.addColorStop(1, 'rgba(55, 230, 255, 0.8)');
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(0, tail);
  ctx.lineTo(6, 0);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
  ctx.fillStyle = ENEMY.comet.color;
  ctx.shadowColor = ENEMY.comet.color;
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, f.radius * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#e8fbff';
  ctx.shadowBlur = 0;
  ctx.fill();
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.background = null;
  }

  drawBackground(world) {
    const { ctx } = this;
    if (!this.background) {
      const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
      gradient.addColorStop(0, COLORS.backgroundTop);
      gradient.addColorStop(1, COLORS.backgroundBottom);
      this.background = gradient;
    }
    ctx.fillStyle = this.background;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Faint perspective grid, drifting down slowly for a sense of motion.
    const t = world.state.time;
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    const spacing = 64;
    const offset = (t * 24) % spacing;
    ctx.beginPath();
    for (let y = offset; y < FIELD.height; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
    }
    ctx.stroke();
    // Twinkling stars.
    for (const star of world.stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + star.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = COLORS.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(world, screen, muted) {
    const { ctx } = this;
    const s = world.state;
    ctx.save();
    ctx.textBaseline = 'middle';
    // Lives: hearts in the top-left corner.
    for (let i = 0; i < PLAYER.startLives; i += 1) {
      drawHeart(ctx, 34 + i * 34, 32, 15, i < s.lives);
    }
    // Score: big, at the top centre.
    ctx.textAlign = 'center';
    ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.shadowColor = COLORS.accent;
    ctx.shadowBlur = 12;
    ctx.fillText(String(s.score).padStart(6, '0'), FIELD.width / 2, 30);
    ctx.shadowBlur = 0;
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('SCORE', FIELD.width / 2, 54);
    // Wave: top-right corner.
    ctx.textAlign = 'right';
    ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(s.storm ? `WAVE ${s.wave} — EMBER STORM` : `WAVE ${s.wave}`, FIELD.width - 24, 28);
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText(`BEST ${Math.max(s.best, s.score)}`, FIELD.width - 24, 52);
    // Combo meter under the score.
    if (s.comboStep > 0) {
      const mult = [1, 2, 3, 4, 5, 6, 7, 8][s.comboStep];
      ctx.textAlign = 'center';
      ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.accent;
      ctx.fillText(`COMBO x${mult}`, FIELD.width / 2, 76);
    }
    // Nova charges: bottom-left.
    ctx.textAlign = 'left';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText('NOVA', 24, FIELD.height - 44);
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(84 + i * 26, FIELD.height - 44, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < s.nova ? '#37e6ff' : 'rgba(55, 230, 255, 0.15)';
      ctx.shadowColor = i < s.nova ? '#37e6ff' : 'transparent';
      ctx.shadowBlur = i < s.nova ? 10 : 0;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    // Mute hint, bottom-right.
    ctx.textAlign = 'right';
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.dimText;
    ctx.fillText(muted ? 'M — SOUND OFF' : 'M — SOUND ON · P — PAUSE', FIELD.width - 24, FIELD.height - 24);
    ctx.restore();
  }

  drawWorld(world, screen) {
    const { ctx } = this;
    const s = world.state;
    ctx.save();
    if (s.shake > 0) {
      ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
    }
    // Bullets.
    ctx.fillStyle = '#bff3ff';
    ctx.shadowColor = '#37e6ff';
    ctx.shadowBlur = 10;
    for (const b of s.bullets) {
      ctx.fillRect(b.x - 2.5, b.y - 12, 5, 18);
    }
    ctx.shadowBlur = 0;
    // Falling things.
    for (const f of s.fallers) {
      if (f.kind === 'ember') drawEmber(ctx, f, s.time);
      else if (f.kind === 'shard') drawShard(ctx, f);
      else if (f.kind === 'weaver') drawWeaver(ctx, f);
      else drawComet(ctx, f, s.time);
    }
    // Particles.
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    // Floating score popups.
    ctx.textAlign = 'center';
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    for (const fl of s.floaters) {
      ctx.globalAlpha = Math.max(0, fl.life / 0.9);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
    // The ship, unless the game is over.
    if (screen !== SCREEN_OVER) {
      drawShip(ctx, s.player.x, s.player.y, s.player.tilt, s.time < s.player.invulnerableUntil, s.time);
    }
    ctx.restore();
  }

  drawPanel(ctx, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = COLORS.panel;
    ctx.strokeStyle = COLORS.panelBorder;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawTitle(world, best) {
    const { ctx } = this;
    const s = world.state;
    this.drawPanel(ctx, FIELD.width / 2 - 330, 150, 660, 420);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = COLORS.accent;
    ctx.shadowBlur = 26;
    ctx.fillText('EMBERFALL', FIELD.width / 2, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = '600 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Catch the embers. Dodge the shards. Ride the storm.', FIELD.width / 2, 288);
    ctx.font = '400 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.dimText;
    const lines = [
      'ARROWS / WASD or MOUSE / TOUCH — fly the skiff',
      'Auto-fire is always on — shoot the shards and weavers',
      'SPACE / CLICK — nova bomb (clears the screen)',
      'Embers in a row build your COMBO up to x8',
      'P — pause · M — mute',
    ];
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 336 + i * 28));
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    const blink = Math.floor(s.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO PLAY', FIELD.width / 2, 508);
    if (best > 0) {
      ctx.fillStyle = COLORS.dimText;
      ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 544);
    }
    ctx.restore();
  }

  drawPause() {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 3, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    this.drawPanel(ctx, FIELD.width / 2 - 220, FIELD.height / 2 - 90, 440, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 24);
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '400 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press P or Esc to keep flying', FIELD.width / 2, FIELD.height / 2 + 30);
    ctx.restore();
  }

  drawGameOver(world, best) {
    const { ctx } = this;
    const s = world.state;
    const isBest = s.score >= best && s.score > 0;
    this.drawPanel(ctx, FIELD.width / 2 - 300, 170, 600, 380);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.danger;
    ctx.font = '800 56px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = COLORS.danger;
    ctx.shadowBlur = 22;
    ctx.fillText('GAME OVER', FIELD.width / 2, 258);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 316);
    ctx.fillStyle = COLORS.accent;
    ctx.font = '800 58px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(String(s.score), FIELD.width / 2, 380);
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '400 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Wave reached: ${s.wave}   ·   Embers caught: ${s.embersCaught}   ·   Enemies down: ${s.enemiesDown}`, FIELD.width / 2, 428);
    if (isBest) {
      ctx.fillStyle = COLORS.accent;
      ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('★ NEW BEST SCORE ★', FIELD.width / 2, 466);
    } else {
      ctx.fillStyle = COLORS.dimText;
      ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 466);
    }
    ctx.fillStyle = COLORS.text;
    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
    const blink = Math.floor(s.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO PLAY AGAIN', FIELD.width / 2, 516);
    ctx.restore();
  }

  /** Draw one frame: background, world, HUD, and the screen over it. */
  draw(world, screen, best, muted) {
    this.drawBackground(world);
    this.drawWorld(world, screen);
    this.drawHud(world, screen, muted);
    if (screen === SCREEN_TITLE) this.drawTitle(world, best);
    else if (screen === SCREEN_PAUSE) this.drawPause();
    else if (screen === SCREEN_OVER) this.drawGameOver(world, best);
  }
}
