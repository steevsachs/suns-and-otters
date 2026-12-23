import { drawText } from './text.js';
import { glowSprite } from './canvas.js';

const TAU = Math.PI * 2;
const CONFETTI_COLORS = ['#ff5f9e', '#ffe14a', '#5fd4ff', '#6ee07a', '#b98cff', '#ff9f43'];
const RAINBOW = ['#ff5f9e', '#ff9f43', '#ffe14a', '#6ee07a', '#5fd4ff', '#b98cff'];

const random = (min, max) => min + Math.random() * (max - min);
const pick = (items) => items[Math.floor(Math.random() * items.length)];

export class Effects {
  constructor(atlas, width, height) {
    this.atlas = atlas;
    this.width = width;
    this.height = height;
    this.particles = [];
    this.texts = [];
    this.beams = [];
    this.shots = [];
    this.rings = [];
    this.gems = [];
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this.shakeAmount = 0;
    this.time = 0;
    this.gemTarget = { x: 30, y: 8 };
    this.onGemCollected = () => {};
  }

  clear() {
    this.particles = [];
    this.texts = [];
    this.beams = [];
    this.shots = [];
    this.rings = [];
    this.gems = [];
    this.flashAlpha = 0;
    this.shakeAmount = 0;
  }

  get shakeOffset() {
    if (this.shakeAmount <= 0.05) return { x: 0, y: 0 };
    return { x: Math.round(random(-1, 1) * this.shakeAmount), y: Math.round(random(-1, 1) * this.shakeAmount) };
  }

  shake(amount) {
    this.shakeAmount = Math.max(this.shakeAmount, amount);
  }

  flash(alpha = 0.6, color = '#ffffff') {
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
    this.flashColor = color;
  }

  addParticle(particle) {
    this.particles.push({ vx: 0, vy: 0, gravity: 0, drag: 0, rotation: 0, spin: 0, scale: 1, grow: 0, age: 0, alpha: 1, ...particle });
  }

  puff(x, y, count = 5, size = 1) {
    for (let i = 0; i < count; i++) {
      const a = random(0, TAU);
      const speed = random(15, 45) * size;
      this.addParticle({ kind: 'sprite', sprite: pick([this.atlas.items.puff, this.atlas.items.puffSmall]), x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, drag: 3, life: random(0.35, 0.6), scale: size, grow: 0.8 });
    }
  }

  sparkles(x, y, count, { colors = ['#ffffff', '#ffe14a'], speed = 70, life = 0.6, gravity = 60 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = random(0, TAU);
      const v = random(speed * 0.3, speed);
      this.addParticle({ kind: 'dot', color: pick(colors), size: pick([1, 1, 2]), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gravity, drag: 1.5, life: random(life * 0.6, life), glow: true });
    }
  }

  stars(x, y, count, speed = 90) {
    const sprites = [this.atlas.items.star, this.atlas.items.starPink, this.atlas.items.starBlue];
    for (let i = 0; i < count; i++) {
      const a = random(0, TAU);
      const v = random(speed * 0.4, speed);
      this.addParticle({ kind: 'sprite', sprite: pick(sprites), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, gravity: 120, drag: 1, life: random(0.6, 1), spin: random(-6, 6) });
    }
  }

