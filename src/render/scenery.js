const TAU = Math.PI * 2;

function withAlphaFill(ctx, color, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
}

export function rect(p, x, y, w, h, color, alpha = 1) {
  const ctx = p.ctx;
  p.wrapped(y, h, (yy) => {
    withAlphaFill(ctx, color, alpha);
    ctx.fillRect(x, yy, w, h);
  });
  ctx.globalAlpha = 1;
}

export function roundRect(p, x, y, w, h, r, color, alpha = 1) {
  const ctx = p.ctx;
  p.wrapped(y, h, (yy) => {
    withAlphaFill(ctx, color, alpha);
    ctx.beginPath();
    ctx.roundRect(x, yy, w, h, r);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

export function polygon(p, points, color, alpha = 1) {
  const ctx = p.ctx;
  const ys = points.map(([, y]) => y);
  const top = Math.min(...ys);
  const reach = Math.max(...ys) - top;
  p.wrapped(top, reach, (yy) => {
    withAlphaFill(ctx, color, alpha);
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y - top + yy);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function arcStroke(p, x, y, r, start, end, width, color, alpha) {
  const ctx = p.ctx;
  p.wrapped(y, r + width, (yy) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, yy, r, start, end);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

function curve(p, points, width, color, alpha) {
  const ctx = p.ctx;
  const ys = points.map(([, y]) => y);
  const top = Math.min(...ys);
  p.wrapped(top, Math.max(...ys) - top + width, (yy) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1] - top + yy);
    for (let i = 1; i < points.length - 1; i += 2) {
      ctx.quadraticCurveTo(points[i][0], points[i][1] - top + yy, points[i + 1][0], points[i + 1][1] - top + yy);
    }
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

const edgeX = (p, edgeBias = 0.7) =>
  p.rng.chance(edgeBias) ? p.rng.pick([p.rng.range(0, 0.2), p.rng.range(0.8, 1)]) * p.width : p.rng.range(0, p.width);

function drawGamepad(p, x, y, s, color) {
  p.blob(x - 7 * s, y + 2 * s, 5 * s, color, 1);
  p.blob(x + 7 * s, y + 2 * s, 5 * s, color, 1);
  roundRect(p, x - 9 * s, y - 4 * s, 18 * s, 9 * s, 3 * s, color);
  rect(p, x - 10 * s, y - 0.5 * s, 4.5 * s, 1.5 * s, '#3a3050');
  rect(p, x - 8.5 * s, y - 2 * s, 1.5 * s, 4.5 * s, '#3a3050');
  for (const [dx, dy, c] of [[6, -1.5, '#ff5a7a'], [8.5, 0.5, '#5ab8ff'], [3.5, 0.5, '#ffd34a'], [6, 2.5, '#6ee07a']]) p.blob(x + dx * s, y + dy * s, 1.1 * s, c, 1);
  p.blob(x - 3 * s, y - 3 * s, 1.2 * s, '#ffffff', 0.5);
}

function drawScreenScene(p, x, y, w, h, s) {
  const bands = ['#7fd3ff', '#9adcff', '#b6e6ff', '#d2f0ff'];
  bands.forEach((color, i) => rect(p, x, y + (i * h * 0.55) / bands.length, w, (h * 0.55) / bands.length + 1, color));
  rect(p, x, y + h * 0.55, w, h * 0.45, '#6ccf5a');
  p.ellipse(x + w * 0.25, y + h * 0.62, w * 0.3, h * 0.16, 0, '#58b84c', 1);
  p.ellipse(x + w * 0.78, y + h * 0.6, w * 0.26, h * 0.13, 0, '#58b84c', 1);
  p.blob(x + w * 0.8, y + h * 0.2, h * 0.11, '#ffe14a', 1);
  for (const [cx, cy] of [[0.2, 0.18], [0.45, 0.28]]) {
    p.blob(x + w * cx, y + h * cy, h * 0.06, '#ffffff', 1);
    p.blob(x + w * cx + h * 0.06, y + h * cy, h * 0.07, '#ffffff', 1);
  }
  const block = 3 * s;
  for (let i = 0; i < 5; i++) rect(p, x + w * 0.55 + i * block, y + h * 0.42, block - 1, block - 1, '#c8864a');
  rect(p, x + w * 0.62, y + h * 0.3, block, block, '#ffd34a');
  rect(p, x + w * 0.3, y + h * 0.48, block * 1.5, block * 2, '#ff6f9e');
  rect(p, x + w * 0.3 + block * 0.3, y + h * 0.48 + block * 0.4, block * 0.4, block * 0.4, '#2b1d2e');
  for (let line = y; line < y + h; line += 2 * s) rect(p, x, line, w, 0.8 * s, '#000000', 0.12);
  polygon(p, [[x, y], [x + w * 0.35, y], [x, y + h * 0.5]], '#ffffff', 0.12);
}

function drawMonitor(p, x, y, w, h, s) {
  roundRect(p, x + 5 * s, y + 7 * s, w, h + 14 * s, 8 * s, '#000000', 0.25);
  rect(p, x + w * 0.4, y + h + 4 * s, w * 0.2, 10 * s, '#4a4460');
  roundRect(p, x + w * 0.25, y + h + 12 * s, w * 0.5, 5 * s, 2 * s, '#5a5474');
  p.blob(x + w / 2, y + h / 2, w * 0.75, '#7fe8ff', 0.1);
  roundRect(p, x - 6 * s, y - 6 * s, w + 12 * s, h + 14 * s, 7 * s, '#4a4460');
  roundRect(p, x - 6 * s, y - 6 * s, w + 12 * s, 4 * s, 3 * s, '#6e6890');
  roundRect(p, x - 1 * s, y - 1 * s, w + 2 * s, h + 2 * s, 4 * s, '#1a1830');
  drawScreenScene(p, x, y, w, h, s);
  p.blob(x + w - 2 * s, y + h + 4 * s, 1.4 * s, '#6effa0', 1);
  p.blob(x + w - 2 * s, y + h + 4 * s, 4 * s, '#6effa0', 0.25);
}

function drawConsole(p, x, y, s) {
  const w = 74 * s;
  const h = 34 * s;
  roundRect(p, x + 4 * s, y + 5 * s, w, h, 6 * s, '#000000', 0.25);
  roundRect(p, x, y, w, h, 6 * s, '#d8d2ec');
  roundRect(p, x, y, w, 6 * s, 4 * s, '#f0ecfa');
  rect(p, x + 4 * s, y + h - 6 * s, w - 8 * s, 2 * s, '#b8b0d4');
  roundRect(p, x + 14 * s, y + 7 * s, 46 * s, 9 * s, 2 * s, '#4a4460');
  roundRect(p, x + 22 * s, y - 8 * s, 30 * s, 17 * s, 2 * s, '#ff6f9e');
  rect(p, x + 25 * s, y - 5 * s, 24 * s, 9 * s, '#fff0f6');
  rect(p, x + 28 * s, y - 2 * s, 18 * s, 2 * s, '#7fd3ff');
  for (const [dx, color] of [[10, '#ff5a7a'], [20, '#4a4460']]) roundRect(p, x + dx * s, y + 21 * s, 7 * s, 4 * s, 1.5 * s, color);
  p.blob(x + w - 9 * s, y + 23 * s, 1.6 * s, '#6effa0', 1);
  p.blob(x + w - 9 * s, y + 23 * s, 4 * s, '#6effa0', 0.3);
  for (const port of [0, 1]) rect(p, x + (8 + port * 50) * s, y + h - 4 * s, 8 * s, 4 * s, '#4a4460');
}

const CLASSIC_SCENERY = {
  shore(p, o, s) {
    const wave = { amplitude: 12 * s, waves: 2, phase: p.rng.range(0, TAU), center: p.width * (o.side ?? 0.8) };
    for (let y = 0; y < p.height; y += 2) {
      const x = p.curveX(y, wave);
      rect(p, x - 10 * s, y, 12 * s, 2, o.wet, 0.5);
      rect(p, x, y, p.width - x, 2, o.sea);
      rect(p, x + 18 * s, y, p.width - x, 2, o.deep, 0.6);
    }
    for (let y = 0; y < p.height; y += 3) p.blob(p.curveX(y, wave) + p.rng.range(-1, 1) * s, y, 2.6 * s, o.foam, 0.8);
    for (let i = 0; i < 50; i++) {
      const y = p.rng.range(0, p.height);
      p.stroke(p.curveX(y, wave) + p.rng.range(8, 50) * s, y, p.rng.range(6, 12) * s, p.rng.range(-0.2, 0.2), 1.4 * s, o.foam, 0.45);
    }
  },
  shells(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0.04, o.maxX ?? 0.65) * p.width;
      const y = p.rng.range(0, p.height);
      if (p.rng.chance(0.35)) {
        const points = [];
        for (let k = 0; k < 10; k++) {
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          const r = (k % 2 === 0 ? 4.5 : 2) * s;
          points.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
        }
        polygon(p, points, p.rng.pick(['#ff9a5a', '#ffb347', '#ff7f8e']));
        p.blob(x, y, 1 * s, '#fff2d0', 0.8);
      } else {
        const color = p.rng.pick(o.colors);
        p.ellipse(x + 1 * s, y + 1.5 * s, 4 * s, 3 * s, 0, '#000000', 0.12);
        p.ellipse(x, y, 4 * s, 3.4 * s, 0, color, 1);
        for (let k = -2; k <= 2; k++) p.stroke(x + k * 1.3 * s, y, 5 * s, Math.PI / 2 + k * 0.25, 0.6 * s, '#ffffff', 0.6);
      }
    }
  },
  sprouts(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      p.stroke(x - 1.5 * s, y, 5 * s, -1.9, 1.4 * s, '#5fbf4a', 0.95);
      p.stroke(x + 1.5 * s, y, 5 * s, -1.2, 1.4 * s, '#7fd45f', 0.95);
      if (o.tops && p.rng.chance(0.5)) p.blob(x, y + 3 * s, 2 * s, p.rng.pick(o.tops), 1);
    }
  },
  honeycomb(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const cx = p.rng.range(0, p.width);
      const cy = p.rng.range(0, p.height);
      const size = p.rng.range(5, 7) * s;
      const cells = p.rng.int(4, 9);
      for (let k = 0; k < cells; k++) {
        const q = p.rng.int(-1, 1);
        const r = p.rng.int(-1, 1);
        const x = cx + size * 1.75 * (q + r / 2);
        const y = cy + size * 1.5 * r;
        const hex = Array.from({ length: 6 }, (_, j) => [x + Math.cos((j / 6) * TAU + Math.PI / 6) * size, y + Math.sin((j / 6) * TAU + Math.PI / 6) * size]);
        polygon(p, hex, '#c98a1a', 0.9);
        polygon(p, hex.map(([hx, hy]) => [x + (hx - x) * 0.8, y + (hy - y) * 0.8]), p.rng.pick(['#ffc43a', '#ffd45a', '#ffb52a']), 1);
        p.blob(x - size * 0.25, y - size * 0.3, size * 0.2, '#fff2b0', 0.7);
      }
    }
  },
  bamboo(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.85);
      const w = p.rng.range(5, 8) * s;
      const color = p.rng.pick(['#7fc45a', '#6ab04c', '#8fd46a']);
      rect(p, x + 2 * s, 0, w, p.height, '#000000', 0.12);
      rect(p, x, 0, w, p.height, color);
      rect(p, x + w * 0.2, 0, w * 0.2, p.height, '#c6f0a0', 0.5);
      const gap = p.rng.range(30, 46) * s;
      const offset = p.rng.range(0, gap);
      for (let y = offset; y < p.height; y += gap) {
        rect(p, x - 1 * s, y, w + 2 * s, 2 * s, '#4f8f3e');
        if (p.rng.chance(0.6)) {
          const dir = p.rng.sign();
          p.ellipse(x + w / 2 + dir * 9 * s, y + 4 * s, 10 * s, 2.6 * s, dir * 0.4, '#5fae4a', 0.95);
          p.ellipse(x + w / 2 + dir * 7 * s, y + 9 * s, 8 * s, 2.2 * s, dir * 0.7, '#7fc45a', 0.95);
        }
      }
    }
  },
  neonCarpet(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors);
      const shape = p.rng.int(0, 2);
      if (shape === 0) p.stroke(x, y, 10 * s, p.rng.range(-1, 1), 1.6 * s, color, 0.45);
      else if (shape === 1) polygon(p, [[x, y - 4 * s], [x + 4 * s, y + 3 * s], [x - 4 * s, y + 3 * s]], color, 0.35);
      else p.blob(x, y, 2.2 * s, color, 0.4);
    }
  },
  cables(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x0 = p.rng.range(0, p.width);
      const y0 = p.rng.range(0, p.height);
      const points = [[x0, y0]];
      for (let k = 0; k < 4; k++) points.push([p.rng.range(0, p.width), y0 + (k + 1) * p.rng.range(20, 40) * s]);
      curve(p, points, 2.4 * s, '#1a1530', 0.85);
      curve(p, points.map(([x, y]) => [x - 0.6 * s, y - 0.6 * s]), 0.8 * s, '#6e6890', 0.8);
    }
  },
  monitors(p, o, s) {
    const spacing = p.height / o.count;
    for (let i = 0; i < o.count; i++) {
      const w = p.rng.range(120, 140) * s;
      const h = w * 0.68;
      const left = i % 2 === 0;
      const x = left ? p.rng.range(-20, 6) * s : p.width - w - p.rng.range(-20, 6) * s;
      drawMonitor(p, x, i * spacing + p.rng.range(10, 30) * s, w, h, s);
    }
  },
  consoles(p, o, s) {
    const spacing = p.height / o.count;
    for (let i = 0; i < o.count; i++) {
      const left = i % 2 === 1;
      const x = left ? p.rng.range(8, 24) * s : p.width - p.rng.range(88, 100) * s;
      const y = i * spacing + spacing * 0.62;
      drawConsole(p, x, y, s);
      const padX = left ? x + 100 * s : x - 30 * s;
      curve(p, [[x + (left ? 70 : 8) * s, y + 34 * s], [padX, y + 60 * s], [padX, y + 44 * s]], 1.6 * s, '#1a1530', 0.9);
      drawGamepad(p, padX, y + 50 * s, s, p.rng.pick(['#c9c2f0', '#ffb3cf', '#9adcff']));
    }
  },
  cartridges(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0.1, 0.9) * p.width;
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(['#ff6f9e', '#7fd3ff', '#ffd34a', '#8ee07a', '#c49cff']);
      roundRect(p, x + 1.5 * s, y + 2 * s, 12 * s, 14 * s, 2 * s, '#000000', 0.25);
      roundRect(p, x, y, 12 * s, 14 * s, 2 * s, color);
      rect(p, x + 2 * s, y + 3 * s, 8 * s, 6 * s, '#fff6fa');
      rect(p, x + 3 * s, y + 5 * s, 6 * s, 2 * s, p.rng.pick(['#5fd4ff', '#ff8fc8', '#6dff9a']));
      for (let k = 0; k < 4; k++) rect(p, x + (2 + k * 2.4) * s, y + 12 * s, 1.2 * s, 2 * s, '#ffffff', 0.5);
    }
  },
  starfield(p, o, s) {
    for (let i = 0; i < o.count; i++) p.blob(p.rng.range(0, p.width), p.rng.range(0, p.height), p.rng.range(0.4, 1.1) * s, p.rng.pick(['#ffffff', '#fff6c0', '#c0e8ff']), p.rng.range(0.4, 1));
    for (let i = 0; i < o.count / 15; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      p.blob(x, y, 6 * s, '#c8d8ff', 0.12);
      p.stroke(x, y, 8 * s, 0, 0.8 * s, '#ffffff', 0.8);
      p.stroke(x, y, 8 * s, Math.PI / 2, 0.8 * s, '#ffffff', 0.8);
      p.blob(x, y, 1.4 * s, '#ffffff', 1);
    }
  },
  nebula(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors);
      for (let k = 0; k < 8; k++) p.blob(x + p.rng.range(-40, 40) * s, y + p.rng.range(-30, 30) * s, p.rng.range(20, 40) * s, color, 0.07);
    }
  },
  planets(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.8);
      const y = (i + p.rng.range(0.2, 0.8)) * (p.height / o.count);
      const r = p.rng.range(12, 26) * s;
      const [base, light] = p.rng.pick([['#ff9ac8', '#ffd0e6'], ['#8fd0ff', '#d0f0ff'], ['#ffc46a', '#fff0b0'], ['#b49cff', '#e0d4ff']]);
      p.blob(x, y, r * 1.6, light, 0.08);
      p.blob(x, y, r, base, 1);
      p.blob(x - r * 0.3, y - r * 0.3, r * 0.6, light, 0.6);
      p.blob(x + r * 0.35, y + r * 0.35, r * 0.55, '#2a1a4a', 0.22);
      if (p.rng.chance(0.6)) {
        const ctx = p.ctx;
        p.wrapped(y, r * 2, (yy) => {
          ctx.globalAlpha = 0.8;
          ctx.strokeStyle = light;
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.ellipse(x, yy, r * 1.7, r * 0.38, -0.3, 0.1, Math.PI - 0.1);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
    }
  },
  cloudBanks(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(12, 22) * s;
      for (let k = 0; k < 7; k++) p.blob(x + p.rng.range(-2, 2) * r * 0.6, y + r * 0.35, r * p.rng.range(0.5, 0.8), o.shade, 0.5);
      for (let k = 0; k < 7; k++) p.blob(x + p.rng.range(-2, 2) * r * 0.6, y + p.rng.range(-0.3, 0.1) * r, r * p.rng.range(0.5, 0.85), '#ffffff', 0.95);
    }
  },
  rainbows(p, o, s) {
    const colors = ['#ff8fa8', '#ffc46a', '#fff08a', '#9ff0a0', '#8fd0ff', '#c4a8ff'];
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0.2, 0.8) * p.width;
      const y = (i + 0.5) * (p.height / o.count);
      const r = p.rng.range(50, 70) * s;
      colors.forEach((color, k) => arcStroke(p, x, y, r - k * 3.2 * s, Math.PI * 1.05, Math.PI * 1.95, 3.4 * s, color, 0.55));
    }
  },
  bigMushrooms(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.75);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(14, 24) * s;
      const cap = p.rng.pick(o.colors);
      p.ellipse(x + r * 0.4, y + r * 0.6, r * 1.1, r * 0.7, 0, '#000000', 0.18);
      p.ellipse(x, y + r * 0.45, r * 0.32, r * 0.55, 0, '#fff0d4', 1);
      p.ellipse(x, y, r, r * 0.72, 0, cap, 1);
      p.ellipse(x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.3, -0.3, '#ffffff', 0.25);
      for (let k = 0; k < 5; k++) p.blob(x + p.rng.range(-0.7, 0.7) * r, y + p.rng.range(-0.5, 0.3) * r, r * p.rng.range(0.08, 0.16), '#ffffff', 0.9);
    }
  },
  fruit(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      p.blob(x + 0.8 * s, y + 1 * s, 2.4 * s, '#000000', 0.15);
      p.blob(x, y, 2.4 * s, p.rng.pick(o.colors), 1);
      p.blob(x - 0.8 * s, y - 0.8 * s, 0.7 * s, '#ffffff', 0.8);
    }
  },
  leafCarpet(p, o, s) {
    for (let i = 0; i < o.count; i++) p.ellipse(p.rng.range(0, p.width), p.rng.range(0, p.height), 2.2 * s, 1.2 * s, p.rng.range(0, TAU), p.rng.pick(o.colors), 0.8);
  },
  icebergs(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.6);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(14, 26) * s;
      const points = Array.from({ length: 7 }, (_, k) => {
        const a = (k / 7) * TAU;
        const rr = r * p.rng.range(0.7, 1.1);
        return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7];
      });
      polygon(p, points.map(([px, py]) => [px + 4 * s, py + 5 * s]), '#4a7aa8', 0.25);
      polygon(p, points, '#e8f6ff');
      polygon(p, [points[3], points[4], points[5], [x, y]], '#b8dcf4');
      polygon(p, [points[0], points[1], [x, y]], '#ffffff');
    }
  },
  mesas(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.85);
      const y = p.rng.range(0, p.height);
      const w = p.rng.range(26, 44) * s;
      const h = p.rng.range(18, 30) * s;
      p.ellipse(x + 6 * s, y + h * 0.6, w * 0.6, h * 0.5, 0, '#5a2a1a', 0.25);
      p.ellipse(x, y + h * 0.2, w * 0.55, h * 0.55, 0, '#c8603a', 1);
      p.ellipse(x, y, w * 0.5, h * 0.42, 0, '#e07a48', 1);
      p.ellipse(x, y - h * 0.15, w * 0.42, h * 0.25, 0, '#f4a070', 1);
      for (let k = 0; k < 3; k++) p.stroke(x + p.rng.range(-0.3, 0.3) * w, y + k * 4 * s, w * 0.5, 0, 1.2 * s, '#b04f2e', 0.6);
    }
  },
  cacti(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const green = p.rng.pick(['#5fae5a', '#6fc068']);
      p.ellipse(x + 3 * s, y + 9 * s, 5 * s, 2 * s, 0, '#000000', 0.18);
      roundRect(p, x - 2.5 * s, y - 8 * s, 5 * s, 17 * s, 2.5 * s, green);
      roundRect(p, x - 7 * s, y - 3 * s, 3.5 * s, 7 * s, 1.7 * s, green);
      roundRect(p, x + 3.5 * s, y - 6 * s, 3.5 * s, 7 * s, 1.7 * s, green);
      rect(p, x - 4 * s, y + 2 * s, 4 * s, 2 * s, green);
      rect(p, x + 1 * s, y - 1 * s, 4 * s, 2 * s, green);
      if (p.rng.chance(0.4)) p.blob(x, y - 8 * s, 1.8 * s, '#ff7fb0', 1);
    }
  },
  crystals(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors);
      p.blob(x, y, 14 * s, color, 0.12);
      for (let k = 0; k < p.rng.int(2, 4); k++) {
        const angle = -Math.PI / 2 + p.rng.range(-0.6, 0.6);
        const len = p.rng.range(8, 16) * s;
        const w = p.rng.range(2.5, 4) * s;
        const tipX = x + Math.cos(angle) * len;
        const tipY = y + Math.sin(angle) * len;
        const nx = Math.cos(angle + Math.PI / 2) * w;
        const ny = Math.sin(angle + Math.PI / 2) * w;
        polygon(p, [[x - nx, y - ny], [tipX - nx * 0.6, tipY - ny * 0.6], [tipX + Math.cos(angle) * w, tipY + Math.sin(angle) * w], [tipX + nx * 0.6, tipY + ny * 0.6], [x + nx, y + ny]], color);
        polygon(p, [[x - nx, y - ny], [tipX - nx * 0.6, tipY - ny * 0.6], [tipX + Math.cos(angle) * w, tipY + Math.sin(angle) * w], [x, y]], '#ffffff', 0.35);
      }
    }
  },
  puddles(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const rx = p.rng.range(12, 24) * s;
      p.ellipse(x, y, rx, rx * 0.45, 0, '#6f8fb8', 0.7);
      p.ellipse(x - rx * 0.2, y - rx * 0.1, rx * 0.6, rx * 0.2, 0, '#c8e0ff', 0.5);
      for (let k = 0; k < 2; k++) {
        const ctx = p.ctx;
        const rr = p.rng.range(2, 6) * s;
        const px = x + p.rng.range(-0.5, 0.5) * rx;
        p.wrapped(y, rr, (yy) => {
          ctx.globalAlpha = 0.6;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8 * s;
          ctx.beginPath();
          ctx.ellipse(px, yy, rr, rr * 0.4, 0, 0, TAU);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
    }
  },
  cornRows(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = (i + 0.5) * (p.width / o.count) + p.rng.range(-6, 6) * s;
      if (Math.abs(x - p.width / 2) < 30 * s) continue;
      for (let y = 0; y < p.height; y += 7 * s) {
        const sway = Math.sin(y * 0.02 + i) * 3 * s;
        p.stroke(x + sway - 3 * s, y, 12 * s, -1.2, 2 * s, '#6fb04a', 0.9);
        p.stroke(x + sway + 3 * s, y + 3 * s, 12 * s, -1.9, 2 * s, '#8fcc5a', 0.9);
        if (p.rng.chance(0.18)) {
          p.ellipse(x + sway, y, 2 * s, 4.5 * s, 0.2, '#ffd84a', 1);
          p.ellipse(x + sway + 1.5 * s, y + 1 * s, 1.4 * s, 4 * s, 0.4, '#7fc45a', 1);
        }
      }
    }
  },
  logs(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const len = p.rng.range(20, 34) * s;
      const angle = p.rng.range(-0.5, 0.5);
      p.stroke(x + 2 * s, y + 3 * s, len, angle, 8 * s, '#000000', 0.15);
      p.stroke(x, y, len, angle, 8 * s, '#8a5a3a', 1);
      p.stroke(x, y - 1.5 * s, len * 0.9, angle, 2 * s, '#b07a4f', 0.8);
      p.blob(x + (Math.cos(angle) * len) / 2, y + (Math.sin(angle) * len) / 2, 4 * s, '#d9a870', 1);
      p.blob(x + (Math.cos(angle) * len) / 2, y + (Math.sin(angle) * len) / 2, 2 * s, '#b07a4f', 1);
      if (p.rng.chance(0.5)) p.blob(x - 4 * s, y - 3 * s, 2.5 * s, '#7fc45a', 0.9);
    }
  },
  lanterns(p, o, s) {
    for (let row = 0; row < o.rows; row++) {
      const y0 = (row + 0.5) * (p.height / o.rows);
      const sag = p.rng.range(14, 24) * s;
      const points = [[0, y0], [p.width / 4, y0 + sag], [p.width / 2, y0], [(p.width * 3) / 4, y0 + sag], [p.width, y0]];
      curve(p, points, 1 * s, '#3a2a40', 0.8);
      for (let k = 0; k < 8; k++) {
        const t = (k + 0.5) / 8;
        const x = t * p.width;
        const y = y0 + Math.abs(Math.sin(t * Math.PI * 2)) * sag * 0.9 + 6 * s;
        const color = p.rng.pick(o.colors);
        p.blob(x, y, 16 * s, color, 0.14);
        p.blob(x, y, 9 * s, color, 0.2);
        p.ellipse(x, y, 5 * s, 6.5 * s, 0, color, 1);
        rect(p, x - 3 * s, y - 7.5 * s, 6 * s, 2 * s, '#3a2a40');
        rect(p, x - 3 * s, y + 5.5 * s, 6 * s, 2 * s, '#3a2a40');
        p.ellipse(x - 1.5 * s, y - 1.5 * s, 1.8 * s, 3 * s, 0, '#fff6c0', 0.6);
      }
    }
  },
  auroraRibbons(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const color = o.colors[i % o.colors.length];
      const ribbon = { amplitude: p.rng.range(30, 60) * s, waves: p.rng.int(1, 2), phase: p.rng.range(0, TAU), center: p.width * p.rng.range(0.3, 0.7) };
      for (let y = 0; y < p.height; y += 3) {
        const x = p.curveX(y, ribbon);
        p.blob(x, y, 18 * s, color, 0.05);
        p.blob(x, y, 7 * s, color, 0.08);
      }
    }
  },
  snowCaps(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      p.ellipse(x, y, p.rng.range(20, 40) * s, p.rng.range(8, 14) * s, 0, '#f4f8ff', 0.55);
    }
  },
};

