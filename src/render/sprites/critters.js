import { Painter, PixelBuffer, darken, hex, lighten } from '../pixel.js';
import { drawFace, WHITE } from './face.js';

export const CRITTER_FRAMES = ['idle', 'bob', 'blink', 'ouch', 'happy'];
const DESIGN_SIZE = 28;
const MARGIN = 1;

const c = hex;
const NOSE = c('#4a2a3a');

function body(p, colors) {
  p.shaded(14, 21, 6.2, 5, colors.body);
  p.ellipse(14, 22, 3.6, 3, colors.belly);
  const feet = colors.feet ?? darken(colors.body, 0.08);
  p.shaded(10.5, 25.4, 2.6, 1.7, feet);
  p.shaded(17.5, 25.4, 2.6, 1.7, feet);
  p.shaded(8.2, 20.5, 1.9, 2.3, colors.arms ?? colors.body);
  p.shaded(19.8, 20.5, 1.9, 2.3, colors.arms ?? colors.body);
}

function head(p, colors, hy, { rx = 9, ry = 7.8 } = {}) {
  p.shaded(14, 12 + hy, rx, ry, colors.head ?? colors.body);
}

function whiskers(p, hy, color) {
  p.line(3, 14 + hy, 6, 15 + hy, color);
  p.line(3, 16.5 + hy, 6, 16 + hy, color);
  p.line(22, 15 + hy, 25, 14 + hy, color);
  p.line(22, 16 + hy, 25, 16.5 + hy, color);
}

function woolCloud(p, puffs, r, color) {
  for (const [x, y] of puffs) p.shaded(x, y, r, r * 0.9, color);
}

function gillFrond(p, x0, y0, x1, y1, k) {
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    p.shaded(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.3, 1.3, i % 2 ? k.gillTip : k.gill);
  }
}

function spiral(p, cx, cy, radius, color) {
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 4.2;
    p.dot(cx + Math.cos(angle) * radius * t - 0.5, cy + Math.sin(angle) * radius * t - 0.5, color);
  }
}

