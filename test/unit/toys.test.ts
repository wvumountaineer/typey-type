// Intent: the Toy Dash scene (art round 2, part scene-toys, from the captain's approved plan): four lanes whose pills read
// You, Clatter, Sockling and Sunrise, each racer's place coming from its progress, one role=img whose label names the
// state, and the old race bars' text kept for screen readers.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ROUNDS } from '../../src/shared/definitions';
import { pressKey, startRound } from '../../src/shared/games';
import { Board } from '../../src/client/games/Board';
import { SCENES, Stage } from '../../src/client/art/Stage';

const round = ROUNDS.find((r) => r.game === 'pace-race')!;
const scene = SCENES.toys!;

function raceAfter(typed: number) {
  let state = startRound(round, 7);
  for (let i = 0; i < typed; i++) state = pressKey(round, state, (state as unknown as { text: string }).text[i]!, 100 + i * 50);
  return state;
}
const draw = (state: ReturnType<typeof raceAfter> | null, at: number) =>
  renderToStaticMarkup(createElement(Stage, { scene, round, state, at }));

describe('the Toy Dash scene', () => {
  it('is one picture with four named lanes', () => {
    const markup = draw(null, 0);
    expect(markup.match(/role="img"/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Toy shop at night');
    for (const name of ['You', 'Clatter', 'Sockling', 'Sunrise']) expect(markup).toContain(`data-lane="${name}"`);
    expect(markup).not.toMatch(/ [1-4](st|nd|rd|th)</);
    expect(markup).toContain('Ready.');
  });

  it('places each racer by how far along it is', () => {
    // 30 keys typed in 0.1 s to 1.6 s: far ahead of every pacer, which have covered about 0 to 2 letters.
    const ahead = draw(raceAfter(30), 1600);
    expect(ahead).toContain('You 1st');
    expect(ahead).toContain('Clatter 4th');
    expect(ahead).toContain('Sockling 3rd');
    expect(ahead).toContain('Sunrise 2nd');
  });

  it('puts the player last when no keys are typed and the pacers have moved', () => {
    const behind = draw(raceAfter(0), 30_000);
    expect(behind).toContain('You 4th');
    expect(behind).toContain('Sunrise 1st');
  });

  it('keeps the race text for screen readers beside the scene', () => {
    const board = renderToStaticMarkup(createElement(Board, { round, state: raceAfter(2), at: 1000 }));
    expect(board).toContain('class="race sr-only"');
    for (const name of ['You', 'Clatter, pacer at 10', 'Sockling, pacer at 15', 'Sunrise, pacer at 20']) expect(board).toContain(name);
    expect(board).toContain('data-testid="target"');
  });
});
