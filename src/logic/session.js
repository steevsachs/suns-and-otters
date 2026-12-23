import { createRng } from './rng.js';
import { clamp, moveToward } from './geometry.js';
import { DEFAULT_SETTINGS, HEART_CHANCE_PER_SECOND_PER_MISSING_SQUARED, HUD_HEIGHT, INVULNERABLE_SECONDS, MAX_LIVES } from './config.js';
import {
  bossIntensity,
  bossMaxHealth,
  defenseParams,
  heartChancePerSecond,
  offenseParams,
  squadSize,
  stageIntensity,
  throwerCount,
} from './difficulty.js';
import { STAGES, enemyKindsForStage, phasePlan } from './stages.js';
import { createSquad, isAlive, sendSquadAway, updateSquad } from './squad.js';
import { OffensePhase, FORCED_TRACE_STATS } from './offense.js';
import { DefenseField } from './defense.js';
import { comboMultiplier } from './grading.js';
import { COIN_DROP_CHANCE_PER_SECOND, COIN_DROP_CUTOFF_SECONDS, COIN_PICKUPS_PER_ATTEMPT, COIN_PICKUPS_PER_DEFENSE, traceQuality } from './coins.js';

export const TIMINGS = {
  intro: 2.4,
  phaseIntro: 1.5,
  offenseResolveMin: 1.4,
  defenseResolve: 1.3,
  bossIntro: 2.8,
  bossDefeated: 3.4,
  shotTravel: 0.25,
};

const KILL_INTERVAL = { 3: 0.06, 2: 0.09, 1: 0.12, 0: 0.15 };
const PLAYER_SPEED = 420;
const BASE_ENEMY_POINTS = 100;
const NO_HIT_BONUS = 500;
const SURVIVAL_POINTS_PER_SECOND = 20;
const GRAZE_POINTS = 10;
const BOSS_POINTS_PER_DAMAGE = 25;
const BOSS_COUNTER_DAMAGE = 8;
const BOSS_HOME_Y = 74;
const MAX_SAME_BOSS_PHASE_IN_A_ROW = 2;
const MAX_HEARTS_PER_DEFENSE = 1;
const HEART_DROP_CUTOFF_SECONDS = 4;
const HEART_DROP_MARGIN = 30;

export class GameSession {
  constructor({
    stageIndex = 0,
    difficulty = DEFAULT_SETTINGS.difficulty,
    character = 'cat',
    seed = Date.now(),
    width = 240,
    height = 360,
    score = 0,
    maxLives = MAX_LIVES,
    lives = maxLives,
    startAtBoss = false,
    startPhase = 0,
    invincible = false,
    heartChanceFactor = HEART_CHANCE_PER_SECOND_PER_MISSING_SQUARED,
    forcedVolley = null,
    shield = false,
  } = {}) {
    this.stageIndex = stageIndex;
    this.stage = STAGES[stageIndex];
    this.difficulty = { ...difficulty };
    this.character = character;
    this.rng = createRng(seed);
    this.width = width;
    this.height = height;
    this.score = score;
    this.maxLives = maxLives;
    this.lives = Math.min(lives, maxLives);
    this.invincible = invincible;
    this.heartChanceFactor = heartChanceFactor;
    this.forcedVolley = forcedVolley;
    this.shield = shield;
    this.startAtBoss = startAtBoss;

    this.plan = phasePlan(stageIndex);
    this.phaseIndex = Math.min(startPhase, this.plan.length) - 1;
    this.bossPhaseHistory = [];
    this.pendingPhase = null;
    this.state = 'intro';
    this.stateTime = 0;
    this.time = 0;
    this.enemies = [];
    this.boss = null;
    this.offense = null;
    this.defense = null;
    this.killQueue = [];
    this.combo = 0;
    this.lastTrace = null;
    this.survivalClock = 0;
    this.events = [];
    this.player = { x: width / 2, y: this.playerHomeY, targetX: width / 2, targetY: this.playerHomeY, invulnerable: 0, dragOffset: null };
    this.stats = { popped: 0, perfects: 0, traces: 0, hits: 0, grazes: 0, misses: 0, heals: 0, heartsLost: 0, traceQualityTotal: 0, coinsDropped: 0, coinsFound: 0, stageStartScore: score, bossTime: 0 };
  }

  get playerHomeY() {
    return this.height - 34;
  }

  get patternBounds() {
    return { x: 24, y: HUD_HEIGHT + 76, w: this.width - 48, h: this.height - HUD_HEIGHT - 76 - 62 };
  }

