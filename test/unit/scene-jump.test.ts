// Intent: Careful Climb gets the Jump Run islands (art round 2, part scene-jump): one island a line, flags behind
// Hopley, seeds ahead, three hearts on the current island, and one role=img label naming where the round stands.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ROUNDS } from '../../src/shared/definitions';
import { SCENES, Stage } from '../../src/client/art/Stage';

const round = ROUNDS.find((r) => r.game === 'careful-climb')!;
const scene = SCENES.jump!;
const climb = (line: number, hearts: number, lines = 4) =>
  ({ lines: Array(lines).fill('howl word'), line, index: 2, hearts, done: false }) as never;
const draw = (state: never) => renderToStaticMarkup(createElement(Stage, { scene, round, state, at: 0 }));
const count = (markup: string, pattern: RegExp) => markup.match(pattern)?.length ?? 0;

describe('the Jump Run scene', () => {
  it('is registered for the jump world only', () => {
    expect(Object.keys(SCENES)).toContain('jump');
  });

  it('puts flags on finished islands, seeds on later ones and Hopley on the current one', () => {
    const markup = draw(climb(2, 2));
    expect(count(markup, /data-mark="flag"/g)).toBe(2);
    expect(count(markup, /data-mark="seed"/g)).toBe(1);
    expect(count(markup, /data-heart="full"/g)).toBe(2);
    expect(count(markup, /data-heart="empty"/g)).toBe(1);
    expect(markup).toContain('>4<');
  });

  it('is one picture whose label names the island and the hearts', () => {
    const markup = draw(climb(2, 2));
    expect(count(markup, /role="img"/g)).toBe(1);
    expect(markup).toContain('Hopley the kangaroo stands on island 3 with 2 of 3 hearts. 2 islands have flags.');
  });

  it('waits on the first island with full hearts before the first key', () => {
    const markup = renderToStaticMarkup(createElement(Stage, { scene, round, state: null, at: 0 }));
    expect(markup).toContain('on island 1 with 3 of 3 hearts. 0 islands have flags.');
    expect(count(markup, /data-mark="flag"/g)).toBe(0);
    expect(count(markup, /data-mark="seed"/g)).toBe(round.level + 2);
  });
});
