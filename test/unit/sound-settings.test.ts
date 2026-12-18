// Intent: the approved plan's "everything on with music 60 and effects 80", sliders "0 to 100 mapped to -40 to 0 dB,
// 0 is off", and "saved only in localStorage under typey-type:sound:v1".
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULTS, loadSettings, saveSettings, SETTINGS_KEY, sliderToDb, sliderToGain } from '../../src/client/sound/settings';

let storage: Map<string, string>;
beforeEach(() => {
  storage = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('the slider scale', () => {
  it.each([
    [100, 0],
    [50, -20],
    [25, -30],
    [60, -16],
  ])('puts %i at %i dB', (value, db) => {
    expect(sliderToDb(value)).toBeCloseTo(db, 6);
  });

  it('is silent at 0 and not only very quiet', () => {
    expect(sliderToDb(0)).toBe(Number.NEGATIVE_INFINITY);
    expect(sliderToGain(0)).toBe(0);
  });

  it('turns 1 into -39.6 dB, just above the -40 dB floor, and never louder than 0 dB', () => {
    expect(sliderToDb(1)).toBeCloseTo(-39.6, 6);
    expect(sliderToGain(100)).toBe(1);
    expect(sliderToGain(250)).toBe(1);
  });
});

describe('the saved settings', () => {
  it('start with everything on, music at 60 and effects at 80', () => {
    expect(loadSettings()).toEqual({ on: true, music: 60, effects: 80 });
    expect(DEFAULTS).toEqual({ on: true, music: 60, effects: 80 });
  });

  it('keep a choice under typey-type:sound:v1 and nowhere else', () => {
    saveSettings({ on: false, music: 0, effects: 35 });

    expect([...storage.keys()]).toEqual(['typey-type:sound:v1']);
    expect(SETTINGS_KEY).toBe('typey-type:sound:v1');
    expect(loadSettings()).toEqual({ on: false, music: 0, effects: 35 });
  });

  it('fall back to the defaults for a copy that is damaged, and keep what is still good in one that is partly so', () => {
    storage.set(SETTINGS_KEY, '{not json');
    expect(loadSettings()).toEqual(DEFAULTS);

    storage.set(SETTINGS_KEY, JSON.stringify({ on: 'yes', music: 400, effects: 'loud' }));
    expect(loadSettings()).toEqual({ on: true, music: 100, effects: 80 });

    storage.set(SETTINGS_KEY, 'null');
    expect(loadSettings()).toEqual(DEFAULTS);
  });

  it('do not break the game when the browser refuses storage', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    });

    expect(loadSettings()).toEqual(DEFAULTS);
    expect(() => saveSettings(DEFAULTS)).not.toThrow();
  });
});