const spacedY = (p, i, count) => (i + p.rng.range(0.15, 0.85)) * (p.height / count);
const sideX = (p, i, inner, outer = 0.02) => (i % 2 === 0 ? p.rng.range(outer, inner) : 1 - p.rng.range(outer, inner)) * p.width;

function polyline(p, points, width, color, alpha = 1) {
  const ctx = p.ctx;
  const ys = points.map(([, y]) => y);
  const top = Math.min(...ys);
  p.wrapped(top, Math.max(...ys) - top + width, (yy) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y - top + yy);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

function ellipseStroke(p, x, y, rx, ry, rotation, width, color, alpha = 1) {
  const ctx = p.ctx;
  p.wrapped(y, Math.max(rx, ry) + width, (yy) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(x, yy, rx, ry, rotation, 0, TAU);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

function rotated(points, cx, cy, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return points.map(([x, y]) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]);
}

function scaled(points, cx, cy, factor) {
  return points.map(([x, y]) => [cx + (x - cx) * factor, cy + (y - cy) * factor]);
}

function shifted(points, dx, dy) {
  return points.map(([x, y]) => [x + dx, y + dy]);
}

function frame(p, x, y, w, h, width, color, alpha = 1) {
  rect(p, x, y, w, width, color, alpha);
  rect(p, x, y + h - width, w, width, color, alpha);
  rect(p, x, y, width, h, color, alpha);
  rect(p, x + w - width, y, width, h, color, alpha);
}

function leafSide(x, y, angle, length, width, sign, steps = 10) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const w = Math.sin(Math.PI * Math.pow(t, 0.8)) * width * sign;
    return [x + Math.cos(angle) * length * t - Math.sin(angle) * w, y + Math.sin(angle) * length * t + Math.cos(angle) * w];
  });
}

function leafShape(x, y, angle, length, width) {
  return [...leafSide(x, y, angle, length, width, 1), ...leafSide(x, y, angle, length, width, -1).reverse()];
}

function drawLeaf(p, x, y, angle, length, width, color, rib) {
  polygon(p, leafShape(x, y, angle, length, width), color);
  polygon(p, [...leafSide(x, y, angle, length, width, -1), ...leafSide(x, y, angle, length, 0, 1).reverse()], '#ffffff', 0.12);
  if (rib) polyline(p, [[x, y], [x + Math.cos(angle) * length * 0.9, y + Math.sin(angle) * length * 0.9]], Math.max(1, width * 0.14), rib, 0.75);
}

function drawCanopy(p, x, y, r, [base, shade, light]) {
  p.ellipse(x + r * 0.35, y + r * 0.45, r * 1.05, r * 0.9, 0, '#000000', 0.16);
  for (let k = 0; k < 14; k++) {
    const a = p.rng.range(0, TAU);
    const d = p.rng.range(0, r * 0.6);
    p.blob(x + Math.cos(a) * d, y + Math.sin(a) * d, r * p.rng.range(0.35, 0.55), base, 0.95);
  }
  for (let k = 0; k < 8; k++) p.blob(x + r * 0.25 + p.rng.range(-0.4, 0.4) * r, y + r * 0.25 + p.rng.range(-0.4, 0.4) * r, r * p.rng.range(0.2, 0.35), shade, 0.5);
  for (let k = 0; k < 8; k++) p.blob(x - r * 0.25 + p.rng.range(-0.35, 0.35) * r, y - r * 0.3 + p.rng.range(-0.35, 0.35) * r, r * p.rng.range(0.15, 0.28), light, 0.75);
}

function drawBloom(p, x, y, r, petals, color, center) {
  const turn = p.rng.range(0, TAU);
  for (let k = 0; k < petals; k++) {
    const a = turn + (k / petals) * TAU;
    p.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.52, r * 0.3, a, color, 1);
  }
  for (let k = 0; k < petals; k++) {
    const a = turn + (k / petals) * TAU;
    p.ellipse(x + Math.cos(a) * r * 0.5 - r * 0.06, y + Math.sin(a) * r * 0.5 - r * 0.06, r * 0.28, r * 0.1, a, '#ffffff', 0.4);
  }
  p.blob(x, y, r * 0.32, center, 1);
  p.blob(x + r * 0.08, y + r * 0.1, r * 0.22, '#000000', 0.12);
  p.blob(x - r * 0.1, y - r * 0.1, r * 0.1, '#ffffff', 0.7);
}

function drawBranch(p, x, y, angle, length, width, depth, color, onTip) {
  const bend = p.rng.range(-0.45, 0.45);
  const endX = x + Math.cos(angle) * length;
  const endY = y + Math.sin(angle) * length;
  const midX = x + Math.cos(angle + bend) * length * 0.55;
  const midY = y + Math.sin(angle + bend) * length * 0.55;
  curve(p, [[x, y], [midX, midY], [endX, endY]], width, color, 1);
  if (depth === 0) {
    onTip?.(endX, endY);
    return;
  }
  for (const turn of [-1, 1]) drawBranch(p, endX, endY, angle + turn * p.rng.range(0.3, 0.75), length * p.rng.range(0.55, 0.75), width * 0.65, depth - 1, color, onTip);
}

function drawBricks(p, x, y, w, h, s, color, alpha = 0.6) {
  const brickW = 10 * s;
  const brickH = 5 * s;
  for (let row = 0; row * brickH < h; row++) {
    const rowY = y + row * brickH;
    const rowH = Math.min(brickH, y + h - rowY);
    rect(p, x, rowY, w, 0.7 * s, color, alpha);
    for (let bx = x + (row % 2 ? brickW / 2 : brickW); bx < x + w - s; bx += brickW) rect(p, bx, rowY, 0.7 * s, rowH, color, alpha);
  }
}

function drawBattlements(p, x, y, w, s, stone, shade) {
  const merlon = 7 * s;
  const gap = 4.5 * s;
  rect(p, x, y - 2 * s, w, 4 * s, shade);
  for (let mx = x; mx < x + w - merlon * 0.5; mx += merlon + gap) {
    const mw = Math.min(merlon, x + w - mx);
    rect(p, mx, y - 8 * s, mw, 8 * s, stone);
    rect(p, mx, y - 8 * s, mw, 1.5 * s, '#ffffff', 0.35);
    rect(p, mx + mw * 0.7, y - 8 * s, mw * 0.3, 8 * s, shade, 0.5);
  }
}

function drawPennant(p, x, top, s, color) {
  rect(p, x - 0.6 * s, top - 16 * s, 1.2 * s, 16 * s, '#5a4a3a');
  polygon(p, [[x + 0.6 * s, top - 16 * s], [x + 9 * s, top - 14 * s], [x + 14 * s, top - 11 * s], [x + 0.6 * s, top - 9 * s]], color);
  polygon(p, [[x + 0.6 * s, top - 12.5 * s], [x + 14 * s, top - 11 * s], [x + 0.6 * s, top - 9 * s]], '#000000', 0.15);
  p.blob(x, top - 16.5 * s, 1.3 * s, '#ffd34a', 1);
}

function drawConeRoof(p, cx, base, w, s, color, shade, flag) {
  const h = w * 1.2;
  polygon(p, [[cx - w / 2, base], [cx + w / 2, base], [cx, base - h]], color);
  polygon(p, [[cx + w * 0.1, base], [cx + w / 2, base], [cx, base - h]], shade, 0.6);
  polygon(p, [[cx - w / 2, base], [cx - w * 0.3, base], [cx, base - h]], '#ffffff', 0.18);
  for (let t = 0.22; t < 0.9; t += 0.2) {
    const half = (w / 2) * (1 - t);
    rect(p, cx - half, base - h * t, half * 2, 0.9 * s, shade, 0.55);
  }
  rect(p, cx - w / 2 - 1 * s, base - 1.5 * s, w + 2 * s, 3 * s, shade);
  if (flag) drawPennant(p, cx, base - h + 1 * s, s, flag);
}

function drawArchWindow(p, x, y, w, h, glow, frameColor = '#4a3a50') {
  roundRect(p, x - w * 0.2, y - w * 0.2, w * 1.4, h + w * 0.3, [w * 0.7, w * 0.7, 1, 1], frameColor);
  p.blob(x + w / 2, y + h / 2, w * 1.4, glow, 0.15);
  roundRect(p, x, y, w, h, [w / 2, w / 2, 0, 0], glow);
  rect(p, x + w * 0.45, y, w * 0.1, h, frameColor, 0.7);
  rect(p, x, y + h * 0.55, w, w * 0.1, frameColor, 0.7);
}

function drawTower(p, cx, baseY, w, h, s, look) {
  const x = cx - w / 2;
  const top = baseY - h;
  rect(p, x + 7 * s, top + 6 * s, w, h, '#000000', 0.16);
  rect(p, x, top, w, h, look.stone);
  rect(p, x, top, w * 0.14, h, '#ffffff', 0.22);
  rect(p, x + w * 0.7, top, w * 0.3, h, look.shade, 0.55);
  drawBricks(p, x, top, w, h, s, look.mortar);
  for (let wy = top + 14 * s; wy < baseY - 24 * s; wy += 30 * s) drawArchWindow(p, cx - 3.5 * s, wy, 7 * s, 11 * s, look.glow ?? '#ffd86a');
  if (look.roof) {
    rect(p, x - 3 * s, top - 4 * s, w + 6 * s, 6 * s, look.shade);
    rect(p, x - 3 * s, top - 4 * s, w + 6 * s, 1.5 * s, '#ffffff', 0.3);
    drawConeRoof(p, cx, top - 4 * s, w + 10 * s, s, look.roof, look.roofShade, look.flag);
  } else drawBattlements(p, x - 3 * s, top, w + 6 * s, s, look.stone, look.shade);
}

