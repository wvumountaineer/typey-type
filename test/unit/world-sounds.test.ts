// Intent: the approved plan's per-world sounds: each world's signature sounds and its win and not-this-time tunes,
// with the same levels as the shared sounds (a right-key sound as soft as the tick at -24 dBFS, a slip sound as soft
// as the bump at -18, every other effect at -12 or lower) and 2 ms ramps.
import { describe, expect, it } from 'vitest';
import { renderSound, SOUND_RATE } from '../../src/client/sound/effects';
import { SIGNATURES, TUNES, worldSoundIds, type ThemedWorld } from '../../src/client/sound/world-sounds';
import { lufs, truePeak } from '../helpers/loudness';

// The brief's signature sounds, by world.
const BRIEF: Record<ThemedWorld, string[]> = {
  sprites: ['chirp', 'plop', 'puff', 'rustle'],
  mine: ['thunk', 'crumble'],
  balloons: ['pop', 'float', 'plup'],
  detective: ['tumbler', 'clack', 'chime', 'spinback'],
  swing: ['clink', 'whoosh'],
  shack: ['bubble', 'bell'],
  toys: ['step', 'windup'],
  jump: ['boing', 'lowheart'],
};
// Sounds that stand in for the right-key tick or the slip bump keep its ceiling.
const CEILING: Record<string, number> = {
  'sprites:chirp': -24, 'sprites:plop': -24, 'sprites:puff': -24, 'detective:tumbler': -24, 'toys:step': -24,
  'sprites:rustle': -18, 'mine:crumble': -18, 'detective:spinback': -18, 'jump:lowheart': -18,
};
const WORLDS = Object.keys(BRIEF) as ThemedWorld[];

describe('the world sounds', () => {
  it('are the signature sounds of the brief and four tunes for each world', () => {
    for (const world of WORLDS) {
      expect(SIGNATURES[world]).toEqual(BRIEF[world]);
      expect(worldSoundIds(world)).toEqual([...BRIEF[world], ...TUNES].map((name) => `${world}:${name}`));
    }
  });
});

describe.each(WORLDS.flatMap(worldSoundIds))('the %s sound', (id) => {
  const samples = renderSound(id);
  const ceiling = CEILING[id] ?? -12;

  it('has its highest sample at its ceiling and a true peak within 0.5 dB of it', () => {
    const highest = 20 * Math.log10(Math.max(...samples.map(Math.abs)));

    expect(highest).toBeCloseTo(ceiling, 1);
    expect(truePeak([samples])).toBeLessThanOrEqual(ceiling + 0.5);
  });

  it('is no louder in LUFS than its ceiling', () => {
    expect(lufs([samples], SOUND_RATE)).toBeLessThanOrEqual(ceiling);
  });

  it('ramps in over 2 ms and ends on silence', () => {
    const early = Math.max(...samples.subarray(0, Math.round(0.0005 * SOUND_RATE)).map(Math.abs));

    expect(Math.abs(samples[0]!)).toBe(0);
    expect(early).toBeLessThanOrEqual(Math.max(...samples.map(Math.abs)) * 0.25 + 1e-9);
    expect(Math.abs(samples.at(-1)!)).toBe(0);
  });

  it('is under two and a half seconds and renders to the same samples every time', () => {
    expect(samples.length / SOUND_RATE).toBeLessThan(2.5);
    renderSound('detective:chime');
    expect(renderSound(id)).toEqual(samples);
  });
});

describe.each(WORLDS)('the %s tunes', (world) => {
  const length = (name: string) => renderSound(`${world}:${name}` as never).length / SOUND_RATE;

  it('grow from 1 to 3 stars, and the not-this-time is short and gentle', () => {
    expect(length('win1')).toBeLessThan(length('win2'));
    expect(length('win2')).toBeLessThan(length('win3'));
    expect(length('notyet')).toBeLessThan(length('win3'));
  });

  it('give no two sounds of the world the same samples', () => {
    const all = worldSoundIds(world).map((id) => renderSound(id));
    const keys = new Set(all.map((a) => `${a.length}:${a[Math.floor(a.length / 2)]}`));

    expect(keys.size).toBe(all.length);
  });
});
