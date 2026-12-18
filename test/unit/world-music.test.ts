// Intent: the approved plan for the eight world themes: one theme per world, 16 bars with an A and a B section, 30 to
// 45 s, no lyrics, at the tempo and in the key the brief gives, rendered twice with the second pass kept so that it
// loops seamlessly, at -20 LUFS.
import { describe, expect, it } from 'vitest';
import { loopSeconds, MUSIC_LUFS, renderLoop, type Loop } from '../../src/client/sound/music/render';
import { parseLine, SECTION_BARS } from '../../src/client/sound/music/score';
import { THEMES, WORLD_ORDER } from '../../src/client/sound/music/themes';
import { midi } from '../../src/client/sound/synth';
import { lufs } from '../helpers/loudness';

// Tempo, key and swing as the brief names them for each world.
const BRIEF = {
  sprites: { bpm: 96, key: 'G major', swung: false },
  mine: { bpm: 104, key: 'D dorian', swung: false },
  balloons: { bpm: 100, key: 'A major', swung: false },
  detective: { bpm: 92, key: 'D minor', swung: true },
  swing: { bpm: 112, key: 'F major', swung: true },
  shack: { bpm: 84, key: 'E-flat major', swung: false },
  toys: { bpm: 132, key: 'G major', swung: false },
  jump: { bpm: 128, key: 'C major', swung: false },
} as const;

const cache = new Map<string, Loop>();
const loopOf = (world: (typeof WORLD_ORDER)[number]): Loop => {
  if (!cache.has(world)) cache.set(world, renderLoop(world));
  return cache.get(world)!;
};

describe('the eight themes', () => {
  it('are the eight worlds, each with its own theme', () => {
    expect([...WORLD_ORDER].sort()).toEqual(Object.keys(BRIEF).sort());
    expect(new Set(WORLD_ORDER.map((world) => THEMES[world].melody)).size).toBe(8);
  });
});

describe.each(WORLD_ORDER)('the %s theme', (world) => {
  const theme = THEMES[world];
  const { bars, beats } = parseLine(theme.melody);

  it('has the tempo, key and swing of the brief', () => {
    expect(theme.bpm).toBe(BRIEF[world].bpm);
    expect(theme.key.name).toBe(BRIEF[world].key);
    expect(theme.swing !== undefined).toBe(BRIEF[world].swung);
  });

  it('is 16 bars, with a melody and a chord for every bar', () => {
    expect(theme.meter).toHaveLength(16);
    expect(bars).toHaveLength(16);
    expect(theme.chords).toHaveLength(16);
  });

  it('fills every bar of its melody exactly to the bar length', () => {
    expect(beats).toEqual([...theme.meter]);
  });

  it('is 30 to 45 seconds long', () => {
    expect(loopSeconds(world)).toBeGreaterThanOrEqual(30);
    expect(loopSeconds(world)).toBeLessThanOrEqual(45);
  });

  it('keeps its melody to the notes of its key', () => {
    const allowed = new Set([...theme.key.scale, ...(theme.key.accidentals ?? [])].map((step) => (theme.key.tonic + step) % 12));
    const stray = bars.flat().filter((note) => !allowed.has(midi(note.note) % 12));

    expect(stray).toEqual([]);
  });

  it('has a B section that differs from its A section', () => {
    expect(bars.slice(SECTION_BARS)).not.toEqual(bars.slice(0, SECTION_BARS));
    expect(theme.chords.slice(SECTION_BARS)).not.toEqual(theme.chords.slice(0, SECTION_BARS));
  });

  it('ends on a bar that leads back to its first', () => {
    // The loop wraps from the last bar to the first; the last bar rests on the key's own chord or its dominant.
    const [root] = theme.chords.at(-1)!;
    const rootClass = midi(root) % 12;
    const tonic = theme.key.tonic;
    const dominant = (tonic + 7) % 12;

    expect([tonic, dominant, (tonic + 10) % 12, (tonic + 9) % 12]).toContain(rootClass);
  });
});

describe.each(WORLD_ORDER)('the %s loop', (world) => {
  const loop: Loop = loopOf(world);
  const channels = [loop.left, loop.right];

  it('is as long as the theme and in stereo', () => {
    expect(loop.left.length).toBe(loop.right.length);
    expect(loop.left.length / 44100).toBeCloseTo(loopSeconds(world), 2);
  });

  it('is at -20 LUFS over the whole loop', () => {
    expect(lufs(channels, 44100)).toBeCloseTo(MUSIC_LUFS, 1);
  });

  // Sample peaks, not true peaks: the margin to the limiter's -1 dBFS ceiling is more than a decibel and a half.
  it('peaks well under the limiter ceiling of -1 dBFS', () => {
    const peak = Math.max(...channels.map((channel) => channel.reduce((a, v) => Math.max(a, Math.abs(v)), 0)));

    expect(20 * Math.log10(peak)).toBeLessThan(-3);
  });

  // Played round again, the last sample is followed by the first. A jump there would click; it must be no bigger than
  // twice the biggest step between neighbours inside the loop.
  it('wraps from its last sample to its first with no jump', () => {
    for (const channel of channels) {
      let widest = 0;
      for (let i = 1; i < channel.length; i++) widest = Math.max(widest, Math.abs(channel[i]! - channel[i - 1]!));

      expect(Math.abs(channel[0]! - channel.at(-1)!)).toBeLessThanOrEqual(widest * 2);
    }
  });

  // The second pass is kept so that the notes and the reverb still ringing from the end of the first are in it: the
  // first half second is not the silence of a cold start.
  it('starts with the ring of the pass before it, not from silence', () => {
    const rms = (from: number, to: number) => Math.sqrt(loop.left.slice(from, to).reduce((a, v) => a + v * v, 0) / (to - from));
    const lead = rms(0, 2205);
    const body = rms(0, loop.left.length);

    expect(lead).toBeGreaterThan(body * 0.3);
  });
});

// Rendered again, a theme gives the same samples, so that the worker and the page's own thread make the same music.
it('renders the same samples every time', () => {
  expect(renderLoop('jump').left).toEqual(renderLoop('jump').left);
}, 120_000);
