import { drawText } from '../render/text.js';
import { Button, ButtonGroup, PANEL_THEMES, drawPanel } from '../render/ui.js';
import { Effects } from '../render/fx.js';
import { glowSprite, silhouette } from '../render/canvas.js';
import { CHARACTERS, crownEarned, isUnlocked, wearsCrown } from '../logic/characters.js';
import { characterPrice } from '../logic/coins.js';
import { bossMet, canBuyCharacter } from '../logic/storage.js';
import { menuBackdrop, updateBackdrop, drawBackdrop } from './backdrop.js';

const COLUMNS = 6;
const CELL_W = 38;
const CELL_H = 37;
const GRID_TOP = 26;
const INFO_HEIGHT = 34;
const ROWS_PER_PAGE = 6;
const PER_PAGE = COLUMNS * ROWS_PER_PAGE;
const PAGE_COUNT = Math.ceil(CHARACTERS.length / PER_PAGE);
const SHOT_NAMES = { fish: 'FISH TREAT SHOTS', shell: 'SEASHELL SHOTS', star: 'STAR SHOTS', starPink: 'PINK STAR SHOTS', starBlue: 'BLUE STAR SHOTS' };

export function createCharactersScene(app) {
  const backdrop = menuBackdrop(app, 'sakura');
  const effects = new Effects(app.atlas, app.width, app.height);
  let world = app.store.loadWorld();
  let focused = CHARACTERS.findIndex((c) => c.id === world.character);
  let time = 0;
  const gridLeft = Math.round((app.width - COLUMNS * CELL_W) / 2);
  let page = Math.floor(focused / PER_PAGE);
  const infoY = GRID_TOP + ROWS_PER_PAGE * CELL_H + 4;
  const doneButton = new Button({ id: 'done', label: 'DONE', x: app.width / 2 - 50, y: app.height - 26, w: 100, h: 20, theme: 'pink', textStyle: 'pink' });
  const actionButton = new Button({ id: 'action', label: '', x: app.width - 72, y: infoY + 8, w: 60, h: 18, theme: 'sun' });
  const prevButton = new Button({ id: 'prev', label: '<', x: 12, y: app.height - 26, w: 40, h: 20, theme: 'sky' });
  const nextButton = new Button({ id: 'next', label: '>', x: app.width - 52, y: app.height - 26, w: 40, h: 20, theme: 'sky' });
  const pageButtons = PAGE_COUNT > 1 ? [prevButton, nextButton] : [];
  const group = new ButtonGroup([doneButton]);

  const owns = (character) => isUnlocked(character, world);
  const met = (character) => character.unlockStage === null || bossMet(world, character.unlockStage);
  const beaten = (character) => world.cleared.includes(character.unlockStage);

  const actionFor = (character) => {
    if (!owns(character)) return beaten(character) ? { kind: 'buy', label: `BUY ${characterPrice(character)}`, enabled: canBuyCharacter(character, world) } : null;
    if (crownEarned(character, world.perfect)) return { kind: 'crown', label: wearsCrown(character.id, world) ? 'CROWN: ON' : 'CROWN: OFF', enabled: true };
    return null;
  };

  const syncAction = () => {
    const action = actionFor(CHARACTERS[focused]);
    group.buttons = [doneButton, ...pageButtons, ...(action ? [actionButton] : [])];
    if (!action) return;
    Object.assign(actionButton, { label: action.label, enabled: action.enabled, theme: action.kind === 'buy' ? 'sun' : 'mint', action: action.kind });
  };

  const cellOrigin = (index) => {
    const slot = index - page * PER_PAGE;
    return { x: gridLeft + (slot % COLUMNS) * CELL_W, y: GRID_TOP + Math.floor(slot / COLUMNS) * CELL_H };
  };

  const pageCharacters = () => CHARACTERS.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

  const cellAt = (p) => {
    const col = Math.floor((p.x - gridLeft) / CELL_W);
    const row = Math.floor((p.y - GRID_TOP) / CELL_H);
    if (col < 0 || col >= COLUMNS || row < 0 || row >= ROWS_PER_PAGE) return -1;
    const index = page * PER_PAGE + row * COLUMNS + col;
    return index < CHARACTERS.length ? index : -1;
  };

  const drawLockedTag = (ctx, character, x, y) => {
    if (!beaten(character)) {
      drawText(ctx, String(character.unlockStage + 1), x + CELL_W - 4, y + CELL_H - 10, { style: 'plain', align: 'right' });
      return;
    }
    const price = characterPrice(character);
    const affordable = world.coins >= price;
    ctx.globalAlpha = affordable ? 1 : 0.6;
    ctx.drawImage(app.atlas.items.coin, x + 3, y + CELL_H - 11);
    drawText(ctx, String(price), x + CELL_W - 3, y + CELL_H - 10, { style: affordable ? 'gold' : 'plain', align: 'right' });
    ctx.globalAlpha = 1;
  };

  const drawCell = (ctx, character, index) => {
    const { x, y } = cellOrigin(index);
    const unlocked = owns(character);
    const isSelected = character.id === world.character;
    const isFocused = index === focused;
    drawPanel(ctx, x + 1, y + 1, CELL_W - 2, CELL_H - 2, isSelected ? PANEL_THEMES.pink : unlocked ? PANEL_THEMES.sky : PANEL_THEMES.night, { shadow: false });
    const frames = app.atlas.hero(character.kind, unlocked ? wearsCrown(character.id, world) : true);
    const frame = isFocused && unlocked ? (Math.floor(time * 4) % 2 ? 'happy' : 'bob') : 'idle';
    const sprite = unlocked ? frames[frame] : met(character) ? silhouette(frames.idle, '#2a2040') : null;
    const hop = isFocused && unlocked ? Math.abs(Math.sin(time * 6)) * 2 : 0;
    const lift = unlocked ? 0 : 3;
    if (sprite) ctx.drawImage(sprite, Math.round(x + CELL_W / 2 - sprite.width / 2), Math.round(y + CELL_H / 2 - sprite.height / 2 - hop - lift));
    else drawText(ctx, '?', x + CELL_W / 2, y + 8, { style: 'soft', scale: 2 });
    if (!unlocked) drawLockedTag(ctx, character, x, y);
    if (isFocused) {
      ctx.strokeStyle = '#ffe14a';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, CELL_W - 1, CELL_H - 1);
    }
  };

  const infoLines = (character) => {
    if (owns(character)) {
      const hint = character.crowned && !crownEarned(character, world.perfect) ? `PERFECT STAGE ${character.unlockStage + 1}: CROWN` : SHOT_NAMES[character.shot];
      return [{ text: character.name, style: 'pink' }, { text: hint, style: 'dark' }];
    }
    const stageNumber = character.unlockStage + 1;
    if (!met(character)) return [{ text: `??? STAGE ${stageNumber} BOSS`, style: 'plain' }, { text: 'NOT MET YET', style: 'soft' }];
    const heading = { text: character.name, style: 'plain' };
    if (!beaten(character)) return [heading, { text: `BEAT STAGE ${stageNumber} TO BUY`, style: 'soft' }];
    return [heading, { text: 'PERFECT IT OR BUY', style: 'soft' }];
  };

  const drawInfo = (ctx) => {
    const character = CHARACTERS[focused];
    drawPanel(ctx, 8, infoY, app.width - 16, INFO_HEIGHT, owns(character) ? PANEL_THEMES.sun : PANEL_THEMES.night);
    const [first, second] = infoLines(character);
    drawText(ctx, first.text, 16, infoY + 7, { style: first.style, align: 'left' });
    drawText(ctx, second.text, 16, infoY + 20, { style: second.style, align: 'left', alpha: 0.85 });
  };

  const drawHeader = (ctx) => {
    const friends = CHARACTERS.filter(owns).length;
    drawText(ctx, `FRIENDS ${friends}/${CHARACTERS.length}`, 10, 8, { style: 'title', align: 'left' });
    if (PAGE_COUNT > 1) drawText(ctx, `${page + 1}/${PAGE_COUNT}`, app.width / 2 + 34, 8, { style: 'soft' });
    ctx.drawImage(app.atlas.items.coin, app.width - 52, 7);
    drawText(ctx, String(world.coins), app.width - 10, 8, { style: 'gold', align: 'right' });
  };

  const celebrateCell = (index) => {
    const { x, y } = cellOrigin(index);
    effects.sparkles(x + CELL_W / 2, y + CELL_H / 2, 24, { colors: ['#ffd34a', '#ffffff', '#ff9fd0'], speed: 80, gravity: 0 });
    effects.ring(x + CELL_W / 2, y + CELL_H / 2, 30, '#ffe14a', 0.6);
    effects.confetti(40);
  };

  const runAction = () => {
    const character = CHARACTERS[focused];
    if (actionButton.action === 'buy') {
      const bought = app.store.buyCharacter(character.id);
      if (!bought) return app.sfx('wrong');
      world = bought;
      app.sfx('buy');
      celebrateCell(focused);
    } else {
      world = app.store.toggleCrown(character.id);
      app.sfx('click');
    }
    syncAction();
  };

  const selectCell = (index) => {
    focused = index;
    const character = CHARACTERS[index];
    if (owns(character)) {
      if (character.id !== world.character) app.sfx('click');
      world = app.store.updateWorld({ character: character.id });
    } else app.sfx('tap');
    syncAction();
  };

  const turnPage = (delta) => {
    page = (page + delta + PAGE_COUNT) % PAGE_COUNT;
    app.sfx('click');
  };

  syncAction();

  return {
    update(dt) {
      time += dt;
      updateBackdrop(backdrop, dt);
      effects.update(dt);
    },
    draw(ctx) {
      drawBackdrop(ctx, app, backdrop, { dim: 0.3 });
      drawHeader(ctx);
      const center = cellOrigin(focused);
      const onPage = Math.floor(focused / PER_PAGE) === page;
      pageCharacters().forEach((character, slot) => drawCell(ctx, character, page * PER_PAGE + slot));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = onPage ? 0.25 + 0.1 * Math.sin(time * 4) : 0;
      ctx.drawImage(glowSprite('#fff2a0', 64), center.x + CELL_W / 2 - 26, center.y + CELL_H / 2 - 26, 52, 52);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      drawInfo(ctx);
      group.draw(ctx);
      effects.drawWorld(ctx);
      effects.drawOverlay(ctx);
    },
    pointerDown(p) {
      if (group.pointerDown(p)) return;
      const index = cellAt(p);
      if (index >= 0) selectCell(index);
    },
    pointerMove: (p) => group.pointerMove(p),
    pointerUp(p) {
      const button = group.pointerUp(p);
      if (button === actionButton) runAction();
      else if (button === prevButton || button === nextButton) turnPage(button === nextButton ? 1 : -1);
      else if (button === doneButton) {
        app.sfx('back');
        app.go('map');
      }
    },
  };
}
