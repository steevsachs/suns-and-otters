import { Painter, PixelBuffer, TRANSPARENT, darken, hex, lighten } from '../pixel.js';
import { drawFace, WHITE, EYE } from './face.js';

const c = hex;

export function canvasFor(width, height, draw, { outline = true, unit = 1 } = {}) {
  const buffer = new PixelBuffer(width * unit, height * unit);
  draw(new Painter(buffer, unit, 1, 1), buffer);
  return outline ? buffer.outline() : buffer;
}

export function fromRows(rows, palette) {
  const buffer = new PixelBuffer(rows[0].length, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (palette[ch] !== undefined) buffer.set(x, y, palette[ch]);
    });
  });
  return buffer;
}

export const SPRINKLE_COLORS = ['#ff6fae', '#6fc8ff', '#ffd84a', '#8ee07a', '#b98cff'].map(c);

export function drawCupcake() {
  return canvasFor(16, 17, (p) => {
    const wrapper = c('#5cc8d7');
    p.polygon([[2, 9], [14, 9], [12.5, 15.5], [3.5, 15.5]], wrapper);
    for (const x of [4.5, 7, 9.5, 12]) p.line(x, 10, x - (x - 8) * 0.15, 15, lighten(wrapper, 0.35));
    const frosting = c('#ff9ccf');
    p.shaded(8, 9, 6.6, 2.6, frosting);
    p.shaded(8, 6.8, 5.2, 2.5, frosting);
    p.shaded(8, 4.6, 3.6, 2.2, frosting);
    p.shaded(8, 1.8, 1.9, 1.9, c('#ff3b5c'));
    p.dot(7.5, 1, WHITE);
    p.dot(4, 8, SPRINKLE_COLORS[2]);
    p.dot(11, 7, SPRINKLE_COLORS[1]);
    p.dot(7, 5, SPRINKLE_COLORS[3]);
    p.dot(10, 9, SPRINKLE_COLORS[4]);
    p.dot(6, 12, EYE);
    p.dot(10, 12, EYE);
    p.dot(7.5, 13, c('#7a2940'));
    p.dot(8.5, 13, c('#7a2940'));
    p.dot(4.5, 13, c('#ff8fb1'));
    p.dot(11.5, 13, c('#ff8fb1'));
  });
}

export function drawSprinkle(colorIndex) {
  const color = SPRINKLE_COLORS[colorIndex % SPRINKLE_COLORS.length];
  return canvasFor(10, 10, (p) => {
    for (let t = 0; t <= 1; t += 0.1) p.circle(2 + t * 5, 7 - t * 5, 1.7, color);
    p.dot(3, 5, lighten(color, 0.6));
    p.dot(4, 4, lighten(color, 0.6));
    p.dot(5, 3, lighten(color, 0.6));
  });
}

export function drawShoe() {
  return canvasFor(15, 10, (p) => {
    const red = c('#ff5a5f');
    p.polygon([[0, 6.5], [0, 2], [4, 0.5], [7, 2.5], [12.5, 3.5], [14, 6.5]], red);
    p.shaded(11.5, 5, 2.6, 1.8, c('#fff2f2'));
    p.rect(0, 6, 14, 2, c('#f4f4f8'));
    p.rect(0, 7.5, 14, 1, c('#c9c9d9'));
    p.dot(4, 2, WHITE);
    p.dot(5, 3, WHITE);
    p.dot(6, 2.5, WHITE);
    p.rect(1, 3, 2, 3, darken(red, 0.15));
    p.dot(9, 4.5, c('#ffd34a'));
  });
}

export function drawThrownTomato() {
  return canvasFor(12, 12, (p) => {
    p.shaded(5, 6, 5, 4.6, c('#ff4545'));
    p.polygon([[2.5, 2], [5, 0.5], [7.5, 2], [5, 3]], c('#62c04c'));
    p.dot(3, 5, WHITE);
  });
}

export function drawHeart(filled = true) {
  const rows = [
    '.oo.oo.',
    'ohhoppo',
    'ohppppo',
    'oppppso',
    '.oppso.',
    '..oso..',
    '...o...',
  ];
  return fromRows(
    rows,
    filled
      ? { o: c('#7a1f3d'), p: c('#ff4d7e'), h: c('#ffc2d4'), s: c('#d92f62') }
      : { o: c('#5a4a66'), p: c('#3b3046'), h: c('#4c4060'), s: c('#332a40') },
  );
}

export function drawStar(color = '#ffe14a') {
  const rows = [
    '....o....',
    '...oyo...',
    '...oyo...',
    'oooowoooo',
    'oyyywyyyo',
    '.oyyyyyo.',
    '..oyyyo..',
    '.oyyoyyo.',
    '.oyo.oyo.',
    '.oo...oo.',
  ];
  return fromRows(rows, { o: darken(c(color), 0.5), y: c(color), w: lighten(c(color), 0.6) });
}

export function drawSparkle(color = '#ffffff') {
  return fromRows(['..y..', '..y..', 'yyyyy', '..y..', '..y..'], { y: c(color) });
}

export const GEM_COLORS = ['#5fd4ff', '#6dff9a', '#ff7ad9', '#ffd34a'];