  get isBossFight() {
    return this.boss !== null;
  }

  get isFinished() {
    return this.state === 'stageClear' || this.state === 'gameOver';
  }

  get isPerfectRun() {
    const { heartsLost, perfects, traces } = this.stats;
    return this.state === 'stageClear' && heartsLost === 0 && perfects === traces;
  }

  get progress() {
    if (this.state === 'stageClear') return 1;
    const units = this.plan.length + 1;
    const phasesDone = Math.max(0, Math.min(this.phaseIndex, this.plan.length));
    const bossDone = this.boss ? 1 - this.boss.hp / this.boss.maxHp : 0;
    return Math.min(1, (phasesDone + bossDone) / units);
  }

  get currentPhaseNumber() {
    return this.phaseIndex + 1;
  }

  emit(type, data = {}) {
    this.events.push({ type, time: this.time, ...data });
  }

  drainEvents() {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  setState(state) {
    this.state = state;
    this.stateTime = 0;
    this.emit('state', { state });
  }

  phaseIntensity() {
    return this.isBossFight ? bossIntensity(this.stageIndex) : stageIntensity(this.stageIndex, this.phaseIndex, this.plan.length);
  }

  update(dt) {
    if (this.isFinished) return;
    this.time += dt;
    this.stateTime += dt;
    this.enemies = updateSquad(this.enemies, dt, this.time);
    this.updateBoss(dt);
    this.updatePlayer(dt);
    this.processKillQueue();

    switch (this.state) {
      case 'intro':
        if (this.stateTime >= TIMINGS.intro) this.startAtBoss ? this.startBoss() : this.advancePhase();
        break;
      case 'phaseIntro':
        if (this.stateTime >= TIMINGS.phaseIntro) this.beginPhase();
        break;
      case 'offense':
        this.offense.update(dt);
        if (this.offense.result) this.resolveOffense();
        break;
      case 'offenseResolve':
        if (this.killQueue.length === 0 && this.stateTime >= TIMINGS.offenseResolveMin) this.afterPhase();
        break;
      case 'defense':
        this.updateDefense(dt);
        break;
      case 'defenseResolve':
        if (this.stateTime >= TIMINGS.defenseResolve) this.afterPhase();
        break;
      case 'bossIntro':
        if (this.stateTime >= TIMINGS.bossIntro) this.advanceBossPhase();
        break;
      case 'bossDefeated':
        if (this.stateTime >= TIMINGS.bossDefeated) {
          this.setState('stageClear');
          this.emit('stageClear', { score: this.score });
        }
        break;
      default:
        break;
    }
  }

  updatePlayer(dt) {
    const player = this.player;
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (this.state !== 'defense') {
      player.targetX = this.width / 2;
      player.targetY = this.playerHomeY;
    }
    const next = moveToward(player, { x: player.targetX, y: player.targetY }, PLAYER_SPEED * dt);
    player.x = next.x;
    player.y = next.y;
  }

  updateBoss(dt) {
    const boss = this.boss;
    if (!boss) return;
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    boss.displayHp += (boss.hp - boss.displayHp) * Math.min(1, dt * 6);
    if (this.state === 'bossDefeated') {
      boss.y += 8 * dt;
      return;
    }
    const followY = 1 - Math.exp(-2.5 * dt);
    boss.y += (BOSS_HOME_Y - boss.y) * followY;
    const sway = this.state === 'defense' ? 70 : 24;
    const targetX = this.width / 2 + Math.sin(this.time * 0.8) * sway;
    boss.x += (targetX - boss.x) * Math.min(1, dt * 3);
  }

  advancePhase() {
    this.phaseIndex++;
    if (this.phaseIndex >= this.plan.length) {
      this.startBoss();
      return;
    }
    this.preparePhase(this.plan[this.phaseIndex]);
  }

  preparePhase(kind) {
    this.pendingPhase = kind;
    if (!this.isBossFight) {
      sendSquadAway(this.enemies);
      const intensity = this.phaseIntensity();
      const count = kind === 'offense' ? squadSize(intensity) : throwerCount(intensity);
      this.enemies.push(
        ...createSquad(this.rng, { count, kinds: enemyKindsForStage(this.stageIndex), width: this.width, top: HUD_HEIGHT + 22 }),
      );
    }
    this.setState('phaseIntro');
    this.emit('phaseIntro', { kind, boss: this.isBossFight });
  }

  beginPhase() {
    const intensity = this.phaseIntensity();
    if (this.pendingPhase === 'offense') {
      this.offense = new OffensePhase({
        rng: this.rng.fork(),
        params: offenseParams(this.difficulty, intensity),
        bounds: this.patternBounds,
        emit: (type, data) => this.emit(type, data),
      });
      this.setState('offense');
    } else {
      const params = defenseParams(this.difficulty, intensity);
      if (this.isBossFight) {
        params.volleysPerSecond *= 1.15;
        params.tier = Math.max(1, params.tier);
        params.duration = Math.round(9 + 3 * intensity);
      }
      this.defense = new DefenseField({
        rng: this.rng.fork(),
        params,
        width: this.width,
        height: this.height,
        origins: () => this.throwOrigins(),
        isBoss: this.isBossFight,
        signature: this.stage.throwable,
        forcedVolley: this.forcedVolley,
        emit: (type, data) => this.onDefenseEvent(type, data),
      });
      this.survivalClock = 0;
      this.setState('defense');
    }
    this.emit('phaseStart', { kind: this.pendingPhase, boss: this.isBossFight });
  }

  onDefenseEvent(type, data) {
    if (type === 'throw' && data.origin.id !== undefined) {
      const thrower = this.enemies.find((enemy) => enemy.id === data.origin.id);
      if (thrower) thrower.throwTime = 0;
    }
    this.emit(type, data);
  }

  throwOrigins() {
    if (this.boss) {
      const { x, y } = this.boss;
      return [{ x: x - 18, y: y + 8 }, { x: x + 18, y: y + 8 }, { x, y: y + 18 }];
    }
    return this.enemies.filter((enemy) => enemy.state === 'idle').map((enemy) => ({ x: enemy.x, y: enemy.y + 6, id: enemy.id }));
  }

  resolveOffense() {
    const result = this.offense.result;
    this.stats.traces++;
    if (result.grade === 'perfect') this.stats.perfects++;
    this.stats.traceQualityTotal += traceQuality(result.grade);
    this.combo = result.keepsCombo ? this.combo + 1 : 0;
    const multiplier = result.scoreMultiplier * comboMultiplier(this.combo);
    this.lastTrace = { ...result, combo: this.combo };
    this.addScore(Math.round(result.timeBonus * comboMultiplier(this.combo)));
    this.emit('traceResult', { ...result, combo: this.combo });
    if (result.grade === 'miss') this.loseHeartForMissedTrace();
    if (this.lives <= 0) {
      this.endInGameOver();
      return;
    }
    if (this.boss) this.scheduleBossHits(result, multiplier);
    else this.scheduleKills(result, multiplier);
    this.setState('offenseResolve');
  }

  loseHeartForMissedTrace() {
    this.stats.misses++;
    if (this.invincible) return;
    this.loseHeart();
    this.emit('traceFailed', { x: this.player.x, y: this.player.y, lives: this.lives });
  }

  loseHeart() {
    this.lives = Math.max(0, this.lives - 1);
    this.stats.heartsLost++;
    this.combo = 0;
  }

  endInGameOver() {
    this.offense = null;
    this.defense?.clearAll();
    this.killQueue = [];
    this.setState('gameOver');
    this.emit('gameOver', { score: this.score });
  }

  scheduleKills(result, multiplier) {
    const alive = this.enemies.filter(isAlive);
    const killCount = result.grade === 'perfect' ? alive.length : Math.round(alive.length * result.killFraction);
    const victims = this.rng.shuffle(alive).slice(0, killCount);
    victims.sort((a, b) => Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y));
    const interval = KILL_INTERVAL[result.fanfare];
    const points = Math.round(BASE_ENEMY_POINTS * (1 + this.stageIndex * 0.2) * multiplier);
    victims.forEach((enemy, i) => {
      const shootAt = this.time + 0.35 + i * interval;
      this.killQueue.push({ enemy, shootAt, hitAt: shootAt + TIMINGS.shotTravel, shot: false, points, fanfare: result.fanfare });
    });
  }

