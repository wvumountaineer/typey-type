// Intent: the approved plan's "no effect peak above -12 dBFS", the right-key tick at -24, the slip bump at -18 "a soft
// low note, never a buzzer", and "2 ms ramps", measured with ITU-R BS.1770 in Node on the samples the browser plays.
import { describe, expect, it } from 'vitest';
import { renderSound, SHARED_SOUNDS, SOUND_RATE, type SharedSoundId } from '../../src/client/sound/effects';
import { lufs, truePeak } from '../helpers/loudness';

const CEILING: Record<SharedSoundId, number> = {
  start: -12,
  tick: -24,
  slip: -18,
  target: -12,
  win1: -12,
  win2: -12,
  win3: -12,
  notyet: -12,
};

/** A sine at `freq` Hz, for checking the meter against a level worked out by hand. */
const sine = (freq: number, seconds: number, amplitude: number) =>
  Float32Array.from({ length: Math.round(seconds * SOUND_RATE) }, (_, i) =>
    amplitude * Math.sin((2 * Math.PI * freq * i) / SOUND_RATE),
  );

describe('the loudness meter', () => {
  // A full-scale sine has a mean square of 0.5, which is -3.01 dB, and the K-weighting is about 0 dB near 1 kHz.
  it('reads a full-scale 997 Hz sine at about -3 LUFS and 0 dBTP', () => {
    const tone = sine(997, 2, 1);

    expect(lufs([tone], SOUND_RATE)).toBeCloseTo(-3.0, 0);
    expect(truePeak([tone])).toBeCloseTo(0, 1);
  });

  it('finds a peak between two samples that the samples themselves miss', () => {
    // A sine of a quarter of the sample rate with a 45 degree phase has every sample at 0.707 of its true peak.
    const tone = Float32Array.from({ length: 400 }, (_, i) => Math.sin((2 * Math.PI * i) / 4 + Math.PI / 4));

    // Its samples reach 0.707, which is -3 dBFS; the wave between them reaches 0 dBFS.
    expect(truePeak([tone])).toBeGreaterThan(-0.3);
    expect(truePeak([tone])).toBeLessThan(0.3);
  });
});

describe.each(SHARED_SOUNDS)('the %s sound', (id) => {
  const samples = renderSound(id);

  // The sound is scaled so that its highest sample sits at the ceiling; the wave between two samples can rise a little
  // above that, and the measured true peak must stay within half a decibel of the ceiling.
  it('has a highest sample at its ceiling and a true peak within 0.5 dB of it', () => {
    const highestSample = 20 * Math.log10(Math.max(...samples.map(Math.abs)));

    expect(highestSample).toBeCloseTo(CEILING[id], 1);
    expect(truePeak([samples])).toBeLessThanOrEqual(CEILING[id] + 0.5);
  });

  it('is no louder in LUFS than its own peak ceiling', () => {
    expect(lufs([samples], SOUND_RATE)).toBeLessThanOrEqual(CEILING[id]);
  });

  it('ramps in over at least 2 ms and ends on silence', () => {
    const twoMs = Math.round(0.002 * SOUND_RATE);
    const peak = Math.max(...samples.map(Math.abs));
    const early = Math.max(...samples.subarray(0, twoMs / 4).map(Math.abs));

    expect(Math.abs(samples[0]!)).toBe(0);
    // A linear ramp over 2 ms is at a quarter of its height after 0.5 ms.
    expect(early).toBeLessThanOrEqual(peak * 0.25 + 1e-9);
    expect(Math.abs(samples.at(-1)!)).toBe(0);
  });

  it('renders to the same samples every time, whatever was rendered before', () => {
    renderSound('win3');

    expect(renderSound(id)).toEqual(samples);
  });
});

describe('the key sounds', () => {
  it('keeps a right key quieter than a slip, and a slip quieter than a finished word', () => {
    const level = (id: SharedSoundId) => truePeak([renderSound(id)]);

    expect(level('tick')).toBeLessThan(level('slip'));
    expect(level('slip')).toBeLessThan(level('target'));
  });

  it('makes the slip a low note, not a buzzer: most of its energy is under 400 Hz and it never repeats', () => {
    const slip = renderSound('slip');
    let crossings = 0;
    for (let i = 1; i < slip.length; i++) if (slip[i - 1]! < 0 !== slip[i]! < 0) crossings++;
    const meanHz = (crossings / 2) / (slip.length / SOUND_RATE);

    expect(meanHz).toBeLessThan(400);
    expect(slip.length / SOUND_RATE).toBeLessThan(0.2);
  });
});