const CASTLE_LOOK = { stone: '#d8cce4', shade: '#a494bc', mortar: '#b4a4c8', glow: '#ffd86a' };

function drawMoat(p, top, depth, s, water) {
  for (let y = top - 4 * s; y < top + depth + 4 * s; y += 2) {
    const inside = y >= top && y < top + depth;
    rect(p, 0, y, p.width, 2, inside ? water.color : water.bank, inside ? 1 : 0.8);
  }
  rect(p, 0, top, p.width, depth * 0.35, water.deep, 0.7);
  for (let i = 0; i < 40; i++) p.stroke(p.rng.range(0, p.width), top + p.rng.range(0.25, 0.9) * depth, p.rng.range(6, 14) * s, p.rng.range(-0.1, 0.1), 1.2 * s, '#ffffff', 0.45);
  for (let x = 0; x < p.width; x += 5 * s) p.blob(x + p.rng.range(-2, 2) * s, top + depth + 3 * s, p.rng.range(2.5, 4.5) * s, water.grass, 0.9);
}

function drawWallBanner(p, x, y, w, h, s, color) {
  rect(p, x + 2 * s, y + 2 * s, w, h + 5 * s, '#000000', 0.15);
  rect(p, x, y, w, h, color);
  polygon(p, [[x, y + h], [x + w, y + h], [x + w, y + h + 7 * s], [x + w / 2, y + h + 2.5 * s], [x, y + h + 7 * s]], color);
  rect(p, x + w * 0.7, y, w * 0.3, h, '#000000', 0.15);
  rect(p, x - 2 * s, y - 1.5 * s, w + 4 * s, 2.5 * s, '#8a6a3a');
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  polygon(p, [[cx, cy - 6 * s], [cx + 4.5 * s, cy], [cx, cy + 6 * s], [cx - 4.5 * s, cy]], '#ffd34a');
  polygon(p, [[cx - 4.5 * s, cy], [cx - 8 * s, cy - 5 * s], [cx - 3 * s, cy - 3 * s]], '#ffd34a');
  polygon(p, [[cx + 4.5 * s, cy], [cx + 8 * s, cy - 5 * s], [cx + 3 * s, cy - 3 * s]], '#ffd34a');
  p.blob(cx, cy, 1.6 * s, color, 1);
}

function drawGatehouse(p, cx, baseY, s, look) {
  const w = 74 * s;
  const h = 76 * s;
  const x = cx - w / 2;
  rect(p, x + 7 * s, baseY - h + 6 * s, w, h, '#000000', 0.16);
  rect(p, x, baseY - h, w, h, look.stone);
  rect(p, x + w * 0.75, baseY - h, w * 0.25, h, look.shade, 0.45);
  drawBricks(p, x, baseY - h, w, h, s, look.mortar);
  drawBattlements(p, x - 3 * s, baseY - h, w + 6 * s, s, look.stone, look.shade);
  const gw = 30 * s;
  const gh = 40 * s;
  const gx = cx - gw / 2;
  const gy = baseY - gh;
  roundRect(p, gx - 4 * s, gy - 4 * s, gw + 8 * s, gh + 4 * s, [gw / 2 + 4 * s, gw / 2 + 4 * s, 0, 0], '#efe6f6');
  roundRect(p, gx, gy, gw, gh, [gw / 2, gw / 2, 0, 0], '#2a1e34');
  for (let bx = gx + 3 * s; bx < gx + gw; bx += 5 * s) rect(p, bx, gy + 4 * s, 1.4 * s, gh * 0.55, '#8a7448');
  for (let by = gy + 8 * s; by < gy + gh * 0.6; by += 6 * s) rect(p, gx + 1 * s, by, gw - 2 * s, 1.2 * s, '#8a7448');
  for (let k = 0; k < 4; k++) polygon(p, [[gx + (2 + k * 7.5) * s, gy + gh * 0.6 + 4 * s], [gx + (5 + k * 7.5) * s, gy + gh * 0.6 + 4 * s], [gx + (3.5 + k * 7.5) * s, gy + gh * 0.6 + 8 * s]], '#8a7448');
  const shieldY = baseY - h + 10 * s;
  polygon(p, [[cx - 8 * s, shieldY], [cx + 8 * s, shieldY], [cx + 8 * s, shieldY + 8 * s], [cx, shieldY + 15 * s], [cx - 8 * s, shieldY + 8 * s]], '#d84a5a');
  polygon(p, [[cx, shieldY], [cx + 8 * s, shieldY], [cx + 8 * s, shieldY + 8 * s], [cx, shieldY + 15 * s]], '#b83048');
  p.blob(cx, shieldY + 6 * s, 3 * s, '#ffd34a', 1);
  for (const side of [-1, 1]) drawArchWindow(p, cx + side * 26 * s - 3 * s, baseY - h + 14 * s, 6 * s, 10 * s, look.glow);
}

function drawDrawbridge(p, cx, top, depth, s) {
  const w = 30 * s;
  rect(p, cx - w / 2 + 3 * s, top + 3 * s, w, depth + 4 * s, '#000000', 0.2);
  rect(p, cx - w / 2, top - 2 * s, w, depth + 6 * s, '#b88a58');
  for (let y = top; y < top + depth + 4 * s; y += 4 * s) rect(p, cx - w / 2, y, w, 0.8 * s, '#7a5634', 0.8);
  rect(p, cx - w / 2, top - 2 * s, 2.5 * s, depth + 6 * s, '#7a5634');
  rect(p, cx + w / 2 - 2.5 * s, top - 2 * s, 2.5 * s, depth + 6 * s, '#7a5634');
  for (const side of [-1, 1]) polyline(p, [[cx + side * (w / 2 + 1 * s), top - 34 * s], [cx + side * (w / 2 - 1 * s), top + depth * 0.4]], 1.2 * s, '#5a4a4a', 0.9);
}

function drawCastleRoad(p, cx, top, length, s) {
  for (let y = top; y < top + length; y += 3) {
    const t = (y - top) / length;
    p.blob(cx + Math.sin(t * 3) * 12 * s, y, (15 - t * 3) * s, '#e8d6a8', 0.9 * (1 - t * 0.6));
  }
  for (let i = 0; i < 30; i++) p.blob(cx + p.rng.range(-12, 12) * s, top + p.rng.range(0, length * 0.8), p.rng.range(0.8, 1.8) * s, '#c8b080', 0.7);
}

const STRUCTURE_SCENERY = {
  castle(p, o, s) {
    const baseY = p.height * (o.at ?? 0.62);
    const cx = p.width / 2;
    const look = { ...CASTLE_LOOK, ...o.look };
    const moatDepth = 26 * s;
    drawCastleRoad(p, cx, baseY + moatDepth, 110 * s, s);
    drawTower(p, cx, baseY - 40 * s, 56 * s, 130 * s, s, { ...look, roof: '#e0587a', roofShade: '#a83a5c', flag: '#ffd34a' });
    for (const side of [-1, 1]) drawTower(p, cx + side * 62 * s, baseY - 30 * s, 32 * s, 74 * s, s, { ...look, roof: '#6a7ad8', roofShade: '#4a58a8', flag: '#d84a5a' });
    const wallTop = baseY - 46 * s;
    rect(p, 0, wallTop + 6 * s, p.width, 46 * s, '#000000', 0.15);
    rect(p, 0, wallTop, p.width, 46 * s, look.stone);
    rect(p, 0, baseY - 12 * s, p.width, 12 * s, look.shade, 0.5);
    drawBricks(p, 0, wallTop, p.width, 46 * s, s, look.mortar);
    drawBattlements(p, 0, wallTop, p.width, s, look.stone, look.shade);
    for (const side of [-1, 1]) drawWallBanner(p, cx + side * 62 * s - 7 * s, wallTop + 6 * s, 14 * s, 24 * s, s, '#d84a5a');
    drawGatehouse(p, cx, baseY, s, look);
    for (const side of [-1, 1]) drawTower(p, cx + side * 104 * s, baseY + 6 * s, 48 * s, 136 * s, s, { ...look, roof: '#e0587a', roofShade: '#a83a5c', flag: '#6a7ad8' });
    drawMoat(p, baseY, moatDepth, s, o.water ?? { color: '#6ab8e0', deep: '#4a98c8', bank: '#8a9a7a', grass: '#7cb86a' });
    drawDrawbridge(p, cx, baseY, moatDepth, s);
  },
  turrets(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const cx = sideX(p, i, 0.12, -0.04);
      const baseY = spacedY(p, i, o.count);
      drawTower(p, cx, baseY, p.rng.range(28, 36) * s, p.rng.range(50, 70) * s, s, { ...CASTLE_LOOK, roof: p.rng.pick(['#e0587a', '#6a7ad8']), roofShade: '#4a3a6a', flag: '#ffd34a' });
    }
  },
  barn(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const w = 86 * s;
      const x = i % 2 === 0 ? p.rng.range(-30, -14) * s : p.width - w + p.rng.range(14, 30) * s;
      drawBarn(p, x, spacedY(p, i, o.count), w, 52 * s, s, o.color ?? '#d6504a');
    }
  },
  fences(p, o, s) {
    const wood = o.color ?? '#f6eedc';
    const shade = o.shade ?? '#b8a888';
    for (const fx of o.xs ?? []) {
      const x = fx * p.width;
      for (const dx of [-3, 3]) {
        rect(p, x + dx * s + 2 * s, 0, 2 * s, p.height, '#000000', 0.12);
        rect(p, x + dx * s - 1 * s, 0, 2 * s, p.height, wood);
      }
      for (let y = p.rng.range(0, 20) * s; y < p.height; y += 22 * s) {
        roundRect(p, x - 3 * s, y - 3 * s, 8 * s, 8 * s, 2 * s, '#000000', 0.15);
        roundRect(p, x - 4 * s, y - 4 * s, 8 * s, 8 * s, 2 * s, wood);
        rect(p, x - 4 * s, y + 2 * s, 8 * s, 2 * s, shade, 0.7);
      }
    }
    for (let i = 0; i < (o.segments ?? 0); i++) {
      const length = p.rng.range(40, 70) * s;
      const x0 = i % 2 === 0 ? -4 * s : p.width - length + 4 * s;
      const y = spacedY(p, i, o.segments);
      rect(p, x0 + 3 * s, y + 6 * s, length, 14 * s, '#000000', 0.1);
      for (const ry of [4, 10]) rect(p, x0, y + ry * s, length, 2.4 * s, shade);
      for (let px = x0 + 2 * s; px < x0 + length - 2 * s; px += 7 * s) {
        polygon(p, [[px, y + 2 * s], [px + 1.6 * s, y], [px + 3.2 * s, y + 2 * s], [px + 3.2 * s, y + 16 * s], [px, y + 16 * s]], wood);
        rect(p, px + 2.2 * s, y + 2 * s, 1 * s, 14 * s, shade, 0.5);
      }
    }
  },
  hayBales(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.7);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(7, 10) * s;
      p.ellipse(x + r * 0.4, y + r * 0.5, r * 1.1, r * 0.8, 0, '#000000', 0.16);
      if (p.rng.chance(0.5)) {
        p.blob(x, y, r, '#e8c060', 1);
        for (let k = 1; k < 4; k++) ellipseStroke(p, x, y, (r * k) / 4, (r * k) / 4, 0, 0.9 * s, '#c09038', 0.8);
        p.blob(x - r * 0.4, y - r * 0.4, r * 0.25, '#fff0b0', 0.5);
      } else {
        roundRect(p, x - r * 1.1, y - r * 0.7, r * 2.2, r * 1.4, 2 * s, '#f0cc6a');
        rect(p, x - r * 1.1, y + r * 0.3, r * 2.2, r * 0.4, '#c8a048', 0.6);
        for (const dx of [-0.45, 0.45]) rect(p, x + dx * r - 0.8 * s, y - r * 0.7, 1.6 * s, r * 1.4, '#a07038');
        for (let k = 0; k < 5; k++) p.stroke(x + p.rng.range(-1, 1) * r, y + p.rng.range(-0.5, 0.3) * r, 4 * s, p.rng.range(-0.4, 0.4), 0.8 * s, '#fff0b0', 0.6);
      }
    }
  },
  bellTower(p, o, s) {
    const w = 70 * s;
    const cx = p.rng.chance(0.5) ? 44 * s : p.width - 44 * s;
    const baseY = p.height * (o.at ?? 0.7);
    drawBelfry(p, cx, baseY, w, s, { stone: '#8a7aa8', shade: '#5a4a80', mortar: '#6a5a90', glow: '#ffcf6a' });
  },
  rooftops(p, o, s) {
    for (let i = 0; i < o.count; i++) drawHouse(p, sideX(p, i, 0.1, -0.05), spacedY(p, i, o.count), p.rng.range(40, 52) * s, s, p.rng.pick(o.roofs ?? ['#a85a6a', '#7a5a9a', '#5a6aa0']));
  },
  chickenCoop(p, o, s) {
    for (let i = 0; i < o.count; i++) drawCoop(p, sideX(p, i, 0.16, 0.1), spacedY(p, i, o.count), s * 1.4);
  },
  tents(p, o, s) {
    for (let i = 0; i < o.count; i++) drawTent(p, sideX(p, i, 0.12, 0.0), spacedY(p, i, o.count), p.rng.range(48, 60) * s, s, p.rng.pick(o.colors));
  },
  ferrisWheel(p, o, s) {
    const left = p.rng.chance(0.5);
    drawFerrisWheel(p, left ? 14 * s : p.width - 14 * s, p.height * (o.at ?? 0.3), 64 * s, s);
  },
  snowForts(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const w = p.rng.range(64, 84) * s;
      const x = i % 2 === 0 ? -p.rng.range(4, 14) * s : p.width - w + p.rng.range(4, 14) * s;
      drawSnowFort(p, x, spacedY(p, i, o.count), w, s);
    }
  },
};

function drawBarn(p, x, y, w, h, s, red) {
  const roofH = h * 0.6;
  const wallTop = y + roofH;
  polygon(p, [[x + 8 * s, wallTop + h + 8 * s], [x + w + 8 * s, wallTop + h + 8 * s], [x + w + 12 * s, wallTop + 8 * s], [x + w / 2 + 8 * s, y + 8 * s], [x + 8 * s, wallTop]], '#000000', 0.18);
  rect(p, x, wallTop, w, h, red);
  for (let px = x + 6 * s; px < x + w; px += 6 * s) rect(p, px, wallTop, 0.8 * s, h, '#000000', 0.1);
  rect(p, x + w * 0.8, wallTop, w * 0.2, h, '#000000', 0.1);
  const roof = [[x - 5 * s, wallTop + 3 * s], [x + w * 0.1, y + roofH * 0.35], [x + w / 2, y - 2 * s], [x + w * 0.9, y + roofH * 0.35], [x + w + 5 * s, wallTop + 3 * s]];
  polygon(p, roof, '#6a4a4a');
  polygon(p, [[x + 4 * s, wallTop + 1 * s], [x + w * 0.15, y + roofH * 0.42], [x + w / 2, y + 7 * s], [x + w * 0.85, y + roofH * 0.42], [x + w - 4 * s, wallTop + 1 * s]], red);
  polyline(p, [[x + 1 * s, wallTop + 2 * s], [x + w * 0.13, y + roofH * 0.38], [x + w / 2, y + 3 * s], [x + w * 0.87, y + roofH * 0.38], [x + w - 1 * s, wallTop + 2 * s]], 2.2 * s, '#ffffff', 0.95);
  const loftW = 16 * s;
  rect(p, x + w / 2 - loftW / 2, y + roofH * 0.4, loftW, 14 * s, '#4a2420');
  rect(p, x + w / 2 - loftW / 2, y + roofH * 0.4 + 9 * s, loftW, 5 * s, '#f0cc6a');
  frame(p, x + w / 2 - loftW / 2 - 1.5 * s, y + roofH * 0.4 - 1.5 * s, loftW + 3 * s, 17 * s, 1.8 * s, '#ffffff');
  const doorW = w * 0.42;
  const doorH = h * 0.72;
  const dx = x + (w - doorW) / 2;
  const dy = wallTop + h - doorH;
  rect(p, dx, dy, doorW, doorH, '#b83a38');
  for (const half of [0, 1]) {
    const hx = dx + (half * doorW) / 2;
    polyline(p, [[hx + 1.5 * s, dy + 1.5 * s], [hx + doorW / 2 - 1.5 * s, dy + doorH - 1.5 * s]], 1.6 * s, '#ffffff');
    polyline(p, [[hx + doorW / 2 - 1.5 * s, dy + 1.5 * s], [hx + 1.5 * s, dy + doorH - 1.5 * s]], 1.6 * s, '#ffffff');
  }
  frame(p, dx - 1 * s, dy - 1 * s, doorW + 2 * s, doorH + 1 * s, 2 * s, '#ffffff');
  rect(p, dx + doorW / 2 - 0.8 * s, dy, 1.6 * s, doorH, '#ffffff');
  rect(p, x, wallTop + h - 3 * s, w, 3 * s, '#8a7a7a');
}

