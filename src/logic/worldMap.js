import { clamp } from './geometry.js';

export const NODE_SPACING = 66;
export const MAP_MARGIN_TOP = 70;
export const MAP_MARGIN_BOTTOM = 96;
const SWAY = 62;

export function createMapLayout(stageCount, width) {
  const height = MAP_MARGIN_TOP + MAP_MARGIN_BOTTOM + (stageCount - 1) * NODE_SPACING;
  const nodes = Array.from({ length: stageCount }, (_, i) => ({
    index: i,
    x: Math.round(width / 2 + Math.sin(i * 0.95) * SWAY + Math.sin(i * 2.3) * 8),
    y: height - MAP_MARGIN_BOTTOM - i * NODE_SPACING,
  }));
  return { width, height, nodes };
}

export function positionAlong(layout, progress) {
  const last = layout.nodes.length - 1;
  const clamped = clamp(progress, 0, last);
  const i = Math.min(last - 1, Math.floor(clamped));
  const t = clamped - i;
  const a = layout.nodes[Math.max(0, i)];
  const b = layout.nodes[Math.min(last, i + 1)];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export class MapWalker {
  constructor(layout, node, { speed = 2.4 } = {}) {
    this.layout = layout;
    this.progress = node;
    this.target = node;
    this.speed = speed;
    this.stepClock = 0;
  }

  get node() {
    return Math.round(this.progress);
  }

  get walking() {
    return this.progress !== this.target;
  }

  get direction() {
    return Math.sign(this.target - this.progress);
  }

  get position() {
    return positionAlong(this.layout, this.progress);
  }

  walkTo(node) {
    this.target = clamp(node, 0, this.layout.nodes.length - 1);
  }

  update(dt) {
    if (!this.walking) return { arrived: false, stepped: false };
    const distance = this.target - this.progress;
    const travel = this.speed * dt * Math.max(1, Math.abs(distance) / 4);
    this.progress = Math.abs(distance) <= travel ? this.target : this.progress + Math.sign(distance) * travel;
    this.stepClock += dt;
    const stepped = this.stepClock >= 0.16;
    if (stepped) this.stepClock = 0;
    return { arrived: !this.walking, stepped };
  }
}

export function nodeAt(layout, point, radius = 18) {
  let best = null;
  for (const node of layout.nodes) {
    const d = Math.hypot(node.x - point.x, node.y - point.y);
    if (d <= radius && (!best || d < best.d)) best = { node, d };
  }
  return best?.node ?? null;
}
