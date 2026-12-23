import { PixelBuffer, hex, mixColor } from './pixel.js';
import { GLYPH_HEIGHT, forEachTextPixel, measureText } from './font.js';
import { bufferToCanvas } from './canvas.js';

const RAINBOW = ['#ff5f9e', '#ff9f43', '#ffe14a', '#6ee07a', '#5fd4ff', '#b98cff'].map(hex);

export const TEXT_STYLES = {
  plain: { fill: '#ffffff', outline: '#3b2346', shadow: '#3b234680' },
  dark: { fill: '#5a2f5f', outline: null, shadow: null },
  soft: { fill: '#ffeaf6', outline: '#6a3a6e', shadow: null },
  title: { gradient: ['#fff27a', '#ff8fc8'], outline: '#5a1f55', shadow: '#2a0f2a' },
  gold: { gradient: ['#fff6a8', '#ffb43a'], outline: '#6a3410', shadow: '#2a140580' },
  pink: { gradient: ['#ffe0f0', '#ff6fae'], outline: '#5a1f45', shadow: '#2a0f2a80' },
  blue: { gradient: ['#e6fbff', '#5fc8ff'], outline: '#1f3a5a', shadow: '#0f1a2a80' },
  green: { gradient: ['#f0ffd8', '#6ee07a'], outline: '#1f4a2a', shadow: '#0f2a1480' },
  danger: { gradient: ['#ffe0e0', '#ff4d5e'], outline: '#4a0f1f', shadow: '#2a0f1480' },
  rainbow: { rainbow: true, outline: '#3b1f4a', shadow: '#1a0f2a' },
  muted: { fill: '#c9b8d9', outline: '#3b2346', shadow: null },
};

const cache = new Map();
const CACHE_LIMIT = 400;

function fillFor(style, x, y, charIndex) {
  if (style.rainbow) return RAINBOW[charIndex % RAINBOW.length];
  if (style.gradient) return mixColor(hex(style.gradient[0]), hex(style.gradient[1]), y / (GLYPH_HEIGHT - 1));
  return hex(style.fill);
}

function parseShadow(shadow) {
  return shadow ? hex(shadow.slice(0, 7)) : null;
}

function renderText(text, style) {
  const pad = 2;
  const buffer = new PixelBuffer(measureText(text) + pad * 2, GLYPH_HEIGHT + pad * 2 + 1);
  const pixels = [];
  forEachTextPixel(text, (x, y) => pixels.push([x + pad, y + pad, Math.floor(x / 6)]));
  const shadow = parseShadow(style.shadow);
  if (shadow !== null) for (const [x, y] of pixels) buffer.set(x + 1, y + 2, shadow);
  if (style.outline) {
    const outline = hex(style.outline);
    for (const [x, y] of pixels) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) buffer.set(x + dx, y + dy, outline);
    }
  }
  for (const [x, y, charIndex] of pixels) buffer.set(x, y, fillFor(style, x - pad, y - pad, charIndex));
  return bufferToCanvas(buffer);
}

export function textCanvas(text, styleName = 'plain') {
  const key = `${styleName}|${text}`;
  let canvas = cache.get(key);
  if (!canvas) {
    if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
    canvas = renderText(String(text), TEXT_STYLES[styleName] ?? TEXT_STYLES.plain);
    cache.set(key, canvas);
  }
  return canvas;
}

export function drawText(ctx, text, x, y, { style = 'plain', scale = 1, align = 'center', alpha = 1 } = {}) {
  const canvas = textCanvas(text, style);
  const width = canvas.width * scale;
  const height = canvas.height * scale;
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const previous = ctx.globalAlpha;
  ctx.globalAlpha = previous * alpha;
  ctx.drawImage(canvas, Math.round(left), Math.round(y - 2 * scale), width, height);
  ctx.globalAlpha = previous;
  return { width, height };
}

export function textWidth(text, scale = 1) {
  return (measureText(String(text)) + 4) * scale;
}

export function wrapText(text, maxWidth, scale = 1) {
  const lines = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, scale) <= maxWidth) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
