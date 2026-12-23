import { drawText } from '../render/text.js';
import { Button, ButtonGroup } from '../render/ui.js';
import { Effects } from '../render/fx.js';
import { glowSprite } from '../render/canvas.js';
import { ENEMY_KINDS, STAGES } from '../logic/stages.js';
import { characterById, wearsCrown } from '../logic/characters.js';
import { menuBackdrop, updateBackdrop, drawBackdrop } from './backdrop.js';

export function createEndingScene(app, { score = 0, character = 'cat' } = {}) {
  const hero = characterById(character);
  const crowned = wearsCrown(hero.id, app.store.loadWorld());
  const backdrop = menuBackdrop(app, STAGES[STAGES.length - 1].theme);
  const effects = new Effects(app.atlas, app.width, app.height);
  const parade = ENEMY_KINDS;
  let time = 0;
  const group = new ButtonGroup([new Button({ id: 'map', label: 'MAP', x: 70, y: app.height - 34, w: 100, h: 22, theme: 'pink', textStyle: 'pink' })]);
  return {
    enter() {
      app.music('title', 9001);
      app.audio.setIntensity(2);
      app.sfx('fanfare');
      effects.confetti(120);
    },
    update(dt) {
      time += dt;
      updateBackdrop(backdrop, dt);
      effects.update(dt);
      if (Math.random() < dt * 2) effects.confetti(12);
      if (Math.random() < dt * 1.2) effects.explode(Math.random() * app.width, 40 + Math.random() * 100, 2);
    },
    draw(ctx) {
      drawBackdrop(ctx, app, backdrop);
      effects.drawWorld(ctx);
      const sun = app.atlas.items.sun[Math.floor(time * 2) % 2 ? 'bob' : 'idle'];
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      ctx.drawImage(glowSprite('#fff2a0', 64), app.width / 2 - 70, 10, 140, 140);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(sun, app.width / 2 - sun.width, 30, sun.width * 2, sun.height * 2);
      drawText(ctx, 'THE END', app.width / 2, 130, { style: 'rainbow', scale: 4 });
      drawText(ctx, 'THANK YOU FOR PLAYING!', app.width / 2, 166, { style: 'plain' });
      drawText(ctx, `FINAL STAGE SCORE ${score}`, app.width / 2, 184, { style: 'gold', scale: 1 });
      const sprite = app.atlas.hero(hero.kind, crowned)[Math.floor(time * 4) % 2 ? 'happy' : 'bob'];
      ctx.drawImage(sprite, app.width / 2 - sprite.width, 200 - Math.abs(Math.sin(time * 6)) * 8, sprite.width * 2, sprite.height * 2);
      const spacing = 30;
      const total = parade.length * spacing;
      parade.forEach((kind, i) => {
        const x = ((i * spacing + time * 30) % total) - 30;
        const y = app.height - 70 - Math.abs(Math.sin(time * 6 + i)) * 6;
        const sprite = app.atlas.enemies[kind][Math.floor(time * 4 + i) % 2 ? 'happy' : 'idle'];
        ctx.drawImage(sprite, Math.round(x), Math.round(y));
      });
      group.draw(ctx);
      effects.drawOverlay(ctx);
    },
    pointerDown: (p) => group.pointerDown(p),
    pointerMove: (p) => group.pointerMove(p),
    pointerUp(p) {
      if (group.pointerUp(p)) {
        app.sfx('click');
        app.go('map', { from: STAGES.length - 1 });
      }
    },
  };
}
