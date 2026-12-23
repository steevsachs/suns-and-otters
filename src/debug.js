import { STAGE_COUNT } from './logic/config.js';
import { isCharacterId } from './logic/characters.js';
import { VOLLEY_KINDS } from './logic/defense.js';

export function parseParams(search) {
  return Object.fromEntries(new URLSearchParams(search));
}

export function seedProgressFromParams(store, params) {
  if (params.slot) store.useSlot(Number(params.slot) - 1);
  if (params.coins) store.updateWorld({ coins: Number(params.coins) });
  const unlocked = Number(params.unlock);
  if (!unlocked) return;
  const cleared = Array.from({ length: Math.min(STAGE_COUNT, unlocked) - 1 }, (_, i) => i);
  store.updateWorld({ unlocked: unlocked - 1, cleared, perfect: cleared.filter((i) => i % 3 === 0), node: Math.max(0, unlocked - 2) });
}

export function scenarioFromParams(params) {
  const stageIndex = Math.max(0, Math.min(STAGE_COUNT - 1, (Number(params.stage) || 1) - 1));
  const difficulty = {};
  for (const [param, key] of [['cx', 'complexity'], ['tm', 'time'], ['dn', 'density'], ['sp', 'speed']]) {
    if (params[param]) difficulty[key] = Number(params[param]);
  }
  return {
    scene: params.scene ?? 'title',
    options: {
      stageIndex,
      character: isCharacterId(params.char) ? params.char : undefined,
      score: Number(params.score) || 0,
      lives: Number(params.lives) || undefined,
      oneHit: params.onehit === '1' ? true : undefined,
      shield: params.shield === '1' ? true : undefined,
      seed: Number(params.seed) || undefined,
      startAtBoss: params.boss === '1',
      startPhase: Number(params.phase) || 0,
      invincible: params.god === '1',
      heartChanceFactor: params.heartodds ? Number(params.heartodds) : undefined,
      theme: params.theme || undefined,
      volley: VOLLEY_KINDS.includes(params.volley) ? params.volley : undefined,
      autopilot: params.bot !== undefined ? Number(params.bot) || 1 : undefined,
      difficulty,
      stats: { popped: 42, perfects: 3, traces: 5, hits: 0, grazes: 17, heartsLost: params.perfect === '1' ? 0 : 2, heals: 1, stageStartScore: 0 },
      perfect: params.perfect === '1',
      coins: { total: 18 },
      focus: params.stage ? stageIndex : undefined,
      walkTo: params.walk ? Number(params.walk) - 1 : undefined,
    },
    fastForward: Number(params.t) || 0,
    freeze: params.freeze === '1',
    debugPanel: params.debug === '1',
  };
}

export function installDebugPanel(app) {
  const panel = document.createElement('div');
  panel.id = 'debug';
  const info = document.createElement('span');
  info.className = 'info';
  const actions = {
    PERFECT: (s) => s.debugCompleteTrace('perfect'),
    GOOD: (s) => s.debugCompleteTrace('good'),
    MISS: (s) => s.debugCompleteTrace('miss'),
    SKIP: (s) => s.debugSkipPhase(),
    BOSS: (s) => s.debugJumpToBoss(),
    'BOSS-50': (s) => s.debugDamageBoss(50),
    GOD: (s) => (s.invincible = !s.invincible),
    '+LIFE': (s) => (s.lives = Math.min(s.maxLives, s.lives + 1)),
    FREEZE: () => (app.frozen = !app.frozen),
    'SPEED x2': () => (app.timeScale = app.timeScale === 1 ? 2 : app.timeScale === 2 ? 4 : 1),
  };
  for (const [label, action] of Object.entries(actions)) {
    const button = document.createElement('button');
    button.textContent = label;
    button.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      const session = app.scene?.session;
      if (session || label === 'FREEZE' || label === 'SPEED x2') action(session);
    });
    panel.append(button);
  }
  panel.append(info);
  document.body.append(panel);
  let frames = 0;
  let last = performance.now();
  const tick = () => {
    frames++;
    const now = performance.now();
    if (now - last > 500) {
      const s = app.scene?.session;
      const fps = Math.round((frames * 1000) / (now - last));
      info.textContent = s ? `${fps}fps ${s.state} ${s.offense?.pattern.template ?? ''} x${app.timeScale}${s.invincible ? ' GOD' : ''}` : `${fps}fps ${app.sceneName}`;
      frames = 0;
      last = now;
    }
    requestAnimationFrame(tick);
  };
  tick();
}
