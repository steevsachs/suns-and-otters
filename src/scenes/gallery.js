import { drawText } from '../render/text.js';
import { STAGES } from '../logic/stages.js';
import { THROWABLES } from '../render/sprites/throwables.js';
import { CHARACTERS } from '../logic/characters.js';

const BOSSES_PER_PAGE = 9;
const ENEMIES_PER_PAGE = 25;
const CHARACTERS_PER_PAGE = 36;
const THROWABLES_PER_PAGE = 30;
const THROWABLE_IDS = ['shoe', 'tomato', ...Object.keys(THROWABLES)];

const pagesOf = (name, count, perPage) => Array.from({ length: Math.ceil(count / perPage) }, (_, i) => `${name}${i + 1}`);
const pageNumber = (name, prefix) => Number(name.slice(prefix.length)) - 1;

export function createGalleryScene(app, { page = 0 } = {}) {
  const enemyKinds = Object.keys(app.atlas.enemies);
  const PAGES = [
    ...pagesOf('enemies', enemyKinds.length, ENEMIES_PER_PAGE),
    'heroes',
    ...pagesOf('characters', CHARACTERS.length, CHARACTERS_PER_PAGE),
    ...pagesOf('bosses', STAGES.length, BOSSES_PER_PAGE),
    'items',
    ...pagesOf('throwables', THROWABLE_IDS.length, THROWABLES_PER_PAGE),
  ];
  const pageArg = app.params.page ?? page;
  const numericPage = Number(pageArg);
  let pageIndex = PAGES.includes(pageArg) ? PAGES.indexOf(pageArg) : Number.isInteger(numericPage) ? numericPage % PAGES.length : 0;
  let time = 0;
  const bossKinds = STAGES.map((s) => s.boss.kind);

  const drawGrid = (ctx, sprites, columns, cell, scale, top = 20) => {
    sprites.forEach(([label, sprite], i) => {
      const x = (i % columns) * cell + 4;
      const y = top + Math.floor(i / columns) * (cell + 8);
      ctx.fillStyle = '#e8dff0';
      ctx.fillRect(x, y, cell - 4, cell - 4);
      ctx.drawImage(sprite, x + (cell - 4 - sprite.width * scale) / 2, y + (cell - 4 - sprite.height * scale) / 2, sprite.width * scale, sprite.height * scale);
      drawText(ctx, label, x + (cell - 4) / 2, y + cell - 2, { style: 'soft' });
    });
  };

  return {
    update(dt) {
      time += dt;
    },
    draw(ctx) {
      ctx.fillStyle = '#3b2f5a';
      ctx.fillRect(0, 0, app.width, app.height);
      const name = PAGES[pageIndex];
      drawText(ctx, `GALLERY: ${name.toUpperCase()} (TAP)`, app.width / 2, 4);
      const frame = ['idle', 'bob', 'blink', 'ouch', 'happy'][Math.floor(time) % 5];
      if (name.startsWith('enemies')) {
        const start = pageNumber(name, 'enemies') * ENEMIES_PER_PAGE;
        drawGrid(ctx, enemyKinds.slice(start, start + ENEMIES_PER_PAGE).map((k) => [k.slice(0, 7), app.atlas.enemies[k][frame]]), 5, 47, 1);
      } else if (name === 'heroes') {
        const sprites = [];
        for (const kind of ['cat', 'otter']) for (const f of ['idle', 'bob', 'blink', 'ouch', 'happy']) sprites.push([`${kind} ${f}`.slice(0, 9), app.atlas.heroes[kind][f]]);
        drawGrid(ctx, sprites, 3, 80, 2);
      } else if (name.startsWith('characters')) {
        const start = pageNumber(name, 'characters') * CHARACTERS_PER_PAGE;
        drawGrid(ctx, CHARACTERS.slice(start, start + CHARACTERS_PER_PAGE).map((c) => [c.id.slice(0, 7), app.atlas.hero(c.kind)[frame]]), 6, 39, 1);
      } else if (name.startsWith('bosses')) {
        const page = pageNumber(name, 'bosses');
        const kinds = bossKinds.slice(page * BOSSES_PER_PAGE, (page + 1) * BOSSES_PER_PAGE);
        drawGrid(ctx, kinds.map((k) => [k, app.atlas.boss(k)[frame]]), 3, 79, 1, 14);
      } else if (name.startsWith('throwables')) {
        const turn = Math.floor(time * 4) % 16;
        const start = pageNumber(name, 'throwables') * THROWABLES_PER_PAGE;
        drawGrid(ctx, THROWABLE_IDS.slice(start, start + THROWABLES_PER_PAGE).map((id) => [id.slice(0, 6), app.atlas.items[id][turn]]), 6, 39, 2);
      } else {
        const items = app.atlas.items;
        drawGrid(
          ctx,
          [
            ['cupcake', items.cupcake],
            ...items.sprinkles.map((s, i) => [`spr${i}`, s]),
            ['shoe', items.shoe[0]],
            ['shoe45', items.shoe[2]],
            ['tomato', items.tomato[0]],
            ['heart', items.heart],
            ['empty', items.heartEmpty],
            ['star', items.star],
            ['starPink', items.starPink],
            ['starBlue', items.starBlue],
            ...items.gems.map((g, i) => [`gem${i}`, g]),
            ['fish', items.fish],
            ['shell', items.shell],
            ['puff', items.puff],
            ['splat', items.splat],
            ['sun', items.sun.idle],
            ['pause', items.pause],
          ],
          5,
          48,
          2,
        );
      }
    },
    pointerUp() {
      pageIndex = (pageIndex + 1) % PAGES.length;
    },
  };
}