function drawBelfry(p, cx, baseY, w, s, look) {
  const shaftH = 150 * s;
  const x = cx - w / 2;
  const top = baseY - shaftH;
  rect(p, x + 8 * s, top + 8 * s, w, shaftH, '#000000', 0.25);
  rect(p, x, top, w, shaftH, look.stone);
  rect(p, x + w * 0.72, top, w * 0.28, shaftH, look.shade, 0.6);
  rect(p, x, top, w * 0.12, shaftH, '#ffffff', 0.15);
  drawBricks(p, x, top, w, shaftH, s, look.mortar, 0.7);
  const openW = w * 0.62;
  const openH = 46 * s;
  const ox = cx - openW / 2;
  const oy = top + 12 * s;
  roundRect(p, ox - 3 * s, oy - 3 * s, openW + 6 * s, openH + 5 * s, [openW / 2 + 3 * s, openW / 2 + 3 * s, 0, 0], look.shade);
  roundRect(p, ox, oy, openW, openH, [openW / 2, openW / 2, 0, 0], '#1e1630');
  p.blob(cx, oy + openH * 0.55, openW * 0.6, look.glow, 0.12);
  rect(p, cx - 0.8 * s, oy + 4 * s, 1.6 * s, 8 * s, '#5a4a3a');
  const bellTop = oy + 12 * s;
  const bellH = 24 * s;
  polygon(p, [[cx - 6 * s, bellTop], [cx + 6 * s, bellTop], [cx + 9 * s, bellTop + bellH * 0.7], [cx + 14 * s, bellTop + bellH], [cx - 14 * s, bellTop + bellH], [cx - 9 * s, bellTop + bellH * 0.7]], '#f0b83a');
  p.blob(cx, bellTop + 1 * s, 6 * s, '#f0b83a', 1);
  polygon(p, [[cx + 2 * s, bellTop], [cx + 6 * s, bellTop], [cx + 9 * s, bellTop + bellH * 0.7], [cx + 14 * s, bellTop + bellH], [cx + 5 * s, bellTop + bellH]], '#c08020', 0.7);
  polygon(p, [[cx - 4 * s, bellTop + 3 * s], [cx - 2 * s, bellTop + 3 * s], [cx - 4 * s, bellTop + bellH - 2 * s], [cx - 8 * s, bellTop + bellH - 2 * s]], '#fff0b0', 0.6);
  p.blob(cx, bellTop + bellH + 2 * s, 2.6 * s, '#c08020', 1);
  rect(p, ox - 4 * s, oy + openH, openW + 8 * s, 5 * s, look.shade);
  const clockY = oy + openH + 26 * s;
  p.blob(cx, clockY, 15 * s, look.shade, 1);
  p.blob(cx, clockY, 12.5 * s, '#fff4d8', 1);
  for (let k = 0; k < 12; k++) p.blob(cx + Math.cos((k / 12) * TAU) * 10 * s, clockY + Math.sin((k / 12) * TAU) * 10 * s, 0.9 * s, '#5a4a6a', 1);
  polyline(p, [[cx, clockY], [cx, clockY - 8 * s]], 1.6 * s, '#3a2a4a');
  polyline(p, [[cx, clockY], [cx + 5 * s, clockY + 2 * s]], 1.6 * s, '#3a2a4a');
  for (let wy = clockY + 26 * s; wy < baseY - 14 * s; wy += 28 * s) drawArchWindow(p, cx - 4 * s, wy, 8 * s, 13 * s, look.glow, '#3a2a50');
  rect(p, x - 4 * s, top - 5 * s, w + 8 * s, 7 * s, look.shade);
  const roofW = w + 14 * s;
  polygon(p, [[cx - roofW / 2, top - 4 * s], [cx + roofW / 2, top - 4 * s], [cx, top - 4 * s - roofW * 1.05]], '#4a3a78');
  polygon(p, [[cx + 4 * s, top - 4 * s], [cx + roofW / 2, top - 4 * s], [cx, top - 4 * s - roofW * 1.05]], '#2e2454', 0.7);
  const tip = top - 4 * s - roofW * 1.05;
  rect(p, cx - 0.8 * s, tip - 14 * s, 1.6 * s, 14 * s, '#2a2040');
  polygon(p, [[cx, tip - 12 * s], [cx + 9 * s, tip - 14 * s], [cx + 6 * s, tip - 11 * s], [cx + 9 * s, tip - 8 * s], [cx, tip - 10 * s], [cx - 9 * s, tip - 8 * s], [cx - 6 * s, tip - 11 * s], [cx - 9 * s, tip - 14 * s]], '#2a2040');
}

function drawHouse(p, cx, baseY, w, s, roof) {
  const h = w * 0.7;
  const x = cx - w / 2;
  rect(p, x + 6 * s, baseY - h + 6 * s, w, h, '#000000', 0.22);
  rect(p, x, baseY - h, w, h, '#6a5a8a');
  rect(p, x + w * 0.7, baseY - h, w * 0.3, h, '#000000', 0.15);
  rect(p, x + w * 0.65, baseY - h - w * 0.55, 6 * s, w * 0.4, '#5a4a6a');
  polygon(p, [[x - 4 * s, baseY - h + 2 * s], [x + w + 4 * s, baseY - h + 2 * s], [cx, baseY - h - w * 0.5]], roof);
  polygon(p, [[cx, baseY - h + 2 * s], [x + w + 4 * s, baseY - h + 2 * s], [cx, baseY - h - w * 0.5]], '#000000', 0.2);
  for (let t = 0.25; t < 0.9; t += 0.22) rect(p, cx - (w / 2 + 4 * s) * (1 - t), baseY - h + 2 * s - w * 0.52 * t, (w + 8 * s) * (1 - t), 0.9 * s, '#000000', 0.18);
  for (const dx of [-0.25, 0.25]) {
    const wx = cx + dx * w - 4 * s;
    const wy = baseY - h * 0.65;
    p.blob(wx + 4 * s, wy + 4 * s, 9 * s, '#ffcf6a', 0.15);
    rect(p, wx, wy, 8 * s, 8 * s, '#ffcf6a');
    rect(p, wx + 3.4 * s, wy, 1.2 * s, 8 * s, '#3a2a4a');
    rect(p, wx, wy + 3.4 * s, 8 * s, 1.2 * s, '#3a2a4a');
  }
}

function drawCoop(p, cx, baseY, s) {
  const w = 54 * s;
  const h = 34 * s;
  const x = cx - w / 2;
  const top = baseY - h;
  rect(p, x + 7 * s, top + 6 * s, w, h, '#000000', 0.16);
  rect(p, x, top, w, h, '#f6e2bc');
  for (let py = top + 5 * s; py < baseY; py += 5 * s) rect(p, x, py, w, 0.8 * s, '#d8b888', 0.8);
  rect(p, x + w * 0.75, top, w * 0.25, h, '#000000', 0.08);
  for (const leg of [x + 3 * s, x + w - 6 * s]) rect(p, leg, baseY, 3 * s, 6 * s, '#a07048');
  polygon(p, [[x - 6 * s, top + 2 * s], [x + w + 6 * s, top + 2 * s], [cx, top - 24 * s]], '#e2644a');
  polygon(p, [[cx, top + 2 * s], [x + w + 6 * s, top + 2 * s], [cx, top - 24 * s]], '#b84a38', 0.6);
  for (let t = 0.3; t < 0.9; t += 0.25) rect(p, cx - (w / 2 + 6 * s) * (1 - t), top + 2 * s - 26 * s * t, (w + 12 * s) * (1 - t), 0.9 * s, '#8a3424', 0.5);
  roundRect(p, cx - 7 * s, baseY - 18 * s, 14 * s, 18 * s, [7 * s, 7 * s, 0, 0], '#5a3a2a');
  polygon(p, [[cx - 6 * s, baseY], [cx + 6 * s, baseY], [cx + 8 * s, baseY + 18 * s], [cx - 8 * s, baseY + 18 * s]], '#c89058');
  for (let k = 1; k < 5; k++) rect(p, cx - 7 * s, baseY + k * 3.6 * s, 14 * s, 1 * s, '#8a6038');
  const heartX = cx;
  const heartY = top - 10 * s;
  p.blob(heartX - 2 * s, heartY, 2.6 * s, '#ffffff', 1);
  p.blob(heartX + 2 * s, heartY, 2.6 * s, '#ffffff', 1);
  polygon(p, [[heartX - 4.5 * s, heartY + 1 * s], [heartX + 4.5 * s, heartY + 1 * s], [heartX, heartY + 6 * s]], '#ffffff');
  rect(p, x + 5 * s, top + 8 * s, 9 * s, 8 * s, '#ffd86a');
  frame(p, x + 4 * s, top + 7 * s, 11 * s, 10 * s, 1.4 * s, '#ffffff');
  rect(p, x + w - 2 * s, top + 12 * s, 14 * s, 16 * s, '#e8c890');
  rect(p, x + w - 2 * s, top + 10 * s, 15 * s, 3 * s, '#e2644a');
  for (let k = 0; k < 3; k++) p.ellipse(x + w + (2 + k * 3.5) * s, top + 24 * s, 2 * s, 2.6 * s, 0, k === 1 ? '#f4e8d8' : '#ffffff', 1);
}

function drawTent(p, cx, baseY, w, s, [stripeA, stripeB]) {
  const h = w * 0.42;
  const roofH = w * 0.55;
  const x = cx - w / 2;
  const roofBase = baseY - h;
  polygon(p, [[x + 8 * s, baseY + 4 * s], [x + w + 12 * s, baseY + 4 * s], [cx + 10 * s, roofBase - roofH + 8 * s]], '#000000', 0.18);
  for (let k = 0; k < 6; k++) rect(p, x + (k * w) / 6, roofBase, w / 6 + 0.5, h, k % 2 ? stripeA : stripeB);
  rect(p, x + w * 0.7, roofBase, w * 0.3, h, '#000000', 0.12);
  polygon(p, [[cx - 8 * s, baseY], [cx + 8 * s, baseY], [cx, roofBase + 4 * s]], '#3a2038');
  polygon(p, [[cx - 8 * s, baseY], [cx - 12 * s, baseY], [cx, roofBase + 4 * s]], '#ffffff', 0.6);
  const eave = w + 8 * s;
  for (let k = 0; k < 6; k++) {
    const left = cx - eave / 2 + (k * eave) / 6;
    polygon(p, [[cx, roofBase - roofH], [left, roofBase], [left + eave / 6, roofBase]], k % 2 ? stripeB : stripeA);
  }
  polygon(p, [[cx, roofBase - roofH], [cx + eave * 0.1, roofBase], [cx + eave / 2, roofBase]], '#000000', 0.12);
  for (let k = 0; k < 8; k++) p.blob(cx - eave / 2 + ((k + 0.5) * eave) / 8, roofBase + 1 * s, eave / 16, k % 2 ? stripeA : stripeB, 1);
  drawPennant(p, cx, roofBase - roofH + 1 * s, s, '#ffd34a');
}

function drawFerrisWheel(p, cx, cy, r, s) {
  for (const side of [-1, 1]) polyline(p, [[cx, cy], [cx + side * r * 0.55, cy + r + 18 * s]], 4 * s, '#9a86c0');
  ellipseStroke(p, cx + 6 * s, cy + 8 * s, r, r, 0, 4 * s, '#000000', 0.12);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    polyline(p, [[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.2 * s, '#fff0f6', 0.9);
  }
  ellipseStroke(p, cx, cy, r, r, 0, 3.2 * s, '#ff8fb8');
  ellipseStroke(p, cx, cy, r * 0.82, r * 0.82, 0, 1.4 * s, '#fff0f6');
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU;
    p.blob(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.5 * s, '#ffe48a', 0.25);
    p.blob(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.2 * s, '#fff6c0', 1);
  }
  const cabins = ['#ff6f9e', '#6fd8ff', '#ffd34a', '#8ee07a', '#c49cff'];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + 0.2;
    const gx = cx + Math.cos(a) * r;
    const gy = cy + Math.sin(a) * r;
    rect(p, gx - 0.5 * s, gy, 1 * s, 5 * s, '#5a4a6a');
    roundRect(p, gx - 6 * s, gy + 4 * s, 12 * s, 9 * s, [5 * s, 5 * s, 2 * s, 2 * s], cabins[k % cabins.length]);
    rect(p, gx - 4 * s, gy + 6 * s, 8 * s, 3 * s, '#fff6fa', 0.8);
  }
  p.blob(cx, cy, 6 * s, '#9a86c0', 1);
  p.blob(cx, cy, 2.5 * s, '#fff0f6', 1);
}

function drawSnowFort(p, x, y, w, s) {
  const blockW = 12 * s;
  const blockH = 7 * s;
  const rows = 3;
  rect(p, x + 6 * s, y + 4 * s, w, rows * blockH + 4 * s, '#6a84b0', 0.22);
  for (let row = 0; row < rows; row++) {
    const ry = y + row * blockH;
    for (let bx = x - (row % 2 ? blockW / 2 : 0); bx < x + w; bx += blockW) {
      const left = Math.max(x, bx);
      const width = Math.min(bx + blockW, x + w) - left;
      if (width < 2 * s) continue;
      roundRect(p, left + 0.5 * s, ry + 0.5 * s, width - 1 * s, blockH - 1 * s, 2 * s, '#ffffff');
      rect(p, left + 0.5 * s, ry + blockH - 2.5 * s, width - 1 * s, 2 * s, '#d4e2f4');
    }
  }
  for (let bx = x; bx < x + w - blockW * 0.5; bx += blockW * 2) {
    roundRect(p, bx + 0.5 * s, y - blockH + 0.5 * s, blockW - 1 * s, blockH - 1 * s, 2 * s, '#ffffff');
    rect(p, bx + 0.5 * s, y - 2.5 * s, blockW - 1 * s, 2 * s, '#d4e2f4');
  }
  for (let k = 0; k < 5; k++) {
    const bx = x + w * p.rng.range(0.2, 0.8) + p.rng.range(-4, 4) * s;
    const by = y + rows * blockH + p.rng.range(4, 10) * s;
    p.blob(bx + 1 * s, by + 1 * s, 3 * s, '#8aa4d0', 0.3);
    p.blob(bx, by, 3 * s, '#ffffff', 1);
    p.blob(bx + 0.8 * s, by + 0.8 * s, 1.8 * s, '#d4e2f4', 0.8);
  }
}

function drawBee(p, x, y, s) {
  p.ellipse(x - 1.5 * s, y - 2 * s, 2.2 * s, 1.5 * s, -0.5, '#ffffff', 0.85);
  p.ellipse(x + 1.5 * s, y - 2 * s, 2.2 * s, 1.5 * s, 0.5, '#ffffff', 0.85);
  p.ellipse(x, y, 3.2 * s, 2.3 * s, 0, '#ffd23a', 1);
  rect(p, x - 0.8 * s, y - 2.1 * s, 1.2 * s, 4.2 * s, '#3a2a1a');
  rect(p, x + 1.4 * s, y - 1.8 * s, 1 * s, 3.6 * s, '#3a2a1a');
}

function drawCitrus(p, x, y, r, color, shade) {
  p.ellipse(x + 0.6 * r, y + 0.8 * r, r * 1.2, r * 0.9, 0, '#000000', 0.18);
  p.ellipse(x, y, r * 1.25, r, 0.4, color, 1);
  p.ellipse(x + r * 0.3, y + r * 0.3, r * 0.8, r * 0.5, 0.4, shade, 0.5);
  p.blob(x - r * 0.4, y - r * 0.35, r * 0.3, '#ffffff', 0.7);
  p.ellipse(x + r * 0.9, y - r * 0.8, r * 0.6, r * 0.3, -0.6, '#4f9e4c', 1);
}

function drawGrapes(p, x, y, s, color) {
  p.ellipse(x + 2 * s, y + 6 * s, 6 * s, 3 * s, 0, '#000000', 0.15);
  for (let row = 0; row < 4; row++) {
    for (let c = 0; c < 4 - row; c++) {
      const gx = x + (c - (3 - row) / 2) * 2.8 * s;
      const gy = y + row * 2.6 * s;
      p.blob(gx, gy, 1.7 * s, color, 1);
      p.blob(gx - 0.5 * s, gy - 0.5 * s, 0.5 * s, '#ffffff', 0.55);
    }
  }
  p.stroke(x, y - 3 * s, 4 * s, -1.2, 0.9 * s, '#6a4a2a', 1);
  p.ellipse(x + 3 * s, y - 3 * s, 3 * s, 2 * s, 0.4, '#6aa84a', 1);
}

function drawTombstone(p, x, y, s, color) {
  const w = p.rng.range(11, 15) * s;
  const h = w * p.rng.range(1.2, 1.5);
  const tilt = p.rng.range(-0.18, 0.18);
  const arch = Array.from({ length: 9 }, (_, k) => {
    const a = Math.PI + (k / 8) * Math.PI;
    return [x + Math.cos(a) * (w / 2), y - h + w / 2 + Math.sin(a) * (w / 2)];
  });
  const slab = [[x - w / 2, y], ...arch, [x + w / 2, y]];
  p.ellipse(x + 3 * s, y + 1 * s, w * 0.75, w * 0.22, 0, '#000000', 0.3);
  polygon(p, rotated(shifted(slab, 3 * s, 0), x, y, tilt), '#3a3050');
  polygon(p, rotated(slab, x, y, tilt), color);
  polygon(p, rotated(slab.map(([px, py]) => [x - w / 2 + (px - (x - w / 2)) * 0.25, py]), x, y, tilt), '#ffffff', 0.18);
  const cross = [[x - 0.9 * s, y - h + 5 * s], [x + 0.9 * s, y - h + 5 * s], [x + 0.9 * s, y - h + 8 * s], [x + 3.5 * s, y - h + 8 * s], [x + 3.5 * s, y - h + 9.8 * s], [x + 0.9 * s, y - h + 9.8 * s], [x + 0.9 * s, y - h + 16 * s], [x - 0.9 * s, y - h + 16 * s], [x - 0.9 * s, y - h + 9.8 * s], [x - 3.5 * s, y - h + 9.8 * s], [x - 3.5 * s, y - h + 8 * s], [x - 0.9 * s, y - h + 8 * s]];
  polygon(p, rotated(cross, x, y, tilt), '#4a4068', 0.7);
  for (let k = 0; k < 4; k++) p.stroke(x + p.rng.range(-0.6, 0.6) * w, y - 1 * s, 4 * s, p.rng.range(-1.9, -1.2), 1 * s, '#4a6a5a', 0.9);
}

