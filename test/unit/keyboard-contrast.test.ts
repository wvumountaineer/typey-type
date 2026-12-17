// Intent: letters on every world's keyboard stay readable, at least 4.5:1 (WCAG 2.2 success criterion 1.4.3,
// https://www.w3.org/TR/WCAG22/#contrast-minimum), as the approved art plan asks. Dimmed keys are inactive
// and exempt under that criterion.
import { describe, expect, it } from 'vitest';
import { WORLDS, WRONG, TYPEWRITER_MODIFIER } from '../../src/client/keyboard/worlds';

function luminance(hex: string): number {
  const channel = (shift: number) => {
    const value = ((parseInt(hex.slice(1), 16) >> shift) & 255) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('contrast helper', () => {
  it('matches the WCAG reference values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});

describe('letters on keys', () => {
  for (const world of Object.values(WORLDS)) {
    it(`${world.label}: letters, the key to press and the wrong key reach 4.5:1`, () => {
      const fills = world.rowFill ?? [world.key[0]];
      for (const fill of fills) expect(contrast(world.text, fill), `${world.id} letter on ${fill}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(world.target[1], world.target[0]), `${world.id} target`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(WRONG.letter, WRONG.fill), 'wrong key').toBeGreaterThanOrEqual(4.5);
    });

    it(`${world.label}: names on modifier keys reach 4.5:1`, () => {
      const round = world.materials.includes('round');
      const fills = round ? [TYPEWRITER_MODIFIER] : (world.rowFill ?? [world.key[0]]);
      for (const fill of fills) expect(contrast(world.mod, fill), `${world.id} name on ${fill}`).toBeGreaterThanOrEqual(4.5);
    });
  }
});
