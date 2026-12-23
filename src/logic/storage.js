import { DEFAULT_SETTINGS, DIFFICULTY_KEYS, DIFFICULTY_MAX, DIFFICULTY_MIN, STAGE_COUNT } from './config.js';
import { clamp } from './geometry.js';
import { characterById, isCharacterId, isUnlocked, unlockedCharacters, wearsCrown } from './characters.js';
import { characterPrice } from './coins.js';
import { decodeSaveCode, encodeSaveCode } from './saveCode.js';

const PREFIX = 'sunsandotters.v1.';
export const STAGE_SCORE_LIMIT = 5;
const LEGACY_DIFFICULTY_MAX = 5;
const LEGACY_KEYS = ['progress', 'highscores', 'unlocked'];
const UNSLOTTED_SAVE_KEYS = ['world', 'stagescores', ...LEGACY_KEYS];
const SLOT_DATA_KEYS = ['world', 'stagescores'];
export const SLOT_COUNT = 3;

const slotKey = (slot, key) => `slot${slot + 1}.${key}`;

function sanitizeSlotMeta(raw) {
  return { lastPlayed: Array.from({ length: SLOT_COUNT }, (_, i) => (Number.isFinite(raw?.lastPlayed?.[i]) ? raw.lastPlayed[i] : null)) };
}

export function latestSlot({ lastPlayed }) {
  let latest = 0;
  lastPlayed.forEach((time, i) => {
    if (time !== null && (lastPlayed[latest] === null || time > lastPlayed[latest])) latest = i;
  });
  return latest;
}

export function memoryBackend() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

function defaultBackend() {
  try {
    const probe = `${PREFIX}probe`;
    globalThis.localStorage.setItem(probe, '1');
    globalThis.localStorage.removeItem(probe);
    return globalThis.localStorage;
  } catch {
    return memoryBackend();
  }
}

function difficultyScaleOf(raw) {
  return raw?.difficultyScale === DIFFICULTY_MAX ? 1 : DIFFICULTY_MAX / LEGACY_DIFFICULTY_MAX;
}

