import { generatePattern } from './patterns.js';
import { TraceTracker } from './trace.js';
import { gradeTrace } from './grading.js';

const WARNING_SECONDS = 3;

export class OffensePhase {
  constructor({ rng, params, bounds, emit = () => {}, template }) {
    this.params = params;
    this.bounds = bounds;
    this.emit = emit;
    this.pattern = generatePattern(rng, { nodeCount: params.nodeCount, tier: params.tier, bounds, template });
    this.tracker = new TraceTracker(this.pattern.nodes, { emit });
    this.timeLimit = params.timeLimit;
    this.elapsed = 0;
    this.result = null;
    this.lastWarnedSecond = Infinity;
  }

  get remaining() {
    return Math.max(0, this.timeLimit - this.elapsed);
  }

  update(dt) {
    if (this.result) return;
    this.elapsed += dt;
    const secondsLeft = Math.ceil(this.remaining);
    if (secondsLeft <= WARNING_SECONDS && secondsLeft < this.lastWarnedSecond && secondsLeft > 0) {
      this.lastWarnedSecond = secondsLeft;
      this.emit('timeWarning', { secondsLeft });
    }
    if (this.elapsed >= this.timeLimit) {
      this.tracker.active = false;
      this.finish();
    }
  }

  pointerDown(point) {
    if (this.result) return;
    this.tracker.begin(point);
    this.finishIfComplete();
  }

  pointerMove(point) {
    if (this.result) return;
    this.tracker.move(point);
    this.finishIfComplete();
  }

  pointerUp() {
    if (this.result) return;
    this.tracker.end();
  }

  finishIfComplete() {
    if (this.tracker.completed) this.finish();
  }

  finish(override) {
    if (this.result) return;
    const tracker = this.tracker;
    this.result = gradeTrace({
      completed: tracker.completed,
      mistakes: tracker.mistakes,
      retries: tracker.retries,
      timeUsed: Math.min(this.elapsed, this.timeLimit),
      timeLimit: this.timeLimit,
      bestProgress: tracker.bestProgress,
      ...override,
    });
  }
}

export const FORCED_TRACE_STATS = {
  perfect: (limit) => ({ completed: true, mistakes: 0, retries: 0, timeUsed: limit * 0.2 }),
  great: (limit) => ({ completed: true, mistakes: 1, retries: 0, timeUsed: limit * 0.6 }),
  good: (limit) => ({ completed: true, mistakes: 2, retries: 1, timeUsed: limit * 0.8 }),
  ok: (limit) => ({ completed: true, mistakes: 4, retries: 2, timeUsed: limit * 0.9 }),
  miss: (limit) => ({ completed: false, mistakes: 3, retries: 3, timeUsed: limit, bestProgress: 0.5 }),
};
