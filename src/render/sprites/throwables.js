import { TRANSPARENT, darken, hex, lighten } from '../pixel.js';
import { WHITE, EYE } from './face.js';
import { canvasFor } from './items.js';

const c = hex;

const sprite = (width, height, glow, draw) => ({ glow, draw: () => canvasFor(width, height, draw) });

const leafPair = (p, x, y, color) => {
  p.ellipse(x - 1.5, y, 1.6, 1, color);
  p.ellipse(x + 1.5, y, 1.6, 1, color);
};

export const THROWABLES = {
  clover: sprite(12, 12, '#7aff8a', (p) => {
    const green = c('#4fc25a');
    for (const [x, y] of [[3, 3], [7, 3], [3, 7], [7, 7]]) p.shaded(x, y, 2.4, 2.4, green);
    p.line(5, 5, 8.5, 9.5, darken(green, 0.3));
    p.dot(2.5, 2.5, lighten(green, 0.5));
  }),
  acorn: sprite(10, 12, '#ffb060', (p) => {
    p.shaded(4, 6.5, 3.2, 3.6, c('#d98a3c'));
    p.ellipse(4, 3.5, 4, 2, c('#7a4a26'));
    p.rect(3.5, 0, 1, 2, c('#5a3418'));
    p.dot(2.5, 6, c('#ffd8a8'));
  }),
  lilypad: sprite(12, 11, '#7affc0', (p) => {
    const green = c('#3fb878');
    p.shaded(5, 5, 4.6, 4, green);
    p.polygon([[5, 5], [10, 2.5], [10, 6.5]], TRANSPARENT);
    p.circle(7.5, 3.5, 1.3, c('#ff9ad0'));
    p.dot(7.5, 3.5, WHITE);
  }),
  gourd: sprite(11, 11, '#ffa040', (p) => {
    const orange = c('#ff9a30');
    p.shaded(3, 6, 2.4, 3.4, orange);
    p.shaded(7, 6, 2.4, 3.4, orange);
    p.shaded(5, 6, 2.4, 3.6, lighten(orange, 0.1));
    p.rect(4.5, 1, 1, 2, c('#5a8a2a'));
    p.dot(4, 4.5, c('#ffe0a0'));
  }),
  sunflower: sprite(12, 12, '#ffe060', (p) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.circle(5 + Math.cos(a) * 3.2, 5 + Math.sin(a) * 3.2, 1.6, c('#ffd02a'));
    }
    p.shaded(5, 5, 2.2, 2.2, c('#7a4a22'));
    p.dot(4, 4, c('#b07a4a'));
  }),
  pinecone: sprite(10, 13, '#c08050', (p) => {
    const brown = c('#a8683a');
    p.shaded(4, 6, 3.4, 5, brown);
    for (const y of [3, 5.5, 8]) p.line(1.5, y, 6.5, y + 1, darken(brown, 0.35));
    p.dot(2.5, 3.5, lighten(brown, 0.4));
  }),
  dango: sprite(8, 15, '#ffb0e0', (p) => {
    p.line(3.5, 0, 3.5, 13, c('#c89a5a'));
    p.shaded(3.5, 3, 2.6, 2.4, c('#ff9cc8'));
    p.shaded(3.5, 6.6, 2.6, 2.4, c('#fff6f0'));
    p.shaded(3.5, 10.2, 2.6, 2.4, c('#9ad870'));
  }),
  moon: sprite(11, 12, '#fff2a0', (p) => {
    const gold = c('#ffe070');
    p.shaded(5, 5, 4.4, 4.8, gold);
    p.ellipse(7.5, 3.8, 3.6, 4.2, TRANSPARENT);
    p.dot(2.5, 5, EYE);
    p.dot(2.5, 7.5, c('#ff9ab8'));
  }),
  snowball: sprite(11, 11, '#c0f0ff', (p) => {
    p.shaded(4.5, 4.5, 4.2, 4.2, c('#f4fbff'));
    p.dot(3, 3, WHITE);
    p.dot(6, 6, c('#b8d8f0'));
    p.dot(5, 7, c('#b8d8f0'));
  }),
  lollipop: sprite(10, 15, '#ff8fd0', (p) => {
    p.rect(3.5, 7, 1, 7, c('#f4f4f8'));
    p.shaded(4, 4, 3.8, 3.8, c('#ff6fae'));
    p.circle(4, 4, 2.2, c('#ffd0e8'));
    p.circle(4, 4, 1, c('#ff6fae'));
  }),
  starfish: sprite(12, 12, '#ffa070', (p) => {
    const coral = c('#ff8a5a');
    const points = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 2 : 4.8;
      points.push([5 + Math.cos(a) * r, 5.2 + Math.sin(a) * r]);
    }
    p.polygon(points, coral);
    p.dot(5, 5, c('#ffe0c0'));
    p.dot(4, 3, lighten(coral, 0.4));
  }),
  wateringcan: sprite(14, 10, '#80d0ff', (p) => {
    const blue = c('#5aaee8');
    p.rect(3, 2, 6, 6, blue);
    p.polygon([[9, 4], [12.5, 1], [12.5, 2.5], [9, 6]], blue);
    p.rect(0, 3, 2, 3, darken(blue, 0.2));
    p.rect(4, 1, 4, 1, darken(blue, 0.25));
    p.rect(4, 3, 1, 3, lighten(blue, 0.4));
  }),
  honeypot: sprite(12, 12, '#ffc040', (p) => {
    p.shaded(5, 6.5, 4.4, 3.8, c('#d8902a'));
    p.rect(1.5, 1.5, 7, 2, c('#ffc83a'));
    p.polygon([[2, 3], [8, 3], [7, 5], [5.5, 4], [4, 5.5], [3, 4]], c('#ffd84a'));
    p.dot(3, 6, c('#ffe0a0'));
  }),
  dumpling: sprite(12, 10, '#fff0d0', (p) => {
    p.shaded(5, 5, 4.8, 3.4, c('#fff6e8'));
    for (const x of [3, 5, 7]) p.line(x, 2, 5, 3.5, c('#e8d0b0'));
    p.dot(3, 5, EYE);
    p.dot(7, 5, EYE);
    p.dot(5, 6, c('#ff9ab8'));
  }),
  cartridge: sprite(11, 12, '#b0a0ff', (p) => {
    const gray = c('#9a96b0');
    p.rect(0.5, 0.5, 8.5, 10, gray);
    p.rect(1.5, 1.5, 6.5, 5, c('#ff6fae'));
    p.rect(2.5, 2.5, 4.5, 2, c('#ffe070'));
    p.rect(2, 8, 5.5, 1.5, darken(gray, 0.3));
  }),
  rubberduck: sprite(12, 11, '#fff070', (p) => {
    const yellow = c('#ffd83a');
    p.shaded(5.5, 6.5, 4.4, 3, yellow);
    p.shaded(3.5, 3.5, 2.6, 2.4, yellow);
    p.rect(0, 3.5, 1.8, 1.2, c('#ff8a2a'));
    p.dot(3, 3, EYE);
  }),
  toadstool: sprite(12, 11, '#ff7070', (p) => {
    p.rect(4, 5, 3, 4, c('#fff4e0'));
    p.shaded(5.5, 4, 5, 3.4, c('#ff4a4a'));
    p.rect(0.5, 4, 10, 1, c('#ffd0d0'));
    for (const [x, y] of [[3, 2.5], [7, 2], [5.5, 3.5]]) p.dot(x, y, WHITE);
  }),
  apple: sprite(11, 12, '#ff6060', (p) => {
    p.shaded(3.5, 6, 3.2, 4, c('#ff3b4a'));
    p.shaded(6.5, 6, 3.2, 4, c('#ff3b4a'));
    p.line(5, 0.5, 5, 2.5, c('#6a3a1a'));
    p.ellipse(7, 1.5, 1.8, 1, c('#5ac04a'));
    p.dot(2.5, 4.5, WHITE);
  }),
  icecube: sprite(10, 10, '#a0f0ff', (p) => {
    const ice = c('#bdefff');
    p.rect(0.5, 0.5, 8, 8, ice);
    p.rect(0.5, 0.5, 8, 1.5, lighten(ice, 0.5));
    p.line(2, 3, 4, 3, WHITE);
    p.rect(6.5, 2, 2, 6.5, darken(ice, 0.15));
  }),
  cactus: sprite(11, 13, '#80e070', (p) => {
    const green = c('#4ab85a');
    p.shaded(5, 6, 2.2, 5.4, green);
    p.shaded(1.8, 5, 1.2, 2.2, green);
    p.shaded(8.2, 4, 1.2, 2.2, green);
    p.circle(5, 1, 1, c('#ff6fae'));
    for (const y of [4, 7, 10]) p.dot(5, y, lighten(green, 0.5));
  }),
  crystal: sprite(9, 13, '#d0a0ff', (p) => {
    const violet = c('#b07aff');
    p.polygon([[3.5, 0], [7, 4], [5.5, 11], [1.5, 11], [0, 4]], violet);
    p.polygon([[3.5, 0], [3.5, 11], [1.5, 11], [0, 4]], lighten(violet, 0.35));
    p.dot(2, 3, WHITE);
  }),
  umbrella: sprite(13, 13, '#ff90c0', (p) => {
    const pink = c('#ff6fae');
    p.shaded(5.5, 4.5, 5.2, 4, pink);
    p.rect(-1, 4.5, 14, 6, TRANSPARENT);
    for (const x of [2, 5.5, 9]) p.circle(x, 4.5, 1.6, lighten(pink, 0.3));
    p.line(5.5, 4, 5.5, 10, c('#6a4a5a'));
    p.line(5.5, 10, 4, 11, c('#6a4a5a'));
  }),
  anchor: sprite(11, 12, '#a0c0e0', (p) => {
    const steel = c('#7a8aa8');
    p.circle(4.5, 1.5, 1.3, steel);
    p.rect(4, 2, 1, 8, steel);
    p.rect(2, 3.5, 5, 1, steel);
    p.polygon([[0.5, 7], [4.5, 10.5], [8.5, 7], [7.5, 9.5], [4.5, 11], [1.5, 9.5]], steel);
    p.dot(4, 3, lighten(steel, 0.5));
  }),
  popcorn: sprite(11, 12, '#fff0a0', (p) => {
    p.polygon([[1, 5], [9, 5], [8, 11], [2, 11]], c('#ff5a6a'));
    for (const x of [3, 5, 7]) p.line(x, 5.5, x - 0.3, 10.5, WHITE);
    for (const [x, y] of [[2.5, 3.5], [5, 2.5], [7.5, 3.5], [4, 4.5], [6.5, 4.5]]) p.circle(x, y, 1.5, c('#fff8e0'));
  }),
  planet: sprite(14, 11, '#a0b0ff', (p) => {
    p.shaded(6, 5, 3.8, 3.8, c('#9a7aff'));
    p.ellipse(6, 5.5, 6.2, 1.3, c('#ffd06a'));
    p.ellipse(6, 5.1, 3.6, 0.6, c('#9a7aff'));
    p.dot(4.5, 3, WHITE);
  }),
  lightning: sprite(9, 13, '#fff070', (p) => {
    p.polygon([[4, 0], [7, 0], [4.5, 5], [7, 5], [1.5, 11.5], [3, 6.5], [0.5, 6.5]], c('#ffe03a'));
    p.dot(4.5, 1.5, WHITE);
  }),
  mudball: sprite(11, 11, '#a08050', (p) => {
    const mud = c('#7a5a3a');
    p.shaded(4.5, 5, 4.2, 4, mud);
    p.circle(6, 3, 1.3, c('#5ab04a'));
    p.dot(2.5, 6.5, darken(mud, 0.3));
    p.dot(3, 3, lighten(mud, 0.4));
  }),
  lantern: sprite(10, 13, '#ff8060', (p) => {
    p.rect(3, 0, 3, 1.5, c('#5a3a2a'));
    p.shaded(4.5, 6, 3.8, 4.4, c('#ff5a4a'));
    p.shaded(4.5, 6, 2, 3.4, c('#ffb070'));
    p.rect(3, 10.5, 3, 1.5, c('#5a3a2a'));
    p.line(4.5, 2, 4.5, 10, darken(c('#ff5a4a'), 0.2));
  }),
  snowflake: sprite(13, 13, '#c0e8ff', (p) => {
    const ice = c('#d8f2ff');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      p.line(5.5 - Math.cos(a) * 5, 5.5 - Math.sin(a) * 5, 5.5 + Math.cos(a) * 5, 5.5 + Math.sin(a) * 5, ice);
    }
    p.circle(5.5, 5.5, 1.4, WHITE);
    leafPair(p, 5.5, 1.5, ice);
    leafPair(p, 5.5, 9.5, ice);
  }),
  ketchup: sprite(9, 14, '#ff5050', (p) => {
    p.rect(2.5, 0, 2, 2, c('#f4f4f8'));
    p.rect(1, 2, 5, 1.5, c('#f4f4f8'));
    p.shaded(3.5, 7.5, 3.2, 4.8, c('#e8303a'));
    p.rect(1.5, 6, 4, 2.5, c('#fff4e0'));
    p.dot(3, 7, c('#e8303a'));
  }),
  pollen: sprite(12, 12, '#fff070', (p) => {
    const yellow = c('#ffe866');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      p.dot(4.5 + Math.cos(a) * 4.4, 4.5 + Math.sin(a) * 4.4, lighten(yellow, 0.3));
    }
    p.shaded(5, 5, 3.8, 3.8, yellow);
    for (const [x, y] of [[3, 4.5], [5.5, 3], [6, 6], [3.5, 7], [7.5, 4]]) p.dot(x, y, c('#f0a82a'));
    p.dot(3, 2.5, WHITE);
  }),
  egg: sprite(9, 11, '#fff8e0', (p) => {
    p.shaded(3.5, 5, 3.4, 4.4, c('#fff8ec'), { shade: c('#e8d8c0') });
    p.dot(2, 3, WHITE);
    p.dot(5, 7, c('#f0dcc0'));
  }),
  lotus: sprite(13, 10, '#ffa0e0', (p) => {
    const pink = c('#ff9ad0');
    p.ellipse(1.8, 5.5, 2, 1.4, darken(pink, 0.1));
    p.ellipse(9.2, 5.5, 2, 1.4, darken(pink, 0.1));
    p.polygon([[3, 7], [2, 3], [4.5, 4.5]], pink);
    p.polygon([[8, 7], [9, 3], [6.5, 4.5]], pink);
    p.polygon([[3.5, 7], [5.5, 0], [7.5, 7]], lighten(pink, 0.3));
    p.rect(2, 6.5, 7, 1.5, c('#3fb878'));
    p.dot(5.5, 3, WHITE);
  }),
  lemonade: sprite(10, 14, '#fff080', (p) => {
    p.line(5, 0, 6.5, 0, c('#ff6fae'));
    p.line(5, 0, 5, 5, c('#ff6fae'));
    p.rect(1, 3, 6, 9, c('#e8f6ff'));
    p.rect(1.5, 5, 5, 6.5, c('#fff06a'));
    p.circle(1.5, 4.5, 1.4, c('#ffe03a'));
    p.dot(1.5, 4.5, c('#fff8c0'));
    p.rect(2, 6, 1, 4, WHITE);
  }),
  candycorn: sprite(11, 12, '#ffb040', (p) => {
    p.polygon([[0, 9], [3.5, 0], [5.5, 0], [9, 9]], c('#fff8ec'));
    p.polygon([[0, 9], [1.8, 4.5], [7.2, 4.5], [9, 9]], c('#ff9a2a'));
    p.ellipse(4.5, 9, 4.5, 1.5, c('#ffd83a'));
    p.rect(0.8, 7, 7.4, 2, c('#ffd83a'));
    p.line(2, 6, 2.8, 4, c('#ffd0a0'));
  }),
  teacup: sprite(14, 10, '#ffd0e0', (p) => {
    const china = c('#f8f4ff');
    p.ellipse(5.5, 7.5, 5.5, 1.2, c('#c8d8ff'));
    p.circle(10, 3.5, 1.8, china);
    p.circle(10, 3.5, 0.8, TRANSPARENT);
    p.shaded(5.5, 2, 4.5, 4.8, china, { shade: c('#dcd4f0') });
    p.rect(0, -3, 12, 4, TRANSPARENT);
    p.ellipse(5.5, 1, 4.5, 0.8, c('#a86a3a'));
    p.dot(4.5, 3.5, c('#ff8ab8'));
    p.dot(6.5, 3.5, c('#ff8ab8'));
    p.dot(5.5, 4.5, c('#ff8ab8'));
  }),
  bananapeel: sprite(13, 11, '#fff070', (p) => {
    const yellow = c('#ffe03a');
    p.rect(5, 0, 2, 2, c('#7a5a2a'));
    p.shaded(6, 4, 2, 2.6, c('#fff6d0'));
    p.polygon([[5, 3], [1, 9], [0, 7], [4.5, 2.5]], yellow);
    p.polygon([[7, 3], [11, 9], [12, 7], [7.5, 2.5]], yellow);
    p.polygon([[5.2, 4], [6, 9.5], [7, 9.5], [6.8, 4]], darken(yellow, 0.1));
    p.dot(5.5, 3, WHITE);
  }),
  leaf: sprite(12, 12, '#90ff80', (p) => {
    const green = c('#5ac04a');
    p.polygon([[1, 10], [2, 4], [6, 1], [10, 0], [9, 5], [6, 9]], green);
    p.polygon([[1, 10], [2, 4], [6, 1], [10, 0]], lighten(green, 0.25));
    p.line(0, 10, 9, 1, darken(green, 0.3));
    p.line(4, 6, 2.5, 4, darken(green, 0.3));
    p.line(6, 4, 6, 1.5, darken(green, 0.3));
  }),
  beachball: sprite(11, 11, '#ff9ad0', (p, buffer) => {
    const bands = [c('#ff4a5a'), c('#fff8f0'), c('#3a9aff'), c('#ffd83a')];
    buffer.forEllipse(5.5, 5.5, 4.6, 4.6, (x, y, nx, ny) => {
      const longitude = nx / Math.sqrt(Math.max(0.05, 1 - ny * ny));
      const band = bands[Math.min(3, Math.floor((longitude + 1) * 2))];
      buffer.set(x, y, nx * 0.55 + ny * 0.85 > 0.55 ? darken(band, 0.2) : band);
    });
    p.circle(4.5, 0.8, 1.3, WHITE);
    p.dot(2.5, 3, WHITE);
  }),
  gear: sprite(12, 12, '#c0d0ff', (p) => {
    const steel = c('#9aa8c8');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.circle(5 + Math.cos(a) * 4.1, 5 + Math.sin(a) * 4.1, 1, steel);
    }
    p.shaded(5, 5, 3.8, 3.8, steel);
    p.circle(5, 5, 1.4, TRANSPARENT);
    p.dot(3, 3, lighten(steel, 0.6));
  }),
  cheese: sprite(13, 10, '#ffe060', (p) => {
    const gold = c('#ffd040');
    p.polygon([[0, 3.5], [11, 0], [11, 8], [0, 8]], gold);
    p.polygon([[0, 3.5], [11, 0], [11, 2], [0, 4.5]], lighten(gold, 0.45));
    for (const [x, y, r] of [[3, 6, 1.1], [7.5, 4.5, 1.3], [9.5, 7, 0.8]]) p.circle(x, y, r, darken(gold, 0.25));
  }),
  taco: sprite(13, 10, '#ffc060', (p) => {
    p.circle(3, 3.5, 1.6, c('#5ac04a'));
    p.circle(6, 2.5, 1.6, c('#ff4a4a'));
    p.circle(9, 3.5, 1.6, c('#5ac04a'));
    p.circle(4.5, 3, 1, c('#ffd83a'));
    p.shaded(5.5, 8.5, 5.5, 5, c('#f0b84a'));
    p.rect(-1, 8.5, 14, 6, TRANSPARENT);
    p.dot(2, 6, c('#fff0b0'));
  }),
  hibiscus: sprite(12, 12, '#ff7090', (p) => {
    const red = c('#ff4a6a');
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      p.shaded(5 + Math.cos(a) * 2.8, 5 + Math.sin(a) * 2.8, 2.4, 2.4, red);
    }
    p.circle(5, 5, 1.4, darken(red, 0.3));
    p.line(5, 5, 8, 2, c('#ffe03a'));
    p.dot(8, 2, c('#fff6a0'));
  }),
  pillow: sprite(13, 10, '#e0d0ff', (p) => {
    const lilac = c('#e8dcff');
    p.polygon([[0, 0], [5.5, 1], [11, 0], [10, 4], [11, 8], [5.5, 7], [0, 8], [1, 4]], lilac);
    p.shaded(5.5, 4, 4.4, 2.8, lilac, { shade: darken(lilac, 0.12) });
    p.dot(2, 2, WHITE);
    p.dot(5.5, 4, c('#b8a0e8'));
  }),
  bubble: sprite(11, 11, '#a0f0ff', (p) => {
    p.circle(4.5, 4.5, 4.4, c('#9ae8ff'));
    p.circle(4.5, 4.5, 3.4, c('#dcf8ff'));
    p.ellipse(6, 6, 2, 2, c('#f0d8ff'));
    p.circle(4.5, 4.5, 2.4, TRANSPARENT);
    p.ellipse(2.5, 2.5, 1, 1.3, WHITE);
    p.dot(6.5, 6.5, c('#ffd0f0'));
  }),
  milk: sprite(8, 13, '#f0f8ff', (p) => {
    p.rect(1.5, 0, 3, 1.5, c('#5aaee8'));
    p.rect(2, 1.5, 2, 2, c('#e8f4ff'));
    p.polygon([[2, 3.5], [4, 3.5], [6, 5.5], [6, 11], [0, 11], [0, 5.5]], c('#fbfdff'));
    p.rect(0, 7, 6, 2.5, c('#5aaee8'));
    p.rect(1, 5, 1, 5, WHITE);
  }),
  potion: sprite(11, 13, '#d080ff', (p) => {
    p.rect(3.5, 0, 2, 1.5, c('#b07a4a'));
    p.rect(3, 1.5, 3, 2.5, c('#d8ecff'));
    p.circle(4.5, 7.5, 4.2, c('#d8ecff'));
    p.shaded(4.5, 8, 3.4, 3.2, c('#a860ff'));
    p.rect(0, 4.5, 9, 1.5, TRANSPARENT);
    p.dot(3, 6, c('#e0c0ff'));
    p.dot(5.5, 8.5, c('#e0c0ff'));
    p.dot(2, 5, WHITE);
  }),
  coconut: sprite(11, 11, '#c09060', (p) => {
    const husk = c('#8a5a34');
    p.shaded(4.5, 4.5, 4.3, 4.3, husk);
    for (const [x, y] of [[3, 3], [6, 3], [4.5, 5]]) p.dot(x, y, darken(husk, 0.55));
    for (const [x, y] of [[1.5, 5.5], [7, 6.5], [2, 2], [5, 7.5], [7.5, 3.5]]) p.dot(x, y, lighten(husk, 0.25));
  }),
  mitten: sprite(11, 13, '#ff90b0', (p) => {
    const red = c('#ff5a7a');
    p.shaded(1, 5.4, 1.5, 2.2, red);
    p.ellipse(5.5, 4.5, 4, 5.2, TRANSPARENT);
    p.shaded(5.5, 4.5, 3.2, 4.4, red);
    p.rect(2, 8.5, 7, 3, c('#fff4f4'));
    p.rect(2, 9.5, 7, 1, c('#e8d8e8'));
    p.dot(5, 3, WHITE);
    p.dot(6.5, 5.5, WHITE);
  }),
  fireball: sprite(12, 13, '#ffa030', (p) => {
    p.polygon([[1, 7], [2, 2], [4, 5], [5.5, 0], [7, 5], [9, 2], [10, 7]], c('#ff5a1a'));
    p.circle(5.5, 7.5, 4.5, c('#ff5a1a'));
    p.polygon([[3, 7], [4, 4], [5.5, 2.5], [7, 4], [8, 7]], c('#ffa02a'));
    p.circle(5.5, 8, 3, c('#ffa02a'));
    p.circle(5.5, 8.5, 1.7, c('#fff27a'));
    p.dot(5.5, 8.5, WHITE);
  }),
  riceball: sprite(12, 11, '#f8fff0', (p) => {
    const rice = c('#fdfdf6');
    p.polygon([[5, 0], [10, 8.5], [0, 8.5]], rice);
    p.ellipse(5, 6.5, 4.6, 2.6, rice);
    p.rect(3, 5.5, 4, 3.6, c('#2e4a3a'));
    p.dot(4, 4, EYE);
    p.dot(6, 4, EYE);
    p.dot(2.5, 5, c('#ffb0c8'));
    p.dot(7.5, 5, c('#ffb0c8'));
  }),
  cottoncandy: sprite(11, 14, '#ffb0e8', (p) => {
    p.polygon([[3.5, 6], [5.5, 6], [4.8, 12], [4.2, 12]], c('#f4e8d8'));
    const pink = c('#ffb0dc');
    for (const [x, y, r] of [[2.5, 3, 2.4], [6.5, 3, 2.4], [4.5, 1.8, 2.2], [4.5, 4.5, 2.8], [1.6, 5, 1.4], [7.4, 5, 1.4]]) p.circle(x, y, r, pink);
    p.circle(6.6, 3.2, 1.3, c('#ffd0ec'));
    p.dot(2.5, 2, WHITE);
    p.dot(5, 6.5, darken(pink, 0.15));
  }),
  seed: sprite(9, 12, '#e0d0a0', (p) => {
    const shell = c('#3a3440');
    p.shaded(3.5, 6, 3.4, 4.6, shell, { light: c('#6a6474') });
    p.polygon([[1.5, 2], [3.5, -0.5], [5.5, 2]], shell);
    p.line(1.5, 4, 1.5, 8, c('#f4f0e8'));
    p.line(5.5, 4, 5.5, 8, c('#f4f0e8'));
    p.line(3.5, 2, 3.5, 9, c('#8a8494'));
  }),
  boomerang: sprite(13, 12, '#ffb060', (p) => {
    const wood = c('#e8963a');
    p.polygon([[0, 1], [3, 0], [6, 6], [3, 8]], wood);
    p.polygon([[3, 8], [6, 6], [11, 8], [11, 10.5]], wood);
    p.line(1, 1, 4, 6.5, c('#ff5a6a'));
    p.line(5, 7.5, 10, 9, c('#3a9aff'));
    p.dot(2, 0.5, c('#ffd8a8'));
  }),
  pearl: sprite(12, 10, '#ffe0f8', (p) => {
    const shell = c('#ffb8d0');
    p.ellipse(5, 6.5, 5.2, 2, shell);
    for (const x of [2, 5, 8]) p.line(x, 5, x, 8, darken(shell, 0.2));
    p.shaded(5, 3.5, 2.6, 2.6, c('#f4f0ff'), { shade: c('#d0c8f0') });
    p.dot(4, 2.5, WHITE);
  }),
  rose: sprite(10, 14, '#ff6080', (p) => {
    const green = c('#4fa850');
    p.line(4, 6, 4, 12, green);
    p.ellipse(6, 9, 1.6, 0.9, green);
    const red = c('#ff3a5a');
    p.shaded(4, 3.5, 3.6, 3.4, red);
    p.polygon([[0.5, 2], [2, 0], [4, 1.5], [6, 0], [7.5, 2]], red);
    p.line(2.5, 3, 4, 4.5, darken(red, 0.35));
    p.line(4, 4.5, 5.5, 2.5, darken(red, 0.35));
    p.dot(2, 3.5, lighten(red, 0.5));
  }),
  bell: sprite(11, 12, '#ffe060', (p) => {
    const gold = c('#ffc832');
    p.circle(4.5, 0.5, 1, darken(gold, 0.2));
    p.shaded(4.5, 4.5, 3.4, 3.6, gold);
    p.polygon([[1.1, 4.5], [7.9, 4.5], [9, 8.5], [0, 8.5]], gold);
    p.rect(0, 8, 9, 1, darken(gold, 0.2));
    p.circle(4.5, 9.5, 1.1, c('#c8781a'));
    p.rect(2, 3, 1, 4, c('#fff4b0'));
  }),
  feather: sprite(12, 13, '#a0e8ff', (p) => {
    const teal = c('#7ad8ff');
    p.polygon([[1, 10], [3, 5], [6, 2], [10, 0], [9, 4], [6, 8]], teal);
    p.polygon([[3, 5], [6, 2], [10, 0], [6.5, 4]], lighten(teal, 0.4));
    p.line(0, 11, 9, 1, c('#f4f8ff'));
    for (const [x, y] of [[3, 8.5], [6, 6]]) p.dot(x + 1, y, TRANSPARENT);
  }),
  macaron: sprite(12, 10, '#a0ffd0', (p) => {
    const mint = c('#8ae8c0');
    p.shaded(5, 2.6, 4.8, 2.4, mint);
    p.rect(0.5, 3.6, 9, 1.4, c('#fff4ec'));
    p.shaded(5, 6.2, 4.8, 2, darken(mint, 0.05));
    p.rect(0, 3.6, 10, 0.6, TRANSPARENT);
    p.dot(2.5, 1.5, WHITE);
  }),
  teddy: sprite(12, 13, '#ffc080', (p) => {
    const fur = c('#c8864a');
    p.shaded(5, 8.5, 3, 2.8, fur);
    p.circle(2, 1.5, 1.4, fur);
    p.circle(8, 1.5, 1.4, fur);
    p.shaded(5, 4, 3.4, 3, fur);
    p.circle(2, 1.5, 0.6, c('#ffb0a0'));
    p.circle(8, 1.5, 0.6, c('#ffb0a0'));
    p.ellipse(5, 5, 1.4, 1, c('#f0d0a0'));
    p.dot(5, 4.5, EYE);
    p.dot(3.5, 3, EYE);
    p.dot(6.5, 3, EYE);
    p.circle(5, 9, 1, c('#f0d0a0'));
  }),
};

export const THROWABLE_IDS = Object.keys(THROWABLES);
