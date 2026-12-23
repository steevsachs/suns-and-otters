import { drawText } from '../render/text.js';
import { Button, ButtonGroup, PANEL_THEMES, drawPanel } from '../render/ui.js';
import { DIFFICULTY_MAX, DIFFICULTY_MIN } from '../logic/config.js';
import { menuBackdrop, updateBackdrop, drawBackdrop } from './backdrop.js';
import { VERSION, fetchBuildId } from '../version.js';

const ROWS = [
  { key: 'complexity', label: 'PATTERN SIZE', hint: ['TEENY', 'TINY', 'SMALL', 'SMALLISH', 'MEDIUM', 'ROOMY', 'BIG', 'BIGGER', 'HUGE', 'MEGA'] },
  { key: 'time', label: 'TRACE TIMER', hint: ['SNOOZY', 'RELAXED', 'COMFY', 'EASY', 'NORMAL', 'BRISK', 'SNAPPY', 'QUICK', 'FRANTIC', 'BLITZ'] },
  { key: 'density', label: 'THROW AMOUNT', hint: ['DRIZZLE', 'SPRINKLE', 'LIGHT', 'MILD', 'NORMAL', 'BUSY', 'LOTS', 'PLENTY', 'STORM', 'DELUGE'] },
  { key: 'speed', label: 'THROW SPEED', hint: ['SNAIL', 'SLEEPY', 'GENTLE', 'EASY', 'NORMAL', 'BRISK', 'ZIPPY', 'FAST', 'ZOOM', 'WARP'] },
  { key: 'musicVolume', label: 'MUSIC', volume: true },
  { key: 'sfxVolume', label: 'SOUND FX', volume: true },
];

const TOGGLES = [
  { key: 'oneHit', label: 'ONE-HIT' },
  { key: 'shield', label: 'SHIELD' },
];

const ROW_HEIGHT = 34;
const VOLUME_STEPS = 5;
const PIP_GAP = 2;
const PIP_COLORS = ['#6ee07a', '#8fe06a', '#a8e05a', '#cce04f', '#ffd34a', '#ffbf46', '#ff9f43', '#ff8452', '#ff6a68', '#ff5f7e'];

export function createSettingsScene(app, { returnTo = 'title' } = {}) {
  const backdrop = menuBackdrop(app, 'sakura');
  const settings = structuredClone(app.settings);
  let time = 0;
  let versionLabel = `V${VERSION}`;
  fetchBuildId().then((build) => {
    if (build) versionLabel = `V${VERSION} ${build.toUpperCase()}`;
  });
  const top = 40;
  const buttons = [];
  ROWS.forEach((row, i) => {
    const y = top + i * ROW_HEIGHT + 12;
    buttons.push(new Button({ id: `${row.key}:-`, label: '-', x: 16, y, w: 22, h: 18, theme: 'sky', scale: 1 }));
    buttons.push(new Button({ id: `${row.key}:+`, label: '+', x: app.width - 38, y, w: 22, h: 18, theme: 'sky', scale: 1 }));
  });
  const toggleButtons = TOGGLES.map(
    (toggle, i) => new Button({ id: `toggle:${toggle.key}`, label: '', x: 12 + i * 112, y: top + ROWS.length * ROW_HEIGHT + 8, w: 104, h: 20, theme: 'sun' }),
  );
  const syncToggles = () =>
    TOGGLES.forEach((toggle, i) => {
      toggleButtons[i].label = `${toggle.label}: ${settings[toggle.key] ? 'ON' : 'OFF'}`;
      toggleButtons[i].theme = settings[toggle.key] ? 'pink' : 'sun';
    });
  syncToggles();
  buttons.push(...toggleButtons);
  buttons.push(new Button({ id: 'back', label: 'SAVE & BACK', x: 50, y: app.height - 36, w: 140, h: 22, theme: 'pink', textStyle: 'pink' }));
  const group = new ButtonGroup(buttons);

  const levelOf = (row) => (row.volume ? Math.round(settings[row.key] * VOLUME_STEPS) : settings.difficulty[row.key]);

  const adjust = (key, delta) => {
    const row = ROWS.find((r) => r.key === key);
    if (row.volume) {
      settings[key] = Math.max(0, Math.min(VOLUME_STEPS, levelOf(row) + delta)) / VOLUME_STEPS;
      app.audio.setVolumes(settings);
    } else {
      settings.difficulty[key] = Math.max(DIFFICULTY_MIN, Math.min(DIFFICULTY_MAX, settings.difficulty[key] + delta));
    }
  };

  return {
    update(dt) {
      time += dt;
      updateBackdrop(backdrop, dt);
    },
    draw(ctx) {
      drawBackdrop(ctx, app, backdrop, { dim: 0.25 });
      drawText(ctx, 'SETTINGS', app.width / 2, 14, { style: 'title', scale: 2 });
      ROWS.forEach((row, i) => {
        const y = top + i * ROW_HEIGHT;
        drawPanel(ctx, 10, y, app.width - 20, ROW_HEIGHT - 4, row.volume ? PANEL_THEMES.mint : PANEL_THEMES.pink);
        drawText(ctx, row.label, 16, y + 4, { style: 'dark', align: 'left' });
        const level = levelOf(row);
        const max = row.volume ? VOLUME_STEPS : DIFFICULTY_MAX;
        const pitch = row.volume ? 16 : 14;
        const pipWidth = pitch - PIP_GAP;
        const startX = Math.round(app.width / 2 - (max * pitch) / 2);
        for (let k = 0; k < max; k++) {
          const filled = k < level;
          const px = startX + k * pitch;
          ctx.fillStyle = '#5a2f5f';
          ctx.fillRect(px, y + 14, pipWidth, 10);
          ctx.fillStyle = filled ? (row.volume ? PIP_COLORS[2] : PIP_COLORS[k]) : '#e9d6ea';
          ctx.fillRect(px + 1, y + 15, pipWidth - 2, 8);
          if (filled) {
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.fillRect(px + 2, y + 16, pipWidth - 4, 1);
          }
        }
        if (row.hint) drawText(ctx, row.hint[level - 1], app.width - 16, y + 4, { style: 'dark', align: 'right', alpha: 0.75 });
        else drawText(ctx, level === 0 ? 'OFF' : `${level * 20}%`, app.width - 16, y + 4, { style: 'dark', align: 'right', alpha: 0.75 });
      });
      group.draw(ctx);
      drawText(ctx, versionLabel, app.width - 4, app.height - 10, { style: 'muted', align: 'right', alpha: 0.6 });
    },
    pointerDown(p) {
      group.pointerDown(p);
    },
    pointerMove(p) {
      group.pointerMove(p);
    },
    pointerUp(p) {
      const button = group.pointerUp(p);
      if (!button) return;
      app.sfx('click');
      if (button.id === 'back') {
        app.saveSettings(settings);
        app.go(returnTo);
        return;
      }
      if (button.id.startsWith('toggle:')) {
        const key = button.id.slice('toggle:'.length);
        settings[key] = !settings[key];
        syncToggles();
        return;
      }
      const [key, sign] = button.id.split(':');
      adjust(key, sign === '+' ? 1 : -1);
    },
  };
}