function sanitizeSettings(raw) {
  const scale = difficultyScaleOf(raw);
  const difficulty = {};
  for (const key of DIFFICULTY_KEYS) {
    const value = Number(raw?.difficulty?.[key]) * scale;
    difficulty[key] = Number.isFinite(value) ? clamp(Math.round(value), DIFFICULTY_MIN, DIFFICULTY_MAX) : DEFAULT_SETTINGS.difficulty[key];
  }
  const volume = (value, fallback) => (Number.isFinite(Number(value)) ? clamp(Number(value), 0, 1) : fallback);
  return {
    difficulty,
    difficultyScale: DIFFICULTY_MAX,
    musicVolume: volume(raw?.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: volume(raw?.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    oneHit: raw?.oneHit === true,
    shield: raw?.shield === true,
  };
}

const stageIndexList = (list) =>
  [...new Set((Array.isArray(list) ? list : []).filter((i) => Number.isInteger(i) && i >= 0 && i < STAGE_COUNT))].sort((a, b) => a - b);

const stageIndex = (value, fallback = 0) => (Number.isInteger(value) ? clamp(value, 0, STAGE_COUNT - 1) : fallback);

const characterIdList = (list, keep = () => true) =>
  [...new Set((Array.isArray(list) ? list : []).filter((id) => isCharacterId(id) && keep(characterById(id))))];

const coinCount = (value) => (Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);

export function sanitizeWorld(raw, legacyUnlocked = 0) {
  const cleared = stageIndexList(raw?.cleared);
  const perfect = stageIndexList(raw?.perfect).filter((i) => cleared.includes(i));
  const unlocked = Math.max(stageIndex(raw?.unlocked, 0), stageIndex(legacyUnlocked, 0), ...cleared.map((i) => Math.min(STAGE_COUNT - 1, i + 1)));
  const met = stageIndexList([...(Array.isArray(raw?.met) ? raw.met : []), ...cleared]);
  const owned = characterIdList(raw?.owned, (c) => c.unlockStage !== null);
  const bareHeads = characterIdList(raw?.bareHeads);
  const character = isCharacterId(raw?.character) && isUnlocked(characterById(raw.character), { perfect, owned }) ? raw.character : 'cat';
  return {
    unlocked,
    node: Math.min(stageIndex(raw?.node, 0), unlocked),
    character,
    cleared,
    perfect,
    met,
    coins: coinCount(raw?.coins),
    owned,
    bareHeads,
  };
}

export const canBuyCharacter = (character, world) =>
  !isUnlocked(character, world) && world.cleared.includes(character.unlockStage) && world.coins >= characterPrice(character);

export const bossMet = (world, stageIndex) => world.met.includes(stageIndex);

function sanitizeScoreList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((entry) => Number.isFinite(entry?.score))
    .map((entry) => ({ score: Math.floor(entry.score), character: String(entry.character ?? 'cat'), cleared: !!entry.cleared, perfect: !!entry.perfect, date: String(entry.date ?? '') }))
    .sort((a, b) => b.score - a.score)
    .slice(0, STAGE_SCORE_LIMIT);
}

export function createStore(backend = defaultBackend(), { now = () => Date.now() } = {}) {
  const read = (key) => {
    try {
      const raw = backend.getItem(PREFIX + key);
      return raw === null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      backend.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage full or unavailable: progress simply won't persist */
    }
  };
  const remove = (key) => backend.removeItem(PREFIX + key);

  const loadSlotMeta = () => sanitizeSlotMeta(read('slots'));
  const touchSlot = (index) => {
    const meta = loadSlotMeta();
    meta.lastPlayed[index] = now();
    write('slots', meta);
  };

  const migrateUnslottedSave = () => {
    if (read('slots') !== null) return;
    const meta = loadSlotMeta();
    if (UNSLOTTED_SAVE_KEYS.some((key) => read(key) !== null)) {
      write(slotKey(0, 'world'), sanitizeWorld(read('world'), read('unlocked')));
      const scores = read('stagescores');
      if (scores !== null) write(slotKey(0, 'stagescores'), scores);
      if (read(slotKey(0, 'world')) === null) return;
      meta.lastPlayed[0] = now();
    }
    write('slots', meta);
    for (const key of UNSLOTTED_SAVE_KEYS) remove(key);
  };

  migrateUnslottedSave();
  let slot = latestSlot(loadSlotMeta());
  const readSlot = (key) => read(slotKey(slot, key));
  const writeSlot = (key, value) => write(slotKey(slot, key), value);

  const loadAllStageScores = () => {
    const raw = readSlot('stagescores');
    return raw && typeof raw === 'object' ? raw : {};
  };

  const store = {
    loadSettings: () => sanitizeSettings(read('settings')),
    saveSettings: (settings) => write('settings', sanitizeSettings(settings)),

    loadWorld: () => sanitizeWorld(readSlot('world')),
    saveWorld(world) {
      writeSlot('world', sanitizeWorld(world));
      touchSlot(slot);
    },
    updateWorld(changes) {
      const world = { ...store.loadWorld(), ...changes };
      store.saveWorld(world);
      return store.loadWorld();
    },
    hasStarted: () => readSlot('world') !== null,

    get activeSlot() {
      return slot;
    },
    useSlot(index) {
      slot = clamp(index, 0, SLOT_COUNT - 1);
      if (store.hasStarted()) touchSlot(slot);
    },
    slotSummary(index) {
      const raw = read(slotKey(index, 'world'));
      if (raw === null) return null;
      const world = sanitizeWorld(raw);
      return {
        cleared: world.cleared.length,
        perfect: world.perfect.length,
        friends: unlockedCharacters(world).length,
        coins: world.coins,
        character: world.character,
        crowned: wearsCrown(world.character, world),
        lastPlayed: loadSlotMeta().lastPlayed[index],
      };
    },
    deleteSlot(index) {
      for (const key of SLOT_DATA_KEYS) remove(slotKey(index, key));
      const meta = loadSlotMeta();
      meta.lastPlayed[index] = null;
      write('slots', meta);
    },

    stageScores: (index) => sanitizeScoreList(loadAllStageScores()[index]),
    bestScore: (index) => store.stageScores(index)[0]?.score ?? 0,

    recordStageResult(index, { score, character, cleared = false, perfect = false, coins = 0, date = new Date().toISOString().slice(0, 10) }) {
      const previousBest = store.bestScore(index);
      const all = loadAllStageScores();
      const record = { score: Math.floor(score), character, cleared, perfect: cleared && perfect, date };
      const list = sanitizeScoreList([...(all[index] ?? []), record]);
      writeSlot('stagescores', { ...all, [index]: list });
      const rank = list.findIndex((entry) => entry.score === record.score && entry.date === record.date && entry.character === record.character);

      const before = store.loadWorld();
      const firstPerfect = record.perfect && !before.perfect.includes(index);
      const firstClear = cleared && !before.cleared.includes(index);
      const after = store.updateWorld({
        coins: before.coins + coinCount(coins),
        ...(cleared && {
          cleared: [...before.cleared, index],
          perfect: record.perfect ? [...before.perfect, index] : before.perfect,
          unlocked: Math.max(before.unlocked, Math.min(STAGE_COUNT - 1, index + 1)),
        }),
      });
      return { rank, newBest: record.score > previousBest, firstClear, firstPerfect, coins: after.coins };
    },

    buyCharacter(id) {
      const world = store.loadWorld();
      const character = characterById(id);
      if (character.id !== id || !canBuyCharacter(character, world)) return null;
      return store.updateWorld({ coins: world.coins - characterPrice(character), owned: [...world.owned, id], character: id });
    },

    markBossMet(index) {
      const world = store.loadWorld();
      return bossMet(world, index) ? world : store.updateWorld({ met: [...world.met, index] });
    },

    toggleCrown(id) {
      const { bareHeads } = store.loadWorld();
      return store.updateWorld({ bareHeads: bareHeads.includes(id) ? bareHeads.filter((other) => other !== id) : [...bareHeads, id] });
    },

    exportSlot(index) {
      const raw = read(slotKey(index, 'world'));
      if (raw === null) return null;
      const scores = read(slotKey(index, 'stagescores')) ?? {};
      const bestScores = Object.fromEntries(Object.keys(scores).map((i) => [i, sanitizeScoreList(scores[i])[0]]).filter(([, best]) => best));
      return encodeSaveCode(sanitizeWorld(raw), bestScores);
    },

    importSlot(index, code) {
      const decoded = decodeSaveCode(code);
      if (!decoded) return false;
      const date = new Date().toISOString().slice(0, 10);
      const scores = Object.fromEntries(Object.entries(decoded.bestScores).map(([i, best]) => [i, sanitizeScoreList([{ ...best, date }])]));
      write(slotKey(index, 'world'), sanitizeWorld(decoded.world));
      write(slotKey(index, 'stagescores'), scores);
      touchSlot(index);
      return true;
    },

    deleteAllSlots() {
      for (let index = 0; index < SLOT_COUNT; index++) store.deleteSlot(index);
      for (const key of UNSLOTTED_SAVE_KEYS) remove(key);
      slot = 0;
    },
  };
  return store;
}
