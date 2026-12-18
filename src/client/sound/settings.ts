import { dbToGain } from './synth/levels';

/** What a player chose on the Sound button. Kept only in this browser. */
export interface SoundSettings {
  /** The Play sounds switch. */
  on: boolean;
  /** 0 to 100; 0 is off. */
  music: number;
  /** 0 to 100; 0 is off. */
  effects: number;
}

export const DEFAULTS: SoundSettings = { on: true, music: 60, effects: 80 };

export const SETTINGS_KEY = 'typey-type:sound:v1';

/** A slider's 0 is off; 1 to 100 run from -40 dB to 0 dB. */
export const SLIDER_MIN_DB = -40;

export function sliderToDb(value: number): number {
  return value <= 0 ? Number.NEGATIVE_INFINITY : SLIDER_MIN_DB * (1 - Math.min(value, 100) / 100);
}

/** A gain of 0 for a slider at 0, so that it is silent rather than only very quiet. */
export function sliderToGain(value: number): number {
  return value <= 0 ? 0 : dbToGain(sliderToDb(value));
}

const level = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.min(100, Math.max(0, value))) : fallback;

/** Anything stored that is not a setting falls back to the default, so a damaged copy never silences the game. */
export function loadSettings(): SoundSettings {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
    if (typeof stored !== 'object' || stored === null) return DEFAULTS;
    const { on, music, effects } = stored as Record<string, unknown>;
    return {
      on: typeof on === 'boolean' ? on : DEFAULTS.on,
      music: level(music, DEFAULTS.music),
      effects: level(effects, DEFAULTS.effects),
    };
  } catch {
    return DEFAULTS;
  }
}

export function saveSettings(settings: SoundSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Private windows can refuse storage; the choice then lasts until the page closes.
  }
}
