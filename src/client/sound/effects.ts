import { glide, mallet, pluck, filterBuf, hz, len, rampIn, rampOut, reseed, SR } from './synth';
import { setPeak } from './synth/levels';
import { isWorldSound, makeWorldSound, worldPeakDb, type WorldSoundId } from './world-sounds';

export const SHARED_SOUNDS = ['start', 'tick', 'slip', 'target', 'win1', 'win2', 'win3', 'notyet'] as const;
export type SharedSoundId = (typeof SHARED_SOUNDS)[number];
/** A shared sound, or one that belongs to a world, written `world:name`. */
export type SoundId = SharedSoundId | WorldSoundId;

/** Highest sample of each sound, in dBFS: a right key is the quietest and a slip a little louder, never a buzzer. */
export const PEAK_DB: Record<SharedSoundId, number> = {
  start: -12,
  tick: -24,
  slip: -18,
  target: -12,
  win1: -12,
  win2: -12,
  win3: -12,
  notyet: -12,
};

/** Every sound ramps in over at least this long, so that none starts with a click. */
export const RAMP_IN_S = 0.002;
const RAMP_OUT_S = 0.01;

type Part = [buf: Float32Array, at: number, gain?: number];

function cat(...parts: Part[]): Float32Array {
  const end = Math.max(...parts.map(([buf, at]) => len(at) + buf.length));
  const out = new Float32Array(end);
  for (const [buf, at, gain = 1] of parts) {
    const o = len(at);
    for (let i = 0; i < buf.length; i++) out[o + i]! += buf[i]! * gain;
  }
  return out;
}

const notes = (names: string[], kind: 'marimba' | 'glock', step: number, dur: number, gain: number, from = 0): Part[] =>
  names.map((name, i) => [mallet(kind, hz(name), dur), from + i * step, gain]);

const MAKE: Record<SharedSoundId, () => Float32Array> = {
  start: () => cat([mallet('glock', hz('C6'), 0.1), 0, 0.6], [mallet('glock', hz('G6'), 0.3), 0.09, 0.6]),
  tick: () => mallet('wood', 1900, 0.02),
  slip: () => filterBuf(glide(220, 150, 0.14, { h2: 0.2 }), 'lp', 900),
  target: () => cat(...notes(['E6', 'G6', 'C7'], 'glock', 0.055, 0.08, 0.45)),
  win1: () => cat(...notes(['C5', 'E5', 'G5'], 'marimba', 0.12, 0.12, 0.6)),
  win2: () =>
    cat(...notes(['C5', 'E5', 'G5', 'C6'], 'marimba', 0.11, 0.12, 0.6), ...notes(['E6', 'G6'], 'glock', 0.16, 0.3, 0.35, 0.5)),
  win3: () =>
    cat(
      ...notes(['C5', 'E5', 'G5', 'C6'], 'marimba', 0.11, 0.12, 0.6),
      ...notes(['E6', 'G6', 'C7'], 'glock', 0.16, 0.3, 0.35, 0.5),
      [pluck(hz('C4'), 0.8, { bright: 0.4 }), 0.44, 0.4],
      [pluck(hz('G4'), 0.8, { bright: 0.4 }), 0.45, 0.3],
    ),
  notyet: () =>
    cat(
      [mallet('marimba', hz('E5'), 0.2), 0, 0.6],
      [mallet('marimba', hz('C5'), 0.4), 0.22, 0.6],
      [mallet('marimba', hz('D5'), 0.4), 0.5, 0.45],
    ),
};

/** The samples of one shared sound at its peak, the same in the browser and in Node. */
export function renderSound(id: SoundId): Float32Array {
  reseed(5);
  const world = isWorldSound(id);
  const out = world ? makeWorldSound(id) : MAKE[id as SharedSoundId]();
  rampIn(out, RAMP_IN_S);
  rampOut(out, RAMP_OUT_S);
  return setPeak(out, world ? worldPeakDb(id) : PEAK_DB[id as SharedSoundId]);
}

export const SOUND_RATE = SR;
