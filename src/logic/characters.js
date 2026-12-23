import { STAGES } from './stages.js';

export const STARTER_CHARACTERS = [
  { id: 'cat', kind: 'cat', name: 'MOCHI', title: 'THE CAT', shot: 'fish', crowned: false, unlockStage: null },
  { id: 'otter', kind: 'otter', name: 'PEBBLES', title: 'THE OTTER', shot: 'shell', crowned: false, unlockStage: null },
];

const BOSS_SHOTS = ['star', 'starPink', 'starBlue'];

export const CHARACTERS = [
  ...STARTER_CHARACTERS,
  ...STAGES.map((stage, stageIndex) => ({
    id: stage.boss.kind,
    kind: stage.boss.kind,
    name: stage.boss.name,
    title: `STAGE ${stageIndex + 1} BOSS`,
    shot: BOSS_SHOTS[stageIndex % BOSS_SHOTS.length],
    crowned: true,
    unlockStage: stageIndex,
  })),
];

const BY_ID = new Map(CHARACTERS.map((character) => [character.id, character]));

if (BY_ID.size !== CHARACTERS.length) throw new Error('Character ids must be unique');

export const characterById = (id) => BY_ID.get(id) ?? STARTER_CHARACTERS[0];

export const isCharacterId = (id) => BY_ID.has(id);

export const crownEarned = (character, perfectStages) => character.crowned && perfectStages.includes(character.unlockStage);

export function isUnlocked(character, { perfect = [], owned = [] }) {
  return character.unlockStage === null || crownEarned(character, perfect) || owned.includes(character.id);
}

export function unlockedCharacters(world) {
  return CHARACTERS.filter((character) => isUnlocked(character, world));
}

export function wearsCrown(id, { perfect = [], bareHeads = [] }) {
  return crownEarned(characterById(id), perfect) && !bareHeads.includes(id);
}
