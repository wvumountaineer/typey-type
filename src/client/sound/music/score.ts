import { Mix, mtof, midi, len } from '../synth';

export interface Note {
  beat: number;
  dur: number;
  note: string;
}

/**
 * Notes from text: `D5:0.5 E5:1 r:1` is a note, its length in beats, and a rest. Bars are written apart with `|`;
 * `barBeats` returns what each bar adds up to, so that a test can hold every bar to its meter.
 */
export function parseLine(text: string): { bars: Note[][]; beats: number[] } {
  const bars: Note[][] = [];
  const beats: number[] = [];
  for (const bar of text.split('|')) {
    const notes: Note[] = [];
    let at = 0;
    for (const token of bar.trim().split(/\s+/)) {
      const [name, length] = token.split(':');
      const dur = Number(length);
      if (name !== 'r') notes.push({ beat: at, dur, note: name! });
      at += dur;
    }
    bars.push(notes);
    beats.push(at);
  }
  return { bars, beats };
}

const CHORDS = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  dom7: [0, 4, 7, 10],
  six: [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  sus: [0, 5, 7],
} as const;
export type ChordType = keyof typeof CHORDS;
/** A chord a bar: the root with its octave, and the kind. */
export type Chord = [root: string, type: ChordType];

/** Frequencies of a chord's notes, lowest first. */
export const chordHz = ([root, type]: Chord): number[] => CHORDS[type].map((step) => mtof(midi(root) + step));

export const SECTION_BARS = 8;
export const BARS = SECTION_BARS * 2;

/**
 * The timeline of a theme played through twice. Beats are counted from the first bar; `swing` is where an off-beat
 * eighth falls, as a fraction of the beat (0.5 is straight).
 */
export class Song {
  readonly spb: number;
  readonly mix: Mix;
  readonly loopBeats: number;
  private readonly starts: number[] = [];

  constructor(
    readonly bpm: number,
    /** Beats in each of the 16 bars. */
    readonly meter: readonly number[],
    private readonly swing = 0,
    passes = 2,
    tail = 3,
  ) {
    this.spb = 60 / bpm;
    let total = 0;
    for (const beats of meter) {
      this.starts.push(total);
      total += beats;
    }
    this.loopBeats = total;
    this.mix = new Mix(total * passes * this.spb + tail);
  }

  /** Samples in one pass of the loop. */
  get loopSamples(): number {
    return len(this.loopBeats * this.spb);
  }

  /** Where a bar of a pass begins, in beats. */
  barStart(pass: number, bar: number): number {
    return pass * this.loopBeats + this.starts[bar]!;
  }

  /** Seconds at a beat, with the off-beat eighths pushed late when the song swings. */
  time(beat: number): number {
    const whole = Math.floor(beat + 1e-9);
    const frac = beat - whole;
    const moved = this.swing && Math.abs(frac - 0.5) < 1e-6 ? this.swing : frac;
    return (whole + moved) * this.spb;
  }

  seconds(beats: number): number {
    return beats * this.spb;
  }

  add(buf: Float32Array, beat: number, opts?: { gain?: number; pan?: number; send?: number }): void {
    this.mix.add(buf, this.time(beat), opts);
  }
}

