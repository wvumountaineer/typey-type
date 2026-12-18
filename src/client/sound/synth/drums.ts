import { biquad, len, noise, SR, TAU, type FilterType } from './core';

export function kick(gain = 1): Float32Array {
  const out = new Float32Array(len(0.32));
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const f = 45 + 85 * Math.exp(-t / 0.035);
    ph += (TAU * f) / SR;
    out[i] = gain * Math.sin(ph) * Math.exp(-t / 0.11) * Math.min(1, i / 40);
  }
  return out;
}

export function noiseHit(
  dur: number,
  { type = 'bp' as FilterType, f = 3000, q = 1, decay = 0.05, attack = 0.001, swell = false } = {},
): Float32Array {
  const out = new Float32Array(len(dur));
  const filter = biquad(type, f, q);
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const env = swell ? Math.sin((Math.PI * i) / out.length) ** 2 : Math.min(1, t / attack) * Math.exp(-t / decay);
    out[i] = env * filter(noise());
  }
  return out;
}

export const brush = () => noiseHit(0.22, { type: 'bp', f: 2600, q: 0.6, decay: 0.07, attack: 0.012 });
export const hat = () => noiseHit(0.06, { type: 'hp', f: 7000, q: 0.7, decay: 0.018 });
export const shaker = () => noiseHit(0.08, { type: 'bp', f: 6000, q: 1.2, decay: 0.025, attack: 0.008 });
export const snap = () => noiseHit(0.09, { type: 'bp', f: 2200, q: 2.5, decay: 0.02 });

export function clap(): Float32Array {
  const out = new Float32Array(len(0.18));
  for (const off of [0, 0.011, 0.022]) {
    const h = noiseHit(0.15, { type: 'bp', f: 1500, q: 1.1, decay: off === 0.022 ? 0.05 : 0.008 });
    const o = len(off);
    for (let i = 0; i < h.length && i + o < out.length; i++) out[i + o]! += h[i]!;
  }
  return out;
}
