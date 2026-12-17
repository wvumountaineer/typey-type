// Intent: art round 2 part scene-mine (approved "art2" plan): Tunnel Train draws a tunnel scene in place of the row
// of 12 blocks - four carts of three slots filled as blocks are dug, the current word carved in a clay block with the
// passage's typed and next-letter marks, and one role=img label naming the state.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ROUNDS } from '../../src/shared/definitions';
import { Board } from '../../src/client/games/Board';
import { SCENES, Stage } from '../../src/client/art/Stage';

const round = ROUNDS.find((r) => r.game === 'word-train')!;
const train = (blocks: number, typed: number) => ({ words: ['bell', 'moss'], index: 0, typed, blocks, done: false }) as never;
const draw = (state: unknown) => renderToStaticMarkup(createElement(Stage, { scene: SCENES.mine!, round, state: state as never, at: 0 }));

describe('the Tunnel Train scene', () => {
  it('is one picture whose label names the word and the blocks dug', () => {
    const html = draw(train(5, 1));
    expect(html.match(/role="img"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Tunnel Train: Nubbin digs a clay block carved with the word bell. 5 of 12 blocks dug."');
  });

  it('has four carts of three slots and fills one slot per block dug', () => {
    const html = draw(train(5, 0));
    expect(html.match(/data-cart=/g)).toHaveLength(4);
    expect(html.match(/data-slot="filled"/g)).toHaveLength(5);
    expect(html.match(/data-slot="empty"/g)).toHaveLength(7);
  });

  it('marks the typed letters and the next one in the carved word', () => {
    const html = draw(train(0, 2));
    expect(html.match(/data-mark="typed"/g)).toHaveLength(2);
    expect(html.match(/data-mark="next"/g)).toHaveLength(1);
  });

  it('shows an empty tunnel before the first key', () => {
    const html = draw(null);
    expect(html).toContain('0 of 12 blocks dug');
    expect(html).not.toContain('data-mark');
    expect(html.match(/data-slot="empty"/g)).toHaveLength(12);
  });

  it('leaves the board with the word as text and the block count for screen readers', () => {
    const html = renderToStaticMarkup(createElement(Board, { round, state: train(7, 0), at: 0 }));
    expect(html).toContain('7 of 12 blocks');
    expect(html).toContain('aria-label="bell"');
    expect(html).not.toContain('class="blocks"');
  });
});
