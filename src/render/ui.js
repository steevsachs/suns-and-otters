import { drawText } from './text.js';

export const PANEL_THEMES = {
  pink: { fill: '#fff0f7', border: '#8a3a6e', shade: '#ffd1e6', shadow: 'rgba(42,15,42,0.35)', text: 'dark' },
  mint: { fill: '#effff6', border: '#2f6a52', shade: '#c9f2dc', shadow: 'rgba(15,42,30,0.35)', text: 'dark' },
  sky: { fill: '#eefaff', border: '#2f4f7a', shade: '#c9e9fb', shadow: 'rgba(15,30,42,0.35)', text: 'dark' },
  sun: { fill: '#fff8dc', border: '#8a5a1a', shade: '#ffe8a0', shadow: 'rgba(42,30,10,0.35)', text: 'dark' },
  night: { fill: '#3b2f5a', border: '#1a1030', shade: '#2f2448', shadow: 'rgba(0,0,0,0.4)', text: 'plain' },
};

export function drawPanel(ctx, x, y, w, h, theme = PANEL_THEMES.pink, { shadow = true } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  if (shadow) {
    ctx.fillStyle = theme.shadow;
    ctx.fillRect(x + 2, y + 3, w, h);
  }
  ctx.fillStyle = theme.border;
  ctx.fillRect(x + 2, y, w - 4, h);
  ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = theme.fill;
  ctx.fillRect(x + 2, y + 1, w - 4, h - 2);
  ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
  ctx.fillStyle = theme.shade;
  ctx.fillRect(x + 2, y + h - 4, w - 4, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 3, y + 2, w - 6, 1);
}

export class Button {
  constructor({ id, label, x, y, w = 120, h = 20, theme = 'pink', textStyle, scale = 1, enabled = true }) {
    Object.assign(this, { id, label, x, y, w, h, theme, textStyle, scale, enabled });
    this.pressed = false;
  }

  contains(point) {
    return point.x >= this.x - 3 && point.x <= this.x + this.w + 3 && point.y >= this.y - 3 && point.y <= this.y + this.h + 3;
  }

  draw(ctx) {
    const theme = PANEL_THEMES[this.theme];
    const offset = this.pressed ? 2 : 0;
    ctx.globalAlpha = this.enabled ? 1 : 0.5;
    drawPanel(ctx, this.x, this.y + offset, this.w, this.h, theme, { shadow: !this.pressed });
    drawText(ctx, this.label, this.x + this.w / 2, this.y + offset + Math.round((this.h - 7 * this.scale) / 2), {
      style: this.textStyle ?? theme.text,
      scale: this.scale,
    });
    ctx.globalAlpha = 1;
  }
}

export class ButtonGroup {
  constructor(buttons = []) {
    this.buttons = buttons;
    this.active = null;
  }

  pointerDown(point) {
    this.active = this.buttons.find((b) => b.enabled && b.contains(point)) ?? null;
    if (this.active) this.active.pressed = true;
    return this.active;
  }

  pointerMove(point) {
    if (this.active) this.active.pressed = this.active.contains(point);
  }

  pointerUp(point) {
    const active = this.active;
    this.active = null;
    if (!active) return null;
    active.pressed = false;
    return active.contains(point) ? active : null;
  }

  draw(ctx) {
    for (const button of this.buttons) button.draw(ctx);
  }
}
