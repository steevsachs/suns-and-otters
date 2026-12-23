import { TRANSPARENT, darken, hex, lighten } from '../pixel.js';
import { WHITE } from './face.js';
import { drawSpecSprite } from './veggies.js';

const c = hex;

function roundedBlock(p, x, y, w, h, color) {
  p.rect(x + 1, y, w - 2, h, color);
  p.rect(x, y + 1, w, h - 2, color);
}

const SPECS = {
  controller: {
    draw(p, hy) {
      const shell = c('#c9c2f0');
      const dark = c('#4a4060');
      p.line(12, 3 + hy, 12, 0, dark);
      p.line(12, 0, 15, -1, dark);
      p.shaded(6, 15 + hy, 5.2, 6.4, shell);
      p.shaded(18, 15 + hy, 5.2, 6.4, shell);
      roundedBlock(p, 3, 6 + hy, 18, 11, shell);
      p.rect(4, 7 + hy, 16, 1, lighten(shell, 0.5));
      p.rect(3, 15 + hy, 18, 1.5, darken(shell, 0.15));
      p.rect(3.5, 11 + hy, 4, 1.5, dark);
      p.rect(4.75, 9.75 + hy, 1.5, 4, dark);
      p.dot(18, 9.5 + hy, c('#ff5a7a'));
      p.dot(20, 11 + hy, c('#5ab8ff'));
      p.dot(16, 11 + hy, c('#ffd34a'));
      p.dot(18, 12.5 + hy, c('#6ee07a'));
      p.rect(10, 16.5 + hy, 1.5, 1, dark);
      p.rect(12.5, 16.5 + hy, 1.5, 1, dark);
    },
    face: { cx: 12, eyeY: 9.5, gap: 3, mouthY: 13, blush: false },
  },
  invader: {
    draw(p, hy) {
      const body = c('#7af0c0');
      const shade = darken(body, 0.25);
      for (const [x, y] of [[6, 1], [16, 1]]) p.rect(x, y + hy, 2, 2, body);
      for (const [x, y] of [[7.5, 3], [14.5, 3]]) p.rect(x, y + hy, 2, 2, body);
      roundedBlock(p, 4, 5 + hy, 16, 11, body);
      p.rect(5, 6 + hy, 14, 1, lighten(body, 0.5));
      p.rect(1, 9 + hy, 3, 2, body);
      p.rect(0, 7 + hy, 2, 3, body);
      p.rect(20, 9 + hy, 3, 2, body);
      p.rect(22, 7 + hy, 2, 3, body);
      p.rect(5, 16 + hy, 3, 3, body);
      p.rect(16, 16 + hy, 3, 3, body);
      p.rect(9.5, 16 + hy, 5, 2, body);
      p.rect(3, 19 + hy, 4, 1.5, shade);
      p.rect(17, 19 + hy, 4, 1.5, shade);
      p.rect(4, 14.5 + hy, 16, 1.5, shade);
      p.rect(10, 18 + hy, 4, 1, TRANSPARENT);
    },
    face: { cx: 12, eyeY: 8.5, gap: 4, mouthY: 12.5, mouth: 'open' },
  },
  robot: {
    draw(p, hy) {
      const metal = c('#b8c4dc');
      const dark = c('#4a4060');
      p.line(12, 4 + hy, 12, 1.5 + hy, dark);
      p.shaded(12, 1 + hy, 1.6, 1.6, c('#ff5a7a'));
      p.rect(1, 9 + hy, 2.5, 5, c('#ffd34a'));
      p.rect(20.5, 9 + hy, 2.5, 5, c('#ffd34a'));
      roundedBlock(p, 7, 18, 10, 5.5, metal);
      p.rect(7, 22.5, 10, 1, darken(metal, 0.2));
      p.dot(10, 20, c('#ff5a7a'));
      p.dot(13.5, 20, c('#6ee07a'));
      roundedBlock(p, 3, 4 + hy, 18, 14, metal);
      p.rect(4, 5 + hy, 16, 1, lighten(metal, 0.5));
      p.rect(3, 16 + hy, 18, 1.5, darken(metal, 0.18));
      roundedBlock(p, 5, 7 + hy, 14, 8.5, c('#c8f4ff'));
      p.rect(6, 8 + hy, 2, 1, WHITE);
    },
    face: { cx: 12, eyeY: 9, gap: 4, mouthY: 13, blush: true },
  },
  ghost: {
    draw(p, hy) {
      const sheet = c('#f6f2ff');
      const shade = c('#d6cdf0');
      p.shaded(12, 10 + hy, 8.5, 8.5, sheet, { shade });
      p.rect(3.5, 10 + hy, 17, 9, sheet);
      for (const x of [5.5, 10, 14.5, 19]) p.shaded(x, 19 + hy, 2.4, 2.4, sheet, { shade });
      for (const x of [7.75, 12.25, 16.75]) p.ellipse(x, 21 + hy, 1.4, 1.6, TRANSPARENT);
      p.shaded(2.5, 13 + hy, 2, 1.6, sheet, { shade });
      p.shaded(21.5, 12 + hy, 2, 1.6, sheet, { shade });
    },
    face: { cx: 12, eyeY: 9.5, gap: 4, mouthY: 13.5, mouth: 'open' },
  },
  snowman: {
    draw(p, hy) {
      const snow = c('#f4f8ff');
      const shade = c('#c9d8f4');
      const twig = c('#7a5a3a');
      p.line(5, 16, 1, 12, twig);
      p.line(2, 13, 1, 15, twig);
      p.line(19, 16, 23, 12, twig);
      p.line(22, 13, 23, 15, twig);
      p.shaded(12, 18.5, 8.5, 5.5, snow, { shade });
      p.shaded(12, 9 + hy, 7, 6.5, snow, { shade });
      const scarf = c('#ff5a7a');
      p.rect(5.5, 14 + hy, 13, 2, scarf);
      p.rect(14.5, 15 + hy, 2.5, 5, scarf);
      p.rect(14.5, 19 + hy, 2.5, 1, c('#ffd34a'));
      for (const y of [18.5, 21]) p.dot(11.5, y, c('#4a4060'));
      p.polygon([[11.5, 10.5 + hy], [11.5, 12 + hy], [15, 11.5 + hy]], c('#ff9a3c'));
    },
    face: { cx: 12, eyeY: 7.5, gap: 4, mouthY: 12.5, mouth: 'none' },
  },
  teapot: {
    draw(p, hy) {
      const china = c('#8fdcc8');
      p.shaded(3.5, 14 + hy, 3.2, 4.4, china);
      p.ellipse(3.5, 14 + hy, 1.4, 2.4, TRANSPARENT);
      p.polygon([[17, 15 + hy], [21, 13.5 + hy], [23, 8.5 + hy], [24, 9.5 + hy], [22, 17 + hy], [18, 19 + hy]], china);
      p.shaded(12, 15.5 + hy, 8.5, 7.5, china);
      p.rect(5, 22 + hy, 14, 1.5, darken(china, 0.25));
      p.shaded(12, 8 + hy, 5.5, 2, lighten(china, 0.2));
      p.shaded(12, 5.5 + hy, 1.6, 1.6, c('#ffd34a'));
      for (const [x, y] of [[6.5, 19], [17, 19.5], [9, 21]]) p.dot(x, y + hy, c('#ff8fb1'));
    },
    face: { cx: 12, eyeY: 13, gap: 4, mouthY: 17 },
  },
};

export const GIZMO_SPECS = SPECS;

export function drawGizmo(kind, frame = 'idle', unit = 1) {
  const spec = SPECS[kind];
  if (!spec) throw new Error(`Unknown gizmo: ${kind}`);
  return drawSpecSprite(spec, frame, unit);
}
