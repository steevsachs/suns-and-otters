import { HUD_HEIGHT } from '../logic/config.js';
import { THROWABLES } from './sprites/throwables.js';
import { gradeLabels } from '../logic/grading.js';
import { characterById } from '../logic/characters.js';
import { TIMINGS } from '../logic/session.js';
import { THEMES } from './themes.js';
import { ScrollingBackground, makeVignette } from './background.js';
import { Ambience, Effects } from './fx.js';
import { drawText } from './text.js';
import { drawPanel, PANEL_THEMES } from './ui.js';
import { glowSprite, silhouette } from './canvas.js';

const GRADE_STYLES = { perfect: 'rainbow', great: 'gold', good: 'pink', ok: 'blue', miss: 'muted' };
const GRADE_SCALES = { perfect: 3, great: 3, good: 2, ok: 2, miss: 2 };
const INVULNERABLE_OUCH = 1.1;
const TRAIL_COLORS = ['#ff5f9e', '#ff9f43', '#ffe14a', '#6ee07a', '#5fd4ff', '#b98cff'];

const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};


const CLASSIC_GLOWS = { tomato: '#ff5050', shoe: '#ff9060' };
const throwableGlow = (kind) => THROWABLES[kind]?.glow ?? CLASSIC_GLOWS[kind] ?? '#ff9060';

export class GameRenderer {
  constructor({ atlas, width, height, stageIndex, stageName, theme, character, crowned = true }) {
    this.atlas = atlas;
    this.width = width;
    this.height = height;
    this.stageIndex = stageIndex;
    this.stageName = stageName;
    this.character = characterById(character);
    this.heroFrames = atlas.hero(this.character.kind, crowned);
    this.labels = gradeLabels(this.character.id);
    this.theme = THEMES[theme];
    this.background = new ScrollingBackground(theme, height);
    this.ambience = new Ambience(this.theme.ambient, width, height);
    this.vignette = makeVignette(width, height, this.theme.shadow);
    this.effects = new Effects(atlas, width, height);
    this.effects.gemTarget = { x: 40, y: 8 };
    this.time = 0;
    this.displayScore = 0;
    this.nodeHits = new Map();
    this.lastBadStart = -10;
    this.bossBoomClock = 0;
    this.heartPulse = 0;
  }

  get shotSprite() {
    return this.atlas.items[this.character.shot];
  }

