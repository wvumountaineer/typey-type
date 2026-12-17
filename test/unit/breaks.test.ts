// Intent: the approved plan's "a break prompt after 20 minutes that never blocks".
import { describe, expect, it } from 'vitest';
import { breakDue, played, type Sitting } from '../../src/client/breaks';

const MINUTE = 60_000;
/** A key every `gap` minutes from the start to `until` minutes. */
const sit = (until: number, gap = 1) =>
  Array.from({ length: until / gap + 1 }, (_, i) => i * gap * MINUTE).reduce<Sitting | null>(played, null);

describe('the break prompt', () => {
  it('is due after 20 minutes of playing and not before', () => {
    expect(breakDue(sit(19), 19 * MINUTE)).toBe(false);
    expect(breakDue(sit(20), 20 * MINUTE)).toBe(true);
  });

  it('counts again from the start after a 5 minute pause', () => {
    const rested = played(sit(15), 20 * MINUTE);

    expect(breakDue(rested, 20 * MINUTE)).toBe(false);
  });

  it('is not shown to someone who has already stopped', () => {
    expect(breakDue(sit(20), 25 * MINUTE)).toBe(false);
  });
});
