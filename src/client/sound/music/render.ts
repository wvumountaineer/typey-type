import type { ThemedWorld } from '../world-sounds';
import { lufs, reseed, SR } from '../synth';
import { Song } from './score';
import { THEMES } from './themes';

/** The level of every theme, integrated over the loop. */
export const MUSIC_LUFS = -20;

export interface Loop {
  left: Float32Array;
  right: Float32Array;
}

/** Seconds of one pass of a theme. */
export function loopSeconds(world: ThemedWorld): number {
  const theme = THEMES[world];
  return (theme.meter.reduce((a, b) => a + b, 0) * 60) / theme.bpm;
}

/**
 * A theme as a seamless loop at -20 LUFS. The theme is rendered twice in a row and the second pass is kept: the
 * notes and the reverb still ringing from the end of the first pass sit at the start of the second, so playing it
 * round again continues without a gap or a click.
 */
export function renderLoop(world: ThemedWorld): Loop {
  const theme = THEMES[world];
  // The same noise and phases every time, so that a theme renders to the same samples wherever it runs.
  reseed(11);
  const song = new Song(theme.bpm, theme.meter, theme.swing);
  theme.play(song, 0);
  theme.play(song, 1);
  const [left, right] = song.mix.finish({ room: 0.8, damp: 0.4 });
  const from = song.loopSamples;
  const loop = { left: left.slice(from, from * 2), right: right.slice(from, from * 2) };
  const gain = 10 ** ((MUSIC_LUFS - lufs([loop.left, loop.right], SR)) / 20);
  for (let i = 0; i < loop.left.length; i++) {
    loop.left[i]! *= gain;
    loop.right[i]! *= gain;
  }
  return loop;
}
