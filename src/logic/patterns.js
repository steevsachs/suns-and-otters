import { clamp, dist, distToSegment, resampleByArcLength } from './geometry.js';
import { NODE_HIT_RADIUS } from './config.js';

export const MIN_NODE_SPACING = 26;
export const SEGMENT_CLEARANCE = NODE_HIT_RADIUS + 7;
export const SPRINKLE_VARIANTS = 5;

const TAU = Math.PI * 2;

const sampleCurve = (fn, samples = 120) =>
  Array.from({ length: samples + 1 }, (_, i) => fn(i / samples));

const TEMPLATES = {
  zigzag: (rng) => {
    const teeth = rng.int(2, 4);
    return {
      corners: Array.from({ length: teeth + 1 }, (_, i) => ({ x: -1 + (2 * i) / teeth, y: i % 2 === 0 ? -0.6 : 0.6 })),
    };
  },
  vee: () => ({ corners: [{ x: -1, y: -1 }, { x: 0, y: 1 }, { x: 1, y: -1 }] }),
  arc: () => ({ curve: sampleCurve((t) => ({ x: Math.cos(Math.PI + t * Math.PI), y: Math.sin(Math.PI + t * Math.PI) * 0.8 })) }),
  wave: (rng) => {
    const cycles = rng.pick([1, 1.5]);
    return { curve: sampleCurve((t) => ({ x: -1 + 2 * t, y: Math.sin(t * TAU * cycles) * 0.6 })) };
  },
  hook: () => ({ corners: [{ x: -1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 0.2 }] }),
  circle: () => ({ curve: sampleCurve((t) => ({ x: Math.cos(-Math.PI / 2 + t * TAU * 0.86), y: Math.sin(-Math.PI / 2 + t * TAU * 0.86) })) }),
  heart: () => ({
    curve: sampleCurve((t) => {
      const a = Math.PI * 0.06 + t * TAU * 0.88;
      const x = 16 * Math.sin(a) ** 3;
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      return { x: x / 16, y: -y / 16 };
    }),
    upright: true,
  }),
  sCurve: () => ({
    curve: sampleCurve((t) => {
      if (t < 0.5) {
        const a = -(t / 0.5) * Math.PI * 1.5;
        return { x: Math.cos(a) * 0.5, y: -0.5 + Math.sin(a) * 0.5 };
      }
      const b = -Math.PI / 2 + ((t - 0.5) / 0.5) * Math.PI * 1.5;
      return { x: Math.cos(b) * 0.5, y: 0.5 + Math.sin(b) * 0.5 };
    }),
    upright: true,
  }),
  triangle: () => ({ corners: [{ x: 0, y: -1 }, { x: 1, y: 0.8 }, { x: -1, y: 0.8 }, { x: -0.15, y: -0.7 }] }),
  square: () => ({ corners: [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }, { x: -1, y: -0.3 }] }),
  star: () => {
    const points = [0, 2, 4, 1, 3].map((k) => ({ x: Math.cos(-Math.PI / 2 + (k * TAU) / 5), y: Math.sin(-Math.PI / 2 + (k * TAU) / 5) }));
    return { corners: points, upright: true };
  },
  spiral: (rng) => {
    const turns = rng.pick([1.3, 1.6]);
    return { curve: sampleCurve((t) => ({ x: Math.cos(t * TAU * turns) * (0.25 + 0.75 * t), y: Math.sin(t * TAU * turns) * (0.25 + 0.75 * t) }), 200) };
  },
  infinity: () => ({ curve: sampleCurve((t) => ({ x: Math.sin(t * TAU * 0.92), y: Math.sin(t * TAU * 1.84) * 0.6 })) }),
  flower: () => ({
    curve: sampleCurve((t) => {
      const a = t * TAU * 0.95;
      const r = 0.45 + 0.55 * Math.abs(Math.cos(a * 2.5));
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    }, 240),
  }),
  bolt: () => ({ corners: [{ x: 0.4, y: -1 }, { x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: -0.4, y: 1 }] }),
  houseOutline: () => ({
    corners: [{ x: -0.8, y: 1 }, { x: -0.8, y: -0.1 }, { x: 0, y: -1 }, { x: 0.8, y: -0.1 }, { x: 0.8, y: 1 }, { x: 0, y: 1 }],
    upright: true,
  }),
};

export const TEMPLATE_TIERS = [
  ['zigzag', 'vee', 'arc', 'wave', 'hook'],
  ['circle', 'heart', 'sCurve', 'triangle', 'square', 'zigzag', 'wave', 'houseOutline'],
  ['star', 'spiral', 'infinity', 'flower', 'bolt', 'heart', 'randomWalk'],
];

function subdivideCorners(corners, count) {
  if (count <= corners.length) return resampleByArcLength(corners, count);
  const segments = corners.slice(1).map((point, i) => ({ from: corners[i], to: point, splits: 1 }));
  for (let extra = count - corners.length; extra > 0; extra--) {
    const longest = segments.reduce((best, s) => (dist(s.from, s.to) / s.splits > dist(best.from, best.to) / best.splits ? s : best));
    longest.splits++;
  }
  const nodes = [{ ...corners[0] }];
  for (const s of segments) {
    for (let k = 1; k <= s.splits; k++) {
      const t = k / s.splits;
      nodes.push({ x: s.from.x + (s.to.x - s.from.x) * t, y: s.from.y + (s.to.y - s.from.y) * t });
    }
  }
  return nodes;
}

