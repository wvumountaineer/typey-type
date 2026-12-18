/**
 * The eight world themes. Each is 16 bars: an A section of 8 and a B section of 8, no words, with a melody and chords
 * written for this game. `play` lays one pass of the loop on a song.
 */
import type { ThemedWorld } from '../world-sounds';
import {
  brush,
  clap,
  flute,
  glide,
  hz,
  kick,
  mallet,
  noiseHit,
  pluck,
  reed,
  shaker,
  snap,
} from '../synth';
import { BARS, chordHz, parseLine, SECTION_BARS, type Chord, type Note, type Song } from './score';

export interface Theme {
  world: ThemedWorld;
  title: string;
  bpm: number;
  /** Where the off-beat eighths fall, as a fraction of the beat; absent for straight eighths. */
  swing?: number;
  /** Beats in each bar. A bar that is not 4/4 is a breath at the end of a section. */
  meter: readonly number[];
  /** Key as the pitch classes of its scale, the notes the melody may use besides its listed accidentals, both counted in semitones above the tonic. */
  key: { name: string; tonic: number; scale: readonly number[]; accidentals?: readonly number[] };
  chords: readonly Chord[];
  /** 16 bars of melody, written with `|` between bars. */
  melody: string;
  /** Instruments, for the listening card and the tests. */
  instruments: readonly string[];
  play(song: Song, pass: number): void;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const fours = (...changes: [bar: number, beats: number][]): number[] => {
  const meter = Array<number>(BARS).fill(4);
  for (const [bar, beats] of changes) meter[bar] = beats;
  return meter;
};

interface Bar {
  index: number;
  /** In beats, from the first bar of the first pass. */
  start: number;
  beats: number;
  chord: Chord;
  /** The B section is the second half of the 16 bars. */
  b: boolean;
}

function eachBar(theme: Pick<Theme, 'chords'>, song: Song, pass: number, fn: (bar: Bar) => void): void {
  for (let index = 0; index < BARS; index++) {
    fn({
      index,
      start: song.barStart(pass, index),
      beats: song.meter[index]!,
      chord: theme.chords[index]!,
      b: index >= SECTION_BARS,
    });
  }
}

function lead(
  theme: Pick<Theme, 'melody'>,
  song: Song,
  pass: number,
  voice: (note: Note, seconds: number) => Float32Array,
  opts: { gain: number; pan: number; send: number },
): void {
  parseLine(theme.melody).bars.forEach((notes, index) => {
    const start = song.barStart(pass, index);
    for (const note of notes) song.add(voice(note, song.seconds(note.dur)), start + note.beat, opts);
  });
}

/** A walking line under a bar: its root, third and fifth in turn, then a step toward the next bar's root. */
function walkingBass(
  song: Song,
  bar: Bar,
  next: Chord,
  { gain = 0.55, body = 700, step = 'chromatic' as 'chromatic' | 'fifth' } = {},
): void {
  const [root, third, fifth] = chordHz(bar.chord) as [number, number, number];
  const target = chordHz(next)[0]!;
  const approach = step === 'chromatic' ? target * 2 ** (-1 / 12) : fifth;
  const line = [root, third, fifth, approach];
  for (let i = 0; i < bar.beats; i++) {
    const f = line[i % 4]! / 2;
    song.add(pluck(f, song.seconds(0.85), { bright: 0.2, sustain: 0.996, body }), bar.start + i, { gain });
  }
}

const nextOf = (theme: Pick<Theme, 'chords'>, index: number): Chord => theme.chords[(index + 1) % BARS]!;

const lineOf = (...bars: string[]) => bars.join(' | ');

// ---- Sky Spotter: kalimba, harp, flute, shaker; 96 bpm, G major -------------------------------------------------

const sprites: Theme = {
  world: 'sprites',
  title: 'Sky Spotter',
  bpm: 96,
  meter: fours(),
  key: { name: 'G major', tonic: 7, scale: MAJOR },
  instruments: ['kalimba', 'harp', 'flute', 'shaker'],
  chords: [
    ['G3', 'maj'], ['E3', 'min'], ['C3', 'maj'], ['D3', 'maj'],
    ['G3', 'maj'], ['E3', 'min'], ['C3', 'maj'], ['D3', 'maj'],
    ['E3', 'min'], ['C3', 'maj'], ['G3', 'maj'], ['D3', 'maj'],
    ['E3', 'min'], ['C3', 'maj'], ['D3', 'maj'], ['G3', 'maj'],
  ],
  melody: lineOf(
    'D5:0.5 E5:0.5 G5:1 E5:0.5 D5:0.5 B4:1',
    'A4:0.5 B4:0.5 D5:1 B4:1.5 r:0.5',
    'D5:0.5 E5:0.5 G5:0.5 A5:0.5 B5:1 A5:0.5 G5:0.5',
    'E5:1 D5:0.5 B4:0.5 G4:2',
    'D5:0.5 E5:0.5 G5:1 B5:1 A5:1',
    'G5:0.5 E5:0.5 D5:1 B4:2',
    'C5:0.5 E5:0.5 G5:1 E5:0.5 C5:0.5 E5:1',
    'A5:0.5 F#5:0.5 D5:1 A4:2',
    'B5:1 G5:0.5 E5:0.5 G5:1 B5:1',
    'C6:1 B5:0.5 G5:0.5 E5:2',
    'D6:1 B5:1 G5:0.5 A5:0.5 B5:1',
    'A5:1.5 F#5:0.5 D5:2',
    'G5:0.5 B5:0.5 E6:1 D6:0.5 B5:0.5 G5:1',
    'E5:0.5 G5:0.5 C6:1 B5:1 G5:1',
    'A5:0.5 F#5:0.5 D5:0.5 F#5:0.5 A5:1 C6:1',
    'B5:2 G5:1 D5:1',
  ),
  play(s, pass) {
    lead(this, s, pass, (n, sec) => mallet('kalimba', hz(n.note), sec), { gain: 0.5, pan: 0.1, send: 0.35 });
    eachBar(this, s, pass, (bar) => {
      const c = chordHz(bar.chord) as [number, number, number];
      const arp = [c[0], c[1], c[2], c[0] * 2, c[1] * 2, c[2], c[1], c[2]];
      for (let i = 0; i < bar.beats * 2; i++)
        s.add(pluck(arp[i % 8]!, s.seconds(0.6), { bright: 0.35, sustain: 0.997 }), bar.start + i * 0.5, {
          gain: 0.22,
          pan: -0.15,
          send: 0.3,
        });
      // The flute holds the chord's third over the end of each half-section and all through the B section.
      if (bar.b || bar.index % 4 >= 2)
        s.add(flute(c[1] * 2, s.seconds(bar.beats * 0.95), { breath: 0.08 }), bar.start, { gain: 0.11, pan: -0.35, send: 0.5 });
      for (let i = 0; i < bar.beats * 2; i++) s.add(shaker(), bar.start + i * 0.5, { gain: i % 2 ? 0.12 : 0.06, pan: 0.4 });
    });
  },
};

// ---- Tunnel Train: marimba, bass, clarinet, train shaker; 104 bpm, D dorian -------------------------------------

const mine: Theme = {
  world: 'mine',
  title: 'Tunnel Train',
  bpm: 104,
  meter: fours(),
  key: { name: 'D dorian', tonic: 2, scale: DORIAN },
  instruments: ['marimba', 'bass', 'clarinet', 'train shaker'],
  chords: [
    ['D3', 'm7'], ['G3', 'maj'], ['D3', 'm7'], ['C3', 'maj'],
    ['D3', 'm7'], ['G3', 'maj'], ['C3', 'maj'], ['D3', 'm7'],
    ['G3', 'maj'], ['D3', 'm7'], ['C3', 'maj'], ['A3', 'm7'],
    ['G3', 'maj'], ['C3', 'maj'], ['A3', 'm7'], ['C3', 'maj'],
  ],
  melody: lineOf(
    'D4:1 F4:0.5 G4:0.5 A4:1.5 r:0.5',
    'B4:0.5 A4:0.5 G4:0.5 F4:0.5 G4:2',
    'A4:0.5 C5:0.5 D5:1 C5:0.5 A4:0.5 G4:1',
    'F4:0.5 E4:0.5 D4:0.5 E4:0.5 C4:1 D4:1',
    'D4:0.5 F4:0.5 A4:1 D5:1.5 C5:0.5',
    'B4:1 G4:0.5 A4:0.5 B4:1 D5:1',
    'C5:0.5 B4:0.5 G4:1 E4:0.5 G4:0.5 C5:1',
    'A4:1.5 F4:0.5 D4:2',
    'G4:0.5 B4:0.5 D5:1 G5:1.5 F5:0.5',
    'E5:1 D5:0.5 C5:0.5 A4:2',
    'G4:0.5 C5:0.5 E5:1 D5:0.5 C5:0.5 G4:1',
    'A4:1 C5:0.5 E5:0.5 D5:1 C5:1',
    'B4:0.5 D5:0.5 G5:1 F5:1 D5:1',
    'E5:1 G5:1 E5:0.5 D5:0.5 C5:1',
    'C5:0.5 D5:0.5 E5:0.5 G5:0.5 A5:1 G5:0.5 E5:0.5',
    'D5:1 C5:1 A4:1 G4:1',
  ),
  play(s, pass) {
    lead(this, s, pass, (n, sec) => reed(hz(n.note), sec * 0.9, { odd: true, bright: 9, attack: 0.04 }), {
      gain: 0.17,
      pan: 0.2,
      send: 0.3,
    });
    eachBar(this, s, pass, (bar) => {
      const c = chordHz(bar.chord) as [number, number, number];
      const arp = [c[0], c[2], c[1] * 2, c[2], c[0] * 2, c[2], c[1] * 2, c[2]];
      for (let i = 0; i < bar.beats * 2; i++)
        s.add(mallet('marimba', arp[i % 8]! * (bar.b && i % 2 ? 2 : 1), s.seconds(0.45)), bar.start + i * 0.5, {
          gain: 0.25,
          pan: -0.25,
          send: 0.25,
        });
      walkingBass(s, bar, nextOf(this, bar.index), { step: 'fifth' });
      // A steam-engine chug: four sixteenths a beat, the first the loudest.
      for (let i = 0; i < bar.beats * 4; i++) s.add(shaker(), bar.start + i * 0.25, { gain: [0.13, 0.05, 0.09, 0.05][i % 4]!, pan: 0.35 });
    });
  },
};

// ---- Backyard Balloons: glockenspiel, strummed guitar, claps; 100 bpm, A major -----------------------------------

const balloons: Theme = {
  world: 'balloons',
  title: 'Backyard Balloons',
  bpm: 100,
  meter: fours(),
  key: { name: 'A major', tonic: 9, scale: MAJOR },
  instruments: ['glockenspiel', 'strummed guitar', 'claps'],
  chords: [
    ['A3', 'maj'], ['F#3', 'min'], ['D3', 'maj'], ['E3', 'maj'],
    ['A3', 'maj'], ['F#3', 'min'], ['D3', 'maj'], ['E3', 'maj'],
    ['D3', 'maj'], ['A3', 'maj'], ['B3', 'min'], ['E3', 'maj'],
    ['D3', 'maj'], ['A3', 'maj'], ['F#3', 'min'], ['E3', 'maj'],
  ],
  melody: lineOf(
    'E5:0.5 A5:0.5 C#6:1 B5:0.5 A5:0.5 E5:1',
    'F#5:0.5 A5:0.5 C#6:0.5 A5:0.5 F#5:2',
    'D5:0.5 F#5:0.5 A5:0.5 B5:0.5 A5:1 F#5:1',
    'E5:0.5 G#5:0.5 B5:0.5 E6:0.5 D6:1 B5:1',
    'C#6:1 A5:0.5 E5:0.5 A5:1 C#6:1',
    'B5:0.5 A5:0.5 F#5:1 A5:0.5 C#6:0.5 B5:1',
    'A5:1 F#5:1 D5:1 F#5:1',
    'G#5:1 B5:1 E6:2',
    'F#6:1 E6:0.5 D6:0.5 B5:1 A5:1',
    'A5:0.5 C#6:0.5 E6:1 C#6:1 A5:1',
    'D6:1 B5:0.5 F#5:0.5 B5:2',
    'G#5:0.5 B5:0.5 E6:0.5 D6:0.5 B5:2',
    'D6:0.5 E6:0.5 F#6:1 E6:0.5 D6:0.5 B5:1',
    'E6:1 B5:1 G#5:1 B5:1',
    'C#6:1 A5:0.5 F#5:0.5 A5:1 C#6:1',
    'B5:1 G#5:1 E5:1 r:1',
  ),
  play(s, pass) {
    lead(this, s, pass, (n, sec) => mallet('glock', hz(n.note), sec), { gain: 0.3, pan: 0.15, send: 0.3 });
    eachBar(this, s, pass, (bar) => {
      const c = chordHz(bar.chord) as [number, number, number];
      const voicing = [c[0] / 2, c[0], c[1], c[2], c[0] * 2, c[1] * 2];
      const strums: [number, number, number][] = bar.b
        ? [[0, 1, 0.4], [1, -1, 0.25], [1.5, 1, 0.25], [2, -1, 0.3], [2.5, -1, 0.22], [3, 1, 0.3], [3.5, -1, 0.2]]
        : [[0, 1, 0.4], [1, -1, 0.25], [1.5, -1, 0.22], [2.5, -1, 0.22], [3, 1, 0.3], [3.5, -1, 0.2]];
      for (const [beat, dir, g] of strums) {
        const strings = dir > 0 ? voicing : [...voicing].reverse();
        strings.forEach((f, i) =>
          s.add(pluck(f, s.seconds(0.5), { bright: 0.5, sustain: 0.993 }), bar.start + beat + i * 0.019, {
            gain: g * 0.35,
            pan: -0.25,
            send: 0.15,
          }),
        );
      }
      s.add(pluck(c[0] / 2, s.seconds(1.6), { bright: 0.2, sustain: 0.996, body: 700 }), bar.start, { gain: 0.45 });
      s.add(pluck(c[2] / 2, s.seconds(1.6), { bright: 0.2, sustain: 0.996, body: 700 }), bar.start + 2, { gain: 0.45 });
      for (const beat of [1, 3]) s.add(clap(), bar.start + beat, { gain: 0.18, pan: 0.3, send: 0.2 });
    });
  },
};

// ---- City Detective: walking bass, brushes, vibraphone; 92 bpm swung, D minor ------------------------------------

const detective: Theme = {
  world: 'detective',
  title: 'City Detective',
  bpm: 92,
  swing: 0.64,
  meter: fours(),
  key: { name: 'D minor', tonic: 2, scale: MINOR, accidentals: [11, 9] },
  instruments: ['walking bass', 'brushes', 'vibraphone'],
  chords: [
    ['D3', 'm6'], ['D3', 'm6'], ['G3', 'm6'], ['A3', 'dom7'],
    ['D3', 'm6'], ['Bb2', 'maj'], ['G3', 'm6'], ['A3', 'dom7'],
    ['G3', 'm6'], ['D3', 'm6'], ['Bb2', 'maj'], ['A3', 'dom7'],
    ['G3', 'm6'], ['A3', 'dom7'], ['D3', 'm6'], ['A3', 'dom7'],
  ],
  melody: lineOf(
    'r:0.5 A4:0.5 D5:0.5 r:0.5 E5:0.5 F5:0.5 E5:1',
    'D5:0.5 r:0.5 A4:0.5 B4:0.5 C5:1 A4:1',
    'r:0.5 Bb4:0.5 D5:0.5 r:0.5 E5:0.5 G5:0.5 F5:1',
    'E5:0.5 C#5:0.5 A4:0.5 E4:0.5 G4:0.5 F4:0.5 E4:1',
    'r:0.5 D5:0.5 F5:0.5 r:0.5 A5:0.5 G5:0.5 F5:1',
    'r:0.5 D5:0.5 F5:0.5 Bb5:0.5 A5:1 F5:1',
    'G5:0.5 F5:0.5 D5:0.5 Bb4:0.5 D5:1 r:1',
    'E5:0.5 r:0.5 C#5:0.5 E5:0.5 G5:1 E5:1',
    'Bb5:1 G5:0.5 D5:0.5 G5:1 Bb5:1',
    'A5:1.5 F5:0.5 D5:2',
    'D6:1 Bb5:0.5 F5:0.5 Bb5:2',
    'C#6:0.5 A5:0.5 E5:0.5 G5:0.5 A5:2',
    'r:0.5 G5:0.5 Bb5:0.5 r:0.5 D6:0.5 C6:0.5 Bb5:1',
    'C#6:0.5 E6:0.5 D6:0.5 C#6:0.5 A5:2',
    'D5:0.5 F5:0.5 A5:1 D6:1 A5:1',
    'G5:0.5 E5:0.5 C#5:1 E5:1 A4:1',
  ),
  play(s, pass) {
    lead(this, s, pass, (n, sec) => mallet('vibes', hz(n.note), sec, 1.2), { gain: 0.3, pan: 0.2, send: 0.4 });
    eachBar(this, s, pass, (bar) => {
      walkingBass(s, bar, nextOf(this, bar.index), { gain: 0.6, body: 650 });
      for (const f of chordHz(bar.chord)) s.add(mallet('vibes', f * 2, s.seconds(0.4), 1), bar.start + 1.5, { gain: 0.06, pan: -0.3, send: 0.4 });
      for (let b = 0; b < bar.beats; b++) {
        if (b % 2) s.add(brush(), bar.start + b, { gain: 0.25, pan: 0.15 });
        else s.add(noiseHit(0.6, { type: 'bp', f: 2400, q: 0.5, swell: true }), bar.start + b, { gain: 0.035, pan: -0.15 });
        s.add(brush(), bar.start + b + 0.5, { gain: 0.07, pan: 0.3 });
      }
    });
  },
};

// ---- Rooftop Swing: melodica, swung guitar, brushes; 112 bpm swung, F major ---------------------------------------

const swing: Theme = {
  world: 'swing',
  title: 'Rooftop Swing',
  bpm: 112,
  swing: 0.64,
  meter: fours(),
  key: { name: 'F major', tonic: 5, scale: MAJOR },
  instruments: ['melodica', 'swung guitar', 'brushes'],
  chords: [
    ['F3', 'six'], ['D3', 'm7'], ['G3', 'm7'], ['C3', 'dom7'],
    ['F3', 'six'], ['D3', 'm7'], ['Bb2', 'maj'], ['C3', 'dom7'],
    ['Bb2', 'maj'], ['F3', 'six'], ['G3', 'm7'], ['C3', 'dom7'],
    ['Bb2', 'maj'], ['F3', 'six'], ['C3', 'dom7'], ['F3', 'six'],
  ],
  melody: lineOf(
    'C5:0.5 F5:0.5 A5:1 G5:0.5 F5:0.5 D5:1',
    'r:0.5 D5:0.5 F5:0.5 A5:0.5 C6:1.5 A5:0.5',
    'Bb5:0.5 A5:0.5 G5:0.5 F5:0.5 D5:1 Bb4:1',
    'C5:0.5 E5:0.5 G5:0.5 Bb5:0.5 A5:1 G5:1',
    'A5:1 F5:0.5 C5:0.5 F5:1 A5:1',
    'A5:0.5 D5:0.5 F5:0.5 A5:0.5 G5:1 F5:1',
    'D5:0.5 F5:0.5 Bb5:1 A5:0.5 F5:0.5 D5:1',
    'E5:0.5 G5:0.5 Bb5:0.5 G5:0.5 E5:1 C5:1',
    'D6:1 Bb5:0.5 F5:0.5 Bb5:1 D6:1',
    'C6:1 A5:0.5 F5:0.5 A5:2',
    'Bb5:0.5 D6:0.5 G6:1 F6:1 D6:1',
    'E6:0.5 C6:0.5 G5:0.5 Bb5:0.5 C6:2',
    'D6:0.5 C6:0.5 Bb5:0.5 A5:0.5 F5:1 D5:1',
    'A5:0.5 C6:0.5 F6:1 E6:0.5 C6:0.5 A5:1',
    'G5:1 Bb5:1 C6:1 E6:1',
    'F6:1 C6:1 A5:1 r:1',
  ),
  play(s, pass) {
    lead(this, s, pass, (n, sec) => reed(hz(n.note), sec * 0.85, { bright: 9 }), { gain: 0.16, pan: 0.15, send: 0.25 });
    eachBar(this, s, pass, (bar) => {
      const c = chordHz(bar.chord) as number[];
      s.add(pluck(c[0]! / 2, s.seconds(0.9), { bright: 0.2, sustain: 0.995, body: 900 }), bar.start, { gain: 0.5 });
      s.add(pluck(c[2]! / 2, s.seconds(0.9), { bright: 0.2, sustain: 0.995, body: 900 }), bar.start + 2, { gain: 0.5 });
      for (const beat of [1, 3]) c.forEach((f, i) => s.add(pluck(f, s.seconds(0.35), { bright: 0.45, sustain: 0.99 }), bar.start + beat + i * 0.02, { gain: 0.13, pan: -0.3, send: 0.2 }));
      for (let b = 0; b < bar.beats; b++) {
        if (b % 2) s.add(brush(), bar.start + b, { gain: 0.3, pan: 0.2 });
        else s.add(brush(), bar.start + b, { gain: 0.1, pan: 0.2 });
        if (bar.b) s.add(brush(), bar.start + b + 0.5, { gain: 0.07, pan: 0.2 });
      }
    });
  },
};

// ---- Noodle Reef: vibraphone, kalimba, bubbles; 84 bpm, E-flat major ----------------------------------------------

const shack: Theme = {
  world: 'shack',
  title: 'Noodle Reef',
  bpm: 84,
  meter: fours([7, 3], [15, 3]),
  key: { name: 'E-flat major', tonic: 3, scale: MAJOR },
  instruments: ['vibraphone', 'kalimba', 'bubbles'],
  chords: [
    ['Eb3', 'maj7'], ['C3', 'm7'], ['Ab2', 'maj7'], ['Bb2', 'sus'],
    ['Eb3', 'maj7'], ['C3', 'm7'], ['Ab2', 'maj7'], ['Bb2', 'sus'],
    ['Ab2', 'maj7'], ['Eb3', 'maj7'], ['C3', 'm7'], ['F3', 'm7'],
    ['Ab2', 'maj7'], ['Bb2', 'sus'], ['C3', 'm7'], ['Bb2', 'sus'],
  ],
  melody: lineOf(
    'G5:1 Bb5:0.5 G5:0.5 F5:1 Eb5:1',
    'C5:1.5 Eb5:0.5 G5:2',
    'Ab5:0.5 G5:0.5 Eb5:0.5 C5:0.5 Eb5:1 G5:1',
    'F5:1.5 D5:0.5 Bb4:2',
    'Bb5:1 G5:0.5 Eb5:0.5 G5:1 Bb5:1',
    'C6:1.5 G5:0.5 Eb5:2',
    'Ab5:1 C6:1 Eb6:1 C6:1',
    'D6:1 F5:1 Bb4:1',
    'Eb6:1 C6:0.5 Ab5:0.5 C6:1 Eb6:1',
    'Bb5:0.5 G5:0.5 Eb5:1 G5:1 Bb5:1',
    'C6:1 Eb6:1 G6:1 Eb6:1',
    'Ab5:1.5 C6:0.5 Eb6:2',
    'Ab5:0.5 C6:0.5 Eb6:1 D6:1 C6:1',
    'Bb5:1 D6:1 F6:2',
    'G5:1 Bb5:1 C6:1 Eb6:1',
    'D6:1 Bb5:1 F5:1',
  ),
  play(s, pass) {
    lead(this, s, pass, (n, sec) => mallet('kalimba', hz(n.note), sec), { gain: 0.42, pan: 0.2, send: 0.45 });
    eachBar(this, s, pass, (bar) => {
      const c = chordHz(bar.chord).map((f) => f * 2);
      const hits = bar.beats === 3 ? [0] : [0, 2.5];
      for (const beat of hits) c.forEach((f) => s.add(mallet('vibes', f, s.seconds(1.5), 1.8), bar.start + beat, { gain: 0.1, pan: -0.25, send: 0.5 }));
      // Bubbles rise from places the melody leaves free: a different one each bar, from fixed numbers.
      const where = [1.5, 3.5, 0.75, 2.25][bar.index % 4]!;
      if (where < bar.beats - 0.2) {
        const f = [500, 650, 420, 700, 520, 600, 450, 560][bar.index % 8]!;
        s.add(glide(f, f * 2.4, 0.09, { attack: 0.003 }), bar.start + where, { gain: 0.1, pan: ((bar.index % 3) - 1) * 0.5, send: 0.5 });
        if (bar.b) s.add(glide(f * 1.3, f * 2.8, 0.07, { attack: 0.003 }), bar.start + where + 0.25, { gain: 0.07, pan: 0.4, send: 0.5 });
      }
    });
  },
};

// ---- Toy Dash: music box, toy piano, ticking clock; 132 bpm, G major ----------------------------------------------

const toys: Theme = {
  world: 'toys',
  title: 'Toy Dash',
  bpm: 132,
  meter: fours([7, 6], [15, 6]),
  key: { name: 'G major', tonic: 7, scale: MAJOR },
  instruments: ['music box', 'toy piano', 'ticking clock'],
  chords: [
    ['G3', 'maj'], ['E3', 'min'], ['C3', 'maj'], ['D3', 'dom7'],
    ['G3', 'maj'], ['E3', 'min'], ['C3', 'maj'], ['D3', 'dom7'],
    ['C3', 'maj'], ['G3', 'maj'], ['A3', 'min'], ['D3', 'dom7'],
    ['C3', 'maj'], ['G3', 'maj'], ['D3', 'dom7'], ['G3', 'maj'],
  ],
  melody: lineOf(
    'B5:0.5 B5:0.5 D6:0.5 B5:0.5 G5:0.5 A5:0.5 B5:1',
    'E5:0.5 G5:0.5 B5:0.5 G5:0.5 E5:0.5 F#5:0.5 G5:1',
    'C6:0.5 B5:0.5 A5:0.5 G5:0.5 E5:0.5 G5:0.5 C6:1',
    'D6:0.5 C6:0.5 B5:0.5 A5:0.5 F#5:0.5 A5:0.5 D6:1',
    'G5:0.5 B5:0.5 D6:0.5 G6:0.5 F#6:1 D6:1',
    'E6:0.5 D6:0.5 B5:0.5 G5:0.5 B5:1 E6:1',
    'E6:0.5 D6:0.5 C6:0.5 B5:0.5 C6:1 E6:1',
    'D6:1 C6:0.5 B5:0.5 A5:1 F#5:1 A5:2',
    'E6:1 G6:0.5 E6:0.5 C6:1 G5:1',
    'D6:0.5 B5:0.5 G5:0.5 B5:0.5 D6:1 G6:1',
    'A5:0.5 C6:0.5 E6:0.5 C6:0.5 A5:1 E5:1',
    'F#5:0.5 A5:0.5 C6:0.5 A5:0.5 D6:2',
    'C6:0.5 E6:0.5 G6:0.5 E6:0.5 C6:1 E6:1',
    'B5:0.5 D6:0.5 G6:0.5 D6:0.5 B5:1 G5:1',
    'A5:0.5 C6:0.5 F#6:0.5 C6:0.5 A5:1 F#5:1',
    'G5:1 B5:1 D6:1 G6:3',
  ),
  play(s, pass) {
    lead(this, s, pass, (n, sec) => mallet('musicbox', hz(n.note), sec * 0.6), { gain: 0.3, pan: 0.15, send: 0.3 });
    eachBar(this, s, pass, (bar) => {
      const c = chordHz(bar.chord) as number[];
      for (let beat = 0.5; beat < bar.beats; beat += 1)
        c.slice(0, 3).forEach((f) => s.add(mallet('toypiano', f * 2, s.seconds(0.2), 0.4), bar.start + beat, { gain: 0.07, pan: -0.3, send: 0.2 }));
      // The toy piano's low keys carry the bass, root and fifth in turn.
      for (let beat = 0; beat < bar.beats; beat++)
        s.add(mallet('toypiano', beat % 2 ? c[2]! : c[0]!, s.seconds(0.4), 0.3), bar.start + beat, { gain: 0.16, pan: -0.2 });
      // The clock: a high tick and a lower tock on every eighth.
      for (let i = 0; i < bar.beats * 2; i++) s.add(mallet('wood', i % 2 ? 1500 : 1250, 0.03), bar.start + i * 0.5, { gain: 0.07, pan: 0.45 });
    });
  },
};

// ---- Jump Run: banjo, whistle, boom-chick drums; 128 bpm, C major ------------------------------------------------

const jump: Theme = {
  world: 'jump',
  title: 'Jump Run',
  bpm: 128,
  meter: fours([7, 5], [15, 5]),
  key: { name: 'C major', tonic: 0, scale: MAJOR },
  instruments: ['banjo', 'whistle', 'boom-chick drums'],
  chords: [
    ['C4', 'maj'], ['F3', 'maj'], ['G3', 'maj'], ['C4', 'maj'],
    ['C4', 'maj'], ['F3', 'maj'], ['G3', 'dom7'], ['C4', 'maj'],
    ['F3', 'maj'], ['C4', 'maj'], ['G3', 'maj'], ['C4', 'maj'],
    ['F3', 'maj'], ['D3', 'min'], ['G3', 'dom7'], ['C4', 'maj'],
  ],
  melody: lineOf(
    'G4:0.5 C5:0.5 E5:0.5 G5:0.5 C6:1 G5:1',
    'A5:0.5 F5:0.5 C5:0.5 F5:0.5 A5:1 r:1',
    'B5:0.5 G5:0.5 D5:0.5 G5:0.5 B5:0.5 D6:0.5 B5:1',
    'C6:1 G5:0.5 E5:0.5 C5:2',
    'E5:0.5 G5:0.5 C6:1 E6:1 C6:1',
    'F6:0.5 E6:0.5 C6:0.5 A5:0.5 F5:1 A5:1',
    'G5:0.5 B5:0.5 D6:0.5 G6:0.5 F6:1 D6:1',
    'E6:1 C6:1 G5:1 E5:1 C5:1',
    'A5:0.5 C6:0.5 F6:1 C6:1 A5:1',
    'G5:0.5 E5:0.5 G5:0.5 C6:0.5 E6:2',
    'D6:0.5 B5:0.5 G5:0.5 B5:0.5 D6:1 G6:1',
    'E6:1 D6:0.5 C6:0.5 G5:2',
    'C6:0.5 A5:0.5 F5:0.5 A5:0.5 C6:1 F6:1',
    'D6:0.5 A5:0.5 F5:0.5 A5:0.5 D6:1 F6:1',
    'B5:0.5 D6:0.5 G6:0.5 D6:0.5 B5:0.5 G5:0.5 B5:1',
    'C6:1 E6:1 G6:1 E6:1 C6:1',
  ),
  play(s, pass) {
    lead(this, s, pass, (n, sec) => flute(hz(n.note), sec * 0.8, { breath: 0.03, h2: 0.05, h3: 0.02, depth: 0.004, attack: 0.02 }), {
      gain: 0.15,
      pan: 0.1,
      send: 0.25,
    });
    eachBar(this, s, pass, (bar) => {
      const c = chordHz(bar.chord) as number[];
      const roll = [c[0]!, c[1]!, c[2]!, c[1]! * 2, c[0]!, c[2]!, c[1]!, c[2]!];
      for (let i = 0; i < bar.beats * 2; i++)
        s.add(pluck(roll[i % 8]!, s.seconds(0.4), { bright: 0.85, sustain: 0.985 }), bar.start + i * 0.5, { gain: 0.17, pan: -0.3, send: 0.15 });
      for (let beat = 0; beat < bar.beats; beat++) {
        // Boom on the odd beats, chick on the even ones.
        if (beat % 2 === 0) {
          s.add(kick(), bar.start + beat, { gain: 0.28 });
          s.add(pluck((beat % 4 ? c[2]! : c[0]!) / 2, s.seconds(0.7), { bright: 0.25, sustain: 0.994, body: 800 }), bar.start + beat, { gain: 0.5 });
        } else s.add(snap(), bar.start + beat, { gain: bar.b ? 0.3 : 0.22, pan: 0.25 });
      }
    });
  },
};

export const THEMES: Record<ThemedWorld, Theme> = { sprites, mine, balloons, detective, swing, shack, toys, jump };
export const WORLD_ORDER: readonly ThemedWorld[] = ['sprites', 'mine', 'balloons', 'detective', 'swing', 'shack', 'toys', 'jump'];
