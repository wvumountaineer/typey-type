// ITU-R BS.1770-4 loudness and true peak of a mono or stereo sound, as pyloudnorm and libebur128 compute them.
const TAU = Math.PI * 2;

type Biquad = [b0: number, b1: number, b2: number, a1: number, a2: number];

/** Stage 1 of the K-weighting: the high shelf of the head, at the sample rate `fs`. */
function shelf(fs: number): Biquad {
  const G = 3.99984385397;
  const Q = 0.7071752369554193;
  const fc = 1681.9744509555319;
  const A = 10 ** (G / 40);
  const w0 = (TAU * fc) / fs;
  const al = Math.sin(w0) / (2 * Q);
  const cw = Math.cos(w0);
  const sA = Math.sqrt(A);
  const b0 = A * (A + 1 + (A - 1) * cw + 2 * sA * al);
  const b1 = -2 * A * (A - 1 + (A + 1) * cw);
  const b2 = A * (A + 1 + (A - 1) * cw - 2 * sA * al);
  const a0 = A + 1 - (A - 1) * cw + 2 * sA * al;
  const a1 = 2 * (A - 1 - (A + 1) * cw);
  const a2 = A + 1 - (A - 1) * cw - 2 * sA * al;
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

/** Stage 2: the high-pass at about 38 Hz. */
function highPass(fs: number): Biquad {
  const Q = 0.5003270373253953;
  const fc = 38.13547087613982;
  const w0 = (TAU * fc) / fs;
  const al = Math.sin(w0) / (2 * Q);
  const cw = Math.cos(w0);
  const a0 = 1 + al;
  return [(1 + cw) / 2 / a0, -(1 + cw) / a0, (1 + cw) / 2 / a0, (-2 * cw) / a0, (1 - al) / a0];
}

function filter(buf: ArrayLike<number>, [b0, b1, b2, a1, a2]: Biquad): Float64Array {
  const out = new Float64Array(buf.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i]!;
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

const loudnessOf = (energy: number) => -0.691 + 10 * Math.log10(energy);

/**
 * Integrated loudness in LUFS: 400 ms blocks every 100 ms, the -70 LUFS absolute gate and the relative gate 10 LU
 * below. A sound shorter than one block is measured whole as one block.
 */
export function lufs(channels: ArrayLike<number>[], fs: number): number {
  const weighted = channels.map((channel) => filter(filter(channel, shelf(fs)), highPass(fs)));
  const block = Math.round(0.4 * fs);
  const step = Math.round(0.1 * fs);
  const energies: number[] = [];
  const first = weighted[0]!;
  for (let start = 0; start + block <= first.length; start += step) {
    let sum = 0;
    for (const channel of weighted) {
      let mean = 0;
      for (let i = start; i < start + block; i++) mean += channel[i]! ** 2;
      sum += mean / block;
    }
    energies.push(sum);
  }
  if (energies.length === 0) {
    let sum = 0;
    for (const channel of weighted) {
      let mean = 0;
      for (const v of channel) mean += v * v;
      sum += mean / channel.length;
    }
    return loudnessOf(sum);
  }
  const audible = energies.filter((e) => loudnessOf(e) > -70);
  const relative = loudnessOf(audible.reduce((a, b) => a + b, 0) / audible.length) - 10;
  const gated = audible.filter((e) => loudnessOf(e) > relative);
  return loudnessOf(gated.reduce((a, b) => a + b, 0) / gated.length);
}

/** True peak in dBTP: the highest sample after 4 times oversampling with a windowed-sinc interpolator. */
export function truePeak(channels: ArrayLike<number>[]): number {
  const TAPS = 12;
  const FACTOR = 4;
  let peak = 0;
  for (const channel of channels) {
    for (let i = 0; i < channel.length; i++) {
      peak = Math.max(peak, Math.abs(channel[i]!));
      for (let phase = 1; phase < FACTOR; phase++) {
        const offset = phase / FACTOR;
        let value = 0;
        for (let k = -TAPS + 1; k <= TAPS; k++) {
          const x = channel[i + k];
          if (x === undefined) continue;
          const d = k - offset;
          const window = 0.5 + 0.5 * Math.cos((Math.PI * d) / (TAPS + 1));
          value += x * (Math.sin(Math.PI * d) / (Math.PI * d)) * window;
        }
        peak = Math.max(peak, Math.abs(value));
      }
    }
  }
  return 20 * Math.log10(peak);
}
