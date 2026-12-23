export const VIEW_WIDTH = 240;
export const MIN_VIEW_HEIGHT = 320;
export const MAX_VIEW_HEIGHT = 480;

export const STAGE_COUNT = 60;
export const MAX_LIVES = 5;

export const DIFFICULTY_MIN = 1;
export const DIFFICULTY_MAX = 10;
export const DIFFICULTY_KEYS = ['complexity', 'time', 'density', 'speed'];

export const DEFAULT_SETTINGS = Object.freeze({
  difficulty: Object.freeze({ complexity: 5, time: 5, density: 5, speed: 5 }),
  musicVolume: 0.6,
  sfxVolume: 0.8,
  oneHit: false,
  shield: false,
});

export const NODE_HIT_RADIUS = 12;
export const STRAY_TOLERANCE = 20;
export const PLAYER_HITBOX_RADIUS = 4.5;
export const GRAZE_RADIUS = 16;
export const INVULNERABLE_SECONDS = 1.6;

export const HUD_HEIGHT = 22;

export const HEART_PICKUP_RADIUS = 13;
export const HEART_FALL_SPEED = 38;
export const HEART_CHANCE_PER_SECOND_PER_MISSING_SQUARED = 0.004;
export const COIN_FALL_SPEED = 52;