  scheduleBossHits(result, multiplier) {
    const damage = Math.round(result.bossDamage * (1 + 0.1 * this.combo));
    if (damage <= 0) return;
    const shots = Math.max(1, Math.round(damage / 6));
    for (let i = 0; i < shots; i++) {
      const shootAt = this.time + 0.35 + i * 0.12;
      const share = i === shots - 1 ? damage - Math.floor(damage / shots) * (shots - 1) : Math.floor(damage / shots);
      this.killQueue.push({
        boss: true,
        damage: share,
        shootAt,
        hitAt: shootAt + TIMINGS.shotTravel,
        shot: false,
        points: Math.round(share * BOSS_POINTS_PER_DAMAGE * multiplier),
        fanfare: result.fanfare,
      });
    }
  }

  processKillQueue() {
    if (this.killQueue.length === 0) return;
    const remaining = [];
    for (const item of this.killQueue) {
      const target = item.boss ? this.boss : item.enemy;
      if (!target || (!item.boss && !isAlive(item.enemy))) continue;
      if (!item.shot && this.time >= item.shootAt) {
        item.shot = true;
        this.emit('shoot', {
          fromX: this.player.x,
          fromY: this.player.y - 8,
          toX: target.x,
          toY: target.y,
          duration: TIMINGS.shotTravel,
          fanfare: item.fanfare,
        });
      }
      if (this.time < item.hitAt) {
        remaining.push(item);
        continue;
      }
      this.addScore(item.points);
      if (item.boss) this.damageBoss(item.damage, item.fanfare);
      else this.killEnemy(item.enemy, item.points, item.fanfare);
    }
    this.killQueue = remaining;
  }

