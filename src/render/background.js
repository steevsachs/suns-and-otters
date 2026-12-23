import { createRng } from '../logic/rng.js';
import { THEMES } from './themes.js';
import { createCanvas, glowSprite, softBlur, withAlpha } from './canvas.js';
import { SCENERY } from './scenery.js';

export const TILE_HEIGHT = 480;
const PAINT_SCALE = 2;
const TAU = Math.PI * 2;

function hashString(text) {
  let hash = 2166136261;
  for (const ch of text) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function shiftColor(color, rng, amount = 12) {
  const value = parseInt(color.slice(1), 16);
  const jitter = () => Math.round(rng.range(-amount, amount));
  const r = Math.max(0, Math.min(255, ((value >> 16) & 255) + jitter()));
  const g = Math.max(0, Math.min(255, ((value >> 8) & 255) + jitter()));
  const b = Math.max(0, Math.min(255, (value & 255) + jitter()));
  return `rgb(${r},${g},${b})`;
}

class TilePainter {
  constructor(ctx, rng, width, height) {
    this.ctx = ctx;
    this.rng = rng;
    this.width = width;
    this.height = height;
  }

  wrapped(y, reach, draw) {
    draw(y);
    if (y - reach < 0) draw(y + this.height);
    if (y + reach > this.height) draw(y - this.height);
  }

  blob(x, y, r, color, alpha = 1) {
    const ctx = this.ctx;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    this.wrapped(y, r, (yy) => {
      ctx.beginPath();
      ctx.arc(x, yy, r, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  ellipse(x, y, rx, ry, rotation, color, alpha = 1) {
    const ctx = this.ctx;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    this.wrapped(y, Math.max(rx, ry), (yy) => {
      ctx.beginPath();
      ctx.ellipse(x, yy, rx, ry, rotation, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  stroke(x, y, length, angle, width, color, alpha) {
    const ctx = this.ctx;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    this.wrapped(y, length, (yy) => {
      ctx.beginPath();
      ctx.moveTo(x - dx / 2, yy - dy / 2);
      ctx.quadraticCurveTo(x + dy * 0.2, yy - dx * 0.2, x + dx / 2, yy + dy / 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  curveX(y, { amplitude, waves, phase, center }) {
    return center + Math.sin((y / this.height) * TAU * waves + phase) * amplitude + Math.sin((y / this.height) * TAU * waves * 2 + phase * 1.7) * amplitude * 0.25;
  }

  band(curve, width, color, alpha = 1, jitter = 0) {
    for (let y = 0; y < this.height; y += 3) {
      this.blob(this.curveX(y, curve) + this.rng.range(-jitter, jitter), y, width + this.rng.range(-jitter, jitter) * 0.5, color, alpha);
    }
  }
}

const FEATURES = {
  ...SCENERY,
  path(p, o, s) {
    const curve = { amplitude: o.amplitude * s, waves: o.waves, phase: p.rng.range(0, TAU), center: p.width * p.rng.range(0.35, 0.65) };
    p.band(curve, (o.width + 4) * s, o.edge, 0.5, 2 * s);
    p.band(curve, o.width * s, o.color, 0.85, 2 * s);
    for (let i = 0; i < 90; i++) {
      const y = p.rng.range(0, p.height);
      p.blob(p.curveX(y, curve) + p.rng.range(-o.width, o.width) * s * 0.8, y, p.rng.range(0.8, 2) * s, o.edge, 0.6);
    }
  },
  river(p, o, s) {
    const curve = { amplitude: o.amplitude * s, waves: o.waves, phase: p.rng.range(0, TAU), center: p.width * p.rng.range(0.4, 0.6) };
    p.band(curve, (o.width + 6) * s, o.edge, 0.7, 2 * s);
    p.band(curve, o.width * s, o.deep, 1, 1.5 * s);
    p.band({ ...curve, center: curve.center - 4 * s }, o.width * 0.7 * s, o.color, 0.8, 2 * s);
    for (let i = 0; i < 70; i++) {
      const y = p.rng.range(0, p.height);
      p.stroke(p.curveX(y, curve) + p.rng.range(-o.width, o.width) * 0.6 * s, y, p.rng.range(4, 10) * s, p.rng.range(-0.2, 0.2), 1.2 * s, '#ffffff', 0.45);
    }
  },
  trees(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.chance(0.7) ? p.rng.pick([p.rng.range(0, 0.22), p.rng.range(0.78, 1)]) * p.width : p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(16, 28) * s;
      p.ellipse(x + r * 0.35, y + r * 0.45, r * 1.05, r * 0.9, 0, '#000000', 0.16);
      for (let k = 0; k < 14; k++) {
        const a = p.rng.range(0, TAU);
        const d = p.rng.range(0, r * 0.6);
        p.blob(x + Math.cos(a) * d, y + Math.sin(a) * d, r * p.rng.range(0.35, 0.55), shiftColor(o.colors[0], p.rng, 8), 0.95);
      }
      for (let k = 0; k < 10; k++) {
        const a = p.rng.range(0, TAU);
        const d = p.rng.range(0, r * 0.55);
        p.blob(x + Math.cos(a) * d + r * 0.25, y + Math.sin(a) * d + r * 0.25, r * p.rng.range(0.2, 0.35), o.colors[1], 0.5);
      }
      for (let k = 0; k < 10; k++) {
        const a = p.rng.range(0, TAU);
        const d = p.rng.range(0, r * 0.45);
        p.blob(x + Math.cos(a) * d - r * 0.25, y + Math.sin(a) * d - r * 0.3, r * p.rng.range(0.15, 0.28), o.colors[2], 0.75);
      }
      for (let k = 0; k < 5; k++) p.blob(x - r * 0.3 + p.rng.range(-r, r) * 0.3, y - r * 0.4 + p.rng.range(-r, r) * 0.3, r * 0.08, '#ffffff', 0.35);
    }
  },
  flowers(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const cx = p.rng.range(0, p.width);
      const cy = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors);
      for (let k = 0; k < p.rng.int(2, 6); k++) {
        const x = cx + p.rng.range(-10, 10) * s;
        const y = cy + p.rng.range(-10, 10) * s;
        for (let petal = 0; petal < 5; petal++) {
          const a = (petal / 5) * TAU;
          p.blob(x + Math.cos(a) * 1.6 * s, y + Math.sin(a) * 1.6 * s, 1.3 * s, color, 0.9);
        }
        p.blob(x, y, 0.9 * s, '#ffcf4a', 1);
      }
    }
  },
  mushrooms(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      p.blob(x + 2 * s, y + 2 * s, 3.5 * s, '#000000', 0.15);
      p.blob(x, y, 3.2 * s, p.rng.pick(['#ff6f6f', '#ff9a5f', '#f7d070']), 0.95);
      p.blob(x - 1 * s, y - 1 * s, 0.8 * s, '#ffffff', 0.9);
      p.blob(x + 1.2 * s, y + 0.5 * s, 0.6 * s, '#ffffff', 0.9);
    }
  },
  lilies(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0.25, 0.75) * p.width;
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(4, 7) * s;
      p.blob(x, y, r, '#5cb85a', 0.95);
      p.blob(x - r * 0.3, y - r * 0.3, r * 0.5, '#7fd46a', 0.6);
      if (p.rng.chance(0.4)) {
        p.blob(x + r * 0.2, y, r * 0.45, '#ffb3d6', 1);
        p.blob(x + r * 0.2, y, r * 0.18, '#fff29a', 1);
      }
    }
  },
  reeds(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.pick([p.rng.range(0, 0.18), p.rng.range(0.82, 1)]) * p.width;
      const y = p.rng.range(0, p.height);
      for (let k = 0; k < 5; k++) p.stroke(x + p.rng.range(-4, 4) * s, y + p.rng.range(-4, 4) * s, 9 * s, p.rng.range(-1.9, -1.2), 1.3 * s, '#4f9e5c', 0.8);
      p.ellipse(x, y - 4 * s, 1.4 * s, 3 * s, 0.2, '#8a5a3a', 0.9);
    }
  },
  rows(p, o, s) {
    for (let y = 0; y < p.height; y += o.spacing * s) {
      for (let x = 0; x < p.width; x += 3) p.blob(x, y + Math.sin(x * 0.05) * 2 * s, 7 * s, o.color, 0.25);
    }
  },
  vines(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      let x = p.rng.range(0, p.width);
      let y = p.rng.range(0, p.height);
      let a = p.rng.range(0, TAU);
      for (let k = 0; k < 12; k++) {
        p.stroke(x, y, 6 * s, a, 1.6 * s, '#5d9e3e', 0.85);
        if (k % 3 === 0) p.ellipse(x, y, 3.2 * s, 2 * s, a, '#7fc451', 0.9);
        x += Math.cos(a) * 5 * s;
        y += Math.sin(a) * 5 * s;
        a += p.rng.range(-0.6, 0.6);
      }
    }
  },
  pumpkins(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(5, 8) * s;
      p.ellipse(x + 2 * s, y + 3 * s, r * 1.2, r, 0, '#000000', 0.15);
      p.ellipse(x - r * 0.5, y, r * 0.6, r * 0.85, 0, '#f08a2c', 1);
      p.ellipse(x + r * 0.5, y, r * 0.6, r * 0.85, 0, '#f08a2c', 1);
      p.ellipse(x, y, r * 0.7, r * 0.95, 0, '#ffa040', 1);
      p.blob(x - r * 0.3, y - r * 0.4, r * 0.2, '#ffd08a', 0.8);
      p.blob(x, y - r * 0.9, r * 0.18, '#6b4a2a', 1);
    }
  },
  hay(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      for (let k = 0; k < 6; k++) p.stroke(x + p.rng.range(-5, 5) * s, y + p.rng.range(-3, 3) * s, 7 * s, p.rng.range(-0.5, 0.5), 1.2 * s, '#f3d27a', 0.8);
    }
  },
  sunflowers(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.chance(0.75) ? p.rng.pick([p.rng.range(0, 0.25), p.rng.range(0.75, 1)]) * p.width : p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(7, 11) * s;
      p.ellipse(x + r * 0.6, y + r * 0.2, r * 0.9, r * 0.4, 0.6, '#5f9e3a', 0.9);
      p.blob(x + 2 * s, y + 3 * s, r * 1.2, '#000000', 0.12);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU;
        p.ellipse(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.45, r * 0.22, a, k % 2 ? '#ffd23a' : '#ffe56a', 1);
      }
      p.blob(x, y, r * 0.55, '#8a5a2a', 1);
      p.blob(x - r * 0.15, y - r * 0.15, r * 0.3, '#a8743a', 0.8);
    }
  },
  rocks(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(5, 14) * s;
      p.ellipse(x + r * 0.3, y + r * 0.35, r, r * 0.8, 0, '#000000', 0.15);
      const [base, mid, light] = o.colors ?? ['#8d958f', '#a9b0aa', '#d0d6d0'];
      p.ellipse(x, y, r, r * 0.8, p.rng.range(0, 1), base, 1);
      p.ellipse(x - r * 0.2, y - r * 0.2, r * 0.7, r * 0.5, 0.3, mid, 1);
      p.ellipse(x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.2, 0.3, light, 0.8);
    }
  },
  tufts(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      for (let k = 0; k < 4; k++) p.stroke(x + k * s, y, 5 * s, -1.4 + k * 0.25, 1.1 * s, o.color ?? '#6f9a6a', 0.7);
    }
  },
  mist(p, o, s) {
    for (let i = 0; i < o.count; i++) p.ellipse(p.rng.range(0, p.width), p.rng.range(0, p.height), p.rng.range(30, 60) * s, p.rng.range(10, 20) * s, 0, o.color ?? '#ffffff', o.alpha ?? 0.22);
  },
  stones(p, o, s) {
    const curve = { amplitude: 40 * s, waves: 1, phase: p.rng.range(0, TAU), center: p.width * 0.5 };
    for (let y = 0; y < p.height; y += p.height / o.count) {
      const x = p.curveX(y, curve);
      p.ellipse(x + 2 * s, y + 2 * s, 8 * s, 5 * s, 0, '#000000', 0.12);
      p.ellipse(x, y, 8 * s, 5 * s, p.rng.range(-0.3, 0.3), '#c9c3c8', 1);
      p.ellipse(x - 2 * s, y - 1.5 * s, 4 * s, 2 * s, 0, '#e6e1e4', 0.9);
    }
  },
  petalCarpet(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      p.ellipse(p.rng.range(0, p.width), p.rng.range(0, p.height), 1.6 * s, 1 * s, p.rng.range(0, TAU), p.rng.pick(o.colors ?? ['#ffb7d0', '#ffd3e3', '#ffffff']), 0.85);
    }
  },
  glowshrooms(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors ?? ['#7ff6ff', '#ff9cf0', '#c8a0ff']);
      p.blob(x, y, 9 * s, color, 0.12);
      p.blob(x, y, 5 * s, color, 0.18);
      p.blob(x, y, 2.6 * s, color, 1);
      p.blob(x - 0.7 * s, y - 0.7 * s, 0.9 * s, '#ffffff', 0.9);
    }
  },
  pines(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.chance(0.7) ? p.rng.pick([p.rng.range(0, 0.22), p.rng.range(0.78, 1)]) * p.width : p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(14, 22) * s;
      p.ellipse(x + r * 0.4, y + r * 0.5, r, r * 0.85, 0, '#4a6a9a', 0.2);
      for (let layer = 0; layer < 3; layer++) {
        const lr = r * (1 - layer * 0.28);
        const points = 8;
        const ctx = p.ctx;
        ctx.fillStyle = (o.colors ?? ['#2f6b52', '#3a7d5e', '#4b8f6a'])[layer];
        p.wrapped(y, r, (yy) => {
          ctx.beginPath();
          for (let k = 0; k <= points * 2; k++) {
            const a = (k / (points * 2)) * TAU;
            const rr = k % 2 === 0 ? lr : lr * 0.65;
            ctx.lineTo(x + Math.cos(a) * rr, yy + Math.sin(a) * rr);
          }
          ctx.fill();
        });
        for (let k = 0; k < 6; k++) p.blob(x - lr * 0.3 + p.rng.range(-lr, lr) * 0.4, y - lr * 0.3 + p.rng.range(-lr, lr) * 0.4, lr * 0.12, '#ffffff', 0.85);
      }
    }
  },
  ice(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      p.ellipse(x, y, p.rng.range(18, 34) * s, p.rng.range(10, 18) * s, p.rng.range(0, 1), '#bfe0f6', 0.8);
      p.stroke(x - 6 * s, y - 2 * s, 12 * s, -0.4, 1.4 * s, '#ffffff', 0.8);
    }
  },
  footprints(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x0 = p.rng.range(0.2, 0.8) * p.width;
      for (let y = 0; y < p.height; y += 14 * s) {
        const x = x0 + Math.sin(y * 0.01 + i) * 20 * s + ((y / (14 * s)) % 2 ? 4 : -4) * s;
        p.ellipse(x, y, 1.8 * s, 2.6 * s, 0, '#c6d6ea', 0.9);
      }
    }
  },
  candyStripes(p, o, s) {
    const curve = { amplitude: 60 * s, waves: 1, phase: p.rng.range(0, TAU), center: p.width * 0.3 };
    for (let y = 0; y < p.height; y += 2) {
      const stripe = Math.floor(y / (10 * s)) % 2 === 0;
      p.blob(p.curveX(y, curve), y, 10 * s, stripe ? '#ff7fb0' : '#fff4f8', 1);
    }
  },
  gumdrops(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(['#ff6f9e', '#6fd8ff', '#ffe14a', '#8ee07a', '#c49cff']);
      p.blob(x + 1.5 * s, y + 2 * s, 4 * s, '#000000', 0.12);
      p.blob(x, y, 3.6 * s, color, 1);
      p.blob(x - 1.2 * s, y - 1.2 * s, 1.1 * s, '#ffffff', 0.8);
    }
  },
  lollipops(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.pick([p.rng.range(0, 0.2), p.rng.range(0.8, 1)]) * p.width;
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(10, 16) * s;
      const colors = p.rng.pick([['#ff5f9e', '#ffffff'], ['#5fd4ff', '#ffffff'], ['#ffe14a', '#ff8f5f']]);
      p.blob(x + r * 0.3, y + r * 0.4, r, '#000000', 0.14);
      p.blob(x, y, r, colors[0], 1);
      for (let k = 0; k < 40; k++) {
        const a = k * 0.45;
        const d = (k / 40) * r * 0.9;
        p.blob(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.12, colors[1], 0.9);
      }
      p.blob(x - r * 0.35, y - r * 0.35, r * 0.18, '#ffffff', 0.6);
    }
  },
};

