import { drawText } from '../render/text.js';
import { Button, ButtonGroup, PANEL_THEMES, drawPanel } from '../render/ui.js';
import { STAGE_COUNT } from '../logic/config.js';
import { CHARACTERS, characterById } from '../logic/characters.js';
import { SLOT_COUNT } from '../logic/storage.js';
import { menuBackdrop, updateBackdrop, drawBackdrop } from './backdrop.js';
import { openSaveCodeDialog } from '../saveCodeDialog.js';

const CARD_TOP = 30;
const CARD_HEIGHT = 70;
const CARD_GAP = 8;
const CARD_X = 12;

const ERASE_ALL_LABELS = ['ERASE ALL FILES', 'ARE YOU SURE?', 'REALLY ERASE ALL?'];

const formatDate = (time) => (time === null ? '' : new Date(time).toISOString().slice(0, 10));

export function createSavesScene(app) {
  const backdrop = menuBackdrop(app, 'meadow');
  const cardWidth = app.width - CARD_X * 2;
  const cardY = (index) => CARD_TOP + index * (CARD_HEIGHT + CARD_GAP);
  let summaries = [];
  let armedErase = null;
  let eraseAllStep = 0;
  let time = 0;

  const eraseButtons = Array.from(
    { length: SLOT_COUNT },
    (_, index) => new Button({ id: `erase:${index}`, label: 'ERASE', x: CARD_X + cardWidth - 58, y: cardY(index) + CARD_HEIGHT - 24, w: 50, h: 16, theme: 'sun' }),
  );
  const codeButtons = Array.from(
    { length: SLOT_COUNT },
    (_, index) => new Button({ id: `code:${index}`, label: '', x: CARD_X + cardWidth - 58, y: 0, w: 50, h: 16, theme: 'mint' }),
  );
  const slotButtons = Array.from(
    { length: SLOT_COUNT },
    (_, index) => new Button({ id: `slot:${index}`, label: '', x: CARD_X, y: cardY(index), w: cardWidth, h: CARD_HEIGHT, theme: 'sky' }),
  );
  const backButton = new Button({ id: 'back', label: 'BACK', x: app.width / 2 - 50, y: app.height - 30, w: 100, h: 20, theme: 'pink', textStyle: 'pink' });
  const eraseAllButton = new Button({ id: 'eraseAll', label: '', x: app.width / 2 - 60, y: app.height - 54, w: 120, h: 16, theme: 'sun' });
  const group = new ButtonGroup([]);
  let dialogOpen = false;

  const refresh = () => {
    summaries = Array.from({ length: SLOT_COUNT }, (_, index) => app.store.slotSummary(index));
    const anyUsed = summaries.some((summary) => summary !== null);
    group.buttons = [
      backButton,
      ...(anyUsed ? [eraseAllButton] : []),
      ...eraseButtons.filter((_, index) => summaries[index] !== null),
      ...codeButtons,
      ...slotButtons,
    ];
    codeButtons.forEach((button, index) => {
      button.label = summaries[index] ? 'CODE' : 'LOAD';
      button.y = cardY(index) + CARD_HEIGHT - (summaries[index] ? 44 : 24);
    });
    eraseAllButton.label = ERASE_ALL_LABELS[eraseAllStep];
    eraseAllButton.theme = eraseAllStep > 0 ? 'pink' : 'sun';
    eraseButtons.forEach((button, index) => {
      button.label = armedErase === index ? 'SURE?' : 'ERASE';
      button.theme = armedErase === index ? 'pink' : 'sun';
    });
  };

  const drawUsedCard = (ctx, summary, x, y) => {
    const frames = app.atlas.hero(characterById(summary.character).kind, summary.crowned);
    const sprite = frames[Math.floor(time * 2) % 2 ? 'idle' : 'bob'];
    ctx.drawImage(sprite, Math.round(x + 26 - sprite.width), Math.round(y + 38 - sprite.height), sprite.width * 2, sprite.height * 2);
    drawText(ctx, `STAGES ${summary.cleared}/${STAGE_COUNT}`, x + 56, y + 22, { style: 'dark', align: 'left' });
    drawText(ctx, `FRIENDS ${summary.friends}/${CHARACTERS.length}`, x + 56, y + 33, { style: 'dark', align: 'left' });
    ctx.drawImage(app.atlas.items.coin, x + 56, y + 44);
    drawText(ctx, String(summary.coins), x + 67, y + 45, { style: 'gold', align: 'left' });
    drawText(ctx, formatDate(summary.lastPlayed), x + 56, y + 56, { style: 'dark', align: 'left', alpha: 0.6 });
  };

  const drawCard = (ctx, index) => {
    const summary = summaries[index];
    const active = index === app.store.activeSlot;
    const button = slotButtons[index];
    const x = CARD_X;
    const y = cardY(index) + (button.pressed ? 2 : 0);
    drawPanel(ctx, x, y, cardWidth, CARD_HEIGHT, active ? PANEL_THEMES.pink : summary ? PANEL_THEMES.sun : PANEL_THEMES.sky, { shadow: !button.pressed });
    drawText(ctx, `FILE ${index + 1}`, x + 56, y + 8, { style: active ? 'pink' : 'gold', align: 'left' });
    if (active) drawText(ctx, 'IN USE', x + cardWidth - 8, y + 8, { style: 'pink', align: 'right' });
    if (summary) drawUsedCard(ctx, summary, x, y);
    else drawText(ctx, 'NEW GAME!', x + cardWidth / 2, y + 26, { style: 'blue', scale: 2 });
  };

  const chooseSlot = (index) => {
    app.store.useSlot(index);
    app.sfx(summaries[index] ? 'click' : 'unlock');
    app.go('map');
  };

  const eraseSlot = (index) => {
    if (armedErase !== index) {
      armedErase = index;
      app.sfx('wrong');
    } else {
      app.store.deleteSlot(index);
      armedErase = null;
      app.sfx('heartLost');
    }
    refresh();
  };

  const eraseAll = () => {
    armedErase = null;
    eraseAllStep++;
    if (eraseAllStep < ERASE_ALL_LABELS.length) app.sfx('wrong');
    else {
      app.store.deleteAllSlots();
      eraseAllStep = 0;
      app.sfx('heartLost');
    }
    refresh();
  };

  const openCodeDialog = (index) => {
    dialogOpen = true;
    const code = app.store.exportSlot(index);
    openSaveCodeDialog({
      title: `FILE ${index + 1}`,
      code,
      overwriteWarning: code && `THIS REPLACES EVERYTHING IN FILE ${index + 1}.`,
      onRestore: (text) => {
        const restored = app.store.importSlot(index, text);
        if (restored) app.sfx('unlock');
        return restored;
      },
      onClose: () => {
        dialogOpen = false;
        refresh();
      },
    });
  };

  const disarm = () => {
    armedErase = null;
    eraseAllStep = 0;
    refresh();
  };

  refresh();

  return {
    update(dt) {
      time += dt;
      updateBackdrop(backdrop, dt);
    },
    draw(ctx) {
      drawBackdrop(ctx, app, backdrop, { dim: 0.3 });
      drawText(ctx, 'SAVE FILES', app.width / 2, 10, { style: 'title', scale: 1 });
      for (let index = 0; index < SLOT_COUNT; index++) drawCard(ctx, index);
      eraseButtons.forEach((button, index) => summaries[index] && button.draw(ctx));
      codeButtons.forEach((button) => button.draw(ctx));
      if (group.buttons.includes(eraseAllButton)) eraseAllButton.draw(ctx);
      backButton.draw(ctx);
    },
    pointerDown: (p) => !dialogOpen && group.pointerDown(p),
    pointerMove: (p) => group.pointerMove(p),
    pointerUp(p) {
      const button = group.pointerUp(p);
      if (!button) return;
      const [kind, value] = button.id.split(':');
      if (kind === 'eraseAll') return eraseAll();
      if (kind === 'erase') {
        eraseAllStep = 0;
        return eraseSlot(Number(value));
      }
      disarm();
      if (kind === 'slot') return chooseSlot(Number(value));
      if (kind === 'code') return openCodeDialog(Number(value));
      app.sfx('back');
      app.go('title');
    },
  };
}