  hearts(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.addParticle({ kind: 'sprite', sprite: this.atlas.items.heart, x: x + random(-6, 6), y, vx: random(-20, 20), vy: random(-60, -30), drag: 1, life: random(0.7, 1.1), scale: 1 });
    }
  }

  confetti(count = 60) {
    for (let i = 0; i < count; i++) {
      this.addParticle({
        kind: 'confetti',
        color: pick(CONFETTI_COLORS),
        x: random(0, this.width),
        y: random(-40, -5),
        vx: random(-20, 20),
        vy: random(40, 110),
        spin: random(-8, 8),
        rotation: random(0, TAU),
        drag: 0.3,
        life: random(2, 3.4),
        size: pick([2, 3]),
      });
    }
  }

  ring(x, y, maxRadius, color = '#ffffff', life = 0.45) {
    this.rings.push({ x, y, maxRadius, color, life, max: life });
  }

  beam(x0, y0, x1, y1, life = 0.35) {
    this.beams.push({ x0, y0, x1, y1, life, max: life });
  }

  spawnGems(x, y, count) {
    for (let i = 0; i < count; i++) {
      const a = random(0, TAU);
      const v = random(40, 90);
      this.gems.push({ sprite: pick(this.atlas.items.gems), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, homing: random(0.35, 0.6) });
    }
  }

  floatText(text, x, y, { style = 'plain', scale = 1, life = 0.9, vy = -24, pop = true, delay = 0 } = {}) {
    this.texts.push({ text, x, y, style, scale, life, max: life, vy, pop, delay });
  }

  shoot({ fromX, fromY, toX, toY, duration, sprite, fanfare }) {
    this.shots.push({ fromX, fromY, toX, toY, duration, age: 0, sprite, fanfare });
    if (fanfare >= 3) this.beam(fromX, fromY, toX, toY, duration + 0.15);
  }

  explode(x, y, fanfare) {
    this.puff(x, y, 3 + fanfare * 2, 1 + fanfare * 0.15);
    this.sparkles(x, y, 6 + fanfare * 6, { colors: fanfare >= 2 ? RAINBOW : ['#ffffff', '#ffe14a', '#ffb3d1'], speed: 60 + fanfare * 25 });
    if (fanfare >= 1) this.stars(x, y, fanfare * 2);
    if (fanfare >= 2) {
      this.ring(x, y, 18 + fanfare * 6, fanfare >= 3 ? '#fff6a0' : '#ffffff');
      this.hearts(x, y, fanfare - 1);
    }
    if (fanfare >= 1) this.spawnGems(x, y, fanfare === 3 ? 4 : fanfare);
    this.addParticle({ kind: 'glow', color: fanfare >= 3 ? '#fff2a0' : '#ffffff', x, y, life: 0.3, size: 24 + fanfare * 10 });
    this.shake(fanfare >= 3 ? 2.5 : fanfare >= 2 ? 1.2 : 0);
  }

  splat(x, y) {
    this.addParticle({ kind: 'sprite', sprite: this.atlas.items.splat, x, y, life: 0.6, scale: 1.3 });
    this.sparkles(x, y, 10, { colors: ['#ff4545', '#ff8080'], speed: 80, gravity: 200 });
  }

  update(dt) {
    this.time += dt;
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 8);

    for (const p of this.particles) {
      p.age += dt;
      p.vy += p.gravity * dt;
      const damping = Math.exp(-p.drag * dt);
      p.vx *= damping;
      p.vy *= damping;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.spin * dt;
      p.scale += p.grow * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);

    for (const t of this.texts) {
      if (t.delay > 0) {
        t.delay -= dt;
        continue;
      }
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= Math.exp(-2 * dt);
    }
    this.texts = this.texts.filter((t) => t.life > 0);

    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const b of this.beams) b.life -= dt;
    this.beams = this.beams.filter((b) => b.life > 0);

    for (const s of this.shots) s.age += dt;
    const landed = this.shots.filter((s) => s.age >= s.duration);
    for (const s of landed) this.sparkles(s.toX, s.toY, 4, { speed: 40 });
    this.shots = this.shots.filter((s) => s.age < s.duration);

    const collected = [];
    for (const g of this.gems) {
      g.age += dt;
      if (g.age < g.homing) {
        const damping = Math.exp(-3 * dt);
        g.vx *= damping;
        g.vy *= damping;
      } else {
        const dx = this.gemTarget.x - g.x;
        const dy = this.gemTarget.y - g.y;
        const d = Math.hypot(dx, dy) || 1;
        const speed = 120 + (g.age - g.homing) * 600;
        g.vx = (dx / d) * speed;
        g.vy = (dy / d) * speed;
        if (d < 8) collected.push(g);
      }
      g.x += g.vx * dt;
      g.y += g.vy * dt;
    }
    if (collected.length) {
      this.gems = this.gems.filter((g) => !collected.includes(g));
      for (const g of collected) {
        this.sparkles(g.x, g.y, 3, { colors: ['#ffffff', '#5fd4ff'], speed: 30, gravity: 0 });
        this.onGemCollected();
      }
    }
  }

  drawWorld(ctx) {
    ctx.save();
    for (const r of this.rings) {
      const t = 1 - r.life / r.max;
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2 * (1 - t) + 0.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.maxRadius * (0.2 + 0.8 * Math.sqrt(t)), 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const b of this.beams) this.drawBeam(ctx, b);
    for (const p of this.particles) this.drawParticle(ctx, p);
    for (const s of this.shots) {
      const t = s.age / s.duration;
      const x = s.fromX + (s.toX - s.fromX) * t;
      const y = s.fromY + (s.toY - s.fromY) * t - Math.sin(t * Math.PI) * 10;
      ctx.globalCompositeOperation = 'lighter';
      const glow = glowSprite(s.fanfare >= 2 ? '#ffe88a' : '#ffffff', 32);
      ctx.drawImage(glow, x - 8, y - 8, 16, 16);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(s.sprite, Math.round(x - s.sprite.width / 2), Math.round(y - s.sprite.height / 2));
    }
    for (const g of this.gems) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glowSprite('#9fe8ff', 32), g.x - 6, g.y - 6, 12, 12);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(g.sprite, Math.round(g.x - 4), Math.round(g.y - 5));
    }
    ctx.restore();
  }

  drawBeam(ctx, b) {
    const t = b.life / b.max;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gradient = ctx.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
    RAINBOW.forEach((color, i) => gradient.addColorStop(i / (RAINBOW.length - 1), color));
    ctx.strokeStyle = gradient;
    ctx.lineCap = 'round';
    ctx.globalAlpha = t * 0.5;
    ctx.lineWidth = 7 * t;
    ctx.beginPath();
    ctx.moveTo(b.x0, b.y0);
    ctx.lineTo(b.x1, b.y1);
    ctx.stroke();
    ctx.globalAlpha = t;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  }

  drawParticle(ctx, p) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = Math.min(1, fade * 1.5) * p.alpha;
    if (p.kind === 'sprite') {
      const w = p.sprite.width * p.scale;
      const h = p.sprite.height * p.scale;
      if (p.spin) {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(Math.round(p.rotation / (Math.PI / 4)) * (Math.PI / 4));
        ctx.drawImage(p.sprite, -w / 2, -h / 2, w, h);
        ctx.restore();
      } else {
        ctx.drawImage(p.sprite, Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h);
      }
    } else if (p.kind === 'dot') {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      if (p.glow) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha *= 0.5;
        ctx.drawImage(glowSprite(p.color, 16), p.x - 3, p.y - 3, 6 + p.size, 6 + p.size);
        ctx.globalCompositeOperation = 'source-over';
      }
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = p.color;
      const w = p.size * Math.abs(Math.cos(p.rotation));
      ctx.fillRect(Math.round(p.x - w / 2), Math.round(p.y), Math.max(1, Math.round(w)), p.size);
    } else if (p.kind === 'glow') {
      ctx.globalCompositeOperation = 'lighter';
      const size = p.size * (0.6 + 0.4 * fade);
      ctx.drawImage(glowSprite(p.color, 64), p.x - size / 2, p.y - size / 2, size, size);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  drawOverlay(ctx) {
    for (const t of this.texts) {
      if (t.delay > 0) continue;
      const age = t.max - t.life;
      const popScale = t.pop ? Math.max(1, 1.6 - age * 4) : 1;
      const scale = Math.max(1, Math.round(t.scale * popScale));
      drawText(ctx, t.text, t.x, t.y, { style: t.style, scale, alpha: Math.min(1, t.life * 3) });
    }
    if (this.flashAlpha > 0) {
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.globalAlpha = 1;
    }
  }
}

