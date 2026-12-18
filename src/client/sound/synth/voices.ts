import { biquad, filterBuf, len, noise, random, SR, TAU } from './core';

function ramp(i: number, attack: number): number {
  const a = len(attack);
  return i < a ? i / a : 1;
}

function releaseTail(buf: Float32Array, dur: number, rel = 0.04): Float32Array {
  const start = len(dur);
  const r = len(rel);
  for (let i = start; i < buf.length; i++) buf[i]! *= Math.max(0, 1 - (i - start) / r);
  return buf;
}

/** One partial of a struck bar: frequency ratio, amplitude and decay in seconds. */
export type Partial = [ratio: number, amp: number, decay: number];

/** Struck bars and tines: a few decaying partials. */
export function modal(
  freq: number,
  dur: number,
  partials: Partial[],
  { attack = 0.002, click = 0, tremolo = 0, tail = 1 } = {},
): Float32Array {
  const total = dur + tail;
  const out = new Float32Array(len(total));
  const scale = Math.pow(262 / freq, 0.35);
  for (const [ratio, amp, decay] of partials) {
    const f = freq * ratio;
    if (f > SR * 0.42) continue;
    const d = decay * scale;
    const ph = random() * TAU;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      out[i]! += amp * Math.exp(-t / d) * Math.sin(TAU * f * t + ph);
    }
  }
  for (let i = 0; i < out.length; i++) {
    out[i]! *= ramp(i, attack);
    if (tremolo) out[i]! *= 1 - 0.35 * (0.5 + 0.5 * Math.sin(TAU * tremolo * (i / SR)));
  }
  if (click) {
    const bp = biquad('bp', Math.min(freq * 4, 9000), 1.2);
    const n = len(0.006);
    for (let i = 0; i < n; i++) out[i]! += click * bp(noise()) * (1 - i / n);
  }
  return releaseTail(out, total - 0.02, 0.02);
}

interface Mallet {
  partials: Partial[];
  click: number;
  tremolo?: number;
}

export const MALLETS = {
  marimba: { partials: [[1, 1, 0.55], [3.99, 0.32, 0.16], [10.65, 0.1, 0.05]], click: 0.25 },
  glock: { partials: [[1, 1, 1.6], [2.76, 0.42, 0.6], [5.4, 0.22, 0.28], [8.93, 0.1, 0.12]], click: 0.15 },
  kalimba: { partials: [[1, 1, 1.1], [5.93, 0.22, 0.12], [13.1, 0.06, 0.04]], click: 0.35 },
  vibes: { partials: [[1, 1, 2.2], [4, 0.28, 0.6], [10, 0.06, 0.15]], click: 0.1, tremolo: 5.2 },
  musicbox: { partials: [[1, 1, 0.9], [3.01, 0.18, 0.3], [5.8, 0.12, 0.12]], click: 0.2 },
  toypiano: { partials: [[1, 1, 0.7], [2.01, 0.25, 0.4], [4.12, 0.45, 0.25], [6.3, 0.12, 0.08]], click: 0.3 },
  bell: {
    partials: [[1, 1, 1.8], [2.0, 0.5, 1.2], [2.4, 0.4, 0.9], [3.0, 0.25, 0.6], [4.5, 0.2, 0.4], [5.2, 0.1, 0.3]],
    click: 0.2,
  },
  wood: { partials: [[1, 1, 0.045], [2.57, 0.4, 0.03]], click: 0.4 },
} satisfies Record<string, Mallet>;

export type MalletKind = keyof typeof MALLETS;

export function mallet(kind: MalletKind, freq: number, dur: number, tail?: number): Float32Array {
  const m: Mallet = MALLETS[kind];
  return modal(freq, dur, m.partials, {
    click: m.click,
    tremolo: m.tremolo,
    tail: tail ?? (kind === 'wood' ? 0.1 : 1.2),
  });
}