  handleEvent(event, session) {
    const fx = this.effects;
    switch (event.type) {
      case 'phaseStart':
        this.nodeHits.clear();
        break;
      case 'node':
        this.nodeHits.set(event.index, this.time);
        fx.sparkles(event.node.x, event.node.y, 6, { colors: [TRAIL_COLORS[event.index % TRAIL_COLORS.length], '#ffffff'], speed: 50, gravity: 0 });
        break;
      case 'wrongNode':
        fx.ring(event.node.x, event.node.y, 14, '#ff4d5e', 0.35);
        fx.floatText('OOPS', event.node.x, event.node.y - 12, { style: 'danger', life: 0.6 });
        fx.shake(1);
        break;
      case 'stray':
        fx.floatText('WOBBLY~', event.point.x, event.point.y - 10, { style: 'soft', life: 0.6 });
        break;
      case 'lift':
        fx.floatText('TRY AGAIN!', this.width / 2, this.height * 0.5, { style: 'pink', scale: 2, life: 0.8 });
        break;
      case 'badStart':
        if (this.time - this.lastBadStart > 1) {
          this.lastBadStart = this.time;
          const first = session.offense?.pattern.nodes[0];
          if (first) fx.floatText('START HERE!', first.x, first.y - 18, { style: 'gold', life: 0.9 });
        }
        break;
      case 'traceResult':
        this.celebrateTrace(event);
        break;
      case 'shoot':
        fx.shoot({ ...event, sprite: this.shotSprite });
        break;
      case 'enemyKilled':
        fx.explode(event.x, event.y, event.fanfare);
        fx.floatText(`+${event.points}`, event.x, event.y - 8, { style: event.fanfare >= 2 ? 'gold' : 'plain', life: 0.7, pop: false });
        break;
      case 'bossHit':
        fx.explode(event.x + (Math.random() - 0.5) * 30, event.y + (Math.random() - 0.5) * 24, Math.max(1, event.fanfare));
        fx.floatText(`-${event.damage}`, event.x + (Math.random() - 0.5) * 20, event.y - 24, { style: 'danger', life: 0.7 });
        break;
      case 'playerHit':
        fx.splat(event.x, event.y);
        fx.shake(3);
        fx.flash(0.35, '#ff3050');
        fx.floatText('OUCH!', event.x, event.y - 18, { style: 'danger', life: 0.8 });
        this.heartPulse = 0.6;
        break;
      case 'traceFailed':
        fx.shake(3);
        fx.flash(0.35, '#ff3050');
        fx.floatText('-1 HEART', event.x, event.y - 22, { style: 'danger', scale: 2, life: 1.1, delay: 0.3 });
        this.heartPulse = 0.6;
        break;
      case 'heartDropped':
        fx.sparkles(event.x, 4, 8, { colors: ['#ff8fc8', '#ffffff'], speed: 40, gravity: 20 });
        break;
      case 'shieldBroken':
        fx.ring(event.x, event.y, 30, '#9fe8ff', 0.6);
        fx.sparkles(event.x, event.y, 16, { colors: ['#9fe8ff', '#ffffff', '#c8f4ff'], speed: 80, gravity: 0 });
        fx.floatText('SHIELD!', event.x, event.y - 20, { style: 'blue', scale: 2, life: 1 });
        break;
      case 'coin':
        fx.sparkles(event.x, event.y, 10, { colors: ['#ffd34a', '#ffffff', '#fff09a'], speed: 60, gravity: 0 });
        fx.floatText('+1 COIN', event.x, event.y - 16, { style: 'gold', life: 0.9 });
        break;
      case 'heal':
        fx.sparkles(event.x, event.y, 14, { colors: ['#ff6fae', '#ffffff', '#ffd0e6'], speed: 70, gravity: 0 });
        fx.ring(event.x, event.y, 26, '#ff9fd0', 0.6);
        fx.floatText('+1 HEART!', event.x, event.y - 20, { style: 'pink', scale: 2, life: 1.1 });
        this.heartPulse = 0.6;
        break;
      case 'graze':
        fx.sparkles(event.x, event.y, 3, { colors: ['#ffffff', '#9fe8ff'], speed: 30, gravity: 0, life: 0.4 });
        break;
      case 'projectileCleared':
        fx.puff(event.x, event.y, 1, 0.6);
        break;
      case 'noHitBonus':
        fx.floatText('NO HIT!', this.width / 2, this.height * 0.42, { style: 'green', scale: 3, life: 1.3 });
        fx.floatText(`+${event.bonus}`, this.width / 2, this.height * 0.42 + 26, { style: 'gold', scale: 2, life: 1.3, delay: 0.15 });
        fx.confetti(20);
        break;
      case 'defenseResult':
        if (!event.flawless) fx.floatText('PHEW!', this.width / 2, this.height * 0.45, { style: 'blue', scale: 3, life: 1.1 });
        break;
      case 'bossIntro':
        fx.flash(0.4, '#ffffff');
        break;
      case 'bossDefeated':
        fx.flash(0.9, '#ffffff');
        fx.confetti(90);
        fx.shake(5);
        break;
      default:
        break;
    }
  }

  celebrateTrace(result) {
    const fx = this.effects;
    const label = this.labels[result.grade];
    const y = this.height * 0.4;
    const scale = label.length > 12 ? 2 : GRADE_SCALES[result.grade];
    fx.floatText(label, this.width / 2, y, { style: GRADE_STYLES[result.grade], scale, life: 1.5, vy: -8 });
    if (result.combo >= 2) fx.floatText(`COMBO X${result.combo}`, this.width / 2, y + 24, { style: 'gold', scale: 2, life: 1.3, delay: 0.2, vy: -6 });
    if (result.timeBonus > 0) fx.floatText(`SPEED +${result.timeBonus}`, this.width / 2, y + 44, { style: 'blue', life: 1.2, delay: 0.35, vy: -6 });
    if (result.grade === 'perfect') {
      fx.flash(0.55, '#fffbe0');
      fx.confetti(70);
      fx.ring(this.width / 2, y + 6, 90, '#fff6a0', 0.7);
      fx.ring(this.width / 2, y + 6, 60, '#ffb3e0', 0.55);
      fx.shake(2);
    } else if (result.grade === 'great') {
      fx.confetti(30);
      fx.ring(this.width / 2, y + 6, 60, '#ffffff', 0.5);
    }
  }