const AMBIENT_SPEED = { mist: 0.4, rain: 9, pixels: 0.8, stars: 0.5, embers: -1.1, zzz: -0.5, bats: 1.6, sparkles: 0.6, confetti: 1.4, butterflies: 0.8 };
const AMBIENT_COUNT = { mist: 6, fireflies: 22, snow: 46, petals: 26, leaves: 18, bubbles: 14, pollen: 30, hearts: 16, rain: 60, pixels: 24, stars: 30, embers: 26, zzz: 9, bats: 8, sparkles: 30, confetti: 40, butterflies: 10 };

const BAT_WINGS_UP = [[-1, 0, 3, 2], [-1, -1, 1, 1], [1, -1, 1, 1], [-4, -2, 3, 1], [-2, -1, 1, 1], [2, -1, 1, 1], [2, -2, 3, 1]];
const BAT_WINGS_DOWN = [[-1, 0, 3, 2], [-1, -1, 1, 1], [1, -1, 1, 1], [-4, 1, 3, 1], [-2, 0, 1, 1], [2, 0, 1, 1], [2, 1, 3, 1]];
const BUTTERFLY_OPEN = [[-3, -3, 3, 3], [1, -3, 3, 3], [-2, 0, 2, 2], [1, 0, 2, 2]];
const BUTTERFLY_CLOSED = [[-1, -3, 1, 3], [1, -3, 1, 3], [-1, 0, 1, 1], [1, 0, 1, 1]];
const LETTER_Z = [[0, 0, 3, 1], [1, 1, 1, 1], [0, 2, 3, 1]];

