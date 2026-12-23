import { THEMES } from '../render/themes.js';
import { ScrollingBackground, makeVignette } from '../render/background.js';
import { Ambience } from '../render/fx.js';

const cache = new Map();

export function menuBackdrop(app, theme = 'meadow') {
  const key = `${theme}|${app.height}`;
  if (!cache.has(key)) {
    cache.set(key, {
      background: new ScrollingBackground(theme, app.height),
      ambience: new Ambience(THEMES[theme].ambient, app.width, app.height),
      vignette: makeVignette(app.width, app.height, THEMES[theme].shadow),
      time: 0,
    });
  }
  return cache.get(key);
}

export function updateBackdrop(backdrop, dt) {
  backdrop.time += dt;
  backdrop.background.update(dt);
  backdrop.ambience.update(dt);
}

export function drawBackdrop(ctx, app, backdrop, { dim = 0 } = {}) {
  backdrop.background.draw(ctx, app.width, app.height);
  backdrop.ambience.draw(ctx, backdrop.time);
  ctx.drawImage(backdrop.vignette, 0, 0, app.width, app.height);
  if (dim > 0) {
    ctx.fillStyle = `rgba(42,22,56,${dim})`;
    ctx.fillRect(0, 0, app.width, app.height);
  }
}
