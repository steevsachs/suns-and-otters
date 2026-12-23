const ENTER_RATE = 3.5;
const DYING_SECONDS = 0.35;
const LEAVE_SPEED = 160;
const MAX_PER_ROW = 7;
const ROW_SPACING_TIGHT = 22;

let nextEnemyId = 1;

function formationSlots(rng, count, width, top) {
  const rows = Math.ceil(count / MAX_PER_ROW);
  const shape = rng.pick(['rows', 'vee', 'arc']);
  const slots = [];
  let remaining = count;
  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(MAX_PER_ROW, Math.ceil(remaining / (rows - row)));
    remaining -= inRow;
    const spacing = width / (inRow + 1);
    for (let i = 0; i < inRow; i++) {
      const centered = i - (inRow - 1) / 2;
      let lift = 0;
      if (shape === 'vee') lift = -Math.abs(centered) * 4;
      if (shape === 'arc') lift = centered * centered;
      slots.push({ x: spacing * (i + 1) + (row % 2) * 6 - 3, y: top + row * ROW_SPACING_TIGHT + 8 - lift });
    }
  }
  return slots;
}

export function createSquad(rng, { count, kinds, width, top }) {
  return formationSlots(rng, count, width, top).map((slot, index) => ({
    id: nextEnemyId++,
    kind: rng.pick(kinds),
    homeX: slot.x,
    homeY: slot.y,
    x: slot.x + rng.range(-30, 30),
    y: -24 - rng.range(0, 30),
    state: 'entering',
    enterDelay: index * 0.07,
    age: 0,
    bobPhase: rng.range(0, Math.PI * 2),
    dyingTime: 0,
    throwTime: -1,
  }));
}

export const isAlive = (enemy) => enemy.state === 'entering' || enemy.state === 'idle';

export function updateSquad(enemies, dt, time) {
  for (const enemy of enemies) {
    enemy.age += dt;
    if (enemy.throwTime >= 0) enemy.throwTime += dt;
    if (enemy.state === 'entering') {
      if (enemy.age < enemy.enterDelay) continue;
      const follow = 1 - Math.exp(-ENTER_RATE * dt);
      enemy.x += (enemy.homeX - enemy.x) * follow;
      enemy.y += (enemy.homeY - enemy.y) * follow;
      if (Math.abs(enemy.homeY - enemy.y) < 1.5 && Math.abs(enemy.homeX - enemy.x) < 1.5) enemy.state = 'idle';
    } else if (enemy.state === 'idle') {
      enemy.x = enemy.homeX + Math.sin(time * 1.1 + enemy.bobPhase) * 5;
      enemy.y = enemy.homeY + Math.sin(time * 2.2 + enemy.bobPhase) * 2;
    } else if (enemy.state === 'dying') {
      enemy.dyingTime += dt;
      if (enemy.dyingTime >= DYING_SECONDS) enemy.state = 'dead';
    } else if (enemy.state === 'leaving') {
      enemy.y -= LEAVE_SPEED * dt;
      enemy.x += Math.sin(enemy.age * 6 + enemy.bobPhase) * 30 * dt;
      if (enemy.y < -40) enemy.state = 'gone';
    }
  }
  return enemies.filter((enemy) => enemy.state !== 'dead' && enemy.state !== 'gone');
}

export function sendSquadAway(enemies) {
  for (const enemy of enemies) if (isAlive(enemy)) enemy.state = 'leaving';
}
