import { STAGE_COUNT } from './config.js';

const CODE_PREFIX = 'SO1';
const CHECKSUM_LENGTH = 4;

const stageBits = (indices) => indices.reduce((bits, i) => bits | (1n << BigInt(i)), 0n).toString(36);

function stagesFromBits(text) {
  if (typeof text !== 'string' || !/^[0-9a-z]+$/.test(text)) return [];
  const bits = [...text].reduce((total, digit) => total * 36n + BigInt(parseInt(digit, 36)), 0n);
  return Array.from({ length: STAGE_COUNT }, (_, i) => i).filter((i) => (bits >> BigInt(i)) & 1n);
}

function checksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return hash.toString(36).padStart(CHECKSUM_LENGTH, '0').slice(-CHECKSUM_LENGTH).toUpperCase();
}

const toBase64Url = (text) => btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (text) => atob(text.replace(/-/g, '+').replace(/_/g, '/'));

function packBestScores(bestScores) {
  return Array.from({ length: STAGE_COUNT }, (_, i) => (bestScores[i] ? [bestScores[i].score, bestScores[i].character] : 0));
}

function unpackBestScores(packed, world) {
  const scores = {};
  (Array.isArray(packed) ? packed : []).slice(0, STAGE_COUNT).forEach((entry, i) => {
    if (!Array.isArray(entry) || !Number.isFinite(entry[0])) return;
    scores[i] = { score: Math.floor(entry[0]), character: String(entry[1]), cleared: world.cleared.includes(i), perfect: world.perfect.includes(i) };
  });
  return scores;
}

export function encodeSaveCode(world, bestScores = {}) {
  const payload = {
    u: world.unlocked,
    n: world.node,
    c: world.character,
    k: stageBits(world.cleared),
    p: stageBits(world.perfect),
    m: stageBits(world.met),
    $: world.coins,
    o: world.owned,
    b: world.bareHeads,
    s: packBestScores(bestScores),
  };
  const body = toBase64Url(JSON.stringify(payload));
  return `${CODE_PREFIX}-${body}-${checksum(body)}`;
}

export function decodeSaveCode(code) {
  const parts = String(code ?? '').replace(/\s+/g, '').split('-');
  if (parts.length !== 3 || parts[0] !== CODE_PREFIX || checksum(parts[1]) !== parts[2].toUpperCase()) return null;
  try {
    const payload = JSON.parse(fromBase64Url(parts[1]));
    const world = {
      unlocked: payload.u,
      node: payload.n,
      character: payload.c,
      cleared: stagesFromBits(payload.k),
      perfect: stagesFromBits(payload.p),
      met: stagesFromBits(payload.m),
      coins: payload.$,
      owned: payload.o,
      bareHeads: payload.b,
    };
    return { world, bestScores: unpackBestScores(payload.s, world) };
  } catch {
    return null;
  }
}
