// Intent: art round 2, part scene-balloons (from the captain's approved plan): Word Drops draws the Backyard Balloons
// garden on the stage, each balloon placed from the game's own left and top percentages and carrying its word with the
// same typed and next-letter marks as the passage; the picture is one role=img whose label names its state.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ROUNDS } from '../../src/shared/definitions';
import { pressKey, startRound } from '../../src/shared/games';
import { falling, spawnedAt, type WordDrops } from '../../src/shared/games/word-drops';
import { SCENES, Stage } from '../../src/client/art/Stage';
import { placeBalloon } from '../../src/client/art/scenes/balloons';

const round = ROUNDS.find((r) => r.game === 'word-drops')!;
const scene = SCENES.balloons!;
const start = () => startRound(round, 7) as WordDrops;
const html = (state: WordDrops | null, at: number) => renderToStaticMarkup(createElement(Stage, { scene, round, state, at }));

describe('the Backyard Balloons garden', () => {
  it('is registered for the balloons world, as one picture with the ready label before the first key', () => {
    const ready = html(null, 0);
    expect(ready.match(/role="img"/g)).toHaveLength(1);
    expect(ready).toContain('Sorrel and Teasel');
    expect(ready).toContain('Balloons with words will fall when the round starts');
    expect(ready).not.toContain('data-balloon');
  });

  it('places a balloon from the board columns (8, 40, 72 percent) and its fall (0 to 85 percent of the way)', () => {
    const state = start();
    // Index 0 starts at the first column; halfway through its fall it is at 42.5% of the way down, which is
    // 44 + 0.5 * 170 = 129 on the stage.
    const spot = placeBalloon(state, 0, state.fall / 2);
    const rx = Math.max(46, (state.words[0]!.length * 22 * 0.602) / 2 + 20);
    expect(spot.cx).toBeCloseTo(200 + 0.08 * 420 + rx, 5);
    expect(spot.cy).toBeCloseTo(129, 5);
    // The second balloon sits in the 40% column and starts at the top of its fall.
    const second = placeBalloon(state, 1, spawnedAt(state, 1));
    const rx1 = Math.max(46, (state.words[1]!.length * 22 * 0.602) / 2 + 20);
    expect(second.cx).toBeCloseTo(200 + 0.4 * 420 + rx1, 5);
    expect(second.cy).toBeCloseTo(44, 5);
  });

  it('draws one balloon per falling word, each carrying its letters', () => {
    const state = start();
    const at = state.fall / 3 + 10;
    const markup = html(state, at);
    expect(markup.match(/data-balloon=/g)).toHaveLength(falling(state, at).length);
    expect(markup).toContain('2 balloons falling, 0 of 12 caught');
    expect(markup.match(/<text/g)).toHaveLength(
      falling(state, at).reduce((sum, index) => sum + state.words[index]!.length, 0),
    );
  });

  it('marks the typed letters of the locked word and lights its next one', () => {
    let state = start();
    const at = 100;
    state = pressKey(round, state, state.words[0]![0]!, at) as WordDrops;
    expect(state.locked).toBe(0);
    const markup = html(state, at);
    expect(markup.match(/data-mark="typed"/g)).toHaveLength(1);
    expect(markup.match(/data-mark="next"/g)).toHaveLength(1);
  });
});
