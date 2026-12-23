import { drawText, textWidth } from '../render/text.js';
import { Button, ButtonGroup, PANEL_THEMES, drawPanel } from '../render/ui.js';
import { Effects } from '../render/fx.js';
import { glowSprite } from '../render/canvas.js';
import { STAGE_COUNT } from '../logic/config.js';
import { STAGES } from '../logic/stages.js';
import { characterById, wearsCrown } from '../logic/characters.js';
import { gradeLabels } from '../logic/grading.js';
import { menuBackdrop, updateBackdrop, drawBackdrop } from './backdrop.js';

const TALLY_SECONDS = 0.5;
const ROW_HEIGHT = 12;

export function createResultsScene(app, summary) {
  const { stageIndex, score, stats, perfect = false } = summary;
  const coinsEarned = summary.coins?.total ?? 0;
  const character = characterById(summary.character);
  const stage = STAGES[stageIndex];
  const backdrop = menuBackdrop(app, stage.theme);
  const isFinal = stageIndex >= STAGE_COUNT - 1;
  const effects = new Effects(app.atlas, app.width, app.height);
  const perfectWord = gradeLabels(character.id).perfect.replace(/!/g, '').split(' ').pop();
  const rows = [
    { label: 'CRITTERS POPPED', value: stats.popped },
    { label: `${perfectWord}S`, value: stats.perfects, suffix: `/${stats.traces}` },
    { label: 'HEARTS LOST', value: stats.heartsLost ?? 0 },
    { label: 'HEARTS FOUND', value: stats.heals ?? 0 },
    { label: 'GRAZES', value: stats.grazes },
    { label: 'COINS EARNED', value: coinsEarned, coin: true },
    { label: 'SCORE', value: score, big: true },
  ];
  const tallyEnd = 0.6 + rows.length * TALLY_SECONDS;
  let outcome = { rank: -1, newBest: false, firstPerfect: false, firstClear: false, coins: 0 };
  let heroCrowned = true;
  let alreadyOwned = false;
  const group = new ButtonGroup([
    new Button({ id: 'next', label: isFinal ? 'THE FINALE!' : 'TO THE MAP', x: 50, y: app.height - 60, w: 140, h: 24, theme: 'pink', textStyle: 'pink' }),
    new Button({ id: 'retry', label: 'PLAY AGAIN', x: 70, y: app.height - 30, w: 100, h: 20, theme: 'sky' }),
  ]);
  let time = 0;
  let lastRevealed = -1;

  const drawUnlock = (ctx) => {
    const boss = app.atlas.hero(stage.boss.kind)[Math.floor(time * 4) % 2 ? 'bob' : 'happy'];
    const x = app.width / 2 + 54;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6;
    ctx.drawImage(glowSprite('#fff2a0', 64), x - 36, 54, 72, 72);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(boss, Math.round(x - boss.width), Math.round(62 - Math.abs(Math.sin(time * 6 + 1)) * 6), boss.width * 2, boss.height * 2);
    drawText(ctx, alreadyOwned ? `${stage.boss.name} EARNS A CROWN!` : `${stage.boss.name} JOINS YOU!`, app.width / 2, 117, { style: 'rainbow' });
  };

  return {
    outcome: () => outcome,
    enter() {
      alreadyOwned = app.store.loadWorld().owned.includes(stage.boss.kind);
      outcome = app.store.recordStageResult(stageIndex, { score, character: character.id, cleared: true, perfect, coins: coinsEarned });
      heroCrowned = wearsCrown(character.id, app.store.loadWorld());
      app.music('results', 777 + stageIndex);
      app.audio.setIntensity(1);
      app.sfx(outcome.firstPerfect ? 'unlock' : 'fanfare');
      effects.confetti(outcome.firstPerfect ? 140 : 80);
    },
    update(dt) {
      time += dt;
      updateBackdrop(backdrop, dt);
      effects.update(dt);
      const revealed = Math.min(rows.length - 1, Math.floor((time - 0.6) / TALLY_SECONDS));
      if (revealed > lastRevealed) {
        lastRevealed = revealed;
        app.sfx('bonus');
        if (revealed === rows.length - 1 && outcome.newBest) {
          effects.confetti(60);
          effects.flash(0.4);
        }
      }
      if (Math.random() < dt * 1.5) effects.confetti(8);
    },
    draw(ctx) {
      drawBackdrop(ctx, app, backdrop, { dim: 0.25 });
      effects.drawWorld(ctx);
      drawText(ctx, `STAGE ${stageIndex + 1}`, app.width / 2, 8, { style: 'gold', scale: 2 });
      drawText(ctx, perfect ? 'PERFECT!' : 'CLEAR!', app.width / 2, 26, { style: 'rainbow', scale: 4 });
      const heroes = app.atlas.hero(character.kind, heroCrowned);
      const hero = heroes[Math.floor(time * 4) % 2 ? 'happy' : 'bob'];
      const hop = Math.abs(Math.sin(time * 6)) * 6;
      const heroX = outcome.firstPerfect ? app.width / 2 - 54 : app.width / 2;
      ctx.drawImage(hero, Math.round(heroX - hero.width), Math.round(58 - hop), hero.width * 2, hero.height * 2);
      if (outcome.firstPerfect) drawUnlock(ctx);
      const panelY = 128;
      drawPanel(ctx, 14, panelY, app.width - 28, rows.length * ROW_HEIGHT + 20, PANEL_THEMES.sun);
      rows.forEach((row, i) => {
        const start = 0.6 + i * TALLY_SECONDS;
        if (time < start) return;
        const t = Math.min(1, (time - start) / (TALLY_SECONDS * 0.8));
        const y = panelY + 7 + i * ROW_HEIGHT + (row.big ? 4 : 0);
        drawText(ctx, row.label, 22, y, { style: row.big ? 'pink' : 'dark', align: 'left' });
        if (row.coin) ctx.drawImage(app.atlas.items.coin, app.width - 22 - textWidth(row.value) - 9, y - 1);
        drawText(ctx, `${Math.round(row.value * t)}${row.suffix ?? ''}`, app.width - 22, y, { style: row.big ? 'pink' : 'dark', align: 'right' });
      });
      const done = time > tallyEnd;
      const noteY = panelY + rows.length * ROW_HEIGHT + 28;
      if (done && outcome.newBest && Math.floor(time * 3) % 2 === 0) drawText(ctx, 'NEW STAGE BEST!', app.width / 2, noteY, { style: 'rainbow' });
      else if (done && outcome.rank > 0) drawText(ctx, `STAGE RANK #${outcome.rank + 1}`, app.width / 2, noteY, { style: 'gold' });
      else if (done) drawText(ctx, `${outcome.coins} COINS IN YOUR PURSE`, app.width / 2, noteY, { style: 'gold' });
      if (done) group.draw(ctx);
      effects.drawOverlay(ctx);
    },
    pointerDown: (p) => group.pointerDown(p),
    pointerMove: (p) => group.pointerMove(p),
    pointerUp(p) {
      if (time < tallyEnd) {
        time = tallyEnd;
        return;
      }
      const button = group.pointerUp(p);
      if (!button) return;
      app.sfx('click');
      if (button.id === 'retry') app.go('game', { stageIndex, character: character.id });
      else if (isFinal && outcome.firstClear) app.go('ending', { score, character: character.id });
      else app.go('map', { from: stageIndex, walkTo: outcome.firstClear && !isFinal ? stageIndex + 1 : undefined });
    },
  };
}