  killEnemy(enemy, points, fanfare) {
    enemy.state = 'dying';
    enemy.dyingTime = 0;
    this.stats.popped++;
    this.emit('enemyKilled', { x: enemy.x, y: enemy.y, kind: enemy.kind, points, fanfare });
  }

  damageBoss(amount, fanfare = 1) {
    const boss = this.boss;
    if (!boss || boss.hp <= 0) return;
    boss.hp = Math.max(0, boss.hp - amount);
    boss.hitFlash = 0.18;
    this.emit('bossHit', { x: boss.x, y: boss.y, damage: amount, hp: boss.hp, maxHp: boss.maxHp, fanfare });
  }

  updateDefense(dt) {
    const field = this.defense;
    const invulnerable = this.invincible || this.player.invulnerable > 0;
    this.maybeDropHeart(dt);
    this.maybeDropCoin(dt);
    const { hits, grazes, collected } = field.update(dt, this.player, { invulnerable });
    for (const pickup of collected) this.collectPickup(pickup);
    for (const enemy of this.enemies) if (enemy.throwTime > 0.4) enemy.throwTime = -1;
    if (grazes > 0) {
      this.stats.grazes += grazes;
      this.addScore(grazes * GRAZE_POINTS);
    }
    this.survivalClock += dt;
    while (this.survivalClock >= 1) {
      this.survivalClock -= 1;
      this.addScore(SURVIVAL_POINTS_PER_SECOND);
    }
    if (hits.length > 0 && this.shield) this.breakShield(hits.length);
    else if (hits.length > 0) this.hurtPlayer(hits[0]);
    if (this.lives <= 0) {
      this.endInGameOver();
      return;
    }
    if (field.done) this.resolveDefense();
  }

  maybeDropHeart(dt) {
    const field = this.defense;
    if (field.heartsDropped >= MAX_HEARTS_PER_DEFENSE) return;
    if (field.elapsed > field.duration - HEART_DROP_CUTOFF_SECONDS) return;
    const chance = heartChancePerSecond(this.maxLives - this.lives, this.heartChanceFactor) * dt;
    if (chance > 0 && this.rng.chance(chance)) field.dropHeart(this.rng.range(HEART_DROP_MARGIN, this.width - HEART_DROP_MARGIN));
  }

  maybeDropCoin(dt) {
    const field = this.defense;
    if (this.stats.coinsDropped >= COIN_PICKUPS_PER_ATTEMPT || field.coinsDropped >= COIN_PICKUPS_PER_DEFENSE) return;
    if (field.elapsed > field.duration - COIN_DROP_CUTOFF_SECONDS) return;
    if (!this.rng.chance(COIN_DROP_CHANCE_PER_SECOND * dt)) return;
    this.stats.coinsDropped++;
    field.dropCoin(this.rng.range(HEART_DROP_MARGIN, this.width - HEART_DROP_MARGIN));
  }

  collectPickup(pickup) {
    if (pickup.kind === 'heart') this.healPlayer(pickup);
    else this.collectCoin(pickup);
  }

  collectCoin(pickup) {
    this.stats.coinsFound++;
    this.emit('coin', { x: pickup.x, y: pickup.y, found: this.stats.coinsFound });
  }

