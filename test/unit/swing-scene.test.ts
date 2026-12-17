// Intent: art round 2, part scene-swing (the captain's approved "art2" plan): Rooftop Swing draws a harbor with
// Hooksley and one sky-hook per word choice, words marked like the passage, one role=img label naming the state,
// while the status line and the words stay as text for screen readers.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ROUNDS } from '../../src/shared/definitions';
import { Board } from '../../src/client/games/Board';
import { SCENES, Stage } from '../../src/client/art/Stage';
import type { PickAPath } from '../../src/shared/games/pick-a-path';

const round = ROUNDS.find((candidate) => candidate.game === 'pick-a-path')!;
const state = (forks: string[][], choice: number | null, typed: number): PickAPath =>
  ({ forks, index: 0, choice, typed, done: false }) as unknown as PickAPath;
const draw = (s: PickAPath | null) =>
  renderToStaticMarkup(createElement(Stage, { scene: SCENES.swing!, round, state: s, at: 0 }));

describe('the Rooftop Swing scene', () => {
  it('is one picture whose label names the swing, the words and the typing', () => {
    const markup = draw(state([['hat', 'sun', 'egg']], 1, 2));
    expect(markup.match(/role="img"/g)).toHaveLength(1);
    expect(markup).toContain('Swing 1 of 1: 3 sky-hooks carry the words hat, sun, egg. Typing sun, 2 of 3 letters done.');
  });

  it('hangs one tag per word and marks only the chosen word', () => {
    const three = draw(state([['hat', 'sun', 'egg']], 1, 2));
    expect(three.match(/<line x1="[0-9.]+" y1="0"/g)).toHaveLength(4); // Hooksley's rope and three hooks
    expect(three.match(/data-mark="typed"/g)).toHaveLength(2);
    expect(three.match(/data-mark="next"/g)).toHaveLength(1);
    const two = draw(state([['hat', 'sun']], null, 0));
    expect(two.match(/<line x1="[0-9.]+" y1="0"/g)).toHaveLength(3);
    expect(two).not.toContain('data-mark="next"');
  });

  it('shows just the harbor and Hooksley before the first key', () => {
    const ready = draw(null);
    expect(ready).toContain('Hooksley the gibbon hanging from a hook.');
    expect(ready).not.toContain('sky-hooks carry');
  });

  it('is drawn with nothing from outside', () => {
    expect(draw(state([['hat', 'sun']], null, 0))).not.toMatch(/<image|href=|url\(http|@font-face|<script/);
  });
});

describe('the swing board under the scene', () => {
  it('keeps the status line and the words as text', () => {
    const markup = renderToStaticMarkup(createElement(Board, { round, state: state([['hat', 'sun']], null, 0), at: 0 }));
    expect(markup).toContain('Swing 1 of 1. Pick a hook.');
    expect(markup.match(/data-testid="option" aria-label="(hat|sun)"/g)).toHaveLength(2);
  });
});
