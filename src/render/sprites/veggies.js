import { Painter, PixelBuffer, TRANSPARENT, darken, hex, lighten } from '../pixel.js';
import { drawFace, WHITE } from './face.js';

export const VEGGIE_FRAMES = ['idle', 'bob', 'blink', 'ouch', 'happy'];
const DESIGN_SIZE = 24;
const MARGIN = 1;
const c = hex;
const LEAF = c('#62c04c');
const LEAF_DARK = c('#3f9a45');

function pineappleScales() {
  const scales = [];
  for (let y = 7; y <= 24; y++) {
    for (let x = 3; x <= 21; x++) {
      const onLattice = (x + y) % 5 === 0 || (x - y + 40) % 5 === 0;
      const inside = ((x + 0.5 - 12) / 6.8) ** 2 + ((y + 0.5 - 16) / 7.8) ** 2 < 1;
      const onFace = y > 10 && y < 19 && x > 6 && x < 17;
      if (onLattice && inside && !onFace) scales.push([x, y]);
    }
  }
  return scales;
}

const SPECS = {
  carrot: {
    draw(p, hy) {
      p.shaded(9, 4 + hy, 1.7, 3.6, LEAF);
      p.shaded(15, 4 + hy, 1.7, 3.6, LEAF);
      p.shaded(12, 3 + hy, 1.9, 4.2, LEAF);
      const orange = c('#ff9a3c');
      p.polygon([[4, 9 + hy], [20, 9 + hy], [13, 23.5], [11, 23.5]], orange);
      p.shaded(12, 10 + hy, 8, 3.8, orange);
      p.polygon([[16, 12 + hy], [20, 9 + hy], [13, 23.5]], darken(orange, 0.15));
      p.line(6, 15, 8, 15, darken(orange, 0.25));
      p.line(15, 18, 17, 18, darken(orange, 0.25));
    },
    face: { cx: 12, eyeY: 10, mouthY: 14 },
  },
  mushroom: {
    draw(p, hy) {
      const red = c('#ff5f6d');
      p.shaded(12, 9 + hy, 11, 7.5, red);
      p.rect(0, 11.5 + hy, 24, 6, TRANSPARENT);
      p.shaded(12, 16.5, 6.5, 6.5, c('#fff0d4'));
      for (const [x, y, r] of [[6.5, 6, 1.9], [13, 3.8, 1.6], [18, 7.5, 1.7], [10.5, 9.5, 1.2], [3.5, 9.5, 1]]) p.circle(x, y + hy, r, WHITE);
    },
    face: { cx: 12, eyeY: 14, gap: 4, mouthY: 18 },
  },
  peapod: {
    draw(p, hy) {
      const pea = c('#a9e37a');
      for (const x of [6.5, 12, 17.5]) p.shaded(x, 9.5 + hy, 3.3, 3.3, pea);
      const pod = c('#6cc552');
      p.shaded(12, 14 + hy, 11, 6, pod);
      p.polygon([[21, 12 + hy], [24, 8 + hy], [23, 14 + hy]], pod);
      p.line(1, 15 + hy, 0, 11 + hy, LEAF_DARK);
    },
    face: { cx: 12, eyeY: 12.5, gap: 5, mouthY: 16.5 },
  },
  pumpkin: {
    draw(p, hy) {
      const orange = c('#ff9b3d');
      p.rect(11, 3 + hy, 2, 4, c('#8b5a2b'));
      p.shaded(16, 5 + hy, 3, 1.5, LEAF);
      p.shaded(5.5, 14.5, 5.2, 7.5, orange);
      p.shaded(18.5, 14.5, 5.2, 7.5, orange);
      p.shaded(12, 14.5, 7, 8.2, orange);
      const rib = darken(orange, 0.25);
      p.line(8.5, 9, 7.5, 20, rib);
      p.line(15.5, 9, 16.5, 20, rib);
    },
    face: { cx: 12, eyeY: 12, gap: 4, mouthY: 16, mouth: 'open' },
  },
  corn: {
    draw(p, hy) {
      const cob = c('#ffd84a');
      p.shaded(12, 11 + hy, 6.2, 9.5, cob);
      for (let y = 3; y < 20; y += 2) {
        for (let x = 7 + (y % 4 === 1 ? 1 : 0); x < 18; x += 2) {
          if (y > 8 && y < 16 && x > 7 && x < 17) continue;
          p.dot(x, y + hy, darken(cob, 0.12));
        }
      }
      p.line(11, 1 + hy, 10, -1 + hy, c('#c9915a'));
      p.line(13, 1 + hy, 14, -1 + hy, c('#c9915a'));
      p.polygon([[2, 23], [6, 9], [11, 23]], LEAF);
      p.polygon([[22, 23], [18, 9], [13, 23]], LEAF_DARK);
    },
    face: { cx: 12, eyeY: 10, gap: 4, mouthY: 14 },
  },
  radish: {
    draw(p, hy) {
      p.shaded(9, 4 + hy, 2, 4, LEAF);
      p.shaded(15, 4 + hy, 2, 4, LEAF);
      p.shaded(12, 3 + hy, 1.8, 4.5, LEAF_DARK);
      p.polygon([[9.5, 18], [14.5, 18], [12, 24]], c('#fff0f5'));
      p.shaded(12, 13.5 + hy, 8, 7.5, c('#ff4f8b'));
    },
    face: { cx: 12, eyeY: 12, gap: 4, mouthY: 16 },
  },
  eggplant: {
    draw(p, hy) {
      const purple = c('#9160dc');
      p.rect(11, 0.5 + hy, 2, 3, c('#4d8a3e'));
      p.shaded(12, 10 + hy, 5, 5.5, purple);
      p.shaded(12, 16, 7.5, 7.2, purple);
      p.polygon([[6, 7 + hy], [12, 3 + hy], [18, 7 + hy], [15, 8.5 + hy], [12, 7.5 + hy], [9, 8.5 + hy]], LEAF);
    },
    face: { cx: 12, eyeY: 13, gap: 4, mouthY: 17, mouth: 'cat' },
  },
  onion: {
    draw(p, hy) {
      p.shaded(11, 2 + hy, 1.1, 3, LEAF);
      p.shaded(13.5, 1.5 + hy, 1.1, 3.5, LEAF_DARK);
      const skin = c('#ecc4ea');
      p.polygon([[8.5, 9 + hy], [15.5, 9 + hy], [12, 3 + hy]], skin);
      p.shaded(12, 15, 8.5, 7.5, skin);
      p.line(7, 11, 6, 18, lighten(skin, 0.5));
      p.line(17, 11, 18, 18, darken(skin, 0.15));
      for (const x of [10, 12, 14]) p.line(x, 22, x + (x - 12) * 0.5, 24, c('#d9c3a0'));
    },
    face: { cx: 12, eyeY: 13, gap: 4, mouthY: 17 },
  },
  broccoli: {
    draw(p, hy) {
      p.polygon([[9, 14], [15, 14], [14.5, 23.5], [9.5, 23.5]], c('#b8e37f'));
      const floret = c('#4fa64a');
      for (const [x, y, r] of [[6, 10, 4.6], [18, 10, 4.6], [12, 6.5, 5.2], [8.5, 13, 4.2], [15.5, 13, 4.2], [12, 11, 5]]) p.shaded(x, y + hy, r, r, floret);
      for (const [x, y] of [[5, 8], [11, 4], [17, 8], [14, 6]]) p.dot(x, y + hy, lighten(floret, 0.4));
    },
    face: { cx: 12, eyeY: 10, gap: 4, mouthY: 14 },
  },
  tomato: {
    draw(p, hy) {
      p.shaded(12, 14 + hy, 9.8, 8.6, c('#ff4a4a'));
      const star = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 5 : 2;
        star.push([12 + Math.cos(a) * r * 1.2, 7 + hy + Math.sin(a) * r * 0.8]);
      }
      p.polygon(star, LEAF);
      p.rect(11.5, 2.5 + hy, 1.5, 2.5, LEAF_DARK);
    },
    face: { cx: 12, eyeY: 12, gap: 5, mouthY: 16 },
  },
  strawberry: {
    draw(p, hy) {
      const red = c('#ff4f6a');
      p.polygon([[3.5, 11 + hy], [20.5, 11 + hy], [13.5, 23.5], [10.5, 23.5]], red);
      p.shaded(12, 12.5 + hy, 9, 6.5, red);
      p.polygon([[15, 14 + hy], [20.5, 11 + hy], [13.5, 23.5]], darken(red, 0.12));
      for (const [x, y] of [[6, 16], [9, 20], [15, 20], [18, 15.5], [12, 21.5], [5, 12.5], [19, 12]]) p.dot(x, y + (y < 16 ? hy : 0), c('#ffe68a'));
      const star = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 5.5 : 2.4;
        star.push([12 + Math.cos(a) * r * 1.3, 6.5 + hy + Math.sin(a) * r * 0.7]);
      }
      p.polygon(star, LEAF);
      p.rect(11.5, 1.5 + hy, 1.5, 3, LEAF_DARK);
    },
    face: { cx: 12, eyeY: 11, gap: 5, mouthY: 15 },
  },
  pepper: {
    draw(p, hy) {
      const red = c('#ff5a3c');
      p.rect(11, 1 + hy, 2.5, 4, LEAF_DARK);
      p.polygon([[7, 6 + hy], [12, 3.5 + hy], [17, 6 + hy], [12, 8 + hy]], LEAF);
      p.shaded(7, 15, 5.2, 8, red);
      p.shaded(17, 15, 5.2, 8, red);
      p.shaded(12, 15.5, 6, 8.4, red);
      p.line(9.5, 10, 9.5, 21, darken(red, 0.25));
      p.line(14.5, 10, 14.5, 21, darken(red, 0.2));
    },
    face: { cx: 12, eyeY: 12, gap: 4, mouthY: 16, mouth: 'open' },
  },
  potato: {
    draw(p, hy) {
      const tan = c('#d9a86a');
      p.shaded(12, 14.5 + hy, 10, 8, tan);
      p.shaded(6, 11 + hy, 4.5, 4, tan);
      p.shaded(17.5, 18.5, 4.5, 4, tan);
      for (const [x, y] of [[5, 16], [18, 9.5], [9, 20], [16, 21.5], [20, 14]]) p.rect(x, y + hy, 1.5, 1, darken(tan, 0.3));
      p.shaded(16.5, 6.5 + hy, 1.6, 2.8, LEAF);
    },
    face: { cx: 12, eyeY: 12, gap: 5, mouthY: 16 },
  },
  banana: {
    draw(p, hy) {
      const peel = c('#ffd84a');
      const fruit = c('#fff4c8');
      const tip = c('#6b4a2b');
      p.shaded(12, 12 + hy, 6.5, 9, fruit);
      p.polygon([[1, 15 + hy], [3, 12 + hy], [9, 15 + hy], [10, 23.5], [7, 23]], peel);
      p.polygon([[23, 15 + hy], [21, 12 + hy], [15, 15 + hy], [14, 23.5], [17, 23]], darken(peel, 0.12));
      p.polygon([[7.5, 17], [12, 13.5 + hy], [16.5, 17], [15, 23.5], [9, 23.5]], peel);
      p.line(12, 15.5 + hy, 12, 22, darken(peel, 0.15));
      p.rect(10.5, 22.5, 3, 1.5, tip);
      p.dot(1, 15 + hy, tip);
      p.dot(22.5, 15 + hy, tip);
    },
    face: { cx: 12, eyeY: 9, gap: 4, mouthY: 13 },
  },
  grape: {
    draw(p, hy) {
      const purple = c('#a66ee6');
      p.rect(11.5, 0.5 + hy, 1.5, 3.5, c('#8b5a2b'));
      p.polygon([[13, 3 + hy], [19, 0.5 + hy], [21, 3.5 + hy], [17, 5.5 + hy]], LEAF);
      const grapes = [[6, 8], [12, 7], [18, 8], [4.5, 13], [19.5, 13], [8, 18.5], [16, 18.5], [12, 22], [12, 13.5]];
      for (const [x, y] of grapes) p.shaded(x, y + hy * (y < 16 ? 1 : 0), 3.6, 3.6, purple);
      p.shaded(12, 13.5 + hy, 7, 5.5, purple);
      for (const [x, y] of [[4.5, 6.5], [10.5, 5.5], [16.5, 6.5], [3, 11.5], [18, 11.5]]) p.dot(x, y + hy, lighten(purple, 0.55));
      for (const [x, y] of [[6.5, 17], [14.5, 17], [10.5, 20.5]]) p.dot(x, y, lighten(purple, 0.55));
    },
    face: { cx: 12, eyeY: 11.5, gap: 4, mouthY: 15.5 },
  },
  lemon: {
    draw(p, hy) {
      const yellow = c('#fff06a');
      p.shaded(1.8, 14 + hy, 2.2, 1.6, yellow);
      p.shaded(22.2, 14 + hy, 2.2, 1.6, yellow);
      p.shaded(12, 14 + hy, 10, 8, yellow);
      p.rect(11.5, 4 + hy, 1.5, 2.5, LEAF_DARK);
      p.shaded(15.5, 4.5 + hy, 3.2, 1.6, LEAF);
      for (const [x, y] of [[5, 17], [18, 19], [8, 20], [19, 11]]) p.dot(x, y + hy, darken(yellow, 0.12));
    },
    face: { cx: 12, eyeY: 12, gap: 5, mouthY: 16 },
  },
  avocado: {
    draw(p, hy) {
      const skin = c('#3f8a3a');
      const flesh = c('#d9ef8a');
      p.shaded(12, 9 + hy, 6.5, 6.5, skin);
      p.shaded(12, 16, 9.5, 7.8, skin);
      p.ellipse(12, 9.5 + hy, 5, 5, flesh);
      p.ellipse(12, 16, 8, 6.3, flesh);
      p.ellipse(12, 16.5, 7, 5.2, lighten(flesh, 0.25));
      p.ellipse(12, 10 + hy, 4, 4, lighten(flesh, 0.25));
      p.shaded(12, 19, 3.6, 3.3, c('#a8693a'));
    },
    face: { cx: 12, eyeY: 11, gap: 4, mouthY: 15 },
  },
  garlic: {
    draw(p, hy) {
      const bulb = c('#fbf3ea');
      const clove = c('#e3c6e6');
      p.polygon([[10.5, 4 + hy], [13.5, 4 + hy], [12.5, 0 + hy], [11.5, 0 + hy]], c('#e0cfa8'));
      p.polygon([[7.5, 10 + hy], [16.5, 10 + hy], [13, 3.5 + hy], [11, 3.5 + hy]], bulb);
      p.shaded(12, 15, 10, 7.5, bulb, { shade: c('#ead8ea') });
      p.line(8, 9, 6, 19, clove);
      p.line(16, 9, 18, 19, clove);
      for (const x of [10, 12, 14]) p.line(x, 22, x + (x - 12) * 0.6, 24, c('#d9c3a0'));
    },
    face: { cx: 12, eyeY: 12, gap: 4, mouthY: 16 },
  },
  cabbage: {
    draw(p, hy) {
      const outer = c('#59b85a');
      const inner = c('#b6ec8c');
      p.shaded(4.5, 14, 4.5, 7, outer);
      p.shaded(19.5, 14, 4.5, 7, outer);
      p.shaded(12, 13.5 + hy, 9, 9, inner);
      p.shaded(12, 6 + hy, 5, 3, lighten(inner, 0.15));
      p.line(12, 4.5 + hy, 12, 8 + hy, darken(inner, 0.2));
      p.line(5, 9, 3, 18, darken(outer, 0.2));
      p.line(19, 9, 21, 18, darken(outer, 0.2));
      p.shaded(12, 20.5, 8, 3, outer);
      p.line(12, 19, 12, 23, lighten(outer, 0.35));
    },
    face: { cx: 12, eyeY: 11, gap: 4, mouthY: 15 },
  },
  pineapple: {
    draw(p, hy) {
      for (const [x, tipX, tipY, color] of [[8, 3, 1, LEAF_DARK], [16, 21, 1, LEAF_DARK], [10, 8, -1, LEAF], [14, 16, -1, LEAF], [12, 12, -2.5, LEAF]]) {
        p.polygon([[x - 2, 9 + hy], [x + 2, 9 + hy], [tipX, tipY + hy]], color);
      }
      const gold = c('#ffcf40');
      p.shaded(12, 16 + hy, 7.8, 8.6, gold);
      for (const [x, y] of pineappleScales()) p.dot(x, y + hy, darken(gold, 0.2));
    },
    face: { cx: 12, eyeY: 12.5, gap: 4, mouthY: 16.5 },
  },
  cherry: {
    draw(p, hy) {
      const red = c('#f0284f');
      const stem = c('#6b8a2b');
      p.line(19, 10 + hy, 15, 0 + hy, stem);
      p.line(11, 8 + hy, 15, 0 + hy, stem);
      p.shaded(18, 0.5 + hy, 3, 1.4, LEAF);
      p.shaded(19.5, 15 + hy, 4.8, 4.8, darken(red, 0.08));
      p.dot(17.5, 12.5 + hy, lighten(red, 0.6));
      p.shaded(11, 15.5 + hy, 7.5, 7.5, red);
      p.rect(10.5, 8 + hy, 1.5, 1, darken(red, 0.35));
    },
    face: { cx: 12, eyeY: 12.5, gap: 4, mouthY: 16.5 },
  },
};

export const VEGGIE_SPECS = SPECS;

export function drawSpecSprite(spec, frame = 'idle', unit = 1) {
  const size = (DESIGN_SIZE + MARGIN * 2) * unit;
  const buffer = new PixelBuffer(size, size + 2 * unit);
  const p = new Painter(buffer, unit, MARGIN, MARGIN + 1);
  const hy = frame === 'bob' ? 1 : 0;
  spec.draw(p, hy);
  const face = spec.face;
  drawFace(p, { cx: face.cx, eyeY: face.eyeY + hy, gap: face.gap ?? 5, mouthY: face.mouthY + hy, mouth: face.mouth ?? 'smile', frame, blush: face.blush ?? true });
  return buffer.outline();
}

export function drawVeggie(kind, frame = 'idle', unit = 1) {
  const spec = SPECS[kind];
  if (!spec) throw new Error(`Unknown veggie: ${kind}`);
  return drawSpecSprite(spec, frame, unit);
}
