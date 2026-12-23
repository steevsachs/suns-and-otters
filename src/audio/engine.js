import { MOODS, STEPS_PER_BAR, SongGenerator } from './composer.js';

const LOOKAHEAD_SECONDS = 0.25;
const TICK_MS = 50;

const midiToHz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function pulseWave(ctx, duty) {
  const harmonics = 48;
  const real = new Float32Array(harmonics);
  const imag = new Float32Array(harmonics);
  for (let n = 1; n < harmonics; n++) imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  return ctx.createPeriodicWave(real, imag);
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicVolume = 0.6;
    this.sfxVolume = 0.8;
    this.song = null;
    this.timer = null;
    this.intensity = 1;
    this.lastSfx = new Map();
  }

  get ready() {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  unlock() {
    if (!this.ctx) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      this.ctx = new Context();
      this.buildGraph();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const buffer = this.ctx.createBuffer(1, 1, 22050);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);
    source.start(0);
  }

  buildGraph() {
    const ctx = this.ctx;
    this.master = ctx.createDynamicsCompressor();
    this.master.threshold.value = -14;
    this.master.ratio.value = 4;
    this.master.connect(ctx.destination);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.musicVolume * 0.5;
    this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.sfxVolume * 0.6;
    this.sfxBus.connect(this.master);

    this.echo = ctx.createDelay(1);
    this.echoFeedback = ctx.createGain();
    this.echoFeedback.gain.value = 0.32;
    const echoTone = ctx.createBiquadFilter();
    echoTone.type = 'lowpass';
    echoTone.frequency.value = 2600;
    const echoOut = ctx.createGain();
    echoOut.gain.value = 0.28;
    this.echo.connect(echoTone);
    echoTone.connect(this.echoFeedback);
    this.echoFeedback.connect(this.echo);
    echoTone.connect(echoOut);
    echoOut.connect(this.musicBus);

    this.channels = {};
    for (const name of ['lead', 'bass', 'arp', 'drums']) {
      const gain = ctx.createGain();
      gain.connect(this.musicBus);
      this.channels[name] = gain;
    }
    this.channels.lead.connect(this.echo);
    this.channels.arp.connect(this.echo);

    this.waves = { pulse12: pulseWave(ctx, 0.125), pulse25: pulseWave(ctx, 0.25), pulse50: pulseWave(ctx, 0.5) };
    const noiseLength = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) data[i] = Math.random() * 2 - 1;
    this.applyIntensity(0);
  }

  setVolumes({ musicVolume, sfxVolume }) {
    if (musicVolume !== undefined) this.musicVolume = musicVolume;
    if (sfxVolume !== undefined) this.sfxVolume = sfxVolume;
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(this.musicVolume * 0.5, this.ctx.currentTime, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.sfxVolume * 0.6, this.ctx.currentTime, 0.05);
  }

  setIntensity(level) {
    this.intensity = level;
    if (this.ctx) this.applyIntensity(0.4);
  }

  applyIntensity(rampSeconds) {
    const levels = [
      { lead: 0.22, bass: 0.3, arp: 0.0, drums: 0.35 },
      { lead: 0.22, bass: 0.32, arp: 0.07, drums: 0.5 },
      { lead: 0.24, bass: 0.34, arp: 0.1, drums: 0.65 },
    ][Math.max(0, Math.min(2, this.intensity))];
    for (const [name, value] of Object.entries(levels)) {
      this.channels[name].gain.setTargetAtTime(value, this.ctx.currentTime, Math.max(0.01, rampSeconds / 3));
    }
  }

  playMusic(moodName, seed = Math.floor(Math.random() * 1e9)) {
    if (!this.ctx) return;
    if (this.song && this.song.moodName === moodName && this.song.seed === seed) return;
    this.stopMusic();
    const mood = MOODS[moodName] ?? MOODS.stage;
    const tempo = mood.tempo + (seed % 9) - 4;
    this.song = {
      moodName,
      seed,
      generator: new SongGenerator(seed, mood),
      stepSeconds: 60 / tempo / 4,
      section: null,
      step: 0,
      nextTime: this.ctx.currentTime + 0.1,
    };
    this.echo.delayTime.value = this.song.stepSeconds * 3;
    this.song.section = this.song.generator.next();
    this.timer = setInterval(() => this.schedule(), TICK_MS);
    this.schedule();
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.song = null;
  }

  schedule() {
    const song = this.song;
    if (!song || !this.ctx) return;
    if (song.nextTime < this.ctx.currentTime - 0.5) song.nextTime = this.ctx.currentTime + 0.05;
    while (song.nextTime < this.ctx.currentTime + LOOKAHEAD_SECONDS) {
      this.playStep(song.section, song.step, song.nextTime, song.stepSeconds);
      song.nextTime += song.stepSeconds;
      song.step++;
      if (song.step >= song.section.steps) {
        song.step = 0;
        song.section = song.generator.next();
      }
    }
  }

  playStep(section, step, time, stepSeconds) {
    for (const note of section.lead) if (note.step === step) this.tone('lead', this.waves[section.leadVoice], note.midi, time, note.dur * stepSeconds, { vibrato: true });
    for (const note of section.bass) if (note.step === step) this.tone('bass', 'triangle', note.midi, time, note.dur * stepSeconds * 0.9);
    if (this.intensity >= 1) {
      for (const note of section.arp) if (note.step === step) this.tone('arp', this.waves.pulse12, note.midi, time, note.dur * stepSeconds * 0.6);
    }
    for (const hit of section.drums) if (hit.step === step) this.drum(hit.drum, time, hit.vel);
    if (step % STEPS_PER_BAR === 0 && this.intensity >= 2) this.drum('crash', time, 0.25);
  }

  tone(channel, wave, midi, time, duration, { vibrato = false } = {}) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    if (typeof wave === 'string') osc.type = wave;
    else osc.setPeriodicWave(wave);
    osc.frequency.value = midiToHz(midi);
    const gain = ctx.createGain();
    const attack = 0.008;
    const release = Math.min(0.12, duration * 0.4);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(1, time + attack);
    gain.gain.setTargetAtTime(0.6, time + attack, 0.08);
    gain.gain.setTargetAtTime(0, time + duration - release, release / 3);
    if (vibrato && duration > 0.25) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 5.5;
      depth.gain.setValueAtTime(0, time);
      depth.gain.linearRampToValueAtTime(midiToHz(midi) * 0.012, time + duration * 0.6);
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(time);
      lfo.stop(time + duration + 0.1);
    }
    osc.connect(gain);
    gain.connect(this.channels[channel]);
    osc.start(time);
    osc.stop(time + duration + 0.15);
  }

  noiseBurst(destination, time, duration, { type = 'highpass', frequency = 6000, q = 1, volume = 1 } = {}) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    source.start(time, Math.random() * 0.5);
    source.stop(time + duration + 0.02);
  }

  sweep(destination, wave, fromHz, toHz, time, duration, volume = 1) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    if (typeof wave === 'string') osc.type = wave;
    else osc.setPeriodicWave(wave);
    osc.frequency.setValueAtTime(fromHz, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), time + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  drum(kind, time, velocity) {
    const out = this.channels.drums;
    if (kind === 'kick') this.sweep(out, 'sine', 160, 45, time, 0.18, velocity);
    else if (kind === 'snare') {
      this.noiseBurst(out, time, 0.14, { type: 'bandpass', frequency: 2200, q: 0.7, volume: velocity * 0.7 });
      this.sweep(out, 'triangle', 260, 160, time, 0.08, velocity * 0.4);
    } else if (kind === 'tom') this.sweep(out, 'triangle', 220, 90, time, 0.15, velocity * 0.8);
    else if (kind === 'hat') this.noiseBurst(out, time, 0.04, { frequency: 8000, volume: velocity * 0.35 });
    else if (kind === 'crash') this.noiseBurst(out, time, 0.6, { frequency: 5000, volume: velocity });
  }

  throttled(name, seconds) {
    const now = this.ctx.currentTime;
    if ((this.lastSfx.get(name) ?? -1) > now - seconds) return true;
    this.lastSfx.set(name, now);
    return false;
  }

  sfx(name, detail = {}) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + 0.005;
    const out = this.sfxBus;
    const w = this.waves;
    switch (name) {
      case 'tap':
        this.sweep(out, w.pulse50, 880, 1320, t, 0.06, 0.25);
        break;
      case 'node': {
        const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
        const midi = 72 + scale[Math.min(scale.length - 1, detail.index ?? 0)];
        this.sweep(out, w.pulse25, midiToHz(midi), midiToHz(midi), t, 0.12, 0.3);
        this.sweep(out, 'sine', midiToHz(midi + 12), midiToHz(midi + 12), t + 0.02, 0.15, 0.15);
        break;
      }
      case 'wrong':
        this.sweep(out, w.pulse50, 220, 140, t, 0.18, 0.3);
        break;
      case 'stray':
        this.sweep(out, 'triangle', 400, 300, t, 0.12, 0.2);
        break;
      case 'lift':
        [523, 392, 262].forEach((hz, i) => this.sweep(out, w.pulse25, hz, hz, t + i * 0.07, 0.09, 0.25));
        break;
      case 'perfect':
        [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => this.sweep(out, w.pulse25, midiToHz(m), midiToHz(m), t + i * 0.05, 0.25, 0.25));
        this.noiseBurst(out, t + 0.3, 0.8, { frequency: 7000, volume: 0.25 });
        break;
      case 'great':
        [72, 76, 79, 84].forEach((m, i) => this.sweep(out, w.pulse25, midiToHz(m), midiToHz(m), t + i * 0.06, 0.2, 0.25));
        break;
      case 'good':
        [72, 76, 79].forEach((m, i) => this.sweep(out, w.pulse50, midiToHz(m), midiToHz(m), t + i * 0.07, 0.16, 0.2));
        break;
      case 'ok':
        [72, 74].forEach((m, i) => this.sweep(out, w.pulse50, midiToHz(m), midiToHz(m), t + i * 0.08, 0.14, 0.2));
        break;
      case 'miss':
        [67, 64, 60].forEach((m, i) => this.sweep(out, 'triangle', midiToHz(m), midiToHz(m - 1), t + i * 0.12, 0.2, 0.3));
        break;
      case 'shoot':
        if (this.throttled('shoot', 0.03)) return;
        this.sweep(out, w.pulse12, 1400, 2400, t, 0.06, 0.12);
        break;
      case 'pop': {
        if (this.throttled('pop', 0.03)) return;
        const pitch = 300 + Math.random() * 300;
        this.sweep(out, 'square', pitch * 2, pitch * 0.5, t, 0.12, 0.18);
        this.noiseBurst(out, t, 0.12, { type: 'lowpass', frequency: 1800, volume: 0.35 });
        if ((detail.fanfare ?? 0) >= 2) this.sweep(out, 'sine', 1600, 2400, t + 0.03, 0.1, 0.12);
        break;
      }
      case 'gem':
        if (this.throttled('gem', 0.04)) return;
        this.sweep(out, 'sine', 1900 + Math.random() * 400, 2600, t, 0.07, 0.12);
        break;
      case 'hit':
        this.sweep(out, w.pulse50, 500, 80, t, 0.3, 0.4);
        this.noiseBurst(out, t, 0.25, { type: 'lowpass', frequency: 1200, volume: 0.6 });
        break;
      case 'graze':
        if (this.throttled('graze', 0.08)) return;
        this.sweep(out, 'sine', 2400, 2800, t, 0.04, 0.08);
        break;
      case 'throw':
        if (this.throttled('throw', 0.12)) return;
        this.noiseBurst(out, t, 0.1, { type: 'bandpass', frequency: 1200 + Math.random() * 600, q: 2, volume: 0.25 });
        break;
      case 'warning':
        this.sweep(out, w.pulse50, 988, 988, t, 0.07, 0.2);
        break;
      case 'phase':
        [67, 72].forEach((m, i) => this.sweep(out, w.pulse25, midiToHz(m), midiToHz(m), t + i * 0.08, 0.12, 0.22));
        break;
      case 'bossHit':
        this.sweep(out, 'square', 200, 60, t, 0.22, 0.3);
        this.noiseBurst(out, t, 0.2, { type: 'lowpass', frequency: 900, volume: 0.5 });
        break;
      case 'bossIntro':
        [0, 0.25, 0.5].forEach((d) => this.sweep(out, w.pulse50, 330, 320, t + d, 0.18, 0.25));
        break;
      case 'bossDefeated':
        this.noiseBurst(out, t, 1.4, { type: 'lowpass', frequency: 800, volume: 0.8 });
        [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => this.sweep(out, w.pulse25, midiToHz(m), midiToHz(m), t + 0.6 + i * 0.08, 0.3, 0.25));
        break;
      case 'bonus':
        [84, 88, 91].forEach((m, i) => this.sweep(out, 'sine', midiToHz(m), midiToHz(m), t + i * 0.05, 0.15, 0.2));
        break;
      case 'click':
        this.sweep(out, w.pulse50, 660, 990, t, 0.05, 0.2);
        break;
      case 'back':
        this.sweep(out, w.pulse50, 660, 440, t, 0.06, 0.2);
        break;
      case 'fanfare':
        [[72, 0], [72, 0.12], [72, 0.24], [76, 0.36], [79, 0.6], [76, 0.78], [79, 0.9], [84, 1.05]].forEach(([m, d]) => {
          this.sweep(out, w.pulse25, midiToHz(m), midiToHz(m), t + d, 0.2, 0.25);
          this.sweep(out, 'triangle', midiToHz(m - 24), midiToHz(m - 24), t + d, 0.2, 0.3);
        });
        break;
      case 'heal':
        [76, 79, 84, 88].forEach((m, i) => this.sweep(out, w.pulse25, midiToHz(m), midiToHz(m), t + i * 0.06, 0.14, 0.22));
        this.sweep(out, 'sine', 1800, 2600, t + 0.2, 0.2, 0.12);
        break;
      case 'coin':
        if (this.throttled('coin', 0.05)) return;
        [88, 95].forEach((m, i) => this.sweep(out, w.pulse25, midiToHz(m), midiToHz(m), t + i * 0.07, 0.12, 0.2));
        break;
      case 'buy':
        [[84, 0], [91, 0.08], [88, 0.16], [96, 0.24]].forEach(([m, d]) => this.sweep(out, w.pulse25, midiToHz(m), midiToHz(m), t + d, 0.14, 0.22));
        this.noiseBurst(out, t + 0.2, 0.4, { frequency: 8000, volume: 0.2 });
        break;
      case 'heartDrop':
        [88, 91].forEach((m, i) => this.sweep(out, 'sine', midiToHz(m), midiToHz(m), t + i * 0.09, 0.12, 0.16));
        break;
      case 'heartLost':
        this.sweep(out, w.pulse50, 440, 110, t, 0.35, 0.35);
        this.noiseBurst(out, t, 0.2, { type: 'lowpass', frequency: 900, volume: 0.4 });
        break;
      case 'step':
        if (this.throttled('step', 0.12)) return;
        this.sweep(out, 'triangle', 300, 220, t, 0.05, 0.18);
        break;
      case 'unlock':
        [[72, 0], [79, 0.1], [84, 0.2], [88, 0.3], [91, 0.4], [96, 0.55]].forEach(([m, d]) => this.sweep(out, w.pulse12, midiToHz(m), midiToHz(m), t + d, 0.25, 0.22));
        this.noiseBurst(out, t + 0.5, 0.9, { frequency: 7000, volume: 0.25 });
        break;
      case 'gameOver':
        [[67, 0], [66, 0.3], [65, 0.6], [64, 0.9]].forEach(([m, d]) => this.sweep(out, 'triangle', midiToHz(m), midiToHz(m - 0.5), t + d, 0.35, 0.35));
        break;
      default:
        break;
    }
  }
}

export const SFX_FOR_EVENT = {
  node: (e) => ['node', { index: e.index }],
  wrongNode: () => ['wrong'],
  stray: () => ['stray'],
  lift: () => ['lift'],
  badStart: () => ['tap'],
  traceResult: (e) => [e.grade],
  shoot: () => ['shoot'],
  enemyKilled: (e) => ['pop', { fanfare: e.fanfare }],
  bossHit: () => ['bossHit'],
  playerHit: () => ['hit'],
  graze: () => ['graze'],
  throw: () => ['throw'],
  timeWarning: () => ['warning'],
  phaseIntro: () => ['phase'],
  noHitBonus: () => ['bonus'],
  bossIntro: () => ['bossIntro'],
  bossDefeated: () => ['bossDefeated'],
  gameOver: () => ['gameOver'],
  heal: () => ['heal'],
  heartDropped: () => ['heartDrop'],
  coin: () => ['coin'],
  shieldBroken: () => ['stray'],
  traceFailed: () => ['heartLost'],
};
