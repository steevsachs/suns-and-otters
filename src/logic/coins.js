import { GRADES } from './grading.js';
import { STAGE_COUNT } from './config.js';

export const COIN_REWARDS = Object.freeze({ progress: 6, clear: 6, style: 6, flawless: 4 });
export const COIN_PICKUPS_PER_ATTEMPT = 6;
export const COIN_PICKUPS_PER_DEFENSE = 2;
export const COIN_DROP_CHANCE_PER_SECOND = 0.35;
export const COIN_DROP_CUTOFF_SECONDS = 3;

const PRICE_TIERS = [
  { untilStage: STAGE_COUNT / 3, price: 100 },
  { untilStage: (STAGE_COUNT * 2) / 3, price: 350 },
  { untilStage: Infinity, price: 500 },
];

export function characterPrice(character) {
  if (character.unlockStage === null) return null;
  return PRICE_TIERS.find((tier) => character.unlockStage < tier.untilStage).price;
}

export const traceQuality = (gradeKey) => GRADES[gradeKey]?.quality ?? 0;

export function attemptCoins({ progress = 0, cleared = false, perfect = false, traces = 0, traceQualityTotal = 0, coinsFound = 0 }) {
  const style = traces > 0 ? traceQualityTotal / traces : 0;
  const breakdown = {
    progress: Math.round(COIN_REWARDS.progress * Math.min(1, Math.max(0, progress))),
    clear: cleared ? COIN_REWARDS.clear : 0,
    style: Math.round(COIN_REWARDS.style * style),
    flawless: cleared && perfect ? COIN_REWARDS.flawless : 0,
    found: coinsFound,
  };
  return { ...breakdown, total: Object.values(breakdown).reduce((sum, value) => sum + value, 0) };
}
