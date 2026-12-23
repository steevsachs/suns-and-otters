import { drawText } from '../render/text.js';
import { Button, ButtonGroup, PANEL_THEMES, drawPanel } from '../render/ui.js';
import { STAGES } from '../logic/stages.js';
import { characterById, wearsCrown } from '../logic/characters.js';
import { menuBackdrop, updateBackdrop, drawBackdrop } from './backdrop.js';

export function createGameOverScene(app, summary) {
  const { stageIndex, score } = summary;
  const character = characterById(summary.character);
  const backdrop = menuBackdrop(app, STAGES[stageIndex].theme);
  const coinsEarned = summary.coins?.total ?? 0;
  let best = 0;
  let coinsSaved = 0;
  let crowned = true;
  let time = 0;
  const group = new ButtonGroup([
    new Button({ id: 'retry', label: 'TRY AGAIN', x: 50, y: app.height * 0.64, w: 140, h: 24, theme: 'pink', textStyle: 'pink' }),
    new Button({ id: 'map', label: 'MAP', x: 70, y: app.height * 0.64 + 32, w: 100, h: 20, theme: 'sky' }),
  ]);
  return {
    enter() {
      coinsSaved = app.store.recordStageResult(stageIndex, { score, character: character.id, cleared: false, coins: coinsEarned }).coins;
      crowned = wearsCrown(character.id, app.store.loadWorld());
      best = app.store.bestScore(stageIndex);
      app.audio.stopMusic();
      app.sfx('gameOver');
    },
    update(dt) {
      time += dt;
      updateBackdrop(backdrop, dt * 0.3);
    },
    draw(ctx) {
      drawBackdrop(ctx, app, backdrop, { dim: 0.5 });
      drawText(ctx, 'GAME', app.width / 2, app.height * 0.14, { style: 'danger', scale: 4 });
      drawText(ctx, 'OVER', app.width / 2, app.height * 0.14 + 32, { style: 'danger', scale: 4 });
      const hero = app.atlas.hero(character.kind, crowned)[time % 2.5 < 0.2 ? 'blink' : 'ouch'];
      ctx.drawImage(hero, Math.round(app.width / 2 - hero.width), Math.round(app.height * 0.31), hero.width * 2, hero.height * 2);
      drawPanel(ctx, 40, app.height * 0.5, 160, 46, PANEL_THEMES.pink);
      drawText(ctx, `SCORE ${score}`, app.width / 2, app.height * 0.5 + 7, { style: 'dark' });
      drawText(ctx, `STAGE ${stageIndex + 1} BEST ${best}`, app.width / 2, app.height * 0.5 + 19, { style: 'dark', alpha: 0.75 });
      drawText(ctx, `+${coinsEarned} COINS (TOTAL ${coinsSaved})`, app.width / 2, app.height * 0.5 + 31, { style: 'gold' });
      group.draw(ctx);
    },
    pointerDown: (p) => group.pointerDown(p),
    pointerMove: (p) => group.pointerMove(p),
    pointerUp(p) {
      const button = group.pointerUp(p);
      if (!button) return;
      app.sfx('click');
      if (button.id === 'retry') app.go('game', { stageIndex, character: character.id });
      else app.go('map', { from: stageIndex });
    },
  };
}