export function paintTile(themeName, seed = 1) {
  const theme = THEMES[themeName];
  const rng = createRng(hashString(themeName) ^ seed);
  const width = 240 * PAINT_SCALE;
  const height = TILE_HEIGHT * PAINT_SCALE;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const painter = new TilePainter(ctx, rng, width, height);
  ctx.fillStyle = theme.base;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 70; i++) {
    painter.ellipse(rng.range(0, width), rng.range(0, height), rng.range(20, 70) * PAINT_SCALE, rng.range(14, 40) * PAINT_SCALE, rng.range(0, Math.PI), rng.pick(theme.patches), 0.22);
  }
  for (let i = 0; i < 2600; i++) {
    painter.stroke(rng.range(0, width), rng.range(0, height), rng.range(3, 9) * PAINT_SCALE, rng.range(-0.7, 0.7) - 0.4, rng.range(0.8, 2.2) * PAINT_SCALE, shiftColor(rng.pick(theme.strokes), rng, 10), 0.22);
  }
  for (const [name, options] of theme.features) FEATURES[name](painter, options, PAINT_SCALE);
  for (let i = 0; i < 900; i++) {
    painter.stroke(rng.range(0, width), rng.range(0, height), rng.range(2, 5) * PAINT_SCALE, rng.range(-0.8, 0.8), 0.8 * PAINT_SCALE, rng.chance(0.5) ? '#ffffff' : '#000000', 0.05);
  }
  return canvas;
}

