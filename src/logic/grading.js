export const GRADES = {
  perfect: { key: 'perfect', quality: 1, killFraction: 1, scoreMultiplier: 3, bossDamage: 34, fanfare: 3, keepsCombo: true },
  great: { key: 'great', quality: 0.75, killFraction: 0.8, scoreMultiplier: 2, bossDamage: 26, fanfare: 2, keepsCombo: true },
  good: { key: 'good', quality: 0.5, killFraction: 0.6, scoreMultiplier: 1.5, bossDamage: 18, fanfare: 1, keepsCombo: false },
  ok: { key: 'ok', quality: 0.25, killFraction: 0.4, scoreMultiplier: 1, bossDamage: 12, fanfare: 0, keepsCombo: false },
  miss: { key: 'miss', quality: 0, killFraction: 0, scoreMultiplier: 0.5, bossDamage: 0, fanfare: 0, keepsCombo: false },
};

export const GRADE_LABELS = {
  cat: { perfect: 'PURRFECT!!', great: 'PAW-SOME!', good: 'NICE!', ok: 'OKAY~', miss: 'OOPSIE...' },
  otter: { perfect: 'OTTERLY PERFECT!', great: 'SHELL-EBRATE!', good: 'NICE!', ok: 'OKAY~', miss: 'OOPSIE...' },
  default: { perfect: 'PERFECT!!', great: 'GREAT!', good: 'NICE!', ok: 'OKAY~', miss: 'OOPSIE...' },
};

export const gradeLabels = (character) => GRADE_LABELS[character] ?? GRADE_LABELS.default;

const PERFECT_SPEED = 0.5;
const GREAT_SPEED = 0.75;
const MISS_KILL_SCALE = 0.35;
const MISS_BOSS_DAMAGE = 6;
const TIME_BONUS_MAX = 1000;

function gradeKeyFor({ completed, mistakes, retries, speedRatio }) {
  if (!completed) return 'miss';
  const slips = mistakes + retries;
  if (slips === 0 && speedRatio <= PERFECT_SPEED) return 'perfect';
  if (slips <= 1 && speedRatio <= GREAT_SPEED) return 'great';
  if (slips <= 3) return 'good';
  return 'ok';
}

export function gradeTrace({ completed, mistakes, retries, timeUsed, timeLimit, bestProgress = 0 }) {
  const speedRatio = Math.min(1, timeUsed / Math.max(0.001, timeLimit));
  const grade = GRADES[gradeKeyFor({ completed, mistakes, retries, speedRatio })];
  const killFraction = completed ? grade.killFraction : MISS_KILL_SCALE * bestProgress;
  const bossDamage = completed ? grade.bossDamage : Math.round(MISS_BOSS_DAMAGE * bestProgress);
  return {
    grade: grade.key,
    fanfare: grade.fanfare,
    scoreMultiplier: grade.scoreMultiplier,
    keepsCombo: grade.keepsCombo,
    killFraction,
    bossDamage,
    speedRatio,
    timeBonus: completed ? Math.round((1 - speedRatio) * TIME_BONUS_MAX) : 0,
    mistakes,
    retries,
  };
}

export function comboMultiplier(combo) {
  return Math.min(3, 1 + combo * 0.25);
}