  healPlayer(pickup) {
    this.lives = Math.min(this.maxLives, this.lives + 1);
    this.stats.heals++;
    this.emit('heal', { x: pickup.x, y: pickup.y, lives: this.lives });
  }

  breakShield(blockedHits) {
    this.shield = false;
    this.defense.hitsTaken -= blockedHits;
    this.player.invulnerable = INVULNERABLE_SECONDS;
    this.emit('shieldBroken', { x: this.player.x, y: this.player.y });
  }

  hurtPlayer(projectile) {
    this.loseHeart();
    this.stats.hits++;
    this.player.invulnerable = INVULNERABLE_SECONDS;
    this.emit('playerHit', { x: this.player.x, y: this.player.y, kind: projectile.kind, lives: this.lives });
  }

  resolveDefense() {
    const flawless = this.defense.hitsTaken === 0;
    this.defense.clearAll();
    if (flawless) {
      const bonus = Math.round(NO_HIT_BONUS * (1 + this.stageIndex * 0.2));
      this.addScore(bonus);
      this.emit('noHitBonus', { bonus });
      if (this.boss) this.damageBoss(BOSS_COUNTER_DAMAGE, 1);
    }
    this.emit('defenseResult', { flawless });
    this.setState('defenseResolve');
  }

  afterPhase() {
    this.offense = null;
    this.defense = null;
    if (!this.boss) {
      this.advancePhase();
      return;
    }
    if (this.boss.hp <= 0) {
      this.setState('bossDefeated');
      this.emit('bossDefeated', { x: this.boss.x, y: this.boss.y, kind: this.boss.kind });
      return;
    }
    this.advanceBossPhase();
  }

  startBoss() {
    sendSquadAway(this.enemies);
    const definition = this.stage.boss;
    const maxHp = bossMaxHealth(this.stageIndex);
    this.boss = { kind: definition.kind, name: definition.name, x: this.width / 2, y: -50, hp: maxHp, displayHp: maxHp, maxHp, hitFlash: 0 };
    this.setState('bossIntro');
    this.emit('bossIntro', { name: definition.name, kind: definition.kind });
  }

  advanceBossPhase() {
    const history = this.bossPhaseHistory;
    const recent = history.slice(-MAX_SAME_BOSS_PHASE_IN_A_ROW);
    let kind = this.rng.pick(['offense', 'defense']);
    if (recent.length === MAX_SAME_BOSS_PHASE_IN_A_ROW && recent.every((k) => k === kind)) {
      kind = kind === 'offense' ? 'defense' : 'offense';
    }
    history.push(kind);
    this.preparePhase(kind);
  }

  addScore(points) {
    this.score += points;
  }

  pointerDown(point) {
    if (this.state === 'offense') this.offense.pointerDown(point);
    this.player.dragOffset = { x: this.player.x - point.x, y: this.player.y - point.y };
    if (this.state === 'defense') this.steerPlayer(point);
  }

  pointerMove(point) {
    if (this.state === 'offense') this.offense.pointerMove(point);
    if (this.state === 'defense') this.steerPlayer(point);
  }

  pointerUp() {
    if (this.state === 'offense') this.offense.pointerUp();
    this.player.dragOffset = null;
  }

  steerPlayer(point) {
    if (!this.player.dragOffset) this.player.dragOffset = { x: this.player.x - point.x, y: this.player.y - point.y };
    this.player.targetX = clamp(point.x + this.player.dragOffset.x, 10, this.width - 10);
    this.player.targetY = clamp(point.y + this.player.dragOffset.y, this.height * 0.42, this.height - 14);
  }

  debugCompleteTrace(gradeKey = 'perfect') {
    if (this.state !== 'offense') return false;
    this.offense.finish(FORCED_TRACE_STATS[gradeKey](this.offense.timeLimit));
    return true;
  }

  debugSkipPhase() {
    if (this.state === 'offense') return this.debugCompleteTrace('good');
    if (this.state === 'defense') this.defense.elapsed = this.defense.duration;
    else if (['intro', 'phaseIntro', 'bossIntro', 'defenseResolve', 'offenseResolve', 'bossDefeated'].includes(this.state)) {
      this.stateTime = 99;
    }
    return true;
  }

  debugJumpToBoss() {
    if (this.boss) return;
    this.offense = null;
    this.defense = null;
    this.killQueue = [];
    this.phaseIndex = this.plan.length;
    this.startBoss();
  }

  debugDamageBoss(amount = 50) {
    this.damageBoss(amount, 2);
  }
}
