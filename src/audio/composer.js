import { createRng } from '../logic/rng.js';

export const STEPS_PER_BAR = 16;

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
};

const PROGRESSIONS = [
  [0, 4, 5, 3],
  [0, 5, 3, 4],
  [3, 4, 2, 5],
  [0, 3, 0, 4],
  [5, 3, 0, 4],
  [1, 4, 0, 5],
  [0, 2, 3, 4],
  [3, 0, 4, 5],
  [0, 3, 4, 3],
];

const RHYTHM_CELLS = [
  [4, 4],
  [2, 2, 4],
  [4, 2, 2],
  [2, 2, 2, 2],
  [6, 2],
  [3, 3, 2],
  [2, 4, 2],
  [1, 1, 2, 4],
  [8],
  [2, -2, 2, 2],
  [-2, 2, 2, 2],
  [3, 1, 2, 2],
];

const BASS_STYLES = ['octaves', 'rootFifth', 'pump', 'walk'];
const DRUM_STYLES = ['backbeat', 'fourFloor', 'shuffle', 'halftime'];

export const MOODS = {
  title: { tempo: 108, scales: ['major', 'lydian'], root: 60, energy: 0.4 },
  stage: { tempo: 132, scales: ['major', 'mixolydian'], root: 62, energy: 0.7 },
  boss: { tempo: 152, scales: ['mixolydian', 'dorian'], root: 57, energy: 1 },
  results: { tempo: 116, scales: ['major'], root: 65, energy: 0.5 },
};

export function degreeToMidi(degree, scale, root) {
  const octave = Math.floor(degree / scale.length);
  const index = ((degree % scale.length) + scale.length) % scale.length;
  return root + octave * 12 + scale[index];
}

function chordTones(chordDegree) {
  return [chordDegree, chordDegree + 2, chordDegree + 4];
}

function nearestChordTone(previous, chordDegree, rng) {
  const options = [];
  for (const tone of chordTones(chordDegree)) for (const octave of [0, 7, 14]) options.push(tone + octave);
  options.sort((a, b) => Math.abs(a - previous) - Math.abs(b - previous));
  return rng.chance(0.75) ? options[0] : options[1];
}

function rhythmBar(rng) {
  const first = rng.pick(RHYTHM_CELLS);
  const second = rng.pick(RHYTHM_CELLS);
  return [...first, ...second];
}

function placeRhythm(cells) {
  const notes = [];
  let step = 0;
  for (const value of cells) {
    if (value > 0) notes.push({ step, dur: value });
    step += Math.abs(value);
  }
  return notes;
}

const clampDegree = (degree) => Math.max(5, Math.min(17, degree));

function melodyBar(rng, rhythm, chordDegree, startDegree, cadence) {
  let degree = startDegree;
  const notes = [];
  for (const { step, dur } of rhythm) {
    const strong = step % 4 === 0;
    if (strong) degree = nearestChordTone(degree, chordDegree, rng);
    else degree += rng.pick([-2, -1, -1, 1, 1, 2]);
    degree = clampDegree(degree);
    notes.push({ step, dur, degree });
  }
  if (cadence && notes.length) {
    const last = notes[notes.length - 1];
    last.degree = clampDegree(nearestChordTone(last.degree, chordDegree, rng));
    last.dur = STEPS_PER_BAR - last.step;
  }
  return { notes, endDegree: degree };
}

function composeMelody(rng, progression, bars) {
  const motifA = placeRhythm(rhythmBar(rng));
  const motifB = placeRhythm(rhythmBar(rng));
  const cadenceRhythm = placeRhythm(rng.pick([[4, 4, 8], [2, 2, 4, 8], [8, 8], [4, 2, 2, 8]]));
  const notes = [];
  let degree = rng.int(9, 13);
  let motifPitches = null;
  for (let bar = 0; bar < bars; bar++) {
    const chord = progression[bar % progression.length];
    const isCadence = bar === bars - 1;
    const rhythm = isCadence ? cadenceRhythm : bar % 2 === 0 ? motifA : motifB;
    let barNotes;
    if (bar === 2 && motifPitches && rng.chance(0.6)) {
      const shift = chord - progression[0];
      barNotes = motifPitches.map((n) => ({ ...n, degree: clampDegree(n.degree + shift) }));
    } else {
      const result = melodyBar(rng, rhythm, chord, degree, isCadence);
      barNotes = result.notes;
      degree = result.endDegree;
    }
    if (bar === 0) motifPitches = barNotes;
    for (const n of barNotes) notes.push({ ...n, step: n.step + bar * STEPS_PER_BAR });
  }
  return notes;
}

