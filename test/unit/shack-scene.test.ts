// Intent: Noodle Reef's scene (art round 2, part scene-shack): the front fish's bubble shows the order word with the
// passage's typed and next-letter marks, or '?' while the word is hidden; the one role=img label names the state.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ROUNDS } from '../../src/shared/definitions';
import { startRound } from '../../src/shared/games';
import type { MemoryFlash } from '../../src/shared/games/memory-flash';
import { SCENES, Stage } from '../../src/client/art/Stage';

const round = ROUNDS.find((r) => r.game === 'memory-flash')!;
const base = startRound(round, 7) as MemoryFlash;
const scene = SCENES.shack!;
const render = (state: MemoryFlash | null, at: number) =>
  renderToStaticMarkup(createElement(Stage, { scene, round, state, at }));
const letters = (markup: string) => [...markup.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);

describe('the Noodle Reef scene', () => {
  it('is registered for the shack world as one labelled picture', () => {
    const markup = render(base, 0);
    expect(markup.match(/role="img"/g)).toHaveLength(1);
    expect(markup).toContain('Noodle Reef');
    expect(markup).toContain('Order 1 of 10');
  });

  it('shows the order word with typed and next marks while it is visible', () => {
    const word = base.words[0]!;
    const markup = render({ ...base, typed: 1 }, 100);
    expect(letters(markup)).toEqual([...word]);
    expect(markup.match(/data-mark="typed"/g)).toHaveLength(1);
    expect(markup.match(/data-mark="next"/g)).toHaveLength(1);
    expect(markup).toContain(`Its order is ${word}, 1 typed.`);
  });

  it('shows ? and says hidden once the word has gone', () => {
    const markup = render({ ...base, started: true, typed: 0 }, 100000);
    expect(letters(markup)).toEqual(['?']);
    expect(markup).toContain('The order is hidden');
    expect(markup).not.toContain(base.words[0]!);
  });

  it('is drawn before the first key', () => {
    const markup = render(null, 0);
    expect(letters(markup)).toEqual(['?']);
    expect(markup).toContain('waiting for you to start');
  });
});
