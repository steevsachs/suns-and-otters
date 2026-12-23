import { PixelBuffer } from './pixel.js';
import { bufferToCanvas } from './canvas.js';
import { buildBossBuffers, buildHeroBuffers, buildSpriteBuffers } from './sprites/index.js';

function convert(value) {
  if (value instanceof PixelBuffer) return bufferToCanvas(value);
  if (Array.isArray(value)) return value.map(convert);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, convert(v)]));
  return value;
}

export class SpriteAtlas {
  constructor() {
    const sheet = convert(buildSpriteBuffers());
    this.enemies = sheet.enemies;
    this.heroes = sheet.heroes;
    this.items = sheet.items;
    this.bosses = new Map();
  }

  hero(kind, crowned = true) {
    const key = crowned ? kind : `${kind}:bare`;
    if (!this.heroes[key]) this.heroes[key] = convert(buildHeroBuffers(kind, crowned));
    return this.heroes[key];
  }

  boss(kind) {
    if (!this.bosses.has(kind)) this.bosses.set(kind, convert(buildBossBuffers(kind)));
    return this.bosses.get(kind);
  }

  rotationFrame(frames, angle) {
    const turns = ((angle / (Math.PI * 2)) % 1 + 1) % 1;
    return frames[Math.round(turns * frames.length) % frames.length];
  }
}