function drawPumpkinFace(p, x, y, r) {
  p.blob(x, y, r * 3, '#ffa040', 0.12);
  p.blob(x, y, r * 1.8, '#ffb050', 0.12);
  p.ellipse(x + r * 0.3, y + r * 0.4, r * 1.25, r, 0, '#000000', 0.2);
  p.ellipse(x - r * 0.5, y, r * 0.6, r * 0.85, 0, '#d8661c', 1);
  p.ellipse(x + r * 0.5, y, r * 0.6, r * 0.85, 0, '#d8661c', 1);
  p.ellipse(x, y, r * 0.7, r * 0.95, 0, '#f08a2c', 1);
  p.blob(x, y - r * 0.92, r * 0.18, '#4a6a2a', 1);
  const glow = '#ffe27a';
  polygon(p, [[x - r * 0.55, y - r * 0.02], [x - r * 0.12, y - r * 0.02], [x - r * 0.33, y - r * 0.42]], glow);
  polygon(p, [[x + r * 0.12, y - r * 0.02], [x + r * 0.55, y - r * 0.02], [x + r * 0.33, y - r * 0.42]], glow);
  polygon(p, [[x - r * 0.55, y + r * 0.2], [x + r * 0.55, y + r * 0.2], [x + r * 0.35, y + r * 0.58], [x + r * 0.15, y + r * 0.42], [x, y + r * 0.6], [x - r * 0.15, y + r * 0.42], [x - r * 0.35, y + r * 0.58]], glow);
}

function drawTeapot(p, x, y, s, color) {
  p.ellipse(x + 3 * s, y + 9 * s, 15 * s, 4 * s, 0, '#000000', 0.18);
  ellipseStroke(p, x + 11 * s, y, 4 * s, 5 * s, 0, 2.4 * s, color);
  polygon(p, [[x - 8 * s, y + 3 * s], [x - 18 * s, y - 8 * s], [x - 15.5 * s, y - 9 * s], [x - 7 * s, y - 3 * s]], color);
  p.ellipse(x, y, 11 * s, 9 * s, 0, color, 1);
  p.ellipse(x + 3 * s, y + 3 * s, 8 * s, 5 * s, 0, '#000000', 0.1);
  rect(p, x - 10.5 * s, y - 1 * s, 21 * s, 2.4 * s, '#ffffff', 0.75);
  p.ellipse(x, y - 8 * s, 6.5 * s, 2.4 * s, 0, '#ffffff', 1);
  p.blob(x, y - 11 * s, 2 * s, color, 1);
  p.ellipse(x - 4.5 * s, y - 3.5 * s, 2.5 * s, 3.5 * s, -0.4, '#ffffff', 0.5);
  for (const [dx, dy] of [[-5, 4], [3, 5], [6, -4], [-1, -5]]) p.blob(x + dx * s, y + dy * s, 1.1 * s, '#ffffff', 0.85);
}

function drawCake(p, x, y, s, frosting) {
  p.ellipse(x + 3 * s, y + 10 * s, 17 * s, 5 * s, 0, '#000000', 0.16);
  p.ellipse(x, y + 8 * s, 16 * s, 4.5 * s, 0, '#ffffff', 1);
  rect(p, x - 11 * s, y - 6 * s, 22 * s, 14 * s, '#f6d6a4');
  p.ellipse(x, y + 8 * s, 11 * s, 3 * s, 0, '#f6d6a4', 1);
  rect(p, x - 11 * s, y + 1 * s, 22 * s, 2 * s, '#ff7fa8');
  rect(p, x + 4 * s, y - 6 * s, 7 * s, 14 * s, '#000000', 0.08);
  p.ellipse(x, y - 6 * s, 11 * s, 3.5 * s, 0, frosting, 1);
  for (let k = 0; k < 6; k++) {
    const dx = x - 10 * s + k * 4 * s;
    const len = p.rng.range(2, 5) * s;
    rect(p, dx - 1.2 * s, y - 5 * s, 2.4 * s, len, frosting);
    p.blob(dx, y - 5 * s + len, 1.2 * s, frosting, 1);
  }
  p.blob(x, y - 9 * s, 2.8 * s, '#ff3a4a', 1);
  p.blob(x - 0.8 * s, y - 9.8 * s, 0.8 * s, '#ffffff', 0.8);
  p.ellipse(x + 1.5 * s, y - 11.5 * s, 1.8 * s, 0.9 * s, -0.4, '#5fae4a', 1);
}

function drawTeacup(p, x, y, s, color) {
  p.ellipse(x + 1.5 * s, y + 3 * s, 8 * s, 3 * s, 0, '#000000', 0.15);
  p.ellipse(x, y + 2 * s, 8 * s, 3 * s, 0, '#ffffff', 1);
  ellipseStroke(p, x + 5.5 * s, y - 1 * s, 2 * s, 2.2 * s, 0, 1.2 * s, color);
  p.ellipse(x, y, 5.5 * s, 4.5 * s, 0, color, 1);
  p.ellipse(x, y - 2 * s, 5 * s, 1.8 * s, 0, '#b8784a', 1);
  p.blob(x - 2.5 * s, y, 1 * s, '#ffffff', 0.6);
}

function drawBananaHand(p, x, y, s) {
  p.ellipse(x + 4 * s, y + 12 * s, 14 * s, 5 * s, 0, '#000000', 0.15);
  drawLeaf(p, x, y - 2 * s, -Math.PI / 2 - 0.6, 18 * s, 5 * s, '#5fae4a', '#c6f0a0');
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + (k - 2) * 0.38;
    const start = [x + Math.cos(a) * 3 * s, y + Math.sin(a) * 3 * s];
    const end = [x + Math.cos(a) * 17 * s, y + Math.sin(a) * 17 * s];
    const bend = [(start[0] + end[0]) / 2 - Math.sin(a) * 5 * s, (start[1] + end[1]) / 2 + Math.cos(a) * 5 * s];
    curve(p, [start, bend, end], 5 * s, '#f4c832', 1);
    curve(p, shifted([start, bend, end], -0.8 * s, -0.8 * s), 2 * s, '#fff2a0', 0.8);
    p.blob(end[0], end[1], 1.4 * s, '#5a4a24', 1);
  }
  p.blob(x, y, 3 * s, '#8a9a3a', 1);
}

function mixColor(from, to, t) {
  const a = parseInt(from.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const channel = (shift) => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * t);
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

function drawWisteriaCluster(p, x, y, levels, s, deep, light) {
  p.ellipse(x + 4 * s, y + levels * 1.6 * s, 4 * s, levels * 1.5 * s, 0, '#000000', 0.12);
  for (let j = 0; j < levels; j++) {
    const t = j / levels;
    const r = (2.6 - t * 1.7) * s;
    for (let k = 0; k < 3; k++) p.blob(x + p.rng.range(-1, 1) * (1 - t) * 3 * s, y + j * 2.8 * s, r, mixColor(deep, light, t), 1);
    p.blob(x - r * 0.4, y + j * 2.8 * s - r * 0.4, r * 0.4, '#ffffff', 0.4);
  }
}

function quadPoints(a, control, b, steps) {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * control[0] + t * t * b[0], u * u * a[1] + 2 * u * t * control[1] + t * t * b[1]];
  });
}

function drawPineapple(p, x, y, s) {
  p.ellipse(x + 3 * s, y + 8 * s, 8 * s, 3 * s, 0, '#000000', 0.18);
  for (let k = 0; k < 7; k++) drawLeaf(p, x, y - 7 * s, -Math.PI / 2 + (k - 3) * 0.32, p.rng.range(9, 13) * s, 1.8 * s, k % 2 ? '#4f9e44' : '#6fbf55');
  p.ellipse(x, y, 6.5 * s, 8.5 * s, 0, '#f4b030', 1);
  for (let row = -3; row <= 3; row++) {
    for (let col = -2; col <= 2; col++) {
      const dx = (col + (row % 2 ? 0.5 : 0)) * 2.6 * s;
      const dy = row * 2.2 * s;
      if ((dx * dx) / 36 + (dy * dy) / 64 > s * s * 0.8) continue;
      p.blob(x + dx, y + dy, 0.7 * s, '#b86a18', 0.9);
    }
  }
  p.ellipse(x + 2.5 * s, y + 2 * s, 3 * s, 5.5 * s, 0, '#c87818', 0.35);
  p.ellipse(x - 3 * s, y - 3 * s, 1.4 * s, 3 * s, -0.2, '#fff0a0', 0.5);
}

function drawSnowman(p, x, y, s) {
  p.ellipse(x + 5 * s, y + 1 * s, 12 * s, 3.5 * s, 0, '#6a84b0', 0.3);
  for (const [dy, r] of [[-9, 9.5], [-22, 7], [-32, 5.2]]) {
    p.blob(x, y + dy * s, r * s, '#ffffff', 1);
    p.blob(x + r * 0.3 * s, y + (dy + r * 0.3) * s, r * 0.7 * s, '#d4e2f4', 0.6);
  }
  polyline(p, [[x - 6 * s, y - 22 * s], [x - 15 * s, y - 28 * s], [x - 17 * s, y - 32 * s]], 1.3 * s, '#7a5634');
  polyline(p, [[x + 6 * s, y - 22 * s], [x + 15 * s, y - 27 * s], [x + 18 * s, y - 25 * s]], 1.3 * s, '#7a5634');
  rect(p, x - 6 * s, y - 28 * s, 12 * s, 3 * s, '#e8485a');
  rect(p, x + 2 * s, y - 28 * s, 3 * s, 9 * s, '#e8485a');
  for (const dx of [-2, 2]) p.blob(x + dx * s, y - 33.5 * s, 0.9 * s, '#2a2a3a', 1);
  polygon(p, [[x, y - 32.5 * s], [x + 6 * s, y - 31.5 * s], [x, y - 30.8 * s]], '#ff8a2a');
  for (const dy of [-23, -18, -12]) p.blob(x, y + dy * s, 0.9 * s, '#2a2a3a', 1);
  rect(p, x - 4 * s, y - 42 * s, 8 * s, 6 * s, '#3a3a5a');
  rect(p, x - 6 * s, y - 37 * s, 12 * s, 1.8 * s, '#3a3a5a');
}

function drawGarlic(p, x, y, r) {
  p.ellipse(x + r * 0.3, y + r * 0.6, r * 1.1, r * 0.4, 0, '#000000', 0.25);
  for (let k = 0; k < 4; k++) p.stroke(x + (k - 1.5) * r * 0.2, y + r * 0.85, r * 0.4, Math.PI / 2 + (k - 1.5) * 0.3, r * 0.08, '#c8b090', 0.9);
  for (const side of [-1, 1]) p.ellipse(x + side * r * 0.45, y + r * 0.05, r * 0.5, r * 0.78, side * 0.25, '#ece4f0', 1);
  p.ellipse(x, y, r * 0.55, r * 0.85, 0, '#f8f4f8', 1);
  polygon(p, [[x - r * 0.3, y - r * 0.6], [x + r * 0.3, y - r * 0.6], [x + r * 0.08, y - r * 1.4], [x - r * 0.08, y - r * 1.4]], '#f0e8ec');
  for (const side of [-1, 1]) p.stroke(x + side * r * 0.28, y + r * 0.05, r * 1.2, Math.PI / 2 + side * 0.15, r * 0.07, '#c8b0d8', 0.8);
  p.stroke(x + r * 0.2, y + r * 0.5, r * 0.6, Math.PI / 2, r * 0.12, '#b88ac8', 0.45);
  p.blob(x - r * 0.2, y - r * 0.2, r * 0.18, '#ffffff', 0.8);
}

function drawRose(p, x, y, r, color) {
  for (const side of [-1, 1]) p.ellipse(x + side * r * 1.1, y + r * 0.6, r * 0.8, r * 0.4, side * 0.5, '#3f8a3a', 1);
  p.blob(x + r * 0.2, y + r * 0.3, r * 1.05, '#000000', 0.15);
  p.blob(x, y, r, color, 1);
  ellipseStroke(p, x, y, r * 0.7, r * 0.6, 0.3, r * 0.14, '#000000', 0.18);
  ellipseStroke(p, x - r * 0.05, y - r * 0.05, r * 0.38, r * 0.32, -0.4, r * 0.12, '#000000', 0.2);
  p.blob(x - r * 0.35, y - r * 0.4, r * 0.25, '#ffffff', 0.35);
}

function drawCowAt(p, x, y, s, dir) {
  p.ellipse(x + 3 * s, y + 6 * s, 11 * s, 3 * s, 0, '#000000', 0.16);
  for (const dx of [-6, -3, 3, 6]) rect(p, x + dx * s - 0.8 * s, y + 1 * s, 1.8 * s, 5 * s, '#5a4a4a');
  p.ellipse(x, y, 9 * s, 5.5 * s, 0, '#ffffff', 1);
  p.blob(x - 3 * s * dir, y - 1 * s, 3 * s, '#3a3434', 1);
  p.blob(x + 3 * s * dir, y + 2 * s, 2.2 * s, '#3a3434', 1);
  p.ellipse(x + 1 * s, y + 3 * s, 7 * s, 2 * s, 0, '#000000', 0.08);
  p.stroke(x - 9 * s * dir, y + 1 * s, 5 * s, Math.PI / 2 + 0.4 * dir, 0.8 * s, '#5a4a4a', 1);
  const hx = x + 9.5 * s * dir;
  p.ellipse(hx + 1 * s * dir, y - 4.5 * s, 1.8 * s, 1 * s, 0.5 * dir, '#3a3434', 1);
  p.ellipse(hx, y - 2 * s, 4 * s, 3.8 * s, 0, '#ffffff', 1);
  p.ellipse(hx + 1 * s * dir, y + 0.5 * s, 3 * s, 2 * s, 0, '#ffb8c8', 1);
  p.blob(hx - 0.5 * s * dir, y - 3 * s, 0.7 * s, '#2a2a2a', 1);
}

function drawPillow(p, x, y, w, h, angle, color) {
  const shape = Array.from({ length: 32 }, (_, k) => {
    const a = (k / 32) * TAU;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const pinch = 1 + 0.1 * Math.cos(4 * a);
    return [x + Math.sign(c) * Math.pow(Math.abs(c), 0.75) * w * pinch, y + Math.sign(sn) * Math.pow(Math.abs(sn), 0.75) * h * pinch];
  });
  polygon(p, rotated(shifted(shape, w * 0.15, h * 0.3), x, y, angle), '#000000', 0.25);
  polygon(p, rotated(shape, x, y, angle), color);
  polygon(p, rotated(shifted(scaled(shape, x, y, 0.75), w * 0.12, h * 0.15), x, y, angle), '#000000', 0.1);
  polygon(p, rotated(shifted(scaled(shape, x, y, 0.55), -w * 0.15, -h * 0.2), x, y, angle), '#ffffff', 0.25);
  p.blob(x, y, Math.min(w, h) * 0.08, '#000000', 0.2);
  p.blob(x - Math.min(w, h) * 0.02, y - Math.min(w, h) * 0.02, Math.min(w, h) * 0.05, '#ffffff', 0.5);
}

function drawPalm(p, x, y, s, frondColors) {
  const lean = p.rng.sign() * p.rng.range(0.15, 0.45);
  const h = p.rng.range(34, 50) * s;
  const topX = x + Math.sin(lean) * h;
  const topY = y - h;
  p.ellipse(x + 26 * s, y + 3 * s, 28 * s, 8 * s, 0, '#000000', 0.12);
  for (let k = 0; k <= 10; k++) {
    const t = k / 10;
    const px = x + Math.sin(lean) * h * t + Math.sin(t * Math.PI) * 4 * s * Math.sign(lean);
    p.ellipse(px, y - h * t, (4.5 - t * 1.5) * s, 2.6 * s, 0, k % 2 ? '#b8864a' : '#9a6a3a', 1);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + p.rng.range(-0.2, 0.2) - Math.PI / 2;
    drawLeaf(p, topX, topY, a, p.rng.range(24, 32) * s, 5 * s, frondColors[k % frondColors.length], '#3f7a3a');
  }
  for (const [dx, dy] of [[-2, 2], [2, 2.5], [0, 4]]) p.blob(topX + dx * s, topY + dy * s, 2.4 * s, '#7a5030', 1);
}

