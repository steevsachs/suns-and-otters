import { dist, distToSegment } from './geometry.js';
import { NODE_HIT_RADIUS, STRAY_TOLERANCE } from './config.js';

const SAMPLE_STEP = 2;
const START_RADIUS_BONUS = 1.3;
const WRONG_NODE_RADIUS_FACTOR = 0.75;

export class TraceTracker {
  constructor(nodes, { hitRadius = NODE_HIT_RADIUS, strayTolerance = STRAY_TOLERANCE, emit = () => {} } = {}) {
    this.nodes = nodes;
    this.hitRadius = hitRadius;
    this.strayTolerance = strayTolerance;
    this.emit = emit;
    this.mistakes = 0;
    this.retries = 0;
    this.bestProgress = 0;
    this.completed = false;
    this.active = false;
    this.nextIndex = 0;
    this.strokePoints = [];
    this.lastPoint = null;
    this.penalizedNodes = new Set();
    this.straySegments = new Set();
  }

  get progress() {
    return this.completed ? 1 : this.nextIndex / this.nodes.length;
  }

  begin(point) {
    if (this.completed) return;
    if (dist(point, this.nodes[0]) > this.hitRadius * START_RADIUS_BONUS) {
      this.emit('badStart', { point });
      return;
    }
    this.active = true;
    this.nextIndex = 1;
    this.strokePoints = [{ x: point.x, y: point.y }];
    this.lastPoint = { x: point.x, y: point.y };
    this.penalizedNodes.clear();
    this.straySegments.clear();
    this.emit('node', { index: 0, node: this.nodes[0], total: this.nodes.length });
    this.bestProgress = Math.max(this.bestProgress, this.nextIndex / this.nodes.length);
  }

  move(point) {
    if (!this.active) return;
    const from = this.lastPoint;
    const steps = Math.max(1, Math.ceil(dist(from, point) / SAMPLE_STEP));
    for (let i = 1; i <= steps && this.active; i++) {
      this.processSample({ x: from.x + ((point.x - from.x) * i) / steps, y: from.y + ((point.y - from.y) * i) / steps });
    }
    this.lastPoint = { x: point.x, y: point.y };
    this.strokePoints.push(this.lastPoint);
  }

  end() {
    if (!this.active) return;
    this.active = false;
    this.retries++;
    this.emit('lift', { progress: this.nextIndex / this.nodes.length });
    this.nextIndex = 0;
    this.strokePoints = [];
  }

  processSample(sample) {
    const target = this.nodes[this.nextIndex];
    if (dist(sample, target) <= this.hitRadius) {
      this.emit('node', { index: this.nextIndex, node: target, total: this.nodes.length });
      this.nextIndex++;
      this.bestProgress = Math.max(this.bestProgress, this.nextIndex / this.nodes.length);
      if (this.nextIndex >= this.nodes.length) {
        this.completed = true;
        this.active = false;
        this.emit('traceComplete', { mistakes: this.mistakes, retries: this.retries });
      }
      return;
    }
    for (let j = this.nextIndex + 1; j < this.nodes.length; j++) {
      if (this.penalizedNodes.has(j)) continue;
      if (dist(sample, this.nodes[j]) <= this.hitRadius * WRONG_NODE_RADIUS_FACTOR) {
        this.penalizedNodes.add(j);
        this.mistakes++;
        this.emit('wrongNode', { index: j, node: this.nodes[j] });
      }
    }
    if (this.straySegments.has(this.nextIndex)) return;
    const previous = this.nodes[this.nextIndex - 1];
    if (distToSegment(sample, previous, target) > this.strayTolerance) {
      this.straySegments.add(this.nextIndex);
      this.mistakes++;
      this.emit('stray', { point: sample });
    }
  }
}
