// Intent: the kid-friendly page colours keep every text pair at 4.5:1 (WCAG 2.2 1.4.3) and every outline and the
// finger-dot ring at 3:1 (1.4.11), on the page, each world's tint and the card, in day and night, as the approved
// page-colours plan asks. Values are read from the stylesheet itself, so the test fails when the colours drift.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast } from './keyboard-contrast.test';

const css = readFileSync(resolve(process.cwd(), 'src/client/styles.css'), 'utf8');

type Mode = 'day' | 'night';
const MODES: Mode[] = ['day', 'night'];

function pair(value: string, mode: Mode): string {
  const match = /light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)/i.exec(value);
  if (!match) throw new Error(`no light-dark colour in ${value}`);
  return match[mode === 'day' ? 1 : 2]!;
}

function root(name: string, mode: Mode): string {
  const match = new RegExp(`^\\s*--${name}:\\s*(light-dark\\([^)]*\\));`, 'm').exec(css);
  if (!match) throw new Error(`--${name} missing`);
  return pair(match[1]!, mode);
}

const tints = [...css.matchAll(/:root\[data-world='(\w+)'\]\s*\{\s*--bg:\s*(light-dark\([^)]*\))/g)].map(
  (match) => ({ world: match[1]!, value: match[2]! }),
);

describe('page colours', () => {
  it('tints every one of the eight game worlds', () => {
    expect(tints.map((tint) => tint.world).sort()).toEqual(
      ['balloons', 'detective', 'jump', 'mine', 'shack', 'sprites', 'swing', 'toys'],
    );
  });

  for (const mode of MODES) {
    const surfaces = () => [
      { name: 'page', colour: root('bg', mode) },
      { name: 'card', colour: root('panel', mode) },
      ...tints.map((tint) => ({ name: `${tint.world} tint`, colour: pair(tint.value, mode) })),
    ];

    it(`${mode}: text, links, stars and hearts reach 4.5:1`, () => {
      for (const surface of surfaces()) {
        for (const text of ['text', 'muted', 'accent', 'done', 'stars', 'hearts']) {
          expect(contrast(root(text, mode), surface.colour), `${text} on ${surface.name}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it(`${mode}: button outlines and the finger-dot ring reach 3:1`, () => {
      for (const surface of surfaces()) {
        expect(contrast(root('edge', mode), surface.colour), `outline on ${surface.name}`).toBeGreaterThanOrEqual(3);
        // The finger dot's ring is drawn in the text colour.
        expect(contrast(root('text', mode), surface.colour), `ring on ${surface.name}`).toBeGreaterThanOrEqual(3);
      }
    });

    it(`${mode}: letters on the main button reach 4.5:1`, () => {
      expect(contrast('#2b1600', root('button', mode))).toBeGreaterThanOrEqual(4.5);
    });
  }
});
