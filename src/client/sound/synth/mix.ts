import { len } from './core';

/** A Freeverb-layout reverb over a stereo send. */
export function reverb(
  left: Float32Array,
  right: Float32Array,
  { room = 0.82, damp = 0.35 } = {},
): [Float32Array, Float32Array] {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const alls = [556, 441, 341, 225];
  const make = (spread: number) => ({
    c: combs.map((n) => ({ b: new Float32Array(n + spread), i: 0, s: 0 })),
    a: alls.map((n) => ({ b: new Float32Array(n + spread), i: 0 })),
  });
  const chans = [make(0), make(23)];
  const outL = new Float32Array(left.length);
  const outR = new Float32Array(left.length);
  for (let n = 0; n < left.length; n++) {
    const inp = (left[n]! + right[n]!) * 0.015;
    for (let ch = 0; ch < 2; ch++) {
      const st = chans[ch]!;
      let acc = 0;
      for (const cb of st.c) {
        const y = cb.b[cb.i]!;
        cb.s = y * (1 - damp) + cb.s * damp;
        cb.b[cb.i] = inp + cb.s * room;
        cb.i = (cb.i + 1) % cb.b.length;
        acc += y;
      }
      for (const ap of st.a) {
        const bo = ap.b[ap.i]!;
        const y = -acc + bo;
        ap.b[ap.i] = acc + bo * 0.5;
        ap.i = (ap.i + 1) % ap.b.length;
        acc = y;
      }
      (ch === 0 ? outL : outR)[n] = acc;
    }
  }
  return [outL, outR];
}

/** Mixes mono voices into a stereo bed with a reverb send. */
export class Mix {
  readonly left: Float32Array;
  readonly right: Float32Array;
  private readonly sendLeft: Float32Array;
  private readonly sendRight: Float32Array;

  constructor(seconds: number) {
    this.left = new Float32Array(len(seconds));
    this.right = new Float32Array(len(seconds));
    this.sendLeft = new Float32Array(len(seconds));
    this.sendRight = new Float32Array(len(seconds));
  }

  add(buf: Float32Array, at: number, { gain = 1, pan = 0, send = 0 } = {}): void {
    const o = len(at);
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    for (let i = 0; i < buf.length && i + o < this.left.length; i++) {
      const v = buf[i]!;
      this.left[i + o]! += v * gl;
      this.right[i + o]! += v * gr;
      if (send) {
        this.sendLeft[i + o]! += v * gl * send;
        this.sendRight[i + o]! += v * gr * send;
      }
    }
  }

  finish(verb = {}): [Float32Array, Float32Array] {
    const [wl, wr] = reverb(this.sendLeft, this.sendRight, verb);
    for (let i = 0; i < this.left.length; i++) {
      this.left[i]! += wl[i]!;
      this.right[i]! += wr[i]!;
    }
    return [this.left, this.right];
  }
}