function composeBass(rng, progression, bars, style) {
  const notes = [];
  for (let bar = 0; bar < bars; bar++) {
    const chord = progression[bar % progression.length];
    const base = bar * STEPS_PER_BAR;
    const root = chord - 7;
    const pattern = {
      octaves: [[0, 2, root], [2, 2, root + 7], [4, 2, root], [6, 2, root + 7], [8, 2, root], [10, 2, root + 7], [12, 2, root], [14, 2, root + 7]],
      rootFifth: [[0, 4, root], [4, 4, root + 4], [8, 4, root], [12, 4, root + 4]],
      pump: [[0, 3, root], [3, 3, root], [6, 2, root], [8, 3, root + 4], [11, 3, root + 4], [14, 2, root + 2]],
      walk: [[0, 4, root], [4, 4, root + 2], [8, 4, root + 4], [12, 4, root + 5]],
    }[style];
    for (const [step, dur, degree] of pattern) notes.push({ step: base + step, dur, degree });
  }
  return notes;
}

function composeArp(rng, progression, bars) {
  const notes = [];
  const shape = rng.pick([[0, 1, 2, 1], [0, 1, 2, 3], [2, 1, 0, 1], [0, 2, 1, 2]]);
  const rate = rng.pick([2, 2, 1]);
  for (let bar = 0; bar < bars; bar++) {
    const tones = [...chordTones(progression[bar % progression.length]), progression[bar % progression.length] + 7];
    for (let step = 0, i = 0; step < STEPS_PER_BAR; step += rate, i++) {
      notes.push({ step: bar * STEPS_PER_BAR + step, dur: rate, degree: tones[shape[i % shape.length]] + 7 });
    }
  }
  return notes;
}

function composeDrums(rng, bars, style, energy) {
  const hits = [];
  for (let bar = 0; bar < bars; bar++) {
    const base = bar * STEPS_PER_BAR;
    const fill = bar === bars - 1 && rng.chance(0.7);
    for (let step = 0; step < STEPS_PER_BAR; step++) {
      const s = base + step;
      if (fill && step >= 12) {
        hits.push({ step: s, drum: step % 2 === 0 ? 'snare' : 'tom', vel: 0.5 + (step - 12) * 0.12 });
        continue;
      }
      const kick = {
        backbeat: step === 0 || step === 8 || (step === 10 && rng.chance(0.3)),
        fourFloor: step % 4 === 0,
        shuffle: step === 0 || step === 6 || step === 8,
        halftime: step === 0 || step === 11,
      }[style];
      const snare = style === 'halftime' ? step === 8 : step === 4 || step === 12;
      if (kick) hits.push({ step: s, drum: 'kick', vel: 1 });
      if (snare) hits.push({ step: s, drum: 'snare', vel: 0.9 });
      const hatEvery = energy > 0.8 ? 1 : 2;
      if (step % hatEvery === 0) hits.push({ step: s, drum: 'hat', vel: step % 4 === 0 ? 0.6 : 0.35 });
    }
  }
  return hits;
}

export function composeSection(rng, { mood = MOODS.stage, bars = 4, scaleName, transpose = 0, progression } = {}) {
  const scale = SCALES[scaleName ?? rng.pick(mood.scales)];
  const chords = progression ?? rng.pick(PROGRESSIONS);
  const root = mood.root + transpose;
  const toMidi = (notes, offset) => notes.map((n) => ({ ...n, midi: degreeToMidi(n.degree, scale, root + offset) }));
  return {
    bars,
    steps: bars * STEPS_PER_BAR,
    progression: chords,
    lead: toMidi(composeMelody(rng, chords, bars), 0),
    bass: toMidi(composeBass(rng, chords, bars, rng.pick(BASS_STYLES)), -12),
    arp: toMidi(composeArp(rng, chords, bars), -12),
    drums: composeDrums(rng, bars, rng.pick(DRUM_STYLES), mood.energy),
    leadVoice: rng.pick(['pulse25', 'pulse50', 'pulse12']),
  };
}

export function mutateSection(rng, section, amount = 0.3) {
  const lead = section.lead.map((note) => {
    if (!rng.chance(amount)) return note;
    const shift = rng.pick([-2, -1, 1, 2]);
    return { ...note, midi: note.midi + shift, degree: note.degree };
  });
  return { ...section, lead, leadVoice: rng.chance(0.3) ? rng.pick(['pulse25', 'pulse50', 'pulse12']) : section.leadVoice };
}

export class SongGenerator {
  constructor(seed, mood = MOODS.stage) {
    this.rng = createRng(seed);
    this.mood = mood;
    this.cycle = 0;
    this.queue = [];
    this.buildCycle();
  }

  buildCycle() {
    const rng = this.rng;
    const transpose = this.cycle % 3 === 2 ? rng.pick([2, 5, -3]) : 0;
    const scaleName = rng.pick(this.mood.scales);
    const a = composeSection(rng, { mood: this.mood, scaleName, transpose });
    const b = composeSection(rng, { mood: this.mood, scaleName, transpose });
    const c = composeSection(rng, { mood: this.mood, scaleName, transpose, bars: rng.pick([4, 8]) });
    const forms = [
      [a, mutateSection(rng, a, 0.2), b, a],
      [a, b, mutateSection(rng, a, 0.3), c],
      [a, a, c, mutateSection(rng, b, 0.25)],
      [b, a, c, a],
    ];
    this.queue.push(...rng.pick(forms));
    this.cycle++;
  }

  next() {
    if (this.queue.length === 0) this.buildCycle();
    return this.queue.shift();
  }
}