const SPECS = {
  bunny: {
    colors: { body: c('#fff2f5'), belly: c('#ffffff'), inner: c('#ffb3c8') },
    behind(p, hy, k) {
      p.shaded(10, 4 + hy, 2.4, 5.6, k.body);
      p.shaded(18, 4 + hy, 2.4, 5.6, k.body);
      p.ellipse(10, 4.5 + hy, 1, 4, k.inner);
      p.ellipse(18, 4.5 + hy, 1, 4, k.inner);
    },
    front(p, hy) {
      p.dot(13.5, 14 + hy, c('#ff8fae'));
    },
    face: { mouth: 'smile', mouthY: 15 },
  },
  squirrel: {
    colors: { body: c('#e08a4a'), belly: c('#ffe2bd'), tail: c('#c9733c'), tailLight: c('#f0a865') },
    behind(p, hy, k) {
      p.shaded(23.5, 14, 4.6, 9, k.tail);
      p.ellipse(23.8, 13, 2.6, 6.5, k.tailLight);
      p.shaded(21, 4.5, 3.2, 3, k.tail);
      p.polygon([[6.5, 8 + hy], [8, 0.5 + hy], [12, 5 + hy]], k.body);
      p.polygon([[16, 5 + hy], [20, 0.5 + hy], [21.5, 8 + hy]], k.body);
      p.dot(8, 0 + hy, k.tail);
      p.dot(20, 0 + hy, k.tail);
    },
    front(p, hy, k) {
      p.ellipse(14, 16 + hy, 4.2, 2.6, k.belly);
      p.dot(13.5, 14.5 + hy, NOSE);
    },
    face: { mouth: 'smile', mouthY: 16 },
  },
  frog: {
    colors: { body: c('#78d46a'), belly: c('#eaf7b3') },
    headShape: { rx: 10, ry: 7 },
    front(p, hy, k) {
      p.shaded(9, 6.5 + hy, 3.9, 3.7, k.body);
      p.shaded(19, 6.5 + hy, 3.9, 3.7, k.body);
      p.ellipse(9, 7 + hy, 2.4, 2.2, WHITE);
      p.ellipse(19, 7 + hy, 2.4, 2.2, WHITE);
    },
    face: { eyeY: 5.5, gap: 6, mouth: 'wide', mouthY: 14 },
  },
  hedgehog: {
    colors: { body: c('#d9a877'), head: c('#f6d6ad'), belly: c('#fbe7cc'), spikes: c('#8d5c3e') },
    behind(p, hy, k) {
      const points = [];
      for (let i = 0; i <= 16; i++) {
        const angle = Math.PI * 0.95 + (i / 16) * Math.PI * 1.1;
        const r = i % 2 === 0 ? 12.5 : 8.5;
        points.push([14 + Math.cos(angle) * r * 1.05, 13 + hy + Math.sin(angle) * r]);
      }
      points.push([24, 22], [4, 22]);
      p.polygon(points, k.spikes);
      p.shaded(14, 14, 11, 9, k.spikes, { lightAt: -0.4 });
    },
    front(p, hy, k) {
      p.shaded(7.5, 7 + hy, 2, 2, k.head);
      p.shaded(20.5, 7 + hy, 2, 2, k.head);
      p.rect(13, 14 + hy, 2, 1, NOSE);
    },
    face: { mouth: 'smile', mouthY: 16 },
  },
  mouse: {
    colors: { body: c('#cbc4dc'), belly: c('#f3f0f8'), inner: c('#ffb6c9'), tail: c('#f5a3b8') },
    behind(p, hy, k) {
      p.line(20, 25, 25, 23, k.tail);
      p.line(25, 23, 26, 19, k.tail);
      p.line(26, 19, 24, 17, k.tail);
      p.shaded(6, 6 + hy, 5, 5, k.body);
      p.shaded(22, 6 + hy, 5, 5, k.body);
      p.ellipse(6, 6.5 + hy, 3, 3, k.inner);
      p.ellipse(22, 6.5 + hy, 3, 3, k.inner);
    },
    front(p, hy) {
      p.rect(13, 14 + hy, 2, 1, c('#ff8fae'));
      whiskers(p, hy, c('#9b90b2'));
    },
    face: { mouth: 'smile', mouthY: 15 },
  },
  raccoon: {
    colors: { body: c('#a3a0b3'), belly: c('#e2e0ea'), mask: c('#4b4658'), tail: c('#8f8ca0') },
    behind(p, hy, k) {
      p.shaded(23.5, 17, 4, 8, k.tail);
      for (const y of [11, 15, 19, 23]) p.rect(20, y, 7, 1.5, k.mask);
      p.shaded(7, 5.5 + hy, 3.2, 3.2, k.body);
      p.shaded(21, 5.5 + hy, 3.2, 3.2, k.body);
      p.ellipse(7, 6 + hy, 1.6, 1.6, k.belly);
      p.ellipse(21, 6 + hy, 1.6, 1.6, k.belly);
    },
    front(p, hy, k) {
      p.ellipse(14, 12.8 + hy, 8.6, 2.8, k.mask);
      p.rect(8, 9.5 + hy, 3, 1, k.belly);
      p.rect(17, 9.5 + hy, 3, 1, k.belly);
      p.ellipse(14, 16 + hy, 3.6, 2.2, k.belly);
      p.rect(13, 14.6 + hy, 2, 1, NOSE);
    },
    face: { mouth: 'smile', mouthY: 16.5, blush: false },
  },
  fox: {
    colors: { body: c('#f58b3c'), belly: c('#fff3e3'), tip: c('#5a3a3a'), inner: c('#ffd9b8') },
    behind(p, hy, k) {
      p.shaded(23.5, 18, 4.8, 7.5, k.body);
      p.shaded(24.5, 11.5, 3, 3, k.belly);
      p.polygon([[5, 9 + hy], [6.5, -0.5 + hy], [13, 5 + hy]], k.body);
      p.polygon([[15, 5 + hy], [21.5, -0.5 + hy], [23, 9 + hy]], k.body);
      p.polygon([[6.6, 3 + hy], [6.5, -0.5 + hy], [8.6, 1.5 + hy]], k.tip);
      p.polygon([[19.4, 1.5 + hy], [21.5, -0.5 + hy], [21.4, 3 + hy]], k.tip);
      p.polygon([[7, 7 + hy], [7.6, 3 + hy], [10.5, 5.5 + hy]], k.inner);
      p.polygon([[17.5, 5.5 + hy], [20.4, 3 + hy], [21, 7 + hy]], k.inner);
    },
    front(p, hy, k) {
      p.ellipse(14, 16.5 + hy, 6.5, 3.4, k.belly);
      p.rect(13, 14.6 + hy, 2, 1, NOSE);
    },
    face: { mouth: 'cat', mouthY: 16 },
  },
  owl: {
    colors: { body: c('#b4845a'), belly: c('#f4dfb9'), disc: c('#f8ecd4'), beak: c('#f5a142') },
    headShape: { rx: 9.5, ry: 8 },
    behind(p, hy, k) {
      p.polygon([[5, 8 + hy], [5.5, 1 + hy], [10, 5 + hy]], k.body);
      p.polygon([[18, 5 + hy], [22.5, 1 + hy], [23, 8 + hy]], k.body);
    },
    front(p, hy, k) {
      p.ellipse(10, 12.5 + hy, 3.8, 3.8, k.disc);
      p.ellipse(18, 12.5 + hy, 3.8, 3.8, k.disc);
      p.polygon([[13, 15 + hy], [15, 15 + hy], [14, 17.5 + hy]], k.beak);
      for (const [x, y] of [[12, 21], [15, 21], [13.5, 23]]) p.dot(x, y, darken(k.belly, 0.2));
    },
    face: { eyeY: 11, gap: 5, mouth: 'none', bigEyes: true },
  },
  bear: {
    colors: { body: c('#ad7246'), belly: c('#ecc79e'), scarf: c('#ef4f5a') },
    behind(p, hy, k) {
      p.shaded(7, 5.5 + hy, 3.4, 3.4, k.body);
      p.shaded(21, 5.5 + hy, 3.4, 3.4, k.body);
      p.ellipse(7, 6 + hy, 1.8, 1.8, k.belly);
      p.ellipse(21, 6 + hy, 1.8, 1.8, k.belly);
    },
    front(p, hy, k) {
      p.ellipse(14, 15.6 + hy, 3.8, 2.6, k.belly);
      p.rect(13, 14.2 + hy, 2, 1.2, NOSE);
      p.rect(8, 18.5, 12, 2, k.scarf);
      p.rect(16, 19.5, 2, 4, k.scarf);
      p.rect(9, 18.5, 1, 2, lighten(k.scarf, 0.4));
    },
    face: { mouth: 'smile', mouthY: 16.5 },
  },
  fawn: {
    colors: { body: c('#cf8f58'), belly: c('#fcebd3'), inner: c('#ffc1cf'), spot: c('#fff6ea') },
    behind(p, hy, k) {
      p.shaded(4.5, 9 + hy, 4.2, 2.2, k.body);
      p.shaded(23.5, 9 + hy, 4.2, 2.2, k.body);
      p.ellipse(4.5, 9 + hy, 2.6, 1, k.inner);
      p.ellipse(23.5, 9 + hy, 2.6, 1, k.inner);
    },
    front(p, hy, k) {
      for (const [x, y] of [[11, 6], [16, 5.5], [13.5, 7.5]]) p.rect(x, y + hy, 1.5, 1, k.spot);
      for (const [x, y] of [[10, 19.5], [17.5, 20]]) p.rect(x, y, 1.5, 1, k.spot);
      p.ellipse(14, 16 + hy, 3.4, 2.3, k.belly);
      p.rect(13, 14.6 + hy, 2, 1, NOSE);
    },
    face: { mouth: 'smile', mouthY: 16.5 },
  },
  crab: {
    colors: { body: c('#ff6f5e'), belly: c('#ffc2a8'), feet: c('#e0503f'), claw: c('#ff8a6e') },
    headShape: { rx: 10, ry: 7 },
    behind(p, hy, k) {
      for (const [x0, x1] of [[6, 2], [7, 3], [22, 26], [21, 25]]) p.line(x0, 22, x1, 25 + (x0 % 2), k.feet);
      p.rect(8.5, 2 + hy, 1.5, 4, k.feet);
      p.rect(18, 2 + hy, 1.5, 4, k.feet);
      p.shaded(9.2, 2 + hy, 1.8, 1.8, k.body);
      p.shaded(18.8, 2 + hy, 1.8, 1.8, k.body);
    },
    front(p, hy, k) {
      for (const side of [-1, 1]) {
        const x = 14 + side * 10.5;
        p.shaded(x, 17.5, 3.4, 3.2, k.claw);
        p.polygon([[x - 1, 14], [x + side * 3, 12], [x + side * 2, 15.5]], k.claw);
        p.rect(x - 0.5, 15, 1, 1.5, darken(k.claw, 0.35));
      }
      for (const [x, y] of [[8, 9], [19.5, 8.5], [11, 6.5]]) p.dot(x, y + hy, lighten(k.body, 0.35));
    },
    face: { mouth: 'wide', mouthY: 15 },
  },
  bee: {
    colors: { body: c('#ffd84a'), belly: c('#ffe680'), stripe: c('#4a3a4a'), wing: c('#eaf6ff'), feet: c('#4a3a4a') },
    behind(p, hy, k) {
      p.shaded(5.5, 15, 4, 3, k.wing, { light: c('#ffffff') });
      p.shaded(22.5, 15, 4, 3, k.wing, { light: c('#ffffff') });
      p.line(11, 5 + hy, 9, 1 + hy, k.stripe);
      p.line(17, 5 + hy, 19, 1 + hy, k.stripe);
      p.circle(9, 1 + hy, 1.2, k.stripe);
      p.circle(19, 1 + hy, 1.2, k.stripe);
      p.polygon([[12.5, 25], [15.5, 25], [14, 27.5]], k.stripe);
    },
    front(p, hy, k) {
      p.rect(8.6, 19.5, 10.8, 1.6, k.stripe);
      p.rect(9.6, 22.6, 8.8, 1.6, k.stripe);
    },
    face: { mouth: 'smile', mouthY: 15 },
  },
  panda: {
    colors: { body: c('#f8f6fb'), belly: c('#ffffff'), arms: c('#4a4458'), feet: c('#4a4458'), patch: c('#4a4458'), leaf: c('#7fd36a'), stalk: c('#5fae58') },
    behind(p, hy, k) {
      p.shaded(6.5, 5.5 + hy, 3.3, 3.3, k.patch);
      p.shaded(21.5, 5.5 + hy, 3.3, 3.3, k.patch);
    },
    front(p, hy, k) {
      p.ellipse(9.4, 12.2 + hy, 2.8, 3.1, k.patch);
      p.ellipse(18.6, 12.2 + hy, 2.8, 3.1, k.patch);
      p.rect(13, 14.6 + hy, 2, 1.2, k.patch);
      p.rect(19.5, 15.5, 1.4, 10, k.stalk);
      p.shaded(22.5, 16.5, 2.4, 1.2, k.leaf);
      p.shaded(22, 19.5, 2.2, 1.1, k.leaf);
    },
    face: { eyeY: 11, gap: 5, mouth: 'smile', mouthY: 16.5, bigEyes: false },
  },
  duck: {
    colors: { body: c('#ffe066'), belly: c('#fff3b0'), feet: c('#ff9a3c'), beak: c('#ff9a3c') },
    behind(p, hy, k) {
      p.shaded(13, 4 + hy, 1.6, 2.4, k.body);
      p.shaded(15.5, 3.5 + hy, 1.4, 2.2, k.body);
      p.shaded(22.5, 21.5, 3, 2, k.body);
    },
    front(p, hy, k) {
      p.shaded(14, 15.6 + hy, 4, 1.9, k.beak);
      p.line(10.5, 15.8 + hy, 17.5, 15.8 + hy, darken(k.beak, 0.3));
      p.shaded(7.8, 20.5, 2.4, 3.2, lighten(k.body, 0.1));
      p.shaded(20.2, 20.5, 2.4, 3.2, lighten(k.body, 0.1));
    },
    face: { eyeY: 10, gap: 5, mouth: 'none' },
  },
  penguin: {
    colors: { body: c('#3f4f7a'), belly: c('#ffffff'), feet: c('#ffa63c'), beak: c('#ffa63c'), mask: c('#ffffff'), scarf: c('#6fd0ff') },
    headShape: { rx: 9.2, ry: 8 },
    front(p, hy, k) {
      p.ellipse(10.6, 13 + hy, 4, 4.4, k.mask);
      p.ellipse(17.4, 13 + hy, 4, 4.4, k.mask);
      p.ellipse(14, 16 + hy, 5, 3, k.mask);
      p.polygon([[12.5, 15.2 + hy], [15.5, 15.2 + hy], [14, 17.2 + hy]], k.beak);
      p.ellipse(14, 22, 4.4, 3.6, k.belly);
      p.rect(8.5, 18.5, 11, 1.8, k.scarf);
      p.rect(9, 18.5, 1, 1.8, lighten(k.scarf, 0.4));
    },
    face: { eyeY: 11, gap: 4, mouth: 'none' },
  },
  cat: {
    colors: { body: c('#ffe0ad'), belly: c('#fff6e6'), stripe: c('#f5a04e'), inner: c('#ffb3c8'), collar: c('#ff5f9e'), bell: c('#ffd34a') },
    behind(p, hy, k) {
      p.line(19, 24, 24, 22, k.stripe);
      p.line(24, 22, 25, 17, k.stripe);
      p.line(20, 24, 25, 22, k.stripe);
      p.line(25, 22, 26, 17, k.stripe);
      p.polygon([[5, 9 + hy], [6, 0.5 + hy], [12.5, 5 + hy]], k.body);
      p.polygon([[15.5, 5 + hy], [22, 0.5 + hy], [23, 9 + hy]], k.body);
      p.polygon([[7, 7 + hy], [7.2, 3 + hy], [10.5, 5.5 + hy]], k.inner);
      p.polygon([[17.5, 5.5 + hy], [20.8, 3 + hy], [21, 7 + hy]], k.inner);
    },
    front(p, hy, k) {
      for (const x of [11.5, 13.5, 15.5]) p.rect(x, 5 + hy, 1, 2.5, k.stripe);
      p.rect(13, 14.4 + hy, 2, 1, c('#ff8fae'));
      p.rect(9, 18.6, 10, 1.6, k.collar);
      p.shaded(14, 20.6, 1.6, 1.6, k.bell);
    },
    face: { mouth: 'cat', mouthY: 15.6 },
  },
  otter: {
    colors: { body: c('#9a6440'), belly: c('#f6e0c4'), pebble: c('#b8c4d4'), tail: c('#85532f'), nose: c('#3b2430') },
    headShape: { rx: 9.6, ry: 7.4 },
    behind(p, hy, k) {
      p.shaded(23.5, 23.5, 5.5, 2.4, k.tail);
      p.shaded(6.2, 6.5 + hy, 2.3, 2.3, k.body);
      p.shaded(21.8, 6.5 + hy, 2.3, 2.3, k.body);
      p.ellipse(6.2, 6.9 + hy, 1.1, 1.1, k.belly);
      p.ellipse(21.8, 6.9 + hy, 1.1, 1.1, k.belly);
    },
    front(p, hy, k) {
      p.ellipse(11.6, 15.6 + hy, 3, 2.3, k.belly);
      p.ellipse(16.4, 15.6 + hy, 3, 2.3, k.belly);
      p.ellipse(14, 16.6 + hy, 2.4, 2, k.belly);
      p.ellipse(14, 13.6 + hy, 1.9, 1.2, k.nose);
      p.dot(13, 13 + hy, c('#8a6a7a'));
      p.dot(10.5, 15.5 + hy, c('#c9a27c'));
      p.dot(17.5, 15.5 + hy, c('#c9a27c'));
      p.ellipse(14, 21.5, 3.6, 3.4, k.belly);
      p.shaded(14, 21.6, 2.6, 1.9, k.pebble);
      p.shaded(10.8, 21.2, 1.9, 1.8, k.body);
      p.shaded(17.2, 21.2, 1.9, 1.8, k.body);
    },
    face: { eyeY: 9.6, gap: 5, mouth: 'open', mouthY: 15.6, blush: true },
  },
  dragon: {
    colors: { body: c('#5fcfa0'), belly: c('#fff0b3'), horn: c('#fff4dc'), wing: c('#3fa4a0'), wingInner: c('#9fe6d2'), spike: c('#ff8a7a'), nostril: c('#2f7a66') },
    headShape: { rx: 9.4, ry: 7.8 },
    behind(p, hy, k) {
      p.polygon([[7, 16], [-0.5, 9], [0.5, 14], [-0.5, 17.5], [2.5, 19], [5, 21]], k.wing);
      p.polygon([[21, 16], [28.5, 9], [27.5, 14], [28.5, 17.5], [25.5, 19], [23, 21]], k.wing);
      p.polygon([[6.5, 16.5], [1, 11.5], [1.8, 15], [4, 18]], k.wingInner);
      p.polygon([[21.5, 16.5], [27, 11.5], [26.2, 15], [24, 18]], k.wingInner);
      p.shaded(22, 24, 5, 2.2, k.body);
      p.polygon([[25.5, 22], [28.5, 20], [28, 24]], k.spike);
      p.polygon([[8.6, 5.5 + hy], [7.2, -0.8 + hy], [10.8, 4.6 + hy]], k.horn);
      p.polygon([[17.2, 4.6 + hy], [20.8, -0.8 + hy], [19.4, 5.5 + hy]], k.horn);
      p.polygon([[12, 4.8 + hy], [14, 1.6 + hy], [16, 4.8 + hy]], k.spike);
    },
    front(p, hy, k) {
      p.ellipse(14, 15.8 + hy, 4.2, 2.4, lighten(k.body, 0.25));
      p.dot(12.5, 14.6 + hy, k.nostril);
      p.dot(15.5, 14.6 + hy, k.nostril);
      for (const y of [19.5, 21.5, 23.5]) p.rect(12, y, 4, 0.6, darken(k.belly, 0.12));
      p.dot(15, 17 + hy, WHITE);
    },
    face: { mouth: 'open', mouthY: 16 },
  },
  koi: {
    colors: { body: c('#fff6ef'), belly: c('#ffffff'), patch: c('#ff7038'), fin: c('#ff9a5c'), arms: c('#ff9a5c'), feet: c('#ff9a5c'), whisker: c('#ff8a4a') },
    headShape: { rx: 9.4, ry: 8 },
    behind(p, hy, k) {
      p.polygon([[9.5, 6 + hy], [12, 0.5 + hy], [17, -0.5 + hy], [20, 2 + hy], [19, 6 + hy]], k.fin);
      for (const x of [13, 15.5, 18]) p.line(x - 1, 5 + hy, x, 1 + hy, darken(k.fin, 0.12));
      p.polygon([[18, 21], [25, 15.5], [27.5, 17], [24.5, 22], [27.5, 27], [25, 28], [18, 24]], k.fin);
      p.line(20, 22, 26, 17, darken(k.fin, 0.12));
      p.line(20, 23, 26, 27, darken(k.fin, 0.12));
    },
    front(p, hy, k) {
      p.shaded(11.5, 6.8 + hy, 4.2, 2.4, k.patch);
      p.shaded(19, 8.5 + hy, 2.8, 2.2, k.patch);
      p.shaded(16.8, 22.8, 2.4, 1.8, k.patch);
      p.line(12, 16.5 + hy, 9.5, 18.5 + hy, k.whisker);
      p.line(16, 16.5 + hy, 18.5, 18.5 + hy, k.whisker);
    },
    face: { eyeY: 10.6, mouth: 'open', mouthY: 15.5 },
  },
  hamster: {
    colors: { body: c('#f2b563'), head: c('#f2b563'), belly: c('#fff4e2'), cheek: c('#fff4e2'), inner: c('#ffb3c8'), seed: c('#5a4a52'), seedStripe: c('#e8e0d8') },
    headShape: { rx: 10, ry: 7.8 },
    behind(p, hy, k) {
      p.shaded(7, 5.5 + hy, 2.8, 2.6, k.body);
      p.shaded(21, 5.5 + hy, 2.8, 2.6, k.body);
      p.ellipse(7, 6 + hy, 1.5, 1.3, k.inner);
      p.ellipse(21, 6 + hy, 1.5, 1.3, k.inner);
    },
    front(p, hy, k) {
      p.shaded(8, 15.5 + hy, 3.6, 3, k.cheek);
      p.shaded(20, 15.5 + hy, 3.6, 3, k.cheek);
      p.ellipse(14, 15.8 + hy, 2.6, 1.8, k.belly);
      p.ellipse(14, 4.5 + hy, 1.5, 0.8, lighten(k.body, 0.25));
      p.rect(13, 14.2 + hy, 2, 1, c('#ff8fae'));
      p.shaded(14, 22, 1.8, 2.6, k.seed);
      p.line(14, 20.5, 14, 23.5, k.seedStripe);
      p.shaded(11.4, 21.5, 1.7, 1.5, k.body);
      p.shaded(16.6, 21.5, 1.7, 1.5, k.body);
    },
    face: { mouth: 'cat', mouthY: 15.6 },
  },
  sheep: {
    colors: { body: c('#fbf7f2'), head: c('#f6dccd'), belly: c('#ffffff'), wool: c('#fbf7f2'), ear: c('#e9bfae'), feet: c('#7a6474') },
    headShape: { rx: 7.6, ry: 7 },
    behind(p, hy, k) {
      woolCloud(p, [[5.5, 10], [8.5, 5.5], [14, 3.5], [19.5, 5.5], [22.5, 10], [6, 15.5], [22, 15.5]].map(([x, y]) => [x, y + hy]), 4, k.wool);
      p.shaded(2.8, 12.5 + hy, 2.6, 1.5, k.ear);
      p.shaded(25.2, 12.5 + hy, 2.6, 1.5, k.ear);
      woolCloud(p, [[8, 20], [14, 18.5], [20, 20], [9.5, 24], [18.5, 24], [14, 24.5]], 4.4, k.wool);
    },
    front(p, hy, k) {
      woolCloud(p, [[10.5, 6], [14, 5], [17.5, 6]].map(([x, y]) => [x, y + hy]), 2.5, k.wool);
      p.rect(13, 14.4 + hy, 2, 1, c('#ff8fae'));
    },
    face: { eyeY: 10.5, gap: 4.5, mouth: 'smile', mouthY: 15.8 },
  },
  pig: {
    colors: { body: c('#ffb8c8'), belly: c('#ffd6e0'), snout: c('#ffc4d2'), rim: c('#f27a9c'), nostril: c('#c2506f'), tail: c('#ff9fb6') },
    headShape: { rx: 9.6, ry: 7.8 },
    behind(p, hy, k) {
      p.line(20, 22, 23, 21, k.tail);
      p.line(23, 21, 24, 19, k.tail);
      p.line(24, 19, 22.5, 18, k.tail);
      p.line(22.5, 18, 22, 19.5, k.tail);
      p.polygon([[5.5, 8 + hy], [3.5, 1 + hy], [11.5, 4.5 + hy]], k.body);
      p.polygon([[16.5, 4.5 + hy], [24.5, 1 + hy], [22.5, 8 + hy]], k.body);
      p.polygon([[6.2, 6.2 + hy], [4.8, 2.6 + hy], [9.2, 4.6 + hy]], k.rim);
      p.polygon([[18.8, 4.6 + hy], [23.2, 2.6 + hy], [21.8, 6.2 + hy]], k.rim);
    },
    front(p, hy, k) {
      p.ellipse(14, 14.8 + hy, 3.8, 2.6, k.rim);
      p.shaded(14, 14.6 + hy, 3, 1.9, k.snout, { shade: k.snout, light: lighten(k.snout, 0.35) });
      p.rect(12.5, 14.5 + hy, 1, 1.2, k.nostril);
      p.rect(14.5, 14.5 + hy, 1, 1.2, k.nostril);
    },
    face: { eyeY: 10, gap: 5.5, mouth: 'smile', mouthY: 17.5 },
  },
  cow: {
    colors: { body: c('#fbf8fb'), belly: c('#ffffff'), spot: c('#4a3f52'), muzzle: c('#ffc4cf'), nostril: c('#c2506f'), horn: c('#fff0c8'), ear: c('#e8dce8'), bell: c('#ffd34a'), strap: c('#6fb0ff') },
    headShape: { rx: 9.2, ry: 7.8 },
    behind(p, hy, k) {
      p.polygon([[8, 5.5 + hy], [6.5, 0.5 + hy], [10.5, 4.5 + hy]], k.horn);
      p.polygon([[17.5, 4.5 + hy], [21.5, 0.5 + hy], [20, 5.5 + hy]], k.horn);
      p.shaded(3.8, 9.5 + hy, 3.2, 1.8, k.ear);
      p.shaded(24.2, 9.5 + hy, 3.2, 1.8, k.ear);
    },
    front(p, hy, k) {
      p.ellipse(9, 7.5 + hy, 2.6, 2.2, k.spot);
      p.ellipse(19.5, 6 + hy, 2, 1.6, k.spot);
      p.ellipse(10, 21.5, 1.8, 1.6, k.spot);
      p.ellipse(18.5, 23, 1.4, 1.2, k.spot);
      p.shaded(14, 16.2 + hy, 5, 2.8, k.muzzle);
      p.rect(12, 15.6 + hy, 1, 1.2, k.nostril);
      p.rect(15, 15.6 + hy, 1, 1.2, k.nostril);
      p.rect(9, 18.8, 10, 1.4, k.strap);
      p.shaded(14, 21, 1.7, 1.7, k.bell);
    },
    face: { eyeY: 10, gap: 5, mouth: 'none' },
  },
  chick: {
    colors: { body: c('#ffe352'), belly: c('#fff2a0'), beak: c('#ff9a3c'), feet: c('#ff9a3c'), shell: c('#fffaf0') },
    headShape: { rx: 9.4, ry: 8.2 },
    behind(p, hy, k) {
      p.shaded(12.5, 4 + hy, 1.4, 2.4, k.body);
      p.shaded(15, 3.2 + hy, 1.3, 2.4, k.body);
    },
    front(p, hy, k) {
      p.polygon([[12.4, 14.2 + hy], [15.6, 14.2 + hy], [14, 16.4 + hy]], k.beak);
      p.polygon([[5.5, 20.5], [8, 18.5], [10, 20.5], [12, 18.5], [14, 20.5], [16, 18.5], [18, 20.5], [20, 18.5], [22.5, 20.5], [22, 25], [18, 27.5], [10, 27.5], [6, 25]], k.shell);
      p.line(6, 24.5, 22, 24.5, darken(k.shell, 0.08));
      p.dot(8, 21.5, WHITE);
    },
    face: { eyeY: 10.5, gap: 5, mouth: 'none' },
  },
  seal: {
    colors: { body: c('#c3cfe0'), belly: c('#eef3fa'), nose: c('#3b3348'), whisker: c('#8592aa'), spot: c('#a6b3c8') },
    headShape: { rx: 9.6, ry: 7.8 },
    behind(p, hy, k) {
      p.shaded(9.5, 26, 3.4, 1.6, k.body);
      p.shaded(18.5, 26, 3.4, 1.6, k.body);
    },
    front(p, hy, k) {
      p.shaded(5.5, 21, 3, 1.6, k.body);
      p.shaded(22.5, 21, 3, 1.6, k.body);
      p.ellipse(12, 15.6 + hy, 2.4, 1.8, k.belly);
      p.ellipse(16, 15.6 + hy, 2.4, 1.8, k.belly);
      p.ellipse(14, 14 + hy, 1.6, 1, k.nose);
      whiskers(p, hy, k.whisker);
      for (const [x, y] of [[9, 6.5], [18.5, 5.5], [20, 8]]) p.dot(x, y + hy, k.spot);
    },
    face: { eyeY: 10, gap: 5, mouth: 'cat', mouthY: 16.6 },
  },
  turtle: {
    colors: { body: c('#9ddc82'), belly: c('#f6e6a4'), shell: c('#b8804e'), rim: c('#8f5c38'), scute: c('#dca266') },
    headShape: { rx: 8.8, ry: 7.6 },
    behind(p, hy, k) {
      p.shaded(14, 19.5, 11, 7.4, k.shell);
      p.ellipse(14, 19.5, 9.2, 6, k.rim);
      for (const [x, y] of [[4.5, 17], [23.5, 17], [5, 22], [23, 22]]) p.shaded(x, y, 1.6, 1.6, k.scute);
    },
    front(p, hy, k) {
      p.ellipse(14, 22, 4.4, 3.8, k.belly);
      p.line(10, 22, 18, 22, darken(k.belly, 0.16));
      p.line(14, 19, 14, 25, darken(k.belly, 0.16));
      for (const [x, y] of [[9, 6.5], [18.5, 6]]) p.dot(x, y + hy, darken(k.body, 0.15));
      p.dot(13, 13.8 + hy, darken(k.body, 0.35));
      p.dot(15, 13.8 + hy, darken(k.body, 0.35));
    },
    face: { mouth: 'smile', mouthY: 15.4 },
  },
  snail: {
    colors: { body: c('#ffe0b8'), belly: c('#fff1dc'), shell: c('#ff9ec0'), spiral: c('#d9608f'), stalk: c('#ffe0b8') },
    headShape: { rx: 8.6, ry: 7.4 },
    behind(p, hy, k) {
      p.shaded(21, 13.5, 7, 7.6, k.shell);
      spiral(p, 22, 13, 6, k.spiral);
      p.line(10.5, 5.5 + hy, 9, 0.5 + hy, k.stalk);
      p.line(17.5, 5.5 + hy, 19, 0.5 + hy, k.stalk);
      p.shaded(9, 0.5 + hy, 1.4, 1.4, k.stalk);
      p.shaded(19, 0.5 + hy, 1.4, 1.4, k.stalk);
      p.shaded(14, 26, 10, 1.8, k.body);
    },
    front(p, hy) {
      p.dot(13.5, 14 + hy, c('#ff8fae'));
    },
    face: { mouth: 'smile', mouthY: 15 },
  },
  butterfly: {
    colors: { body: c('#b69ae6'), belly: c('#e4d6ff'), upper: c('#ff9fd0'), lower: c('#8fd8ff'), spot: c('#fff6c2'), antenna: c('#5a4a78') },
    headShape: { rx: 8.6, ry: 7.6 },
    behind(p, hy, k) {
      p.shaded(5, 10, 5, 6.4, k.upper);
      p.shaded(23, 10, 5, 6.4, k.upper);
      p.shaded(6, 21, 4.2, 4.4, k.lower);
      p.shaded(22, 21, 4.2, 4.4, k.lower);
      for (const [x, y] of [[3, 8], [25, 8], [4.5, 21], [23.5, 21]]) p.shaded(x, y, 1.4, 1.4, k.spot);
      p.line(11, 5 + hy, 9, 1 + hy, k.antenna);
      p.line(17, 5 + hy, 19, 1 + hy, k.antenna);
      p.dot(8, 0 + hy, k.antenna);
      p.dot(20, 0 + hy, k.antenna);
      p.dot(9, 0 + hy, k.antenna);
      p.dot(19, 0 + hy, k.antenna);
    },
    face: { mouth: 'smile', mouthY: 15 },
  },
  unicorn: {
    colors: { body: c('#fffafc'), belly: c('#ffffff'), inner: c('#ffc6da'), horn: c('#ffd65c'), maneA: c('#ff9fd0'), maneB: c('#9fd8ff'), maneC: c('#c9a8ff'), hoof: c('#d8c8ef') },
    behind(p, hy, k) {
      p.shaded(23, 21, 2.6, 5, k.maneB);
      p.shaded(24.5, 18.5, 2, 3.4, k.maneA);
      p.polygon([[6.5, 8 + hy], [7.5, 1.5 + hy], [11, 5 + hy]], k.body);
      p.polygon([[17, 5 + hy], [20.5, 1.5 + hy], [21.5, 8 + hy]], k.body);
      p.polygon([[7.6, 6.5 + hy], [8, 3.5 + hy], [9.8, 5.2 + hy]], k.inner);
      p.polygon([[18.2, 5.2 + hy], [20, 3.5 + hy], [20.4, 6.5 + hy]], k.inner);
      p.polygon([[12.3, 4.5 + hy], [14, -2.5 + hy], [15.7, 4.5 + hy]], k.horn);
    },
    front(p, hy, k) {
      p.line(13.4, 1.5 + hy, 14.6, 1 + hy, darken(k.horn, 0.2));
      p.line(13, 3 + hy, 15, 2 + hy, darken(k.horn, 0.2));
      p.line(12.6, 4.5 + hy, 15.4, 3.5 + hy, darken(k.horn, 0.2));
      p.shaded(17.5, 5.5 + hy, 3, 2, k.maneA);
      p.shaded(20.5, 7.5 + hy, 2.4, 2.4, k.maneB);
      p.shaded(22, 11 + hy, 1.8, 2.4, k.maneC);
      p.shaded(10.8, 5.8 + hy, 2.4, 1.6, k.maneC);
      p.rect(13, 14.4 + hy, 2, 1, k.inner);
      p.shaded(10.5, 25.4, 2.6, 1.7, k.hoof);
      p.shaded(17.5, 25.4, 2.6, 1.7, k.hoof);
    },
    face: { mouth: 'smile', mouthY: 16 },
  },
  axolotl: {
    colors: { body: c('#ffb8d4'), belly: c('#ffe0ec'), gill: c('#ff6fa6'), gillTip: c('#ff9fc4') },
    headShape: { rx: 10, ry: 7.4 },
    behind(p, hy, k) {
      for (const side of [-1, 1]) {
        for (const [y0, x1, y1] of [[7.5, 26, 2.5], [10.5, 27.5, 9], [13.5, 26.5, 16]]) gillFrond(p, 14 + side * 8, y0 + hy, 14 + side * (x1 - 14), y1 + hy, k);
      }
      p.polygon([[18, 22], [27, 17.5], [27.5, 22], [22, 26]], k.gillTip);
      p.shaded(21.5, 22.5, 4, 2, k.body);
    },
    front(p, hy, k) {
      for (const [x, y] of [[9.5, 6.5], [18.5, 6.5]]) p.dot(x, y + hy, lighten(k.body, 0.4));
    },
    face: { eyeY: 10.5, gap: 6.5, mouth: 'wide', mouthY: 14.6 },
  },
  sloth: {
    colors: { body: c('#b89878'), belly: c('#dcc4a6'), mask: c('#f3e3c8'), patch: c('#7a5a48'), nose: c('#4a3438'), claw: c('#f6ecd8'), leaf: c('#7fd36a') },
    headShape: { rx: 9.2, ry: 8 },
    front(p, hy, k) {
      p.ellipse(14, 12.6 + hy, 7.4, 5.8, k.mask);
      p.polygon([[7.5, 10.5 + hy], [11.5, 10 + hy], [12, 13 + hy], [8, 15 + hy]], k.patch);
      p.polygon([[16.5, 10 + hy], [20.5, 10.5 + hy], [20, 15 + hy], [16, 13 + hy]], k.patch);
      p.ellipse(14, 4.8 + hy, 3.4, 1.2, darken(k.body, 0.1));
      p.ellipse(14, 14.6 + hy, 1.4, 0.9, k.nose);
      for (const x of [6.8, 8.2, 19.8, 21.2]) p.rect(x, 22.4, 0.8, 1.5, k.claw);
      p.shaded(22.5, 18, 2, 1.1, k.leaf);
    },
    face: { eyeY: 10.6, gap: 5, mouth: 'smile', mouthY: 16.4, blush: true },
  },
  koala: {
    colors: { body: c('#a9a9bd'), belly: c('#e6e4ee'), fluff: c('#f4f2fa'), nose: c('#3f3848'), leaf: c('#7fcf9a'), stalk: c('#5a9f78') },
    headShape: { rx: 9.4, ry: 7.6 },
    behind(p, hy, k) {
      p.shaded(5.5, 7 + hy, 4.6, 4.4, k.body);
      p.shaded(22.5, 7 + hy, 4.6, 4.4, k.body);
      woolCloud(p, [[4.6, 7.6 + hy], [6, 6 + hy]], 2.2, k.fluff);
      woolCloud(p, [[23.4, 7.6 + hy], [22, 6 + hy]], 2.2, k.fluff);
    },
    front(p, hy, k) {
      p.shaded(14, 14 + hy, 2.4, 2.8, k.nose);
      p.rect(20, 17, 1.2, 7, k.stalk);
      p.shaded(22.2, 18, 2.2, 1.2, k.leaf);
      p.shaded(22, 21, 2, 1.1, k.leaf);
    },
    face: { eyeY: 10.5, gap: 5.5, mouth: 'smile', mouthY: 17.4 },
  },
  bat: {
    colors: { body: c('#8a74c0'), belly: c('#d4c6f0'), wing: c('#5f4c94'), wingInner: c('#a88fe0'), inner: c('#ffb3d6') },
    behind(p, hy, k) {
      for (const side of [-1, 1]) {
        const s = (x) => 14 + side * x;
        p.polygon([[s(5), 15], [s(14.5), 10], [s(14), 17], [s(12), 19], [s(10), 18.5], [s(8), 21], [s(6), 22]], k.wing);
        p.line(s(6), 16, s(13.5), 11.5, k.wingInner);
      }
      p.polygon([[5.5, 8 + hy], [5, -0.5 + hy], [11.5, 4.8 + hy]], k.body);
      p.polygon([[16.5, 4.8 + hy], [23, -0.5 + hy], [22.5, 8 + hy]], k.body);
      p.polygon([[6.8, 6.5 + hy], [6.5, 2.5 + hy], [9.6, 5 + hy]], k.inner);
      p.polygon([[18.4, 5 + hy], [21.5, 2.5 + hy], [21.2, 6.5 + hy]], k.inner);
    },
    front(p, hy, k) {
      p.ellipse(14, 4.8 + hy, 2.8, 1, lighten(k.body, 0.2));
      p.rect(13, 14 + hy, 2, 1, c('#ff8fae'));
      p.dot(15, 16.6 + hy, WHITE);
    },
    face: { mouth: 'cat', mouthY: 15.6 },
  },
  ladybug: {
    colors: { body: c('#ff5257'), head: c('#4a3d58'), belly: c('#ff5257'), mask: c('#ffe6da'), spot: c('#3d3145'), feet: c('#4a3d58') },
    behind(p, hy, k) {
      p.shaded(7.5, 21, 4.4, 5, k.body);
      p.shaded(20.5, 21, 4.4, 5, k.body);
      p.line(11, 5 + hy, 9, 1 + hy, k.spot);
      p.line(17, 5 + hy, 19, 1 + hy, k.spot);
      p.circle(9, 1 + hy, 1.2, k.spot);
      p.circle(19, 1 + hy, 1.2, k.spot);
    },
    front(p, hy, k) {
      p.ellipse(14, 13 + hy, 7.4, 5.6, k.mask);
      p.line(14, 19.5, 14, 26, k.spot);
      for (const [x, y, r] of [[11.5, 22.5, 1.1], [16.5, 22.5, 1.1], [5.5, 19.5, 1.3], [22.5, 19.5, 1.3], [6.5, 24, 1], [21.5, 24, 1]]) p.circle(x, y, r, k.spot);
    },
    face: { mouth: 'smile', mouthY: 15 },
  },
  mole: {
    colors: { body: c('#6f6070'), belly: c('#b4a2ae'), face: c('#c9b6c0'), nose: c('#ff8fb0'), paw: c('#ffb3c6'), dirt: c('#9a6a48'), petal: c('#ffe066'), stem: c('#5fae58') },
    headShape: { rx: 9.4, ry: 7.6 },
    behind(p, hy, k) {
      p.shaded(14, 26, 12, 2.4, k.dirt);
      for (const [x, y] of [[4, 25], [23, 24.6], [19, 26.4]]) p.dot(x, y, lighten(k.dirt, 0.3));
    },
    front(p, hy, k) {
      p.ellipse(14, 13.6 + hy, 6.4, 4.6, k.face);
      p.shaded(14, 15 + hy, 2.2, 1.6, k.nose);
      p.rect(22, 16.5, 1, 6, k.stem);
      for (const [x, y] of [[22.5, 13.8], [20.9, 15.4], [24.1, 15.4], [22.5, 17]]) p.shaded(x, y, 1.3, 1.2, k.petal);
      p.dot(22, 15, c('#ff9a3c'));
      for (const side of [-1, 1]) {
        p.shaded(14 + side * 6, 21, 2.8, 2.4, k.paw);
        for (const dx of [-1, 0.5]) p.rect(14 + side * 6 + dx, 22.6, 0.8, 1.4, lighten(k.paw, 0.5));
      }
    },
    face: { eyeY: 11, gap: 4, mouth: 'cat', mouthY: 16.6 },
  },
};

export const CRITTER_SPECS = SPECS;

export function drawCritter(kind, frame = 'idle', unit = 1) {
  const spec = SPECS[kind];
  if (!spec) throw new Error(`Unknown critter: ${kind}`);
  const size = (DESIGN_SIZE + MARGIN * 2) * unit;
  const buffer = new PixelBuffer(size, size);
  const p = new Painter(buffer, unit, MARGIN, MARGIN);
  const hy = frame === 'bob' ? 1 : 0;
  const colors = spec.colors;
  spec.behind?.(p, hy, colors);
  body(p, colors);
  head(p, colors, hy, spec.headShape);
  spec.front?.(p, hy, colors);
  const face = spec.face;
  drawFace(p, {
    cx: 14,
    eyeY: (face.eyeY ?? 11) + hy,
    gap: face.gap ?? 5,
    mouth: face.mouth,
    mouthY: (face.mouthY ?? 15) + hy,
    frame,
    blush: face.blush ?? true,
    bigEyes: face.bigEyes ?? false,
  });
  return buffer.outline();
}