function fillCells(ctx, x, y, scale, cells) {
  for (const [dx, dy, w, h] of cells) ctx.fillRect(Math.round(x) + dx * scale, Math.round(y) + dy * scale, w * scale, h * scale);
}

function drawEmber(ctx, p, time) {
  const flicker = 0.6 + 0.4 * Math.sin(time * 9 + p.phase * 5);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = flicker * (p.near ? 0.45 : 0.8);
  const size = p.size * 4;
  ctx.drawImage(glowSprite(p.color, 32), p.x - size / 2, p.y - size / 2, size, size);
  ctx.globalAlpha = flicker;
  ctx.fillStyle = '#fff2c0';
  ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  ctx.globalCompositeOperation = 'source-over';
}

function drawBat(ctx, p, time) {
  ctx.globalAlpha = p.near ? 0.55 : 0.85;
  ctx.fillStyle = p.color;
  fillCells(ctx, p.x, p.y, p.near ? 2 : 1, Math.sin(time * 14 + p.phase) > 0 ? BAT_WINGS_UP : BAT_WINGS_DOWN);
}

function drawButterfly(ctx, p, time) {
  const scale = p.near ? 2 : 1;
  ctx.globalAlpha = p.near ? 0.6 : 0.9;
  ctx.fillStyle = p.color;
  fillCells(ctx, p.x, p.y, scale, Math.sin(time * 10 + p.phase) > -0.3 ? BUTTERFLY_OPEN : BUTTERFLY_CLOSED);
  ctx.fillStyle = '#3a2a3a';
  fillCells(ctx, p.x, p.y, scale, [[0, -3, 1, 5]]);
}

function drawConfetti(ctx, p) {
  ctx.globalAlpha = p.near ? 0.5 : 0.9;
  ctx.fillStyle = p.color;
  const size = p.near ? 3 : 2;
  const w = Math.max(1, Math.round(size * Math.abs(Math.cos(p.rotation * 3))));
  ctx.fillRect(Math.round(p.x - w / 2), Math.round(p.y), w, size);
}

function drawSleepyZ(ctx, p, time) {
  ctx.globalAlpha = (p.near ? 0.45 : 0.75) * (0.6 + 0.4 * Math.sin(time * 2 + p.phase));
  ctx.fillStyle = p.color;
  fillCells(ctx, p.x, p.y, p.near ? 2 : 1, LETTER_Z);
}

function drawSparkle(ctx, p, time) {
  const twinkle = 0.5 + 0.5 * Math.sin(time * 5 + p.phase * 3);
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const arm = p.near ? 2 : 1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = twinkle * 0.5;
  ctx.drawImage(glowSprite(p.color, 32), x - 4, y - 4, 9, 9);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = twinkle;
  ctx.fillStyle = p.color;
  ctx.fillRect(x, y, 1, 1);
  if (twinkle > 0.55) {
    ctx.fillRect(x - arm, y, arm * 2 + 1, 1);
    ctx.fillRect(x, y - arm, 1, arm * 2 + 1);
  }
}

const AMBIENT_DRAWERS = { embers: drawEmber, bats: drawBat, butterflies: drawButterfly, confetti: drawConfetti, zzz: drawSleepyZ, sparkles: drawSparkle };