const NATURE_SCENERY = {
  giantFlowers(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.85);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(14, 24) * s;
      for (const dir of [-1, 1]) drawLeaf(p, x, y + r * 0.4, Math.PI / 2 + dir * 0.8, r * 1.4, r * 0.35, '#5fae4a', '#8fd46a');
      p.blob(x + r * 0.25, y + r * 0.3, r * 1.05, '#000000', 0.14);
      drawBloom(p, x, y, r, p.rng.int(6, 9), p.rng.pick(o.colors), o.center ?? '#ffcf4a');
    }
  },
  hives(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = sideX(p, i, 0.2, 0.06);
      const y = spacedY(p, i, o.count);
      const w = p.rng.range(26, 32) * s;
      p.ellipse(x + 5 * s, y + w * 0.55, w * 0.7, w * 0.22, 0, '#000000', 0.18);
      for (let band = 0; band < 5; band++) {
        const half = (w * (1 - (band / 5) ** 2 * 0.75)) / 2;
        const by = y + w * 0.4 - band * w * 0.2;
        p.ellipse(x, by, half, w * 0.15, 0, band % 2 ? '#e8a838' : '#f6c656', 1);
        p.ellipse(x - half * 0.35, by - w * 0.04, half * 0.4, w * 0.05, 0, '#fff0b0', 0.5);
      }
      p.ellipse(x, y + w * 0.42, w * 0.13, w * 0.1, 0, '#5a3410', 1);
      for (let b = 0; b < 3; b++) drawBee(p, x + p.rng.range(-1, 1) * w, y + p.rng.range(-0.8, 0.6) * w, s);
    }
  },
  clover(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const turn = p.rng.range(0, TAU);
      const color = p.rng.pick(o.colors ?? ['#5faa4a', '#6fbf55', '#4f9a44']);
      for (let k = 0; k < 3; k++) {
        const a = turn + (k / 3) * TAU;
        p.blob(x + Math.cos(a) * 2.3 * s, y + Math.sin(a) * 2.3 * s, 2.3 * s, color, 0.85);
      }
      p.blob(x - 0.8 * s, y - 0.8 * s, 0.8 * s, '#c6f0a0', 0.6);
      if (p.rng.chance(o.blossoms ?? 0.25)) for (let k = 0; k < 7; k++) p.blob(x + 5 * s + p.rng.range(-1.6, 1.6) * s, y - 3 * s + p.rng.range(-1.6, 1.6) * s, 1.2 * s, p.rng.pick(['#ffffff', '#ffd6ea', '#ffc0dc']), 1);
    }
  },
  koiFish(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(o.minX ?? 0.32, o.maxX ?? 0.68) * p.width;
      const y = p.rng.range(0, p.height);
      const a = p.rng.range(0, TAU);
      const len = p.rng.range(7, 11) * s;
      const [body, spot] = p.rng.pick([['#ff8a3a', '#ffffff'], ['#ffffff', '#ff6a3a'], ['#ffd040', '#ff7a3a'], ['#ffffff', '#3a3a3a']]);
      const fx = Math.cos(a);
      const fy = Math.sin(a);
      p.ellipse(x + 3 * s, y + 4 * s, len, len * 0.4, a, '#1a3a5a', 0.2);
      const tx = x - fx * len * 0.9;
      const ty = y - fy * len * 0.9;
      polygon(p, [[tx, ty], [tx - fx * len * 0.7 - fy * len * 0.45, ty - fy * len * 0.7 + fx * len * 0.45], [tx - fx * len * 0.5, ty - fy * len * 0.5], [tx - fx * len * 0.7 + fy * len * 0.45, ty - fy * len * 0.7 - fx * len * 0.45]], body, 0.9);
      for (const side of [-1, 1]) p.ellipse(x + fx * len * 0.25 - fy * len * 0.4 * side, y + fy * len * 0.25 + fx * len * 0.4 * side, len * 0.32, len * 0.14, a + side * 0.9, body, 0.8);
      p.ellipse(x, y, len, len * 0.38, a, body, 1);
      p.blob(x + fx * len * 0.2, y + fy * len * 0.2, len * 0.22, spot, 0.95);
      p.blob(x - fx * len * 0.35 + fy * len * 0.1, y - fy * len * 0.35 - fx * len * 0.1, len * 0.16, spot, 0.95);
      p.blob(x + fx * len * 0.3 - fy * len * 0.1, y + fy * len * 0.3 + fx * len * 0.1, len * 0.12, '#ffffff', 0.5);
    }
  },
  stoneLanterns(p, o, s) {
    for (let i = 0; i < o.count; i++) drawStoneLantern(p, sideX(p, i, 0.16, 0.05), spacedY(p, i, o.count), s, o.glow ?? '#ffd27a');
  },
  archBridge(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const y = spacedY(p, i, o.count);
      const x0 = p.rng.range(0.16, 0.24) * p.width;
      const x1 = p.rng.range(0.76, 0.84) * p.width;
      const rise = 18 * s;
      const at = (t) => [x0 + (x1 - x0) * t, y - 4 * rise * t * (1 - t)];
      const along = (dy) => Array.from({ length: 17 }, (_, k) => {
        const [bx, by] = at(k / 16);
        return [bx, by + dy];
      });
      polyline(p, along(16 * s), 12 * s, '#1a3a5a', 0.2);
      polyline(p, along(0), 11 * s, o.deck ?? '#d8b080');
      polyline(p, along(-2 * s), 3 * s, '#f0d0a0', 0.8);
      polyline(p, along(6 * s), 4 * s, o.color ?? '#e0503a');
      for (let k = 0; k <= 8; k++) {
        const [bx, by] = at(k / 8);
        rect(p, bx - 1 * s, by - 10 * s, 2 * s, 10 * s, o.color ?? '#e0503a');
        p.blob(bx, by - 10.5 * s, 1.5 * s, '#ffd34a', 1);
      }
      polyline(p, along(-8 * s), 2 * s, o.color ?? '#e0503a');
    }
  },
  citrusTrees(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.85);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(18, 28) * s;
      drawCanopy(p, x, y, r, o.leaves ?? ['#4f9e4c', '#3a7a3c', '#7cc46a']);
      for (let k = 0; k < 4; k++) p.blob(x + p.rng.range(-0.7, 0.7) * r, y + p.rng.range(-0.7, 0.7) * r, 1.2 * s, '#ffffff', 0.9);
      for (let k = 0; k < 7; k++) {
        const a = p.rng.range(0, TAU);
        const d = p.rng.range(0.2, 0.75) * r;
        drawCitrus(p, x + Math.cos(a) * d, y + Math.sin(a) * d, p.rng.range(3.4, 4.4) * s, o.fruit ?? '#ffe14a', o.fruitShade ?? '#f0b028');
      }
    }
  },
  fruitCrates(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.6);
      const y = p.rng.range(0, p.height);
      rect(p, x - 9 * s, y - 4 * s, 22 * s, 16 * s, '#000000', 0.15);
      for (let k = 0; k < 6; k++) drawCitrus(p, x - 8 * s + (k % 3) * 6 * s + 3 * s, y - 4 * s + Math.floor(k / 3) * 2 * s, 2.8 * s, o.fruit ?? '#ffe14a', o.fruitShade ?? '#f0b028');
      rect(p, x - 11 * s, y - 2 * s, 22 * s, 12 * s, '#c8945a');
      for (const dy of [0, 5]) rect(p, x - 11 * s, y + (dy - 1) * s, 22 * s, 1 * s, '#8a6038');
      rect(p, x - 11 * s, y - 2 * s, 2 * s, 12 * s, '#a07040');
      rect(p, x + 9 * s, y - 2 * s, 2 * s, 12 * s, '#a07040');
    }
  },
  crookedTrees(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = sideX(p, i, 0.18, 0);
      const y = spacedY(p, i, o.count);
      const h = p.rng.range(76, 100) * s;
      p.ellipse(x + 12 * s, y + 2 * s, 20 * s, 4 * s, 0, '#000000', 0.3);
      drawBranch(p, x, y, -Math.PI / 2 + p.rng.range(-0.25, 0.25), h * 0.42, 7 * s, 4, o.color ?? '#2a2040', (tx, ty) => {
        if (p.rng.chance(0.15)) p.blob(tx, ty, 1.6 * s, '#ffe27a', 0.8);
      });
      for (const side of [-1, 1]) curve(p, [[x, y - 2 * s], [x + side * 5 * s, y], [x + side * 9 * s, y + 2 * s]], 3 * s, o.color ?? '#2a2040', 1);
    }
  },
  tombstones(p, o, s) {
    for (let i = 0; i < o.count; i++) drawTombstone(p, edgeX(p, 0.7), p.rng.range(0, p.height), s, p.rng.pick(o.colors ?? ['#9c94b8', '#8a84a8', '#b0a8c8']));
  },
  jackOLanterns(p, o, s) {
    for (let i = 0; i < o.count; i++) drawPumpkinFace(p, edgeX(p, 0.6), p.rng.range(0, p.height), p.rng.range(6, 9) * s);
  },
  picnicBlankets(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = sideX(p, i, 0.14, 0.02);
      const y = spacedY(p, i, o.count);
      const cell = 9 * s;
      const n = 6;
      const half = (n * cell) / 2;
      const angle = p.rng.range(-0.35, 0.35);
      const [a, b] = p.rng.pick(o.colors);
      polygon(p, rotated([[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]].map(([px, py]) => [px + 5 * s, py + 6 * s]), x, y, angle), '#000000', 0.15);
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cx = x - half + c * cell;
          const cy = y - half + r * cell;
          polygon(p, rotated([[cx, cy], [cx + cell + 0.5, cy], [cx + cell + 0.5, cy + cell + 0.5], [cx, cy + cell + 0.5]], x, y, angle), (r + c) % 2 ? a : b);
        }
      }
    }
  },
  teapots(p, o, s) {
    for (let i = 0; i < o.count; i++) drawTeapot(p, sideX(p, i, 0.18, 0.06), spacedY(p, i, o.count), s, p.rng.pick(o.colors));
  },
  cakes(p, o, s) {
    for (let i = 0; i < o.count; i++) drawCake(p, sideX(p, i + 1, 0.18, 0.06), spacedY(p, i, o.count), s, p.rng.pick(o.colors));
  },
  teacups(p, o, s) {
    for (let i = 0; i < o.count; i++) drawTeacup(p, edgeX(p, 0.8), p.rng.range(0, p.height), s, p.rng.pick(o.colors));
  },
  bananaLeaves(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const left = i % 2 === 0;
      const x = left ? p.rng.range(-12, 4) * s : p.width - p.rng.range(-12, 4) * s;
      const y = p.rng.range(0, p.height);
      const angle = (left ? 0 : Math.PI) + p.rng.range(-0.7, 0.7);
      const length = p.rng.range(60, 90) * s;
      const width = p.rng.range(13, 19) * s;
      polygon(p, shifted(leafShape(x, y, angle, length, width), 6 * s, 8 * s), '#000000', 0.15);
      drawLeaf(p, x, y, angle, length, width, p.rng.pick(o.colors), '#c6f0a0');
      for (let k = 0; k < 4; k++) {
        const t = p.rng.range(0.3, 0.85);
        const side = p.rng.sign();
        const w = Math.sin(Math.PI * t) * width * 0.6 * side;
        const cx = x + Math.cos(angle) * length * t - Math.sin(angle) * w;
        const cy = y + Math.sin(angle) * length * t + Math.cos(angle) * w;
        p.stroke(cx, cy, width * 0.8, angle + side * 1.2, 1.2 * s, o.slit ?? '#2f6a34', 0.7);
      }
    }
  },
  bananaBunches(p, o, s) {
    for (let i = 0; i < o.count; i++) drawBananaHand(p, edgeX(p, 0.8), p.rng.range(0, p.height), s);
  },
  hibiscus(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.75);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(5, 8) * s;
      drawBloom(p, x, y, r, 5, p.rng.pick(o.colors ?? ['#ff4a6a', '#ff7aa8', '#ff9a3a']), '#ffe14a');
      p.stroke(x + r * 0.3, y - r * 0.3, r * 0.8, -0.8, 0.8 * s, '#ffe14a', 1);
    }
  },
  mossMounds(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.65);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(12, 24) * s;
      p.ellipse(x + r * 0.3, y + r * 0.4, r * 1.1, r * 0.7, 0, '#000000', 0.14);
      for (let k = 0; k < 12; k++) p.blob(x + p.rng.range(-0.7, 0.7) * r, y + p.rng.range(-0.4, 0.4) * r, r * p.rng.range(0.3, 0.5), p.rng.pick(o.colors ?? ['#5f9a48', '#6aa852', '#558f42']), 0.95);
      for (let k = 0; k < 8; k++) p.blob(x - r * 0.2 + p.rng.range(-0.5, 0.5) * r, y - r * 0.2 + p.rng.range(-0.25, 0.25) * r, r * p.rng.range(0.12, 0.22), '#a8d888', 0.7);
      for (let k = 0; k < 14; k++) p.blob(x + p.rng.range(-0.8, 0.8) * r, y + p.rng.range(-0.5, 0.5) * r, 0.7 * s, '#d8f4b0', 0.8);
    }
  },
  snails(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.7);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(8, 11) * s;
      const dir = p.rng.sign();
      p.ellipse(x + 2 * s, y + r * 0.9, r * 1.6, r * 0.35, 0, '#000000', 0.15);
      p.ellipse(x + dir * r * 0.3, y + r * 0.65, r * 1.45, r * 0.42, 0, '#f2dcb0', 1);
      p.blob(x + dir * r * 1.5, y + r * 0.3, r * 0.42, '#f2dcb0', 1);
      for (const k of [0, 1]) {
        const ex = x + dir * r * (1.6 + k * 0.4);
        polyline(p, [[x + dir * r * 1.5, y + r * 0.2], [ex, y - r * 0.5]], 0.8 * s, '#e0c498');
        p.blob(ex, y - r * 0.5, 0.9 * s, '#3a2a2a', 1);
      }
      p.blob(x, y, r, p.rng.pick(o.colors ?? ['#e8a070', '#d88ab8', '#f0c060', '#9ab8e8']), 1);
      const spiral = Array.from({ length: 22 }, (_, k) => {
        const a = k * 0.5 * dir;
        const rr = r * 0.8 * (1 - k / 24);
        return [x + Math.cos(a) * rr * 0.9, y + Math.sin(a) * rr * 0.9];
      }).reverse();
      polyline(p, spiral, 1.1 * s, '#000000', 0.25);
      p.blob(x - r * 0.35, y - r * 0.4, r * 0.25, '#ffffff', 0.55);
    }
  },
  ferns(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const left = i % 2 === 0;
      const x = left ? p.rng.range(-6, 10) * s : p.width - p.rng.range(-6, 10) * s;
      const y = p.rng.range(0, p.height);
      for (let f = 0; f < 3; f++) {
        const angle = (left ? 0 : Math.PI) + (f - 1) * 0.5 + p.rng.range(-0.2, 0.2);
        const length = p.rng.range(36, 54) * s;
        const color = p.rng.pick(o.colors ?? ['#4f9a48', '#62ae54', '#3f8a40']);
        polyline(p, [[x, y], [x + Math.cos(angle) * length, y + Math.sin(angle) * length]], 1.2 * s, color);
        for (let k = 1; k < 12; k++) {
          const t = k / 12;
          const px = x + Math.cos(angle) * length * t;
          const py = y + Math.sin(angle) * length * t;
          const leaflet = (1 - t) * 8 * s + 2 * s;
          for (const side of [-1, 1]) p.ellipse(px + Math.cos(angle + side * 1.1) * leaflet * 0.5, py + Math.sin(angle + side * 1.1) * leaflet * 0.5, leaflet * 0.5, 1.4 * s, angle + side * 1.1, color, 0.95);
        }
      }
    }
  },
  dewdrops(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(1.2, 2.2) * s;
      p.blob(x + 0.5 * s, y + 0.8 * s, r, '#000000', 0.12);
      p.blob(x, y, r, o.color ?? '#d8f4ff', 0.7);
      p.blob(x - r * 0.35, y - r * 0.35, r * 0.35, '#ffffff', 0.95);
    }
  },
  floes(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const big = i < o.count * 0.65;
      const x = big ? edgeX(p, 0.9) : p.rng.range(0.3, 0.7) * p.width;
      const y = p.rng.range(0, p.height);
      const r = (big ? p.rng.range(26, 46) : p.rng.range(7, 13)) * s;
      const points = Array.from({ length: 9 }, (_, k) => {
        const a = (k / 9) * TAU + p.rng.range(-0.2, 0.2);
        const rr = r * p.rng.range(0.75, 1.1);
        return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7];
      });
      polygon(p, shifted(points, 2 * s, 7 * s), '#1f6aa0', 0.45);
      polygon(p, shifted(points, 0, 3.5 * s), '#8cc0e4');
      polygon(p, points, '#f4fbff');
      polygon(p, shifted(scaled(points, x, y, 0.7), 2 * s, 2 * s), '#dceeff', 0.8);
      if (big) for (let k = 0; k < 2; k++) p.stroke(x + p.rng.range(-0.4, 0.4) * r, y + p.rng.range(-0.3, 0.3) * r, r * 0.5, p.rng.range(-0.6, 0.6), 1 * s, '#b0d4ee', 0.9);
      p.blob(x - r * 0.3, y - r * 0.25, r * 0.12, '#ffffff', 0.9);
    }
  },
  ripples(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      p.stroke(x, y, p.rng.range(6, 16) * s, p.rng.range(-0.1, 0.1), 1.2 * s, p.rng.chance(0.6) ? '#ffffff' : (o.dark ?? '#2a78b0'), 0.35);
    }
  },
  grapeRows(p, o, s) {
    for (const fx of o.xs ?? [0.08, 0.26, 0.74, 0.92]) {
      const x = fx * p.width;
      rect(p, x - 6 * s, 0, 18 * s, p.height, '#000000', 0.1);
      rect(p, x - 0.4 * s, 0, 0.8 * s, p.height, '#8a7a6a', 0.8);
      for (let y = 0; y < p.height; y += 4 * s) p.blob(x + p.rng.range(-8, 8) * s, y, p.rng.range(4, 7) * s, p.rng.pick(['#5f9e44', '#4f8a3c', '#78b85a']), 0.92);
      for (let y = 0; y < p.height; y += 9 * s) p.blob(x - 3 * s + p.rng.range(-4, 4) * s, y, p.rng.range(1.5, 3) * s, '#a8d880', 0.6);
      for (let y = p.rng.range(0, 40) * s; y < p.height; y += 60 * s) {
        rect(p, x - 1.6 * s, y - 6 * s, 3.2 * s, 12 * s, '#8a6a4a');
        p.blob(x, y - 6 * s, 1.8 * s, '#a88a6a', 1);
      }
      for (let k = 0; k < (o.clusters ?? 12); k++) drawGrapes(p, x + p.rng.range(-7, 7) * s, p.rng.range(0, p.height), s, p.rng.pick(o.grapes ?? ['#7a4aa8', '#9a5ac8', '#6a3a98']));
    }
  },
  sandRipples(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(-20, p.width);
      const y = p.rng.range(0, p.height);
      const length = p.rng.range(40, 80) * s;
      const sag = p.rng.range(-6, 6) * s;
      curve(p, [[x, y], [x + length / 2, y + sag], [x + length, y]], 1.6 * s, o.dark, 0.35);
      curve(p, [[x, y + 2 * s], [x + length / 2, y + sag + 2 * s], [x + length, y + 2 * s]], 1.2 * s, o.light, 0.45);
    }
  },
  oasisPools(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = sideX(p, i, 0.16, 0.04);
      const y = spacedY(p, i, o.count);
      const r = p.rng.range(36, 46) * s;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TAU;
        p.blob(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, r * 0.32, p.rng.pick(['#7cc46a', '#5fae5a', '#94d47a']), 1);
      }
      p.ellipse(x, y, r * 1.02, r * 0.62, 0, '#e8d4a0', 1);
      p.ellipse(x, y, r * 0.94, r * 0.55, 0, '#5ec8e0', 1);
      p.ellipse(x + r * 0.1, y + r * 0.08, r * 0.6, r * 0.32, 0, '#3aa8d0', 0.8);
      for (let k = 0; k < 6; k++) p.stroke(x + p.rng.range(-0.6, 0.6) * r, y + p.rng.range(-0.3, 0.3) * r, p.rng.range(5, 10) * s, 0, 1.1 * s, '#ffffff', 0.5);
    }
  },
  palms(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = o.maxX ? p.rng.range(0.02, o.maxX) * p.width : edgeX(p, 0.9);
      drawPalm(p, x, p.rng.range(0, p.height), s, o.colors ?? ['#5fae4a', '#4f9a44', '#7cc45a']);
    }
  },
  blossomBushes(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.8);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(14, 22) * s;
      drawCanopy(p, x, y, r, o.leaves ?? ['#5fa850', '#3f8a44', '#8fd070']);
      for (let k = 0; k < 18; k++) {
        const a = p.rng.range(0, TAU);
        const d = p.rng.range(0, 0.8) * r;
        const fx = x + Math.cos(a) * d;
        const fy = y + Math.sin(a) * d;
        const color = p.rng.pick(o.colors);
        for (let petal = 0; petal < 5; petal++) p.blob(fx + Math.cos((petal / 5) * TAU) * 1.5 * s, fy + Math.sin((petal / 5) * TAU) * 1.5 * s, 1.3 * s, color, 1);
        p.blob(fx, fy, 0.8 * s, '#fff2a0', 1);
      }
    }
  },
  wisteria(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.85);
      const y = p.rng.range(0, p.height);
      const [deep, light] = p.rng.pick(o.colors ?? [['#9a6ad8', '#e8d4ff'], ['#c07ad8', '#f4dcff'], ['#e080b8', '#ffe0f0']]);
      for (let c = 0; c < 5; c++) drawWisteriaCluster(p, x + (c - 2) * 7 * s + p.rng.range(-2, 2) * s, y + p.rng.range(-3, 3) * s, p.rng.int(9, 13), s, deep, light);
      for (let k = 0; k < 7; k++) p.ellipse(x + p.rng.range(-18, 18) * s, y - 3 * s + p.rng.range(-2, 2) * s, 5 * s, 2 * s, p.rng.range(-0.6, 0.6), p.rng.pick(['#5fa850', '#7cc45a']), 1);
    }
  },
  butterflies(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.5);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors);
      const angle = p.rng.range(-0.5, 0.5);
      const wings = [[-1, -1, 4.5, 3.6], [1, -1, 4.5, 3.6], [-1, 1, 3, 2.4], [1, 1, 3, 2.4]];
      for (const [sx, sy, rx, ry] of wings) p.ellipse(x + sx * 3.6 * s, y + sy * 2.4 * s, rx * s, ry * s, angle + sx * sy * 0.5, color, 0.95);
      for (const sx of [-1, 1]) p.blob(x + sx * 3.8 * s, y - 2.4 * s, 1.1 * s, '#ffffff', 0.8);
      p.ellipse(x, y, 0.9 * s, 4 * s, angle, '#3a2a3a', 1);
    }
  },
  limbs(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const left = i % 2 === 0;
      const x0 = left ? -4 * s : p.width + 4 * s;
      const y0 = spacedY(p, i, o.count);
      const reach = p.rng.range(0.3, 0.42) * p.width * (left ? 1 : -1);
      const points = [[x0, y0], [x0 + reach * 0.5, y0 - 10 * s], [x0 + reach, y0 + p.rng.range(-8, 8) * s]];
      curve(p, shifted(points, 6 * s, 8 * s), 11 * s, '#000000', 0.18);
      curve(p, points, 10 * s, '#7a5a3a', 1);
      curve(p, shifted(points, 0, -2.5 * s), 3 * s, '#a88058', 0.9);
      for (let k = 0; k < 4; k++) {
        const t = p.rng.range(0.3, 1);
        drawCanopy(p, x0 + reach * t, y0 - 6 * s + p.rng.range(-6, 6) * s, p.rng.range(9, 14) * s, o.leaves ?? ['#4f9a48', '#3a7a3a', '#7cc46a']);
      }
    }
  },
  hangingVines(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.6);
      const phase = p.rng.range(0, TAU);
      const sway = p.rng.range(6, 14) * s;
      const points = [];
      for (let y = -20 * s; y <= p.height + 20 * s; y += 10 * s) points.push([x + Math.sin(y * 0.01 + phase) * sway, y]);
      polyline(p, shifted(points, 4 * s, 4 * s), 2.4 * s, '#000000', 0.12);
      polyline(p, points, 2.2 * s, o.color ?? '#4f8a3a');
      for (let k = 0; k < points.length; k++) {
        const [vx, vy] = points[k];
        const side = k % 2 ? 1 : -1;
        p.ellipse(vx + side * 3.5 * s, vy, 4 * s, 2 * s, side * 0.5, p.rng.pick(['#6fbf55', '#5aa848', '#8fd46a']), 1);
        if (p.rng.chance(0.12)) p.blob(vx - side * 2 * s, vy + 2 * s, 1.8 * s, p.rng.pick(['#ff7aa8', '#ffe14a']), 1);
      }
    }
  },
  hammocks(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const left = i % 2 === 0;
      const span = p.rng.range(76, 92) * s;
      const x0 = left ? p.rng.range(-4, 4) * s : p.width - span + p.rng.range(-4, 4) * s;
      const y = spacedY(p, i, o.count);
      const sag = p.rng.range(16, 22) * s;
      const [cloth, stripe] = p.rng.pick(o.colors);
      const top = quadPoints([x0 + 10 * s, y], [x0 + span / 2, y + sag * 2], [x0 + span - 10 * s, y], 16);
      const bottom = quadPoints([x0 + 10 * s, y], [x0 + span / 2, y + sag * 2 + 16 * s], [x0 + span - 10 * s, y], 16);
      const fabric = [...top, ...bottom.slice().reverse()];
      polygon(p, shifted(fabric, 6 * s, 12 * s), '#000000', 0.15);
      for (const [ax, bx] of [[x0, x0 + 10 * s], [x0 + span, x0 + span - 10 * s]]) for (const dy of [-3, 3]) polyline(p, [[ax, y - 5 * s], [bx, y + dy * s]], 0.9 * s, '#f0e0b8');
      polygon(p, fabric, cloth);
      for (const t of [0.3, 0.55]) {
        const band = top.map(([tx, ty], k) => [tx, ty + (bottom[k][1] - ty) * t]);
        polyline(p, band, 2.4 * s, stripe, 0.9);
      }
      polyline(p, top, 1.6 * s, '#ffffff', 0.6);
      for (const tx of [x0, x0 + span]) {
        p.blob(tx, y - 5 * s, 4.5 * s, '#7a5a3a', 1);
        p.blob(tx - 1 * s, y - 6 * s, 1.6 * s, '#a88058', 1);
      }
    }
  },
  sandbanks(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = sideX(p, i, 0.08, -0.06);
      const y = spacedY(p, i, o.count);
      const r = p.rng.range(24, 40) * s;
      const lumps = Array.from({ length: 9 }, () => [x + p.rng.range(-0.8, 0.8) * r, y + p.rng.range(-0.6, 0.6) * r, r * p.rng.range(0.4, 0.6)]);
      for (const [lx, ly, lr] of lumps) p.blob(lx, ly, lr + 4 * s, o.rim, 0.5);
      for (const [lx, ly, lr] of lumps) p.blob(lx, ly, lr, o.color, 1);
      for (const [lx, ly, lr] of lumps) p.blob(lx - lr * 0.25, ly - lr * 0.25, lr * 0.5, o.light, 0.6);
    }
  },
  gillPlants(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.75);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors);
      for (let k = 0; k < 3; k++) {
        const angle = -Math.PI / 2 + (k - 1) * 0.6 + p.rng.range(-0.15, 0.15);
        const length = p.rng.range(12, 18) * s;
        const tipX = x + Math.cos(angle) * length;
        const tipY = y + Math.sin(angle) * length;
        polyline(p, [[x, y], [tipX, tipY]], 2 * s, color);
        for (let j = 1; j < 7; j++) {
          const t = j / 7;
          for (const side of [-1, 1]) p.stroke(x + Math.cos(angle) * length * t, y + Math.sin(angle) * length * t, 5 * s * (1 - t * 0.5), angle + side * 0.9, 1.1 * s, color, 0.9);
        }
        p.blob(tipX, tipY, 2 * s, '#ffffff', 0.4);
      }
      p.blob(x, y, 2.5 * s, color, 1);
    }
  },
  caustics(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const points = [[x, y]];
      for (let k = 0; k < 4; k++) points.push([points[k][0] + p.rng.range(-14, 14) * s, points[k][1] + p.rng.range(-14, 14) * s]);
      curve(p, points, 1.4 * s, o.color ?? '#ffffff', o.alpha ?? 0.14);
    }
  },
  pebbles(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(1.5, 3.5) * s;
      p.ellipse(x + 0.6 * s, y + 0.8 * s, r, r * 0.75, 0, '#000000', 0.15);
      p.ellipse(x, y, r, r * 0.75, p.rng.range(0, 1), p.rng.pick(o.colors), 1);
      p.blob(x - r * 0.3, y - r * 0.3, r * 0.3, '#ffffff', 0.4);
    }
  },
  rollingHills(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const rx = p.rng.range(80, 140) * s;
      const ry = p.rng.range(26, 44) * s;
      p.ellipse(x + 10 * s, y + ry * 0.35, rx, ry, 0, o.shade, 0.3);
      p.ellipse(x, y, rx, ry, 0, p.rng.pick(o.colors), 0.55);
      p.ellipse(x - rx * 0.15, y - ry * 0.4, rx * 0.6, ry * 0.3, 0, o.light, 0.3);
    }
  },
  grazingCows(p, o, s) {
    for (let i = 0; i < o.count; i++) drawCowAt(p, edgeX(p, 0.9), p.rng.range(0, p.height), s, p.rng.sign());
  },
  stalagmites(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.8);
      const y = p.rng.range(0, p.height);
      const h = p.rng.range(18, 36) * s;
      const w = h * 0.45;
      const color = p.rng.pick(o.colors);
      p.ellipse(x + w * 0.4, y + 2 * s, w * 0.8, w * 0.25, 0, '#000000', 0.3);
      polygon(p, [[x - w / 2, y], [x - w * 0.08, y - h], [x + w * 0.08, y - h + 2 * s], [x + w / 2, y]], color);
      polygon(p, [[x + w * 0.05, y], [x + w * 0.08, y - h + 2 * s], [x + w / 2, y]], '#000000', 0.25);
      polygon(p, [[x - w * 0.4, y], [x - w * 0.08, y - h], [x - w * 0.2, y]], '#ffffff', 0.18);
      for (let k = 1; k < 4; k++) rect(p, x - (w / 2) * (1 - k / 4.5), y - (h * k) / 4.5, w * (1 - k / 4.5), 0.8 * s, '#000000', 0.12);
    }
  },
  garlicBulbs(p, o, s) {
    for (let i = 0; i < o.count; i++) drawGarlic(p, edgeX(p, o.edge ?? 0.6), p.rng.range(0, p.height), p.rng.range(7, 11) * s);
  },
  garlicBraids(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = sideX(p, i, 0.12, 0.03);
      const y = spacedY(p, i, o.count);
      const length = p.rng.range(50, 70) * s;
      polyline(p, [[x, y - 8 * s], [x, y + length]], 2 * s, '#b8945a');
      for (let k = 0, by = y; by < y + length; k++, by += 8 * s) drawGarlic(p, x + (k % 2 ? 4 : -4) * s, by, 4.6 * s);
      p.blob(x, y - 8 * s, 2.5 * s, '#8a6a3a', 1);
    }
  },
  pineapples(p, o, s) {
    for (let i = 0; i < o.count; i++) drawPineapple(p, p.rng.range(0.03, o.maxX ?? 0.95) * p.width, p.rng.range(0, p.height), s);
  },
  snowmen(p, o, s) {
    for (let i = 0; i < o.count; i++) drawSnowman(p, sideX(p, i, 0.14, 0.05), spacedY(p, i, o.count), s);
  },
  terraces(p, o, s) {
    const step = p.height / o.count;
    const waves = Array.from({ length: o.count }, () => ({ phase: p.rng.range(0, TAU), freq: p.rng.range(0.8, 1.6), amp: p.rng.range(10, 22) * s }));
    const edgeAt = (k, x) => {
      const wave = waves[k % o.count];
      return k * step + Math.sin((x / p.width) * TAU * wave.freq + wave.phase) * wave.amp;
    };
    const contour = (k) => Array.from({ length: 33 }, (_, j) => {
      const x = -10 * s + (j / 32) * (p.width + 20 * s);
      return [x, edgeAt(k, x)];
    });
    for (let k = 0; k < o.count; k++) {
      const top = contour(k);
      const bottom = contour(k + 1);
      polygon(p, [...top, ...bottom.slice().reverse()], o.colors[k % o.colors.length]);
      polygon(p, [...top, ...shifted(top, 0, step * 0.35).reverse()], '#ffffff', 0.12);
      for (let t = 0; t < 7; t++) {
        const row = shifted(top, 0, step * ((t + 1) / 8));
        for (let j = 0; j < row.length; j += 1) {
          if (p.rng.chance(0.5)) continue;
          const [rx, ry] = row[j];
          p.stroke(rx + p.rng.range(-3, 3) * s, ry, 4 * s, -1.4 + p.rng.range(-0.3, 0.3), 1 * s, o.rice, 0.6);
        }
      }
      for (let r = 0; r < 4; r++) {
        const [rx, ry] = top[p.rng.int(2, 30)];
        p.stroke(rx, ry + step * p.rng.range(0.2, 0.8), p.rng.range(10, 20) * s, 0, 1.2 * s, '#ffffff', 0.35);
      }
      polyline(p, shifted(bottom, 0, 2 * s), 5 * s, o.lip, 1);
      polyline(p, shifted(bottom, 0, -1 * s), 1.5 * s, '#fff8d0', 0.6);
    }
  },
  bunting(p, o, s) {
    for (let row = 0; row < o.rows; row++) {
      const y0 = (row + 0.5) * (p.height / o.rows);
      const sag = p.rng.range(10, 18) * s;
      curve(p, [[0, y0], [p.width / 2, y0 + sag * 2], [p.width, y0]], 1 * s, '#5a3a4a', 0.8);
      for (let k = 0; k < 14; k++) {
        const t = (k + 0.5) / 14;
        const x = t * p.width;
        const y = y0 + 4 * sag * t * (1 - t);
        const color = o.colors[k % o.colors.length];
        polygon(p, [[x - 4.5 * s, y + 1 * s], [x + 3.5 * s, y + 1 * s], [x + 1.5 * s, y + 11 * s]], '#000000', 0.15);
        polygon(p, [[x - 4.5 * s, y], [x + 4.5 * s, y], [x, y + 10 * s]], color);
        polygon(p, [[x - 4.5 * s, y], [x - 1 * s, y], [x, y + 10 * s]], '#ffffff', 0.25);
      }
    }
  },
  cherries(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.7);
      const y = p.rng.range(0, p.height);
      for (const [dx, dy] of [[-3.5, 8], [3.5, 9]]) curve(p, [[x, y], [x + dx * 0.3 * s, y + 3 * s], [x + dx * s, y + dy * s]], 0.9 * s, '#5a7a2a', 1);
      p.ellipse(x + 3 * s, y - 1 * s, 3 * s, 1.5 * s, -0.4, '#5fae4a', 1);
      for (const [dx, dy] of [[-3.5, 8], [3.5, 9]]) {
        p.blob(x + dx * s + 1 * s, y + dy * s + 1.5 * s, 3 * s, '#000000', 0.15);
        p.blob(x + dx * s, y + dy * s, 3 * s, '#e0203a', 1);
        p.blob(x + dx * s - 1 * s, y + dy * s - 1 * s, 0.9 * s, '#ffffff', 0.8);
      }
    }
  },
  burrowRooms(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = sideX(p, i, 0.14, 0.02);
      const y = spacedY(p, i, o.count);
      const rx = p.rng.range(26, 34) * s;
      const ry = rx * 0.68;
      p.ellipse(x, y, rx + 4 * s, ry + 4 * s, 0, '#a8744a', 1);
      p.ellipse(x, y, rx, ry, 0, '#5a3a26', 1);
      p.ellipse(x + rx * 0.1, y + ry * 0.35, rx * 0.85, ry * 0.55, 0, '#7a5034', 1);
      for (let k = 0; k < 40; k++) p.stroke(x + p.rng.range(-0.7, 0.7) * rx, y + ry * p.rng.range(0.1, 0.6), 6 * s, p.rng.range(-0.6, 0.6), 1 * s, p.rng.pick(['#f0d08a', '#e0b868', '#fff0b0']), 0.9);
      p.blob(x - rx * 0.3, y - ry * 0.35, 4 * s, '#ffd27a', 0.25);
      p.blob(x - rx * 0.3, y - ry * 0.35, 1.8 * s, '#fff0b0', 1);
      for (let k = 0; k < 6; k++) drawSeed(p, x + rx * 0.35 + p.rng.range(-4, 4) * s, y + ry * 0.2 + p.rng.range(-3, 3) * s, s, p.rng.range(0, TAU));
    }
  },
  seeds(p, o, s) {
    for (let i = 0; i < o.count; i++) drawSeed(p, p.rng.range(0, p.width), p.rng.range(0, p.height), s, p.rng.range(0, TAU));
  },
  roots(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      let x = p.rng.range(0, p.width);
      let y = p.rng.range(0, p.height);
      let a = p.rng.range(0, TAU);
      const points = [[x, y]];
      for (let k = 0; k < 10; k++) {
        x += Math.cos(a) * 8 * s;
        y += Math.sin(a) * 8 * s;
        a += p.rng.range(-0.6, 0.6);
        points.push([x, y]);
      }
      polyline(p, points, 1.6 * s, o.color ?? '#9a6a44', 0.7);
    }
  },
  gumTrunks(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.9);
      const w = p.rng.range(8, 12) * s;
      rect(p, x + 3 * s, 0, w, p.height, '#000000', 0.12);
      rect(p, x, 0, w, p.height, '#ece6d8');
      rect(p, x + w * 0.7, 0, w * 0.3, p.height, '#b8b0a0', 0.6);
      for (let k = 0; k < 24; k++) p.ellipse(x + p.rng.range(0.2, 0.8) * w, p.rng.range(0, p.height), w * p.rng.range(0.2, 0.4), p.rng.range(5, 14) * s, 0, p.rng.pick(['#c8d0c0', '#d8c0a8', '#b8c8d0', '#e0d0b8']), 0.8);
      for (let k = 0; k < 3; k++) {
        const by = p.rng.range(0, p.height);
        const dir = x < p.width / 2 ? 1 : -1;
        const end = [x + w / 2 + dir * p.rng.range(20, 34) * s, by - p.rng.range(10, 20) * s];
        polyline(p, [[x + w / 2, by], end], 3 * s, '#ddd4c4');
        for (let j = 0; j < 7; j++) p.ellipse(end[0] + p.rng.range(-8, 8) * s, end[1] + p.rng.range(-6, 6) * s, 5 * s, 1.4 * s, p.rng.range(0.6, 2.4), p.rng.pick(['#7fa898', '#6a9488', '#9cc0b0']), 1);
      }
    }
  },
  slenderLeaves(p, o, s) {
    for (let i = 0; i < o.count; i++) p.ellipse(p.rng.range(0, p.width), p.rng.range(0, p.height), 3.6 * s, 0.9 * s, p.rng.range(0, TAU), p.rng.pick(o.colors), 0.8);
  },
  coral(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.8);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors);
      const kind = i % 3;
      p.ellipse(x + 4 * s, y + 3 * s, 14 * s, 5 * s, 0, '#000000', 0.15);
      if (kind === 0) {
        drawBranch(p, x, y, -Math.PI / 2 + p.rng.range(-0.3, 0.3), 10 * s, 4 * s, 3, color, (tx, ty) => p.blob(tx, ty, 2.2 * s, color, 1));
        p.blob(x - 2 * s, y - 10 * s, 1.5 * s, '#ffffff', 0.4);
      } else if (kind === 1) {
        const r = p.rng.range(8, 12) * s;
        p.blob(x, y, r, color, 1);
        p.blob(x + r * 0.25, y + r * 0.25, r * 0.7, '#000000', 0.12);
        for (let k = 0; k < 5; k++) p.stroke(x + p.rng.range(-0.5, 0.5) * r, y + p.rng.range(-0.5, 0.5) * r, r * 0.8, p.rng.range(0, TAU), 1 * s, '#ffffff', 0.35);
        p.blob(x - r * 0.4, y - r * 0.4, r * 0.25, '#ffffff', 0.35);
      } else {
        const r = p.rng.range(14, 20) * s;
        for (let k = 0; k <= 10; k++) {
          const a = Math.PI + (k / 10) * Math.PI;
          polyline(p, [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9]], 1.2 * s, color, 0.9);
        }
        arcStroke(p, x, y, r * 0.95, Math.PI, TAU, 2 * s, color, 1);
        arcStroke(p, x, y, r * 0.6, Math.PI, TAU, 1 * s, color, 0.8);
      }
    }
  },
  seaweed(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.85);
      const y = p.rng.range(0, p.height);
      for (let strand = 0; strand < 3; strand++) {
        const h = p.rng.range(30, 50) * s;
        const phase = p.rng.range(0, TAU);
        const points = Array.from({ length: 9 }, (_, k) => [x + strand * 4 * s + Math.sin(k * 0.9 + phase) * 4 * s, y - (k / 8) * h]);
        polyline(p, points, 3 * s, p.rng.pick(o.colors ?? ['#3f9a6a', '#4fb07a', '#2f8a5a']));
        polyline(p, shifted(points, -0.8 * s, 0), 0.8 * s, '#c6f0c8', 0.4);
      }
    }
  },
  hedges(p, o, s) {
    for (const fx of o.xs ?? [0.05, 0.95]) {
      const x = fx * p.width;
      for (let y = 0; y < p.height; y += 3) p.blob(x + 4 * s, y + 4 * s, 15 * s, '#000000', 0.04);
      for (let y = 0; y < p.height; y += 5 * s) p.blob(x + p.rng.range(-3, 3) * s, y, p.rng.range(12, 15) * s, p.rng.pick(['#3f7a3a', '#4a8a42', '#356e34']), 1);
      for (let k = 0; k < 90; k++) p.blob(x - 4 * s + p.rng.range(-8, 8) * s, p.rng.range(0, p.height), p.rng.range(2, 4) * s, '#6aaa58', 0.6);
      for (let k = 0; k < (o.roses ?? 14); k++) drawRose(p, x + p.rng.range(-10, 10) * s, p.rng.range(0, p.height), p.rng.range(2.5, 3.5) * s, p.rng.pick(o.colors ?? ['#e8304a', '#ff6f9e', '#ffffff']));
    }
  },
  roses(p, o, s) {
    for (let i = 0; i < o.count; i++) drawRose(p, edgeX(p, 0.65), p.rng.range(0, p.height), p.rng.range(4, 6) * s, p.rng.pick(o.colors));
  },
  roseArches(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const cx = p.width / 2 + p.rng.range(-10, 10) * s;
      const y = spacedY(p, i, o.count);
      const r = 40 * s;
      for (const side of [-1, 1]) {
        rect(p, cx + side * r - 2 * s + 5 * s, y - r + 4 * s, 4 * s, r, '#000000', 0.15);
        rect(p, cx + side * r - 2 * s, y - r, 4 * s, r, '#f4f0e8');
      }
      arcStroke(p, cx + 5 * s, y - r + 4 * s, r, Math.PI, TAU, 4 * s, '#000000', 0.15);
      arcStroke(p, cx, y - r, r, Math.PI, TAU, 4 * s, '#f4f0e8', 1);
      for (let k = 0; k < 26; k++) {
        const t = k / 25;
        const a = Math.PI + t * Math.PI;
        p.blob(cx + Math.cos(a) * r + p.rng.range(-3, 3) * s, y - r + Math.sin(a) * r + p.rng.range(-3, 3) * s, p.rng.range(3, 4.5) * s, p.rng.pick(o.leaves ?? ['#3f8a3a', '#5aa04a']), 1);
      }
      for (let k = 0; k < 12; k++) {
        const a = Math.PI + p.rng.range(0, 1) * Math.PI;
        drawRose(p, cx + Math.cos(a) * r, y - r + Math.sin(a) * r, 3 * s, p.rng.pick(o.colors ?? ['#e8304a', '#ff6f9e', '#ffd0e0']));
      }
      for (const side of [-1, 1]) for (let k = 0; k < 4; k++) drawRose(p, cx + side * r, y - r + (k + 0.5) * (r / 4), 2.6 * s, p.rng.pick(o.colors ?? ['#e8304a', '#ff6f9e']));
    }
  },
  moon(p, o, s) {
    const x = p.width * (o.x ?? 0.8);
    const y = p.height * (o.y ?? 0.25);
    const r = (o.r ?? 26) * s;
    for (let k = 4; k > 0; k--) p.blob(x, y, r * (1 + k * 0.4), o.glow ?? '#fff4c0', 0.05);
    p.blob(x, y, r, '#fff4d0', 1);
    for (const [dx, dy, cr] of [[-0.3, -0.2, 0.18], [0.25, 0.3, 0.12], [0.1, -0.4, 0.08]]) p.blob(x + dx * r, y + dy * r, cr * r, '#e8d8a8', 0.8);
    if (o.crescent) p.blob(x + r * 0.45, y - r * 0.2, r * 0.85, o.crescent, 1);
  },
  pillows(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const w = p.rng.range(24, 32) * s;
      drawPillow(p, edgeX(p, 0.85), p.rng.range(0, p.height), w, w * 0.7, p.rng.range(-0.5, 0.5), p.rng.pick(o.colors));
    }
  },
  sparkleStars(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(3, 7) * s;
      const color = p.rng.pick(o.colors);
      p.blob(x, y, r * 1.6, color, 0.15);
      const star = Array.from({ length: 8 }, (_, k) => {
        const a = (k / 8) * TAU - Math.PI / 2;
        const rr = k % 2 ? r * 0.3 : r;
        return [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
      });
      polygon(p, star, color);
      p.blob(x, y, r * 0.25, '#ffffff', 0.9);
    }
  },
  rainbowRoad(p, o, s) {
    const road = { amplitude: (o.amplitude ?? 40) * s, waves: 1, phase: p.rng.range(0, TAU), center: p.width * (o.center ?? 0.5) };
    const colors = o.colors ?? ['#ff9ab8', '#ffc47a', '#fff08a', '#a8f0a8', '#8fd0ff', '#c8a8ff'];
    const stripe = (o.stripe ?? 4) * s;
    p.band({ ...road, center: road.center + 6 * s }, stripe * colors.length + 2 * s, '#a080c0', 0.15);
    colors.forEach((color, k) => p.band(road, stripe * (colors.length - k), color, 0.9));
    for (let i = 0; i < 40; i++) {
      const y = p.rng.range(0, p.height);
      p.blob(p.curveX(y, road) + p.rng.range(-1, 1) * stripe * colors.length, y, p.rng.range(0.6, 1.2) * s, '#ffffff', 0.9);
    }
  },
  glowPools(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = p.rng.range(0, p.width);
      const y = p.rng.range(0, p.height);
      for (let k = 3; k > 0; k--) p.blob(x, y, k * p.rng.range(18, 26) * s, p.rng.pick(o.colors), o.alpha ?? 0.06);
    }
  },
  nests(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.7);
      const y = p.rng.range(0, p.height);
      p.ellipse(x + 2 * s, y + 3 * s, 11 * s, 6 * s, 0, '#000000', 0.15);
      p.ellipse(x, y, 10 * s, 6.5 * s, 0, '#c8984a', 1);
      for (let k = 0; k < 22; k++) {
        const a = (k / 22) * TAU;
        p.stroke(x + Math.cos(a) * 8.5 * s, y + Math.sin(a) * 5.5 * s, 6 * s, a + Math.PI / 2 + p.rng.range(-0.4, 0.4), 1.2 * s, p.rng.pick(['#f0d08a', '#e0b060']), 0.9);
      }
      p.ellipse(x, y + 0.5 * s, 6.5 * s, 3.5 * s, 0, '#8a6a3a', 1);
      const eggs = p.rng.int(1, 3);
      for (let k = 0; k < eggs; k++) {
        const ex = x + (k - (eggs - 1) / 2) * 4.2 * s;
        p.ellipse(ex, y - 0.5 * s, 2.4 * s, 3 * s, 0, p.rng.pick(['#ffffff', '#fff2dc', '#dceeff', '#f8e0c8']), 1);
        p.blob(ex - 0.8 * s, y - 1.6 * s, 0.7 * s, '#ffffff', 0.9);
      }
    }
  },
  scatter(p, o, s) {
    for (let i = 0; i < o.count; i++) p.blob(p.rng.range(0, p.width), p.rng.range(0, p.height), p.rng.range(0.6, 1.2) * s, p.rng.pick(o.colors), o.alpha ?? 0.8);
  },
  gears(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.8);
      const y = p.rng.range(0, p.height);
      const r = p.rng.range(10, 24) * s;
      const color = p.rng.pick(o.colors ?? ['#d8a850', '#a8a8c8', '#e08a5a']);
      drawGear(p, x + 4 * s, y + 5 * s, r, '#000000', 0.25);
      drawGear(p, x, y, r, color, 1);
      p.blob(x, y, r * 0.62, '#000000', 0.15);
      p.blob(x, y, r * 0.5, color, 1);
      p.blob(x, y, r * 0.22, '#2a2838', 1);
      arcStroke(p, x, y, r * 0.72, Math.PI * 1.05, Math.PI * 1.6, 1.4 * s, '#ffffff', 0.4);
    }
  },
  conveyors(p, o, s) {
    for (const fx of o.xs ?? [0.1, 0.9]) {
      const x = fx * p.width;
      const w = 30 * s;
      rect(p, x - w / 2 + 4 * s, 0, w + 6 * s, p.height, '#000000', 0.25);
      rect(p, x - w / 2 - 3 * s, 0, w + 6 * s, p.height, '#6a6688');
      rect(p, x - w / 2, 0, w, p.height, '#2e2c40');
      for (let y = 0; y < p.height; y += 6 * s) rect(p, x - w / 2, y, w, 1.4 * s, '#444058');
      for (const side of [-1, 1]) {
        rect(p, x + side * (w / 2 + 1.5 * s) - 1.5 * s, 0, 3 * s, p.height, '#9a96b8');
        for (let y = p.rng.range(0, 30) * s; y < p.height; y += 30 * s) p.blob(x + side * (w / 2 + 1.5 * s), y, 1.3 * s, '#e0dcf4', 1);
      }
      for (let y = p.rng.range(0, 40) * s; y < p.height; y += p.rng.range(50, 80) * s) drawCrate(p, x, y, s, p.rng.pick(o.cargo ?? ['#d8a868', '#ff8fb8', '#7fd3ff']));
    }
  },
  pipes(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const left = i % 2 === 0;
      const edge = left ? -6 * s : p.width + 6 * s;
      const reach = p.rng.range(26, 50) * s * (left ? 1 : -1);
      const y0 = spacedY(p, i, o.count);
      const drop = p.rng.range(30, 60) * s;
      const route = [[edge, y0], [edge + reach, y0], [edge + reach, y0 + drop], [edge, y0 + drop]];
      const color = p.rng.pick(o.colors ?? ['#6fb0d8', '#d8706a', '#8ad08a']);
      polyline(p, shifted(route, 4 * s, 5 * s), 8 * s, '#000000', 0.25);
      polyline(p, route, 8 * s, color);
      polyline(p, shifted(route, -2 * s, -2 * s), 2 * s, '#ffffff', 0.35);
      for (const [jx, jy] of route.slice(1, 3)) {
        roundRect(p, jx - 6 * s, jy - 6 * s, 12 * s, 12 * s, 2 * s, '#8a86a8');
        p.blob(jx, jy, 2 * s, '#d0cce8', 1);
      }
    }
  },
  hazardStripes(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const w = p.rng.range(30, 50) * s;
      const x = i % 2 === 0 ? p.rng.range(0.22, 0.3) * p.width : p.rng.range(0.7, 0.78) * p.width - w;
      const y = spacedY(p, i, o.count);
      const h = 7 * s;
      rect(p, x, y, w, h, '#2a2838');
      for (let sx = x; sx < x + w - 4 * s; sx += 8 * s) polygon(p, [[sx, y + h], [sx + 4 * s, y], [sx + 8 * s, y], [sx + 4 * s, y + h]], '#ffd34a', 0.9);
    }
  },
  warningLights(p, o, s) {
    for (let i = 0; i < o.count; i++) {
      const x = edgeX(p, 0.7);
      const y = p.rng.range(0, p.height);
      const color = p.rng.pick(o.colors ?? ['#ff5a6a', '#ffd34a', '#6dff9a', '#5ff0ff']);
      p.blob(x, y, 12 * s, color, 0.12);
      p.blob(x, y, 6 * s, color, 0.2);
      roundRect(p, x - 3.5 * s, y + 1 * s, 7 * s, 3 * s, 1 * s, '#5a5670');
      p.ellipse(x, y, 3 * s, 3.2 * s, 0, color, 1);
      p.blob(x - 1 * s, y - 1 * s, 1 * s, '#ffffff', 0.9);
    }
  },
  metalPlates(p, o, s) {
    const size = (o.size ?? 40) * s;
    for (let y = 0; y < p.height; y += size) {
      for (let x = (y / size) % 2 ? -size / 2 : 0; x < p.width; x += size) {
        rect(p, x, y, size, size, p.rng.chance(0.5) ? '#ffffff' : '#000000', 0.03);
        frame(p, x, y, size, size, 1 * s, '#000000', 0.25);
        for (const [dx, dy] of [[4, 4], [size / s - 4, 4], [4, size / s - 4], [size / s - 4, size / s - 4]]) p.blob(x + dx * s, y + dy * s, 1.1 * s, '#9a96b8', 0.6);
      }
    }
  },
};

