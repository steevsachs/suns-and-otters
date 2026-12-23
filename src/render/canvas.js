import { TRANSPARENT } from './pixel.js';

export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return canvas;
}

export function bufferToCanvas(buffer) {
  const canvas = createCanvas(buffer.width, buffer.height);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(buffer.width, buffer.height);
  for (let i = 0; i < buffer.data.length; i++) {
    const color = buffer.data[i];
    if (color === TRANSPARENT) continue;
    image.data[i * 4] = (color >> 16) & 255;
    image.data[i * 4 + 1] = (color >> 8) & 255;
    image.data[i * 4 + 2] = color & 255;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

const silhouettes = new WeakMap();

export function silhouette(source, color = '#ffffff') {
  let byColor = silhouettes.get(source);
  if (!byColor) silhouettes.set(source, (byColor = new Map()));
  if (!byColor.has(color)) {
    const canvas = createCanvas(source.width, source.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    byColor.set(color, canvas);
  }
  return byColor.get(color);
}

const glows = new Map();

export function glowSprite(color, size = 64) {
  const key = `${color}|${size}`;
  if (!glows.has(key)) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.35, withAlpha(color, 0.45));
    gradient.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    glows.set(key, canvas);
  }
  return glows.get(key);
}

export function withAlpha(color, alpha) {
  const value = parseInt(color.slice(1), 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}

export function softBlur(source, factor = 6) {
  const smallWidth = Math.max(1, Math.round(source.width / factor));
  const smallHeight = Math.max(1, Math.round(source.height / factor));
  const middle = createCanvas(source.width / 2, source.height / 2);
  const middleCtx = middle.getContext('2d');
  middleCtx.imageSmoothingQuality = 'high';
  middleCtx.drawImage(source, 0, 0, middle.width, middle.height);
  const small = createCanvas(smallWidth, smallHeight);
  const smallCtx = small.getContext('2d');
  smallCtx.imageSmoothingQuality = 'high';
  smallCtx.drawImage(middle, 0, 0, smallWidth, smallHeight);
  middleCtx.clearRect(0, 0, middle.width, middle.height);
  middleCtx.drawImage(small, 0, 0, middle.width, middle.height);
  const result = createCanvas(source.width, source.height);
  const resultCtx = result.getContext('2d');
  resultCtx.drawImage(middle, 0, 0, result.width, result.height);
  return result;
}
