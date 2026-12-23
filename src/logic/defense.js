import { dist } from './geometry.js';
import { COIN_FALL_SPEED, GRAZE_RADIUS, HEART_FALL_SPEED, HEART_PICKUP_RADIUS, PLAYER_HITBOX_RADIUS } from './config.js';

const PROJECTILE_RADIUS = 4.5;
const SIGNATURE_WEIGHT = 3;
const CLASSIC_WEIGHT = 1;
const FIRST_VOLLEY_DELAY = 0.7;
const OFFSCREEN_MARGIN = 24;
const PICKUP_FALL_SPEED = { heart: HEART_FALL_SPEED, coin: COIN_FALL_SPEED };

const VOLLEY_WEIGHTS = [
  [['drop', 3], ['aimed', 2], ['rain', 1], ['zigzag', 1]],
  [['drop', 2], ['aimed', 3], ['rain', 1], ['spread', 2], ['lob', 2], ['zigzag', 2], ['snake', 1], ['spiral', 1]],
  [['drop', 1], ['aimed', 3], ['rain', 2], ['spread', 3], ['lob', 2], ['zigzag', 2], ['snake', 2], ['spiral', 2], ['wall', 1]],
];

const BOSS_EXTRA_VOLLEYS = [['ring', 2], ['spread', 1], ['spiral', 2]];

const WALL_LANES = 10;
const WALL_GAP = 2;

const WEAVES = {
  zigzag: (p) => Math.sign(Math.sin(p.age * p.weave.rate + p.weave.phase)) * p.weave.amplitude,
  sine: (p) => Math.cos(p.age * p.weave.rate + p.weave.phase) * p.weave.amplitude,
};

const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);

function makeProjectile(kind, origin, angle, speed, rng, extra = {}) {
  return {
    kind,
    x: origin.x,
    y: origin.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    gravity: 0,
    radius: PROJECTILE_RADIUS,
    rotation: rng.range(0, Math.PI * 2),
    spin: rng.range(4, 9) * rng.sign(),
    grazed: false,
    age: 0,
    ...extra,
  };
}

const VOLLEYS = {
  drop: ({ rng, origin, speed, throwable }) => [makeProjectile(throwable(), origin, Math.PI / 2 + rng.range(-0.2, 0.2), speed, rng)],
  aimed: ({ rng, origin, speed, player, throwable }) => [makeProjectile(throwable(), origin, angleTo(origin, player) + rng.range(-0.05, 0.05), speed * 1.05, rng)],
  spread: ({ rng, origin, speed, player, tier, throwable }) => {
    const count = tier >= 2 ? 5 : 3;
    const center = angleTo(origin, player);
    const kind = throwable();
    return Array.from({ length: count }, (_, i) =>
      makeProjectile(kind, origin, center + (i - (count - 1) / 2) * 0.28, speed * 0.85, rng),
    );
  },
  rain: ({ rng, speed, width, tier, throwable }) => {
    const count = 3 + tier;
    const lanes = rng.shuffle(Array.from({ length: 8 }, (_, i) => i)).slice(0, count);
    return lanes.map((lane) =>
      makeProjectile(throwable(), { x: ((lane + 0.5) * width) / 8, y: -10 }, Math.PI / 2, speed * rng.range(0.7, 0.9), rng),
    );
  },
  lob: ({ rng, origin, speed, player, throwable }) => {
    const horizontal = (player.x - origin.x) * rng.range(0.6, 0.9);
    return [makeProjectile(throwable(), origin, -Math.PI / 2, speed * 0.3, rng, { vx: horizontal * 0.9, gravity: speed * 1.5 })];
  },
  spiral: ({ rng, origin, speed, tier, throwable }) => {
    const count = 8 + tier * 3;
    const kind = throwable();
    const turn = rng.sign();
    return Array.from({ length: count }, (_, i) =>
      makeProjectile(kind, origin, Math.PI / 2 + turn * Math.sin(i * 0.55) * 1.15, speed * 0.7, rng, { delay: i * 0.08 }),
    );
  },
  zigzag: ({ rng, origin, speed, tier, throwable }) => {
    const kind = throwable();
    const weave = { type: 'zigzag', rate: 4.5, phase: rng.pick([0, Math.PI]), amplitude: speed * 0.65 };
    return Array.from({ length: 3 + tier }, (_, i) => makeProjectile(kind, origin, Math.PI / 2, speed * 0.75, rng, { delay: i * 0.16, weave }));
  },
  snake: ({ rng, origin, speed, player, throwable }) => {
    const kind = throwable();
    const heading = Math.PI / 2 + Math.max(-0.5, Math.min(0.5, (player.x - origin.x) / 300));
    const weave = { type: 'sine', rate: 5, phase: 0, amplitude: speed * 0.8 };
    return Array.from({ length: 5 }, (_, i) =>
      makeProjectile(kind, origin, heading, speed * 0.7, rng, { delay: i * 0.11, weave: { ...weave, base: Math.cos(heading) * speed * 0.7 } }),
    );
  },
  wall: ({ rng, speed, width, throwable }) => {
    const kind = throwable();
    const gapStart = rng.int(0, WALL_LANES - WALL_GAP);
    return Array.from({ length: WALL_LANES }, (_, lane) => lane)
      .filter((lane) => lane < gapStart || lane >= gapStart + WALL_GAP)
      .map((lane) => makeProjectile(kind, { x: ((lane + 0.5) * width) / WALL_LANES, y: -10 }, Math.PI / 2, speed * 0.6, rng));
  },
  ring: ({ rng, origin, speed, throwable }) => {
    const kinds = [throwable(), throwable()];
    return Array.from({ length: 7 }, (_, i) => makeProjectile(kinds[i % 2], origin, 0.25 + (i * (Math.PI - 0.5)) / 6, speed * 0.75, rng));
  },
};