export class Ambience {
  constructor(ambient, width, height) {
    this.kind = ambient.kind;
    this.colors = ambient.colors;
    this.width = width;
    this.height = height;
    this.rising = (AMBIENT_SPEED[this.kind] ?? 1) < 0;
    this.particles = Array.from({ length: AMBIENT_COUNT[this.kind] ?? 20 }, () => this.spawn(true));
  }

  spawnY(anywhere) {
    if (anywhere) return random(0, this.height);
    return this.rising ? random(this.height + 5, this.height + 30) : random(-30, -5);
  }

  spawn(anywhere) {
    const near = Math.random() < 0.18;
    return {
      x: random(0, this.width),
      y: this.spawnY(anywhere),
      near,
      size: near ? random(4, 7) : random(1, 2.5),
      speed: (near ? random(40, 70) : random(14, 30)) * (AMBIENT_SPEED[this.kind] ?? 1),
      sway: random(0.5, 2),
      phase: random(0, TAU),
      color: pick(this.colors),
      rotation: random(0, TAU),
    };
  }

  offscreen(p) {
    return this.rising ? p.y < -20 : p.y > this.height + 20;
  }

  update(dt) {
    for (const p of this.particles) {
      p.y += p.speed * dt * (this.kind === 'fireflies' ? 0.3 : 1);
      p.x += Math.sin(p.phase + p.y * 0.03 * p.sway) * dt * (this.kind === 'snow' ? 10 : this.kind === 'rain' ? 0 : 18);
      p.rotation += dt * p.sway;
      if (this.offscreen(p)) Object.assign(p, this.spawn(false));
    }
  }

  draw(ctx, time) {
    ctx.save();
    const drawer = AMBIENT_DRAWERS[this.kind];
    for (const p of this.particles) {
      if (drawer) {
        drawer(ctx, p, time);
        continue;
      }
      const alpha = p.near ? 0.45 : 0.85;
      if (this.kind === 'fireflies') {
        const pulse = 0.5 + 0.5 * Math.sin(time * 3 + p.phase);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = pulse * alpha;
        const s = p.size * 6;
        ctx.drawImage(glowSprite(p.color, 32), p.x - s / 2, p.y - s / 2, s, s);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        ctx.globalCompositeOperation = 'source-over';
        continue;
      }
      if (this.kind === 'rain') {
        ctx.globalAlpha = p.near ? 0.25 : 0.45;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, p.near ? 9 : 5);
        continue;
      }
      if (this.kind === 'stars' || this.kind === 'pixels') {
        const twinkle = 0.5 + 0.5 * Math.sin(time * 4 + p.phase * 3);
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = p.color;
        const size = this.kind === 'pixels' ? (p.near ? 3 : 2) : 1;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), size, size);
        if (this.kind === 'stars' && twinkle > 0.8) {
          ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y), 3, 1);
          ctx.fillRect(Math.round(p.x), Math.round(p.y) - 1, 1, 3);
        }
        continue;
      }
      if (this.kind === 'mist') {
        ctx.globalAlpha = 0.12;
        ctx.drawImage(glowSprite('#ffffff', 64), p.x - 40, p.y - 18, 80, 36);
        continue;
      }
      ctx.globalAlpha = alpha;
      if (p.near) {
        ctx.globalAlpha = 0.35;
        const s = p.size * 3;
        ctx.drawImage(glowSprite(p.color, 32), p.x - s / 2, p.y - s / 2, s, s);
        continue;
      }
      ctx.fillStyle = p.color;
      if (this.kind === 'petals' || this.kind === 'leaves') {
        const w = Math.max(1, Math.round(p.size * 1.5 * Math.abs(Math.cos(p.rotation))));
        ctx.fillRect(Math.round(p.x), Math.round(p.y), w, Math.max(1, Math.round(p.size)));
      } else if (this.kind === 'hearts') {
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        ctx.fillRect(Math.round(p.x) + 2, Math.round(p.y), 1, 1);
        ctx.fillRect(Math.round(p.x), Math.round(p.y) + 1, 3, 1);
        ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y) + 2, 1, 1);
      } else if (this.kind === 'bubbles') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + 0.5, 0, TAU);
        ctx.stroke();
      } else {
        const s = Math.max(1, Math.round(p.size));
        ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
      }
    }
    ctx.restore();
  }
}
