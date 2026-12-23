import { createRng } from './rng.js';
import { lerp, moveToward } from './geometry.js';

const DODGE_LOOKAHEAD = [0.1, 0.2, 0.35, 0.5, 0.7];
const DODGE_STEP = 10;

export class AutoPilot {
  constructor({ skill = 1, rng = createRng(7) } = {}) {
    this.skill = skill;
    this.rng = rng;
    this.tracing = false;
    this.dodging = false;
    this.pause = 0;
    this.position = null;
    this.segmentOffset = null;
    this.segmentIndex = -1;
    this.replanClock = 0;
    this.dodgeTarget = null;
  }

  update(session, dt) {
    if (session.state === 'offense') this.driveTrace(session, dt);
    else if (this.tracing) this.releaseTrace(session);
    if (session.state === 'defense') this.driveDodge(session, dt);
    else if (this.dodging) {
      this.dodging = false;
      session.pointerUp();
    }
  }

  releaseTrace(session) {
    this.tracing = false;
    session.pointerUp();
  }

  driveTrace(session, dt) {
    const tracker = session.offense.tracker;
    if (tracker.completed) return;
    if (this.pause > 0) {
      this.pause -= dt;
      return;
    }
    const nodes = tracker.nodes;
    if (!tracker.active) {
      this.position = { x: nodes[0].x, y: nodes[0].y };
      this.segmentIndex = -1;
      session.pointerDown(this.position);
      this.tracing = true;
      return;
    }
    const sloppiness = 1 - this.skill;
    if (this.segmentIndex !== tracker.nextIndex) {
      this.segmentIndex = tracker.nextIndex;
      this.segmentOffset = this.rng.chance(sloppiness * 0.5) ? { x: this.rng.range(-30, 30), y: this.rng.range(-30, 30) } : { x: 0, y: 0 };
    }
    if (this.rng.chance(sloppiness * 0.25 * dt)) {
      this.releaseTrace(session);
      this.pause = 0.3;
      return;
    }
    const target = nodes[tracker.nextIndex];
    const aim = { x: target.x + this.segmentOffset.x, y: target.y + this.segmentOffset.y };
    if (Math.hypot(aim.x - this.position.x, aim.y - this.position.y) < 2) this.segmentOffset = { x: 0, y: 0 };
    this.position = moveToward(this.position, aim, lerp(70, 420, this.skill) * dt);
    session.pointerMove(this.position);
  }

  dangerAt(x, y, projectiles) {
    let danger = 0;
    for (const p of projectiles) {
      for (const t of DODGE_LOOKAHEAD) {
        const px = p.x + p.vx * t;
        const py = p.y + p.vy * t + 0.5 * p.gravity * t * t;
        const d = Math.hypot(px - x, py - y);
        if (d < 28) danger += (28 - d) / (1 + t * 3);
      }
    }
    return danger;
  }

  driveDodge(session, dt) {
    const player = session.player;
    if (!this.dodging) {
      session.pointerDown({ x: player.x, y: player.y });
      this.dodging = true;
      this.dodgeTarget = { x: player.x, y: player.y };
    }
    this.replanClock -= dt;
    if (this.replanClock <= 0) {
      this.replanClock = lerp(0.45, 0.04, this.skill);
      const projectiles = session.defense.projectiles;
      let best = { x: player.x, y: player.y, score: Infinity };
      for (let x = 12; x <= session.width - 12; x += DODGE_STEP) {
        for (const y of [session.height - 30, session.height - 60, session.height - 90]) {
          const travel = Math.hypot(x - player.x, y - player.y);
          const score = this.dangerAt(x, y, projectiles) + travel * 0.02 + Math.abs(x - session.width / 2) * 0.005;
          if (score < best.score) best = { x, y, score };
        }
      }
      this.dodgeTarget = best;
    }
    session.pointerMove(this.dodgeTarget);
  }
}

export function simulateStage(session, { skill = 1, dt = 1 / 60, maxSeconds = 900, seed = 11 } = {}) {
  const pilot = new AutoPilot({ skill, rng: createRng(seed) });
  const events = [];
  let elapsed = 0;
  while (!session.isFinished && elapsed < maxSeconds) {
    pilot.update(session, dt);
    session.update(dt);
    events.push(...session.drainEvents());
    elapsed += dt;
  }
  return { elapsed, events, outcome: session.state };
}
