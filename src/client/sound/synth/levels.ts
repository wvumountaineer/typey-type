/** Peak in dBFS of a sound (or of several channels), where 0 is a full-scale sample. */
export function peakDb(...channels: Float32Array[]): number {
  let peak = 0;
  for (const channel of channels) for (const v of channel) peak = Math.max(peak, Math.abs(v));
  return 20 * Math.log10(peak);
}

export const dbToGain = (db: number): number => 10 ** (db / 20);

/** Scales a sound in place so that its highest sample sits at `db` dBFS. */
export function setPeak(buf: Float32Array, db: number): Float32Array {
  const gain = dbToGain(db - peakDb(buf));
  for (let i = 0; i < buf.length; i++) buf[i]! *= gain;
  return buf;
}