export function drawGem(colorIndex) {
  const color = c(GEM_COLORS[colorIndex % GEM_COLORS.length]);
  return canvasFor(8, 10, (p) => {
    p.polygon([[0, 3], [3, 0], [6, 3], [3, 8]], color);
    p.polygon([[0, 3], [3, 0], [3, 3]], lighten(color, 0.55));
    p.polygon([[3, 3], [6, 3], [3, 8]], darken(color, 0.25));
  });
}

export function drawFishShot() {
  return canvasFor(9, 7, (p) => {
    const blue = c('#8fd0ff');
    p.shaded(3, 2.5, 3.2, 2.2, blue);
    p.polygon([[5.5, 2.5], [8, 0], [8, 5]], c('#5fb0f0'));
    p.dot(1.5, 2, EYE);
  });
}

export function drawShellShot() {
  return canvasFor(8, 7, (p) => {
    const pink = c('#ffb3cf');
    p.shaded(3, 3.5, 3.2, 3.2, pink);
    p.rect(-1, 4.2, 9, 3, TRANSPARENT);
    p.rect(2, 4, 3, 1.5, darken(pink, 0.2));
    p.line(3, 0.5, 3, 3.5, darken(pink, 0.2));
    p.line(1, 2, 2, 3.5, darken(pink, 0.2));
    p.line(5, 2, 4, 3.5, darken(pink, 0.2));
  });
}

export function drawCoin() {
  const rows = [
    '..oooo..',
    '.ohhggo.',
    'ohgyyggo',
    'ohgyyggo',
    'oggyygso',
    'oggyygso',
    '.ogssso.',
    '..oooo..',
  ];
  return fromRows(rows, { o: c('#8a5a10'), h: c('#fff6b8'), g: c('#ffd34a'), y: c('#fff09a'), s: c('#e0a020') });
}

export function drawCrown(unit = 1) {
  return canvasFor(14, 9, (p) => {
    const gold = c('#ffd34a');
    p.polygon([[0, 7], [0, 1], [3.5, 4], [6, 0], [8.5, 4], [12, 1], [12, 7]], gold);
    p.rect(0, 6, 12, 1.5, darken(gold, 0.2));
    p.dot(6, 3.5, c('#ff4d7e'));
    p.dot(2.5, 5, c('#5fd4ff'));
    p.dot(9.5, 5, c('#6dff9a'));
    p.dot(1, 2.5, lighten(gold, 0.6));
  }, { unit });
}

export function drawMustache(unit = 1) {
  return canvasFor(14, 5, (p) => {
    const brown = c('#5a3424');
    p.ellipse(4, 2, 3.5, 1.4, brown);
    p.ellipse(9, 2, 3.5, 1.4, brown);
    p.dot(0, 1, brown);
    p.dot(12.5, 1, brown);
  }, { unit, outline: false });
}

export function drawSmallMustache() {
  return fromRows(['o.........o', 'oo.ooooo.oo', '.ooooooooo.'], { o: c('#5a3424') });
}

export function drawSun(frame = 'idle', unit = 1) {
  return canvasFor(42, 42, (p) => {
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + (frame === 'bob' ? Math.PI / 12 : 0);
      const tipX = 20 + Math.cos(angle) * 20;
      const tipY = 20 + Math.sin(angle) * 20;
      const side = 0.22;
      p.polygon(
        [
          [20 + Math.cos(angle - side) * 12, 20 + Math.sin(angle - side) * 12],
          [tipX, tipY],
          [20 + Math.cos(angle + side) * 12, 20 + Math.sin(angle + side) * 12],
        ],
        c(i % 2 ? '#ffb347' : '#ffe27a'),
      );
    }
    p.shaded(20, 20, 13, 13, c('#ffd84d'), { light: c('#fff6b8') });
    drawFace(p, { cx: 20, eyeY: 17, gap: 6, mouthY: 23, mouth: 'open', frame: frame === 'bob' ? 'happy' : frame, bigEyes: true });
  }, { unit });
}

export function drawCloudPuff(size = 10) {
  return canvasFor(size + 2, size + 2, (p) => {
    const white = c('#ffffff');
    const r = size / 4;
    p.circle(size / 2, size / 2 + r * 0.3, r * 1.4, white);
    p.circle(size / 2 - r, size / 2 + r * 0.6, r, white);
    p.circle(size / 2 + r, size / 2 + r * 0.6, r, white);
    p.circle(size / 2 - r * 0.4, size / 2 - r * 0.6, r, white);
  }, { outline: false });
}

export function drawSplat() {
  return canvasFor(14, 12, (p) => {
    const red = c('#ff4545');
    p.ellipse(6, 5, 4.5, 3.6, red);
    for (const [x, y, r] of [[1, 1, 1.4], [11, 2, 1.2], [12, 8, 1.4], [1, 9, 1.1], [6, 10.5, 1]]) p.circle(x, y, r, red);
    p.dot(4, 3, lighten(red, 0.5));
  });
}

export function drawPauseIcon() {
  return fromRows(
    ['oooooooooo', 'owwwwwwwwo', 'owwbwwbwwo', 'owwbwwbwwo', 'owwbwwbwwo', 'owwbwwbwwo', 'owwwwwwwwo', 'oooooooooo'],
    { o: c('#7a2f5a'), w: c('#fff4fa'), b: c('#ff5f9e') },
  );
}
