import { GameSession } from '../logic/session.js';
import { AutoPilot } from '../logic/bot.js';
import { MAX_LIVES } from '../logic/config.js';
import { STAGES } from '../logic/stages.js';
import { characterById, wearsCrown } from '../logic/characters.js';
import { attemptCoins } from '../logic/coins.js';
import { GameRenderer } from '../render/gameRenderer.js';
import { SFX_FOR_EVENT } from '../audio/engine.js';
import { drawText } from '../render/text.js';
import { Button, ButtonGroup, PANEL_THEMES, drawPanel } from '../render/ui.js';

const PAUSE_HIT = { x: 0, y: 0, w: 18, h: 18 };
const END_DELAY = { stageClear: 0.4, gameOver: 2.2 };

const INTENSITY_FOR_STATE = {
  intro: 0,
  phaseIntro: 1,
  offense: 1,
  offenseResolve: 1,
  defense: 2,
  defenseResolve: 1,
  bossIntro: 2,
  bossDefeated: 0,
};

export function createGameScene(app, options = {}) {
  const params = app.params;
  const stageIndex = options.stageIndex ?? 0;
  const world = app.store.loadWorld();
  const character = characterById(options.character ?? world.character).id;
  const crowned = wearsCrown(character, world);
  const maxLives = (options.oneHit ?? app.settings.oneHit) ? 1 : MAX_LIVES;
  const session = new GameSession({
    stageIndex,
    character,
    difficulty: { ...app.settings.difficulty, ...(options.difficulty ?? {}) },
    seed: options.seed ?? (Number(params.seed) || Date.now()),
    width: app.width,
    height: app.height,
    score: options.score ?? 0,
    maxLives,
    shield: options.shield ?? app.settings.shield,
    lives: options.lives ?? maxLives,
    startAtBoss: !!options.startAtBoss,
    startPhase: options.startPhase ?? 0,
    invincible: !!options.invincible,
    ...(options.heartChanceFactor !== undefined ? { heartChanceFactor: options.heartChanceFactor } : {}),
    forcedVolley: options.volley ?? null,
  });
  const renderer = new GameRenderer({
    atlas: app.atlas,
    width: app.width,
    height: app.height,
    stageIndex,
    stageName: STAGES[stageIndex].name,
    theme: options.theme ?? STAGES[stageIndex].theme,
    character,
    crowned,
  });
  renderer.displayScore = session.score;
  renderer.effects.onGemCollected = () => app.sfx('gem');
  const pilot = options.autopilot !== undefined ? new AutoPilot({ skill: options.autopilot }) : null;
  let paused = false;
  let endTimer = 0;
  let currentMood = null;
  const pauseMenu = new ButtonGroup([
    new Button({ id: 'resume', label: 'RESUME', x: 60, y: app.height / 2 - 6, w: 120, h: 22, theme: 'pink', textStyle: 'pink' }),
    new Button({ id: 'quit', label: 'BACK TO MAP', x: 60, y: app.height / 2 + 24, w: 120, h: 22, theme: 'sky' }),
  ]);

  const syncMusic = () => {
    const mood = session.isBossFight ? 'boss' : 'stage';
    if (mood !== currentMood) {
      currentMood = mood;
      app.music(mood, 1000 + stageIndex * 77 + (mood === 'boss' ? 9 : 0));
    }
    app.audio.setIntensity(INTENSITY_FOR_STATE[session.state] ?? 1);
  };

  const handleEvents = () => {
    for (const event of session.drainEvents()) {
      renderer.handleEvent(event, session);
      const sfx = SFX_FOR_EVENT[event.type]?.(event);
      if (sfx) app.sfx(...sfx);
      if (event.type === 'state') syncMusic();
      if (event.type === 'bossIntro') app.store.markBossMet(stageIndex);
    }
  };

  const finish = () => {
    const cleared = session.state === 'stageClear';
    const perfect = session.isPerfectRun;
    const { stats } = session;
    const summary = {
      stageIndex,
      character,
      score: session.score,
      lives: session.lives,
      stats: { ...stats },
      cleared,
      perfect,
      coins: attemptCoins({ progress: session.progress, cleared, perfect, traces: stats.traces, traceQualityTotal: stats.traceQualityTotal, coinsFound: stats.coinsFound }),
    };
    app.go(summary.cleared ? 'results' : 'gameover', summary);
  };

  const scene = {
    session,
    renderer,
    get paused() {
      return paused;
    },
    enter() {
      syncMusic();
    },
    exit() {
      app.audio.setIntensity(0);
    },
    onAudioUnlocked() {
      if (!app.audio.song) {
        currentMood = null;
        syncMusic();
      }
    },
    onHidden() {
      if (!session.isFinished) paused = true;
    },
    fastForward(seconds, dt = 1 / 60) {
      for (let t = 0; t < seconds; t += dt) scene.tick(dt);
    },
    tick(dt) {
      if (pilot) pilot.update(session, dt);
      session.update(dt);
      handleEvents();
      renderer.update(dt, session);
    },
    update(dt) {
      if (paused) return;
      scene.tick(dt);
      if (session.isFinished) {
        endTimer += dt;
        if (endTimer >= END_DELAY[session.state]) finish();
      }
    },
    draw(ctx) {
      renderer.draw(ctx, session);
      if (session.state === 'gameOver') {
        ctx.fillStyle = `rgba(30,10,40,${Math.min(0.6, endTimer)})`;
        ctx.fillRect(0, 0, app.width, app.height);
        drawText(ctx, 'OH NO!', app.width / 2, app.height * 0.4, { style: 'danger', scale: 4 });
      }
      if (paused) {
        ctx.fillStyle = 'rgba(30,10,40,0.6)';
        ctx.fillRect(0, 0, app.width, app.height);
        drawPanel(ctx, 40, app.height / 2 - 50, 160, 108, PANEL_THEMES.pink);
        drawText(ctx, 'PAUSED', app.width / 2, app.height / 2 - 38, { style: 'pink', scale: 2 });
        pauseMenu.draw(ctx);
      }
    },
    pointerDown(p) {
      if (paused) {
        pauseMenu.pointerDown(p);
        return;
      }
      if (p.x <= PAUSE_HIT.x + PAUSE_HIT.w && p.y <= PAUSE_HIT.y + PAUSE_HIT.h) {
        app.sfx('click');
        session.pointerUp(p);
        paused = true;
        return;
      }
      if (!pilot) session.pointerDown(p);
      handleEvents();
    },
    pointerMove(p) {
      if (paused) {
        pauseMenu.pointerMove(p);
        return;
      }
      if (!pilot) session.pointerMove(p);
      handleEvents();
    },
    pointerUp(p) {
      if (paused) {
        const button = pauseMenu.pointerUp(p);
        if (button?.id === 'resume') {
          app.sfx('click');
          paused = false;
        }
        if (button?.id === 'quit') {
          app.sfx('back');
          app.go('map', { focus: stageIndex });
        }
        return;
      }
      if (!pilot) session.pointerUp(p);
      handleEvents();
    },
  };
  return scene;
}