/** A plucked string (Karplus-Strong) with a fractional-delay tuner. */
export function pluck(
  freq: number,
  dur: number,
  { bright = 0.5, sustain = 0.996, tail = 0.6, body = 0 } = {},
): Float32Array {
  const out = new Float32Array(len(dur + tail));
  const S = 0.5;
  const period = SR / freq;
  const N = Math.max(2, Math.floor(period - S - 0.001));
  const frac = period - S - N;
  const c = (1 - frac) / (1 + frac);
  const ring = new Float32Array(N);
  let lp = 0;
  const k = 0.15 + 0.8 * bright;
  for (let i = 0; i < N; i++) {
    lp += k * (noise() - lp);
    ring[i] = lp;
  }
  let idx = 0,
    last = 0,
    apx = 0,
    apy = 0;
  const damp = len(dur);
  for (let i = 0; i < out.length; i++) {
    const x = ring[idx]!;
    const rho = i < damp ? sustain : 0.9;
    const f = rho * ((1 - S) * x + S * last);
    last = x;
    const y = c * f + apx - c * apy;
    apx = f;
    apy = y;
    ring[idx] = y;
    idx = (idx + 1) % N;
    out[i] = x;
  }
  if (body) filterBuf(out, 'lp', body, 0.7);
  const n = len(0.002);
  for (let i = 0; i < n; i++) out[i]! *= i / n;
  return out;
}

/** Breathy flute or whistle: a sine with a little 2nd and 3rd harmonic, delayed vibrato and breath noise. */
export function flute(
  freq: number,
  dur: number,
  { vib = 5.2, depth = 0.007, breath = 0.06, attack = 0.06, h2 = 0.18, h3 = 0.06 } = {},
): Float32Array {
  const rel = 0.09;
  const out = new Float32Array(len(dur + rel));
  const bp = biquad('bp', freq * 2, 2);
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const v = t > 0.18 ? depth * Math.min(1, (t - 0.18) / 0.3) * Math.sin(TAU * vib * t) : 0;
    ph += (TAU * freq * (1 + v)) / SR;
    const env = Math.min(1, t / attack) * (t > dur ? Math.max(0, 1 - (t - dur) / rel) : 1);
    out[i] = env * (Math.sin(ph) + h2 * Math.sin(2 * ph) + h3 * Math.sin(3 * ph) + breath * bp(noise()) * 6);
  }
  return out;
}

/** Reed voice for melodica, accordion or clarinet: band-limited harmonics, two slightly detuned voices. */
export function reed(
  freq: number,
  dur: number,
  { odd = false, bright = 10, detune = 0.004, attack = 0.03, tremolo = 0, rel = 0.08 } = {},
): Float32Array {
  const out = new Float32Array(len(dur + rel));
  const harmonics: number[] = [];
  for (let k = 1; k <= bright && freq * k < SR * 0.4; k++) if (!odd || k % 2 === 1) harmonics.push(k);
  let p1 = random() * TAU;
  let p2 = random() * TAU;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    p1 += (TAU * freq * (1 + detune)) / SR;
    p2 += (TAU * freq * (1 - detune)) / SR;
    let s = 0;
    for (const k of harmonics) s += (Math.sin(k * p1) + Math.sin(k * p2)) / (k * (odd ? 1 : 1.3));
    const env =
      Math.min(1, t / attack) *
      (t > dur ? Math.max(0, 1 - (t - dur) / rel) : 1) *
      (1 - (tremolo ? 0.15 * (0.5 + 0.5 * Math.sin(TAU * tremolo * t)) : 0));
    out[i] = 0.5 * s * env;
  }
  return filterBuf(out, 'lp', Math.min(freq * 6, 7000), 0.7);
}

export function sine(freq: number, dur: number, { attack = 0.005, decay = 0.3, sub = 0 } = {}): Float32Array {
  const out = new Float32Array(len(dur + 0.05));
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const env =
      Math.min(1, t / attack) *
      (t < dur ? Math.exp(-t / decay) : Math.exp(-dur / decay) * Math.max(0, 1 - (t - dur) / 0.05));
    out[i] = env * (Math.sin(TAU * freq * t) + sub * Math.sin(TAU * freq * 0.5 * t));
  }
  return out;
}

/** A tone whose pitch glides from f0 to f1 (chirps, bubbles, boings, bumps). */
export function glide(
  f0: number,
  f1: number,
  dur: number,
  { curve = 'exp', attack = 0.004, h2 = 0, wobble = 0, wobbleRate = 0 } = {},
): Float32Array {
  const out = new Float32Array(len(dur));
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / out.length;
    let f = curve === 'exp' ? f0 * Math.pow(f1 / f0, t) : f0 + (f1 - f0) * t;
    if (wobble) f *= 1 + wobble * Math.sin(TAU * wobbleRate * (i / SR));
    ph += (TAU * f) / SR;
    const env = Math.min(1, i / len(attack)) * Math.pow(1 - t, 1.5);
    out[i] = env * (Math.sin(ph) + h2 * Math.sin(2 * ph));
  }
  return out;
}
