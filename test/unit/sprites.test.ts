// Intent: the Sky Spotter meadow (art round 2, part scene-sprites): one picture whose label reads like
// 'Letter f. 5 of 20 spotted.', a card showing the letter with the passage's next-letter mark, and a journal with a
// dot per letter that fills as letters are spotted.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ROUNDS } from '../../src/shared/definitions';
import { SCENES, Stage } from '../../src/client/art/Stage';
import type { FingerMatch } from '../../src/shared/games/finger-match';

const round = ROUNDS[0]!;
const scene = SCENES.sprites!;
const tally = (keys: string[], index: number) => ({ keys, index, done: false }) as unknown as FingerMatch;
const keys = [...'jfjfjfjfjfjfjfjfjfjf'];
const draw = (state: FingerMatch | null) => renderToStaticMarkup(createElement(Stage, { scene, round, state, at: 0 }));

describe('the Sky Spotter meadow', () => {
  it('is registered for the sprites world', () => {
    expect(scene).toBeDefined();
  });

  it('names the letter and the count in its one label', () => {
    const markup = draw(tally(keys, 5));
    expect(markup.match(/role="img"/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Letter f. 5 of 20 spotted."');
  });

  it('names a ready meadow with nothing spotted', () => {
    expect(draw(null)).toContain('aria-label="Meadow, ready. 0 of 20 spotted."');
  });

  it('shows the letter on the card with the next-letter mark and no typed mark', () => {
    const markup = draw(tally(keys, 5));
    expect(markup.match(/data-mark="next"/g)).toHaveLength(1);
    expect(markup).not.toContain('data-mark="typed"');
    expect(markup).toMatch(/font-size="96"[^>]*>f</);
  });

  it('writes the space bar out as a lit word', () => {
    const markup = draw(tally([' ', ...keys.slice(1)], 0));
    expect(markup).toContain('aria-label="Letter space. 0 of 20 spotted."');
    expect(markup).toContain('>space<');
    expect(markup.match(/data-mark="next"/g)).toHaveLength(1);
  });

  it('puts a dot per letter in the journal and fills one for each spotted', () => {
    const markup = draw(tally(keys, 7));
    expect(markup).toContain('7 of 20');
    expect(markup.match(/data-dot="spotted"/g)).toHaveLength(7);
    expect(markup.match(/data-dot="open"/g)).toHaveLength(13);
  });
});