function paintCloudShadows(width, height, rng) {
  const canvas = createCanvas(width, height);
  const painter = new TilePainter(canvas.getContext('2d'), rng, width, height);
  for (let i = 0; i < 7; i++) {
    const x = rng.range(0, width);
    const y = rng.range(0, height);
    for (let k = 0; k < 8; k++) painter.blob(x + rng.range(-50, 50), y + rng.range(-30, 30), rng.range(30, 60), '#000000', 0.03);
  }
  return softBlur(canvas, 8);
}

export class ScrollingBackground {
  constructor(themeName, viewHeight) {
    this.theme = THEMES[themeName];
    this.themeName = themeName;
    this.viewHeight = viewHeight;
    this.tile = paintTile(themeName);
    this.blurredTile = softBlur(this.tile, 10);
    this.clouds = paintCloudShadows(this.tile.width, this.tile.height, createRng(hashString(themeName) + 7));
    this.width = 240 * PAINT_SCALE;
    this.height = Math.ceil(viewHeight * PAINT_SCALE);
    this.canvas = createCanvas(this.width, this.height);
    this.ctx = this.canvas.getContext('2d');
    this.edgeCanvas = createCanvas(this.width, this.height);
    this.edgeCtx = this.edgeCanvas.getContext('2d');
    this.scroll = 0;
    this.cloudScroll = 0;
    this.time = 0;
    this.speed = 18;
  }