function drawStoneLantern(p, x, y, s, glow) {
  const stone = '#b8b4a8';
  const dark = '#8a867c';
  p.ellipse(x + 5 * s, y + 1 * s, 13 * s, 3.5 * s, 0, '#000000', 0.2);
  roundRect(p, x - 9 * s, y - 4 * s, 18 * s, 4 * s, 1 * s, dark);
  rect(p, x - 3 * s, y - 16 * s, 6 * s, 12 * s, stone);
  rect(p, x + 1.5 * s, y - 16 * s, 1.5 * s, 12 * s, dark, 0.5);
  roundRect(p, x - 8 * s, y - 19 * s, 16 * s, 3 * s, 1 * s, dark);
  rect(p, x - 6 * s, y - 28 * s, 12 * s, 9 * s, stone);
  p.blob(x, y - 23.5 * s, 12 * s, glow, 0.15);
  rect(p, x - 3 * s, y - 26.5 * s, 6 * s, 5.5 * s, glow);
  polygon(p, [[x - 13 * s, y - 27 * s], [x + 13 * s, y - 27 * s], [x + 5 * s, y - 35 * s], [x - 5 * s, y - 35 * s]], dark);
  polygon(p, [[x - 13 * s, y - 27 * s], [x - 2 * s, y - 27 * s], [x - 2 * s, y - 35 * s], [x - 5 * s, y - 35 * s]], '#ffffff', 0.18);
  p.blob(x, y - 37 * s, 2.4 * s, stone, 1);
}

