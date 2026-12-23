import { PixelBuffer } from '../pixel.js';
import { CRITTER_FRAMES, CRITTER_SPECS, drawCritter } from './critters.js';
import { VEGGIE_SPECS, drawVeggie } from './veggies.js';
import { GIZMO_SPECS, drawGizmo } from './gizmos.js';
import { THROWABLES } from './throwables.js';
import {
  GEM_COLORS,
  SPRINKLE_COLORS,
  drawCloudPuff,
  drawCoin,
  drawCrown,
  drawCupcake,
  drawFishShot,
  drawGem,
  drawHeart,
  drawMustache,
  drawSmallMustache,
  drawPauseIcon,
  drawShellShot,
  drawShoe,
  drawSparkle,
  drawSplat,
  drawSprinkle,
  drawStar,
  drawSun,
  drawThrownTomato,
} from './items.js';

export const ROTATION_STEPS = 16;
const HERO_KINDS = ['cat', 'otter'];
const BOSS_CRITTER_UNIT = 2;
const BOSS_VEGGIE_UNIT = 2.5;
const CROWN_OFFSETS = { dragon: -5, unicorn: -6, frog: -12, hedgehog: -3, tomato: 3, owl: 0, crab: -4, bee: -3, strawberry: 2, controller: 2, invader: 4, duck: -2, robot: -4, teapot: 0 };
const HERO_CROWN_HEADROOM = 5;

export const isVeggie = (kind) => kind in VEGGIE_SPECS;
export const isGizmo = (kind) => kind in GIZMO_SPECS;

export function drawEnemy(kind, frame, unit = 1) {
  if (isVeggie(kind)) return drawVeggie(kind, frame, unit);
  if (isGizmo(kind)) return drawGizmo(kind, frame, unit);
  return drawCritter(kind, frame, unit);
}

function bossUnit(kind) {
  return isVeggie(kind) || isGizmo(kind) ? BOSS_VEGGIE_UNIT : BOSS_CRITTER_UNIT;
}

function crownY(kind, headroom, unit) {
  return headroom + Math.round(((CROWN_OFFSETS[kind] ?? 2) * unit) / BOSS_CRITTER_UNIT);
}

function stampMustache(canvas, body, top, frame, unit, mustache) {
  const y = top + Math.round(16.2 * unit) + (frame === 'bob' ? Math.round(unit) : 0);
  canvas.stamp(mustache, Math.round((body.width - mustache.width) / 2) + 1, y);
}

export function drawHero(kind, frame, crowned = true) {
  if (HERO_KINDS.includes(kind)) return drawCritter(kind, frame);
  const body = drawEnemy(kind, frame, 1);
  const headroom = crowned ? HERO_CROWN_HEADROOM : 0;
  const canvas = new PixelBuffer(body.width, body.height + headroom);
  canvas.stamp(body, 0, headroom);
  if (isVeggie(kind)) stampMustache(canvas, body, headroom, frame, 1, drawSmallMustache());
  if (!crowned) return canvas;
  const crown = drawCrown(1);
  const bob = frame === 'bob' ? 1 : 0;
  canvas.stamp(crown, Math.round((body.width - crown.width) / 2), Math.max(0, crownY(kind, HERO_CROWN_HEADROOM, 1) - 3 + bob));
  return canvas;
}

function rotations(buffer) {
  return Array.from({ length: ROTATION_STEPS }, (_, i) => buffer.rotated((i / ROTATION_STEPS) * Math.PI * 2));
}

export function drawBoss(kind, frame) {
  const veggie = isVeggie(kind);
  const unit = bossUnit(kind);
  const body = drawEnemy(kind, frame, unit);
  const headroom = 12;
  const canvas = new PixelBuffer(body.width, body.height + headroom);
  canvas.stamp(body, 0, headroom);
  const crown = drawCrown(2);
  canvas.stamp(crown, Math.round((body.width - crown.width) / 2), headroom + (CROWN_OFFSETS[kind] ?? 2) + (frame === 'bob' ? 2 : 0));
  if (veggie) stampMustache(canvas, body, headroom, frame, unit, drawMustache(2));
  return canvas;
}

export function buildSpriteBuffers() {
  const enemies = {};
  for (const kind of [...Object.keys(CRITTER_SPECS), ...Object.keys(VEGGIE_SPECS), ...Object.keys(GIZMO_SPECS)]) {
    if (HERO_KINDS.includes(kind)) continue;
    enemies[kind] = Object.fromEntries(CRITTER_FRAMES.map((frame) => [frame, drawEnemy(kind, frame)]));
  }
  const heroes = Object.fromEntries(
    HERO_KINDS.map((kind) => [kind, Object.fromEntries(CRITTER_FRAMES.map((frame) => [frame, drawCritter(kind, frame)]))]),
  );
  return {
    enemies,
    heroes,
    items: {
      cupcake: drawCupcake(),
      sprinkles: SPRINKLE_COLORS.map((_, i) => drawSprinkle(i)),
      shoe: rotations(drawShoe()),
      tomato: rotations(drawThrownTomato()),
      ...Object.fromEntries(Object.entries(THROWABLES).map(([id, spec]) => [id, rotations(spec.draw())])),
      heart: drawHeart(true),
      heartEmpty: drawHeart(false),
      star: drawStar(),
      starPink: drawStar('#ff8fd0'),
      starBlue: drawStar('#8fd8ff'),
      sparkle: drawSparkle(),
      gems: GEM_COLORS.map((_, i) => drawGem(i)),
      fish: drawFishShot(),
      shell: drawShellShot(),
      puff: drawCloudPuff(12),
      puffSmall: drawCloudPuff(7),
      splat: drawSplat(),
      pause: drawPauseIcon(),
      crown: drawCrown(1),
      coin: drawCoin(),
      sun: { idle: drawSun('idle', 1), bob: drawSun('bob', 1), blink: drawSun('blink', 1) },
    },
  };
}

export function buildHeroBuffers(kind, crowned = true) {
  return Object.fromEntries(CRITTER_FRAMES.map((frame) => [frame, drawHero(kind, frame, crowned)]));
}

export function buildBossBuffers(kind) {
  return Object.fromEntries(CRITTER_FRAMES.map((frame) => [frame, drawBoss(kind, frame)]));
}
