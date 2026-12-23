import { drawText, wrapText } from '../render/text.js';
import { Button, ButtonGroup, PANEL_THEMES, drawPanel } from '../render/ui.js';
import { menuBackdrop, updateBackdrop, drawBackdrop } from './backdrop.js';

const PARAGRAPHS = [
  'Created by Steev Sachs and fam. This software is a work of AI slop. It may not be modified, redistributed, or sold.',
  'We just hope you have lots of fun!',
];

const PANEL_X = 16;
const PANEL_PADDING = 10;
const LINE_HEIGHT = 12;
const PARAGRAPH_GAP = 8;

export function createAboutScene(app) {
  const backdrop = menuBackdrop(app, 'sakura');
  const panelWidth = app.width - PANEL_X * 2;
  const paragraphs = PARAGRAPHS.map((text) => wrapText(text, panelWidth - PANEL_PADDING * 2));
  const lineCount = paragraphs.reduce((total, lines) => total + lines.length, 0);
  const panelHeight = PANEL_PADDING * 2 + lineCount * LINE_HEIGHT + (paragraphs.length - 1) * PARAGRAPH_GAP;
  const panelY = Math.round((app.height - panelHeight) / 2) - 10;
  const backButton = new Button({ id: 'back', label: 'BACK', x: app.width / 2 - 50, y: app.height - 36, w: 100, h: 22, theme: 'pink', textStyle: 'pink' });
  const group = new ButtonGroup([backButton]);
  let time = 0;

  const drawParagraphs = (ctx) => {
    let y = panelY + PANEL_PADDING;
    paragraphs.forEach((lines, index) => {
      const style = index === paragraphs.length - 1 ? 'pink' : 'dark';
      for (const line of lines) {
        drawText(ctx, line, app.width / 2, y, { style });
        y += LINE_HEIGHT;
      }
      y += PARAGRAPH_GAP;
    });
  };

  return {
    update(dt) {
      time += dt;
      updateBackdrop(backdrop, dt);
    },
    draw(ctx) {
      drawBackdrop(ctx, app, backdrop, { dim: 0.25 });
      drawText(ctx, 'ABOUT', app.width / 2, panelY - 34 + Math.round(Math.sin(time * 3)), { style: 'title', scale: 2 });
      drawPanel(ctx, PANEL_X, panelY, panelWidth, panelHeight, PANEL_THEMES.pink);
      drawParagraphs(ctx);
      group.draw(ctx);
    },
    pointerDown: (p) => group.pointerDown(p),
    pointerMove: (p) => group.pointerMove(p),
    pointerUp(p) {
      if (!group.pointerUp(p)) return;
      app.sfx('back');
      app.go('title');
    },
  };
}