  update(dt, session) {
    this.time += dt;
    this.background.speed = session.state === 'defense' ? 34 : 18;
    this.background.update(dt);
    this.ambience.update(dt);
    this.effects.update(dt);
    this.heartPulse = Math.max(0, this.heartPulse - dt);
    const diff = session.score - this.displayScore;
    this.displayScore = diff <= 0 ? session.score : Math.min(session.score, this.displayScore + Math.max(1, Math.ceil(diff * Math.min(1, dt * 6))));

    if (session.state === 'bossDefeated' && session.boss) {
      this.bossBoomClock -= dt;
      if (this.bossBoomClock <= 0 && session.stateTime < TIMINGS.bossDefeated - 0.8) {
        this.bossBoomClock = 0.14;
        this.effects.explode(session.boss.x + (Math.random() - 0.5) * 50, session.boss.y + (Math.random() - 0.5) * 50, 2);
      }
    }
    if (session.state === 'defense' && Math.random() < dt * 12) {
      this.effects.addParticle({ kind: 'dot', color: '#ffffff', size: 1, x: session.player.x + (Math.random() - 0.5) * 8, y: session.player.y + 10, vy: 30, life: 0.4, glow: true });
    }
  }

  draw(ctx, session) {
    const shake = this.effects.shakeOffset;
    ctx.save();
    ctx.translate(shake.x, shake.y);
    this.background.draw(ctx, this.width, this.height);
    this.drawEnemies(ctx, session);
    this.drawBoss(ctx, session);
    if (session.offense && (session.state === 'offense' || session.state === 'offenseResolve')) this.drawPattern(ctx, session);
    this.drawPlayer(ctx, session);
    this.effects.drawWorld(ctx);
    this.drawProjectiles(ctx, session);
    this.ambience.draw(ctx, this.time);
    ctx.drawImage(this.vignette, 0, 0, this.width, this.height);
    ctx.restore();
    this.drawHud(ctx, session);
    this.drawBanners(ctx, session);
    this.effects.drawOverlay(ctx);
  }

  enemyFrame(enemy) {
    if (enemy.state === 'dying') return 'ouch';
    if (enemy.throwTime >= 0 && enemy.throwTime < 0.35) return 'happy';
    if ((this.time + enemy.id * 0.77) % 3.4 < 0.13) return 'blink';
    return Math.floor(this.time * 2.4 + enemy.id * 0.5) % 2 === 0 ? 'idle' : 'bob';
  }