  update(dt) {
    this.time += dt;
    this.scroll = (this.scroll + this.speed * dt * PAINT_SCALE) % this.tile.height;
    this.cloudScroll = (this.cloudScroll + this.speed * 1.8 * dt * PAINT_SCALE) % this.clouds.height;
  }

  drawTile(ctx, tile, offset) {
    const y = offset - tile.height;
    ctx.drawImage(tile, 0, y);
    ctx.drawImage(tile, 0, y + tile.height);
    if (y + tile.height * 2 < this.height) ctx.drawImage(tile, 0, y + tile.height * 2);
  }

  composite() {
    const ctx = this.ctx;
    this.drawTile(ctx, this.tile, this.scroll);

    const edge = this.edgeCtx;
    edge.globalCompositeOperation = 'source-over';
    edge.clearRect(0, 0, this.width, this.height);
    this.drawTile(edge, this.blurredTile, this.scroll);
    edge.globalCompositeOperation = 'destination-in';
    const mask = edge.createLinearGradient(0, 0, 0, this.height);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.28, 'rgba(0,0,0,0)');
    mask.addColorStop(0.72, 'rgba(0,0,0,0)');
    mask.addColorStop(1, 'rgba(0,0,0,0.9)');
    edge.fillStyle = mask;
    edge.fillRect(0, 0, this.width, this.height);
    ctx.drawImage(this.edgeCanvas, 0, 0);