export const VOLLEY_KINDS = Object.keys(VOLLEYS);

export class DefenseField {
  constructor({ rng, params, width, height, origins, isBoss = false, signature = null, forcedVolley = null, emit = () => {} }) {
    this.rng = rng;
    this.params = params;
    this.width = width;
    this.height = height;
    this.origins = origins;
    this.isBoss = isBoss;
    this.emit = emit;
    this.forcedVolley = forcedVolley;
    this.throwableTable = signature ? [[signature, SIGNATURE_WEIGHT], ['shoe', CLASSIC_WEIGHT], ['tomato', CLASSIC_WEIGHT]] : [['shoe', 1], ['tomato', 1]];
    this.projectiles = [];
    this.elapsed = 0;
    this.spawnClock = -FIRST_VOLLEY_DELAY * params.volleysPerSecond;
    this.hitsTaken = 0;
    this.pickups = [];
    this.heartsDropped = 0;
    this.coinsDropped = 0;
  }

  dropHeart(x) {
    this.heartsDropped++;
    this.emit('heartDropped', { x });
    return this.addPickup('heart', x);
  }

  dropCoin(x) {
    this.coinsDropped++;
    this.emit('coinDropped', { x });
    return this.addPickup('coin', x);
  }

  addPickup(kind, x) {
    const pickup = { kind, x, baseX: x, y: -12, age: 0 };
    this.pickups.push(pickup);
    return pickup;
  }

  updatePickups(dt, player) {
    const collected = [];
    for (const pickup of this.pickups) {
      pickup.age += dt;
      pickup.y += PICKUP_FALL_SPEED[pickup.kind] * dt;
      pickup.x = pickup.baseX + Math.sin(pickup.age * 2.2) * 10;
      if (dist(pickup, player) < HEART_PICKUP_RADIUS) {
        pickup.collected = true;
        collected.push(pickup);
      }
    }
    this.pickups = this.pickups.filter((pickup) => !pickup.collected && pickup.y < this.height + OFFSCREEN_MARGIN);
    return collected;
  }

  get duration() {
    return this.params.duration;
  }

  get done() {
    return this.elapsed >= this.params.duration;
  }

  volleyTable() {
    const base = VOLLEY_WEIGHTS[Math.min(this.params.tier, VOLLEY_WEIGHTS.length - 1)];
    return this.isBoss ? [...base, ...BOSS_EXTRA_VOLLEYS] : base;
  }

  spawnVolley(player, forcedKind) {
    const origins = this.origins();
    if (origins.length === 0) return [];
    const origin = this.rng.pick(origins);
    const kind = forcedKind ?? this.rng.weighted(this.volleyTable());
    const created = VOLLEYS[kind]({
      rng: this.rng,
      origin,
      player,
      speed: this.params.projectileSpeed,
      width: this.width,
      tier: this.params.tier,
      throwable: () => this.rng.weighted(this.throwableTable),
    });
    this.projectiles.push(...created);
    this.emit('throw', { origin, volley: kind, count: created.length });
    return created;
  }

  update(dt, player, { invulnerable = false } = {}) {
    this.elapsed += dt;
    if (!this.done) {
      this.spawnClock += dt * this.params.volleysPerSecond;
      while (this.spawnClock >= 1) {
        this.spawnClock -= 1;
        this.spawnVolley(player, this.forcedVolley ?? undefined);
      }
    }

    const hits = [];
    let grazes = 0;
    for (const p of this.projectiles) {
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.age += dt;
      if (p.weave) p.vx = (p.weave.base ?? 0) + WEAVES[p.weave.type](p);
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.spin * dt;
      const distance = dist(p, player);
      if (!invulnerable && distance < p.radius + PLAYER_HITBOX_RADIUS) {
        p.hit = true;
        hits.push(p);
        continue;
      }
      if (!p.grazed && distance < GRAZE_RADIUS) {
        p.grazed = true;
        grazes++;
        this.emit('graze', { x: p.x, y: p.y });
      }
    }
    this.hitsTaken += hits.length;
    const collected = this.updatePickups(dt, player);
    this.projectiles = this.projectiles.filter(
      (p) =>
        !p.hit &&
        p.y < this.height + OFFSCREEN_MARGIN &&
        p.y > -OFFSCREEN_MARGIN * 4 &&
        p.x > -OFFSCREEN_MARGIN &&
        p.x < this.width + OFFSCREEN_MARGIN,
    );
    return { hits, grazes, collected };
  }

  clearAll() {
    for (const p of this.projectiles) this.emit('projectileCleared', { x: p.x, y: p.y, kind: p.kind });
    this.projectiles = [];
    this.pickups = [];
  }
}
