import { MAX_VIEW_HEIGHT, MIN_VIEW_HEIGHT, VIEW_WIDTH } from './logic/config.js';
import { clamp } from './logic/geometry.js';
import { createStore } from './logic/storage.js';
import { SpriteAtlas } from './render/atlas.js';
import { AudioEngine } from './audio/engine.js';
import { isInsideSaveCodeDialog } from './saveCodeDialog.js';

const MAX_PIXEL_SCALE = 6;
const MAX_FRAME_SECONDS = 1 / 20;

export class App {
  constructor(canvas, { scenes, params = {}, storage } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.params = params;
    this.sceneFactories = scenes;
    this.width = VIEW_WIDTH;
    this.height = this.computeViewHeight();
    this.atlas = new SpriteAtlas();
    this.store = createStore(storage);
    this.settings = this.store.loadSettings();
    this.audio = new AudioEngine();
    this.audio.setVolumes(this.settings);
    this.muted = params.mute === '1';
    this.timeScale = Number(params.speed) || 1;
    this.scene = null;
    this.lastTime = null;
    this.activePointer = null;
    this.frozen = false;
    this.resize();
    this.bindInput();
    window.addEventListener('resize', () => this.resize());
  }

  computeViewHeight() {
    const aspect = window.innerHeight / Math.max(1, window.innerWidth);
    return clamp(Math.round(VIEW_WIDTH * aspect), MIN_VIEW_HEIGHT, MAX_VIEW_HEIGHT);
  }

  resize() {
    const cssScale = Math.min(window.innerWidth / this.width, window.innerHeight / this.height);
    const dpr = window.devicePixelRatio || 1;
    this.pixelScale = clamp(Math.ceil(cssScale * dpr), 1, MAX_PIXEL_SCALE);
    this.canvas.width = this.width * this.pixelScale;
    this.canvas.height = this.height * this.pixelScale;
    this.canvas.style.width = `${Math.floor(this.width * cssScale)}px`;
    this.canvas.style.height = `${Math.floor(this.height * cssScale)}px`;
  }

  toLogical(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.width,
      y: ((event.clientY - rect.top) / rect.height) * this.height,
    };
  }

  bindInput() {
    const canvas = this.canvas;
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (!this.muted) this.audio.unlock();
      this.scene?.onAudioUnlocked?.();
      if (this.activePointer !== null) return;
      this.activePointer = event.pointerId;
      canvas.setPointerCapture?.(event.pointerId);
      this.scene?.pointerDown?.(this.toLogical(event));
    });
    canvas.addEventListener('pointermove', (event) => {
      event.preventDefault();
      if (event.pointerId !== this.activePointer) return;
      const events = event.getCoalescedEvents?.() ?? [event];
      for (const e of events.length ? events : [event]) this.scene?.pointerMove?.(this.toLogical(e));
    });
    const release = (event) => {
      if (!this.muted) this.audio.unlock();
      if (event.pointerId !== this.activePointer) return;
      this.activePointer = null;
      this.scene?.pointerUp?.(this.toLogical(event));
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    for (const type of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) {
      document.addEventListener(
        type,
        (event) => {
          if (!isInsideSaveCodeDialog(event.target)) event.preventDefault();
        },
        { passive: false },
      );
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.scene?.onHidden?.();
    });
  }

  go(name, options = {}) {
    this.scene?.exit?.();
    this.activePointer = null;
    const factory = this.sceneFactories[name];
    if (!factory) throw new Error(`Unknown scene: ${name}`);
    this.scene = factory(this, options);
    this.sceneName = name;
    this.scene.enter?.();
    return this.scene;
  }

  saveSettings(settings) {
    this.settings = settings;
    this.store.saveSettings(settings);
    this.audio.setVolumes(settings);
  }

  sfx(name, detail) {
    if (!this.muted) this.audio.sfx(name, detail);
  }

  music(mood, seed) {
    if (!this.muted) this.audio.playMusic(mood, seed);
  }

  start() {
    const frame = (timestamp) => {
      const dt = this.lastTime === null ? 0 : Math.min(MAX_FRAME_SECONDS, (timestamp - this.lastTime) / 1000);
      this.lastTime = timestamp;
      this.step(dt * this.timeScale);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  step(dt) {
    if (!this.frozen) this.scene?.update?.(dt);
    const ctx = this.ctx;
    ctx.setTransform(this.pixelScale, 0, 0, this.pixelScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.scene?.draw?.(ctx);
  }
}