function transformToBounds(points, rng, bounds, { upright = false } = {}) {
  const angle = upright ? rng.range(-0.25, 0.25) : rng.range(0, TAU);
  const flip = rng.chance(0.5) ? -1 : 1;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const rotated = points.map((p) => ({ x: (p.x * flip) * cos - p.y * sin, y: (p.x * flip) * sin + p.y * cos }));
  const xs = rotated.map((p) => p.x);
  const ys = rotated.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1;
  const spanY = Math.max(...ys) - minY || 1;
  const scale = Math.min(bounds.w / spanX, bounds.h / spanY) * rng.range(0.85, 1);
  const offsetX = bounds.x + (bounds.w - spanX * scale) / 2;
  const offsetY = bounds.y + (bounds.h - spanY * scale) / 2;
  return rotated.map((p) => ({ x: offsetX + (p.x - minX) * scale, y: offsetY + (p.y - minY) * scale }));
}

export function validatePath(points, { minSpacing = MIN_NODE_SPACING, clearance = SEGMENT_CLEARANCE } = {}) {
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (dist(points[i], points[j]) < minSpacing) return false;
    }
  }
  for (let i = 0; i < points.length - 1; i++) {
    for (let j = i + 2; j < points.length; j++) {
      if (distToSegment(points[j], points[i], points[i + 1]) < clearance) return false;
    }
  }
  return true;
}

function randomWalk(rng, count, bounds, tier) {
  const turnRange = [0.9, 1.6, 2.4][tier] ?? 1.6;
  for (let attempt = 0; attempt < 60; attempt++) {
    const nodes = [{ x: rng.range(bounds.x, bounds.x + bounds.w), y: rng.range(bounds.y, bounds.y + bounds.h) }];
    let heading = rng.range(0, TAU);
    while (nodes.length < count) {
      const last = nodes[nodes.length - 1];
      let placed = false;
      for (let tryIndex = 0; tryIndex < 30 && !placed; tryIndex++) {
        const turn = rng.range(-turnRange, turnRange);
        const length = rng.range(32, 52);
        const candidate = { x: last.x + Math.cos(heading + turn) * length, y: last.y + Math.sin(heading + turn) * length };
        if (candidate.x < bounds.x || candidate.x > bounds.x + bounds.w || candidate.y < bounds.y || candidate.y > bounds.y + bounds.h) continue;
        if (nodes.some((n) => dist(n, candidate) < MIN_NODE_SPACING)) continue;
        let clear = true;
        for (let s = 0; s < nodes.length - 1 && clear; s++) {
          if (distToSegment(candidate, nodes[s], nodes[s + 1]) < SEGMENT_CLEARANCE) clear = false;
        }
        for (let s = 0; s < nodes.length - 1 && clear; s++) {
          if (distToSegment(nodes[s], last, candidate) < SEGMENT_CLEARANCE) clear = false;
        }
        if (!clear) continue;
        nodes.push(candidate);
        heading += turn;
        placed = true;
      }
      if (!placed) break;
    }
    if (nodes.length === count && validatePath(nodes)) return nodes;
  }
  return null;
}

function safeZigzag(count, bounds) {
  const perRow = Math.max(2, Math.ceil(Math.sqrt(count)));
  const rows = Math.ceil(count / perRow);
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / perRow);
    const column = row % 2 === 0 ? i % perRow : perRow - 1 - (i % perRow);
    nodes.push({
      x: bounds.x + (bounds.w * (column + 0.5)) / perRow,
      y: bounds.y + (bounds.h * (row + 0.5)) / Math.max(rows, 1),
    });
  }
  return nodes;
}

function templateNodes(name, rng, count, bounds) {
  const template = TEMPLATES[name](rng);
  const normalized = template.corners ? subdivideCorners(template.corners, count) : resampleByArcLength(template.curve, count);
  const nodes = transformToBounds(normalized, rng, bounds, template);
  return rng.chance(0.5) ? nodes.reverse() : nodes;
}

function decorate(points, rng) {
  return points.map((p, index) => ({
    x: Math.round(p.x),
    y: Math.round(p.y),
    kind: index === 0 || index === points.length - 1 || index % 3 === 0 ? 'cupcake' : 'sprinkle',
    variant: rng.int(0, SPRINKLE_VARIANTS - 1),
  }));
}

export function generatePattern(rng, { nodeCount, tier = 0, bounds, template: forcedTemplate } = {}) {
  const count = clamp(Math.round(nodeCount), 2, 20);
  const tierIndex = clamp(tier, 0, TEMPLATE_TIERS.length - 1);
  const candidates = forcedTemplate ? [forcedTemplate] : rng.shuffle(TEMPLATE_TIERS[tierIndex]);

  for (const name of candidates) {
    for (let attempt = 0; attempt < 25; attempt++) {
      const points = name === 'randomWalk' ? randomWalk(rng, count, bounds, tierIndex) : templateNodes(name, rng, count, bounds);
      if (points && validatePath(points)) return { template: name, nodes: decorate(points, rng) };
    }
  }
  const walk = randomWalk(rng, count, bounds, tierIndex);
  if (walk) return { template: 'randomWalk', nodes: decorate(walk, rng) };
  return { template: 'safeZigzag', nodes: decorate(safeZigzag(count, bounds), rng) };
}