function drawSeed(p, x, y, s, angle) {
  const kind = p.rng.int(0, 2);
  if (kind === 0) {
    p.ellipse(x, y, 2.8 * s, 1.4 * s, angle, '#3a3434', 1);
    p.stroke(x, y, 4 * s, angle, 0.5 * s, '#f0ece0', 0.9);
  } else if (kind === 1) p.ellipse(x, y, 2.6 * s, 1.6 * s, angle, '#f4e8c8', 1);
  else {
    p.ellipse(x, y, 3.2 * s, 1.8 * s, angle, '#d8a868', 1);
    p.blob(x, y, 1 * s, '#b88848', 0.6);
  }
}

function drawGear(p, x, y, r, color, alpha) {
  const teeth = Math.max(8, Math.round(r / 2.2));
  const points = [];
  for (let k = 0; k < teeth; k++) {
    const a = (k / teeth) * TAU;
    const step = TAU / teeth;
    for (const [da, rr] of [[0, 0.82], [0.12, 1], [0.38, 1], [0.5, 0.82]]) points.push([x + Math.cos(a + da * step) * r * rr, y + Math.sin(a + da * step) * r * rr]);
  }
  polygon(p, points, color, alpha);
}

function drawCrate(p, x, y, s, color) {
  rect(p, x - 8 * s + 2 * s, y - 7 * s + 3 * s, 16 * s, 14 * s, '#000000', 0.3);
  roundRect(p, x - 8 * s, y - 7 * s, 16 * s, 14 * s, 2 * s, color);
  rect(p, x - 8 * s, y - 7 * s, 16 * s, 3 * s, '#ffffff', 0.25);
  rect(p, x - 1.5 * s, y - 7 * s, 3 * s, 14 * s, '#fff0c8', 0.7);
  rect(p, x + 4 * s, y - 7 * s, 4 * s, 14 * s, '#000000', 0.1);
}

export const SCENERY = { ...CLASSIC_SCENERY, ...STRUCTURE_SCENERY, ...NATURE_SCENERY };