    this.drawTile(ctx, this.clouds, this.cloudScroll);

    ctx.globalAlpha = this.theme.dark ? 0.08 : 0.16;
    ctx.fillStyle = this.theme.haze;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalAlpha = 1;

    this.drawLightRays(ctx);
  }

  drawLightRays(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const pulse = 0.035 + 0.025 * Math.sin(this.time * 0.6 + i * 2.1);
      const x = ((i * 190 + this.time * 6) % (this.width + 300)) - 150;
      const gradient = ctx.createLinearGradient(x, 0, x + 120, 0);
      gradient.addColorStop(0, withAlpha(this.theme.light, 0));
      gradient.addColorStop(0.5, withAlpha(this.theme.light, pulse));
      gradient.addColorStop(1, withAlpha(this.theme.light, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 120, 0);
      ctx.lineTo(x + 120 - this.height * 0.5, this.height);
      ctx.lineTo(x - this.height * 0.5, this.height);
      ctx.fill();
    }
    ctx.restore();
  }

  draw(targetCtx, viewWidth, viewHeight) {
    this.composite();
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.drawImage(this.canvas, 0, 0, viewWidth, viewHeight);
    targetCtx.imageSmoothingEnabled = false;
  }
}

export function makeVignette(width, height, color) {
  const scale = 2;
  const canvas = createCanvas(width * scale, height * scale);
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(canvas.width / 2, canvas.height * 0.5, canvas.height * 0.3, canvas.width / 2, canvas.height * 0.5, canvas.height * 0.75);
  gradient.addColorStop(0, withAlpha(color, 0));
  gradient.addColorStop(1, withAlpha(color, 0.45));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

export { glowSprite };
