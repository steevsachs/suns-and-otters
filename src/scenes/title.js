import { drawText } from '../render/text.js';
import { Button, ButtonGroup } from '../render/ui.js';
import { glowSprite } from '../render/canvas.js';
import { STAGE_COUNT } from '../logic/config.js';
import { CHARACTERS, unlockedCharacters } from '../logic/characters.js';
import { menuBackdrop, updateBackdrop, drawBackdrop } from './backdrop.js';

export function createTitleScene(app) {
  const backdrop = menuBackdrop(app, 'meadow');
  const started = app.store.hasStarted();
  const world = app.store.loadWorld();
  const friends = unlockedCharacters(world).length;
  const w = 140;
  const x = (app.width - w) / 2;
  const top = Math.max(180, Math.round(app.height * 0.58));
  const buttons = new ButtonGroup([
    new Button({ id: 'play', label: started ? 'CONTINUE' : 'START!', x, y: top, w, h: 28, theme: 'pink', textStyle: 'pink', scale: 2 }),
    new Button({ id: 'settings', label: 'SETTINGS', x: x + 15, y: top + 36, w: w - 30, h: 20, theme: 'mint' }),
    new Button({ id: 'about', label: 'ABOUT', x: app.width - 50, y: 6, w: 44, h: 14, theme: 'sun', scale: 1 }),
    new Button({ id: 'saves', label: `SAVE FILE ${app.store.activeSlot + 1}`, x: x + 15, y: top + 62, w: w - 30, h: 20, theme: 'sky' }),
  ]);
  let time = 0;
  let audioStarted = false;

  return {
    enter() {
      if (app.audio.ready) {
        app.music('title', 4242);
        audioStarted = true;
      }
    },
    onAudioUnlocked() {
      if (!audioStarted) {
        app.music('title', 4242);
        audioStarted = true;
      }
    },
    update(dt) {
      time += dt;
      updateBackdrop(backdrop, dt);
    },
    draw(ctx) {
      drawBackdrop(ctx, app, backdrop);
      const sunY = 42;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.1 * Math.sin(time * 2);
      ctx.drawImage(glowSprite('#fff2a0', 64), app.width / 2 - 70, sunY - 70, 140, 140);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      const sunFrame = time % 4 < 0.15 ? 'blink' : Math.floor(time * 1.5) % 2 ? 'bob' : 'idle';
      const sun = app.atlas.items.sun[sunFrame];
      ctx.drawImage(sun, Math.round(app.width / 2 - sun.width), Math.round(sunY - sun.height + Math.sin(time * 2) * 2), sun.width * 2, sun.height * 2);

      const titleY = 86;
      drawText(ctx, 'SUNS', app.width / 2, titleY + Math.round(Math.sin(time * 3) * 1.5), { style: 'title', scale: 4 });
      drawText(ctx, '&', app.width / 2, titleY + 29, { style: 'gold', scale: 2 });
      drawText(ctx, 'OTTERS', app.width / 2, titleY + 47 + Math.round(Math.sin(time * 3 + 1) * 1.5), { style: 'pink', scale: 4 });

      const heroY = titleY - 14;
      for (const [kind, side] of [['cat', -1], ['otter', 1]]) {
        const frames = app.atlas.heroes[kind];
        const frame = (time + (side > 0 ? 1.3 : 0)) % 3 < 0.12 ? 'blink' : Math.floor(time * 2 + (side > 0 ? 1 : 0)) % 2 ? 'bob' : 'happy';
        const sprite = frames[frame];
        const hop = Math.abs(Math.sin(time * 2.5 + side)) * 4;
        ctx.drawImage(sprite, Math.round(app.width / 2 + side * 84 - sprite.width), Math.round(heroY - hop), sprite.width * 2, sprite.height * 2);
      }

      buttons.draw(ctx);
      if (started) drawText(ctx, `STAGES ${world.cleared.length}/${STAGE_COUNT}   FRIENDS ${friends}/${CHARACTERS.length}`, app.width / 2, app.height - 26, { style: 'gold' });
      if (!audioStarted && Math.floor(time * 2) % 2 === 0) drawText(ctx, 'TAP FOR SOUND!', app.width / 2, app.height - 14, { style: 'soft' });
      else drawText(ctx, `${STAGE_COUNT} STAGES OF CUTENESS`, app.width / 2, app.height - 14, { style: 'muted' });
    },
    pointerDown(p) {
      buttons.pointerDown(p);
    },
    pointerMove(p) {
      buttons.pointerMove(p);
    },
    pointerUp(p) {
      const button = buttons.pointerUp(p);
      if (!button) return;
      app.sfx('click');
      if (button.id === 'play') app.go('map');
      if (button.id === 'settings') app.go('settings', { returnTo: 'title' });
      if (button.id === 'saves') app.go('saves');
      if (button.id === 'about') app.go('about');
    },
  };
}