  drawShadow(ctx, x, y, w) {
    ctx.fillStyle = 'rgba(20,10,30,0.22)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y, w, w * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSprite(ctx, sprite, x, y, scale = 1) {
    const w = sprite.width * scale;
    const h = sprite.height * scale;
    ctx.drawImage(sprite, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  }

  drawEnemies(ctx, session) {
    const sorted = [...session.enemies].sort((a, b) => a.y - b.y);
    for (const enemy of sorted) {
      const frames = this.atlas.enemies[enemy.kind];
      const sprite = frames[this.enemyFrame(enemy)];
      const lift = enemy.throwTime >= 0 && enemy.throwTime < 0.35 ? -3 : 0;
      this.drawShadow(ctx, enemy.x, enemy.y + 14, 8);
      if (this.theme.dark) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.25;
        ctx.drawImage(glowSprite('#c8d8ff', 64), enemy.x - 20, enemy.y - 20, 40, 40);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      if (enemy.state === 'dying') {
        const t = enemy.dyingTime / 0.35;
        ctx.globalAlpha = 1 - t;
        this.drawSprite(ctx, t < 0.3 ? silhouette(sprite) : sprite, enemy.x, enemy.y, 1 + t * 0.6);
        ctx.globalAlpha = 1;
        continue;
      }
      this.drawSprite(ctx, sprite, enemy.x, enemy.y + lift);
    }
  }

  drawBoss(ctx, session) {
    const boss = session.boss;
    if (!boss) return;
    const frames = this.atlas.boss(boss.kind);
    let frame = Math.floor(this.time * 2) % 2 === 0 ? 'idle' : 'bob';
    if ((this.time % 4) < 0.15) frame = 'blink';
    if (boss.hitFlash > 0 || session.state === 'bossDefeated') frame = 'ouch';
    if (session.state === 'defense' && Math.floor(this.time * 3) % 3 === 0) frame = 'happy';
    const sprite = frames[frame];
    this.drawShadow(ctx, boss.x, boss.y + sprite.height / 2 + 4, 22);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.25 + 0.1 * Math.sin(this.time * 3);
    ctx.drawImage(glowSprite('#ffd0f0', 64), boss.x - 50, boss.y - 50, 100, 100);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (session.state === 'bossDefeated') ctx.globalAlpha = Math.max(0, 1 - session.stateTime / TIMINGS.bossDefeated);
    const shown = boss.hitFlash > 0.09 ? silhouette(sprite) : sprite;
    this.drawSprite(ctx, shown, boss.x + (boss.hitFlash > 0 ? Math.sin(this.time * 80) * 2 : 0), boss.y);
    ctx.globalAlpha = 1;
  }

  drawShieldBubble(ctx, player) {
    const radius = 15 + Math.sin(this.time * 5) * 1.2;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35;
    ctx.drawImage(glowSprite('#8fdcff', 32), player.x - radius, player.y - radius - 4, radius * 2, radius * 2);
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = '#c8f4ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(Math.round(player.x) + 0.5, Math.round(player.y - 4) + 0.5, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawPlayer(ctx, session) {
    const player = session.player;
    if (session.shield) this.drawShieldBubble(ctx, player);
    const frames = this.heroFrames;
    if (player.invulnerable > 0 && Math.floor(this.time * 14) % 2 === 0) return;
    let frame = Math.floor(this.time * 2.2) % 2 === 0 ? 'idle' : 'bob';
    if ((this.time % 3.1) < 0.13) frame = 'blink';
    if (session.state === 'offenseResolve' || session.state === 'bossDefeated') frame = 'happy';
    if (player.invulnerable > INVULNERABLE_OUCH) frame = 'ouch';
    this.drawShadow(ctx, player.x, player.y + 16, 9);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35;
    ctx.drawImage(glowSprite('#fff6d0', 64), player.x - 22, player.y - 22, 44, 44);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.drawSprite(ctx, frames[frame], player.x, player.y);
    if (session.state === 'defense') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glowSprite('#ff9fd0', 32), player.x - 5, player.y - 5, 10, 10);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(player.x) - 1, Math.round(player.y) - 1, 3, 3);
      ctx.fillStyle = '#ff4d7e';
      ctx.fillRect(Math.round(player.x), Math.round(player.y), 1, 1);
    }
  }

  drawPickups(ctx, field) {
    for (const pickup of field.pickups) {
      if (pickup.kind === 'coin') this.drawCoinPickup(ctx, pickup);
      else this.drawHeartPickup(ctx, pickup);
    }
  }

  drawCoinPickup(ctx, pickup) {
    const coin = this.atlas.items.coin;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.45;
    ctx.drawImage(glowSprite('#ffd34a', 32), pickup.x - 11, pickup.y - 11, 22, 22);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const w = Math.max(2, Math.round(Math.abs(Math.cos(pickup.age * 5)) * coin.width * 2));
    const h = coin.height * 2;
    ctx.drawImage(coin, Math.round(pickup.x - w / 2), Math.round(pickup.y - h / 2), w, h);
  }

  drawHeartPickup(ctx, pickup) {
    const pulse = 1 + 0.12 * Math.sin(this.time * 8);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55;
    const glow = 30 * pulse;
    ctx.drawImage(glowSprite('#ff7fc0', 32), pickup.x - glow / 2, pickup.y - glow / 2, glow, glow);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.drawSprite(ctx, this.atlas.items.heart, pickup.x, pickup.y, 2);
    if (Math.random() < 0.3) this.effects.sparkles(pickup.x, pickup.y, 1, { colors: ['#ffffff', '#ffd0e6'], speed: 20, gravity: 0, life: 0.4 });
  }

  drawProjectiles(ctx, session) {
    const field = session.defense;
    if (!field) return;
    this.drawPickups(ctx, field);
    for (const p of field.projectiles) {
      if (p.delay > 0) continue;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.4;
      ctx.drawImage(glowSprite(throwableGlow(p.kind), 32), p.x - 10, p.y - 10, 20, 20);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      const sprite = this.atlas.rotationFrame(this.atlas.items[p.kind], p.rotation);
      this.drawSprite(ctx, sprite, p.x, p.y);
    }
  }

  drawPattern(ctx, session) {
    const offense = session.offense;
    const tracker = offense.tracker;
    const nodes = offense.pattern.nodes;
    const resolving = session.state === 'offenseResolve';
    const fade = resolving ? Math.max(0, 1 - session.stateTime * 2.5) : Math.min(1, session.stateTime * 4);
    if (fade <= 0) return;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(40,16,60,0.28)';
    ctx.fillRect(0, HUD_HEIGHT, this.width, this.height - HUD_HEIGHT);

    const reached = tracker.completed ? nodes.length : tracker.active ? tracker.nextIndex : 0;
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      if (i < reached - 1) this.drawDoneSegment(ctx, a, b, i);
      else this.drawGuideSegment(ctx, a, b, i === reached - 1);
    }

    if (tracker.active && tracker.strokePoints.length > 1) this.drawTrail(ctx, tracker.strokePoints);

    nodes.forEach((node, index) => this.drawNode(ctx, node, index, reached, tracker));

    if (!tracker.active && !tracker.completed && !resolving) {
      const first = nodes[0];
      const bounce = Math.abs(Math.sin(this.time * 5)) * 3;
      drawText(ctx, 'START', first.x, first.y - 22 - bounce, { style: 'gold' });
    }
    ctx.restore();
    if (!resolving) this.drawTimer(ctx, offense);
  }

  drawGuideSegment(ctx, a, b, isNext) {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const step = 5;
    const shift = (this.time * 14) % step;
    ctx.fillStyle = isNext ? '#ffffff' : 'rgba(255,255,255,0.55)';
    for (let d = shift; d < length; d += step) {
      const t = d / length;
      const size = isNext ? 2 : 1;
      ctx.fillRect(Math.round(a.x + (b.x - a.x) * t) - (size >> 1), Math.round(a.y + (b.y - a.y) * t) - (size >> 1), size, size);
    }
  }

  drawDoneSegment(ctx, a, b, index) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = TRAIL_COLORS[index % TRAIL_COLORS.length];
    ctx.globalAlpha *= 0.5;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  drawTrail(ctx, points) {
    const recent = points.slice(-40);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i < recent.length; i++) {
      const t = i / recent.length;
      ctx.strokeStyle = TRAIL_COLORS[Math.floor(this.time * 10 + i / 4) % TRAIL_COLORS.length];
      ctx.globalAlpha = t * 0.8;
      ctx.lineWidth = 1 + t * 4;
      ctx.beginPath();
      ctx.moveTo(recent[i - 1].x, recent[i - 1].y);
      ctx.lineTo(recent[i].x, recent[i].y);
      ctx.stroke();
    }
    const tip = recent[recent.length - 1];
    ctx.globalAlpha = 0.9;
    ctx.drawImage(glowSprite('#ffffff', 32), tip.x - 8, tip.y - 8, 16, 16);
    ctx.restore();
  }

  drawNode(ctx, node, index, reached, tracker) {
    const visited = index < reached;
    const isNext = index === reached && !tracker.completed;
    const hitAt = this.nodeHits.get(index);
    const sinceHit = hitAt === undefined ? 99 : this.time - hitAt;
    const bounce = sinceHit < 0.3 ? 1 + Math.sin((sinceHit / 0.3) * Math.PI) * 0.5 : 1;
    if (visited) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= 0.7;
      ctx.drawImage(glowSprite(TRAIL_COLORS[index % TRAIL_COLORS.length], 32), node.x - 12, node.y - 12, 24, 24);
      ctx.restore();
    }
    if (isNext) {
      const pulse = (this.time * 1.8) % 1;
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha *= 1 - pulse;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 8 + pulse * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const sprite = node.kind === 'cupcake' ? this.atlas.items.cupcake : this.atlas.items.sprinkles[node.variant];
    const wobble = !visited ? Math.sin(this.time * 4 + index) * 1 : 0;
    this.drawSprite(ctx, sprite, node.x, node.y + wobble, bounce);
  }

  drawTimer(ctx, offense) {
    const fraction = offense.remaining / offense.timeLimit;
    const x = 12;
    const y = HUD_HEIGHT;
    const w = this.width - 56;
    drawPanel(ctx, x - 3, y - 2, w + 6, 10, PANEL_THEMES.night, { shadow: false });
    const fill = Math.max(0, Math.round(w * fraction));
    const urgent = offense.remaining <= 3;
    ctx.fillStyle = urgent ? (Math.floor(this.time * 8) % 2 ? '#ff4d5e' : '#ff9faa') : fraction > 0.5 ? '#6ee07a' : '#ffd34a';
    ctx.fillRect(x, y, fill, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let sx = x - ((this.time * 20) % 8); sx < x + fill; sx += 8) ctx.fillRect(Math.max(x, Math.round(sx)), y, 3, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(x, y, fill, 1);
    drawText(ctx, offense.remaining.toFixed(1), this.width - 8, y - 1, { style: urgent ? 'danger' : 'plain', align: 'right' });
  }

  drawHud(ctx, session) {
    ctx.fillStyle = 'rgba(40,20,60,0.55)';
    ctx.fillRect(0, 0, this.width, HUD_HEIGHT - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, HUD_HEIGHT - 4, this.width, 1);
    ctx.drawImage(this.atlas.items.pause, 4, 5);
    drawText(ctx, String(Math.floor(this.displayScore)).padStart(7, '0'), 18, 6, { style: 'plain', align: 'left' });
    if (session.combo >= 1) drawText(ctx, `X${session.combo}`, 66, 6, { style: 'gold', align: 'left' });
    const heartScale = this.heartPulse > 0 ? 1 + Math.sin(this.heartPulse * 20) * 0.15 : 1;
    for (let i = 0; i < session.maxLives; i++) {
      const sprite = i < session.lives ? this.atlas.items.heart : this.atlas.items.heartEmpty;
      const x = this.width - 10 - i * 9;
      this.drawSprite(ctx, sprite, x, 9, i === session.lives ? heartScale : 1);
    }
    if (session.boss) this.drawBossBar(ctx, session.boss);
    else drawText(ctx, `${session.stageIndex + 1}-${Math.max(1, session.currentPhaseNumber)}`, this.width / 2 + 34, 6, { style: 'soft' });
  }

  drawBossBar(ctx, boss) {
    const x = 96;
    const y = 6;
    const w = 86;
    ctx.fillStyle = '#1a1030';
    ctx.fillRect(x - 1, y - 1, w + 2, 8);
    const fill = Math.max(0, Math.round((w * boss.displayHp) / boss.maxHp));
    ctx.fillStyle = '#ff5f9e';
    ctx.fillRect(x, y, fill, 6);
    ctx.fillStyle = '#ffc2dc';
    ctx.fillRect(x, y, fill, 1);
    ctx.drawImage(this.atlas.items.star, x - 11, y - 2);
  }

  drawBanners(ctx, session) {
    const t = session.stateTime;
    if (session.state === 'intro') {
      const slide = easeOutBack(Math.min(1, t / 0.6));
      const leave = Math.max(0, t - (TIMINGS.intro - 0.4)) / 0.4;
      const x = this.width / 2 + (1 - slide) * -this.width + leave * this.width;
      drawPanel(ctx, x - 90, this.height * 0.36, 180, 54, PANEL_THEMES.sun);
      drawText(ctx, `STAGE ${session.stageIndex + 1}`, x, this.height * 0.36 + 9, { style: 'title', scale: 2 });
      drawText(ctx, session.stage.name, x, this.height * 0.36 + 34, { style: 'dark' });
    }
    if (session.state === 'phaseIntro') {
      const offense = session.pendingPhase === 'offense';
      const appear = easeOutBack(Math.min(1, t / 0.35));
      const scale = Math.max(1, Math.round(4 * appear));
      const y = this.height * 0.42;
      drawText(ctx, offense ? 'TRACE!' : 'DODGE!', this.width / 2, y, { style: offense ? 'pink' : 'blue', scale });
      if (t > 0.3) drawText(ctx, offense ? 'CONNECT THE TREATS!' : 'DRAG TO DODGE!', this.width / 2, y + 34, { style: 'plain' });
      if (!session.isBossFight && t > 0.3) {
        drawText(ctx, `WAVE ${session.currentPhaseNumber}/${session.plan.length}`, this.width / 2, y - 16, { style: 'soft' });
      }
    }
    if (session.state === 'bossIntro') {
      if (Math.floor(t * 4) % 2 === 0) drawText(ctx, 'WARNING!', this.width / 2, this.height * 0.42, { style: 'danger', scale: 3 });
      if (t > 0.8) drawText(ctx, session.boss.name, this.width / 2, this.height * 0.42 + 30, { style: 'gold', scale: 2 });
    }
    if (session.state === 'bossDefeated' && t > 0.8) {
      drawText(ctx, 'HOORAY!', this.width / 2, this.height * 0.4, { style: 'rainbow', scale: 4 });
      drawText(ctx, 'BOSS DEFEATED!', this.width / 2, this.height * 0.4 + 36, { style: 'gold', scale: 2 });
    }
  }
}
