import { clamp, lerp } from './geometry.js';
import { DIFFICULTY_MAX, DIFFICULTY_MIN, STAGE_COUNT } from './config.js';

const LEGACY_EASIEST_LEVEL = 2;

export const settingFactor = (level) =>
  (clamp(level, DIFFICULTY_MIN, DIFFICULTY_MAX) - LEGACY_EASIEST_LEVEL) / (DIFFICULTY_MAX - LEGACY_EASIEST_LEVEL);

const roundTenth = (value) => Math.round(value * 10) / 10;

export function stageIntensity(stageIndex, phaseIndex = 0, phaseCount = 1) {
  return clamp((stageIndex + phaseIndex / Math.max(1, phaseCount)) / STAGE_COUNT, 0, 1);
}

export function bossIntensity(stageIndex) {
  return clamp((stageIndex + 1) / STAGE_COUNT, 0, 1);
}

export function offenseParams(difficulty, intensity) {
  const complexity = settingFactor(difficulty.complexity);
  const timePressure = settingFactor(difficulty.time);
  const nodeCount = Math.max(3, Math.round(lerp(4, 6, complexity) + intensity * lerp(3, 8, complexity)));
  const tier = clamp(Math.floor(complexity * 1.2 + intensity * 1.8), 0, 2);
  const secondsPerNode = lerp(1.7, 0.6, timePressure) * (1 - 0.35 * intensity);
  return {
    nodeCount,
    tier,
    timeLimit: roundTenth(2.5 + nodeCount * secondsPerNode),
  };
}

export function defenseParams(difficulty, intensity) {
  const density = settingFactor(difficulty.density);
  const speed = settingFactor(difficulty.speed);
  return {
    duration: roundTenth(10 + 6 * intensity),
    volleysPerSecond: lerp(0.6, 2.0, density) * (1 + 1.1 * intensity),
    projectileSpeed: lerp(55, 125, speed) * (1 + 0.6 * intensity),
    tier: clamp(Math.floor(intensity * 2.4 + density * 0.9), 0, 2),
  };
}

export function bossMaxHealth(stageIndex) {
  return 100 + stageIndex * 3;
}

export function squadSize(intensity) {
  return clamp(5 + Math.round(intensity * 9), 5, 14);
}

export function throwerCount(intensity) {
  return clamp(3 + Math.round(intensity * 4), 3, 7);
}

export function heartChancePerSecond(missingHearts, factor) {
  return missingHearts <= 0 ? 0 : factor * missingHearts * missingHearts;
}
