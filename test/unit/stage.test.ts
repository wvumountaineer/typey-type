// Intent: the scene stage and final names (art round 2, part scene-stage, from the captain's approved "art2" setting):
// one 750 x 300 picture with one label naming its state, the 14 cast members and the typing helpers drawn from this
// app's own SVG, and the final game titles with the picked cast names in their stories.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GAMES, ROUNDS } from '../../src/shared/definitions';
import { Cast, CAST_NAMES, castMarkup } from '../../src/client/art/Cast';
import { Word } from '../../src/client/art/parts';
import { Stage, type Scene } from '../../src/client/art/Stage';

const round = ROUNDS[0]!;
const scene: Scene = {
  label: ({ state }) => (state ? 'A meadow, round under way' : 'A meadow, ready'),
  draw: () => createElement('rect', { width: 10, height: 10 }),
};

describe('the stage', () => {
  it('is one 750 x 300 picture whose label names the round state', () => {
    const ready = renderToStaticMarkup(createElement(Stage, { scene, round, state: null, at: 0 }));
    expect(ready.match(/role="img"/g)).toHaveLength(1);
    expect(ready).toContain('viewBox="0 0 750 300"');
    expect(ready).toContain('aria-label="A meadow, ready"');
    const playing = renderToStaticMarkup(
      createElement(Stage, { scene, round, state: { done: false } as never, at: 5 }),
    );
    expect(playing).toContain('aria-label="A meadow, round under way"');
  });
});

describe('the cast', () => {
  const NAMES = ['nimbet', 'sunpip', 'splosh', 'hooksley', 'hopley', 'nubbin', 'sorrel', 'teasel', 'ladle', 'woolsey', 'clatter', 'sockling', 'ottley', 'inkly'];

  it('has the 14 picked characters', () => {
    expect([...CAST_NAMES].sort()).toEqual([...NAMES].sort());
  });

  it.each(NAMES)('%s is drawn in the shared outline with nothing from outside', (name) => {
    const markup = renderToStaticMarkup(createElement('svg', null, createElement(Cast, { name: name as never, x: 50, y: 60 })));
    expect(markup).toContain('#2b2233');
    expect(markup).not.toMatch(/<image|href=|url\(http|@font-face|<script/);
  });

  it('flips a character by mirroring it, and places it by its feet', () => {
    expect(castMarkup('hopley', 100, 200, 1.5, true)).toMatch(/^<g transform="translate\(100\.0 200\.0\) scale\(-1\.5 1\.5\)">/);
  });
});

describe('a word on the stage', () => {
  it('marks typed letters and lights the next one', () => {
    const markup = renderToStaticMarkup(createElement('svg', null, createElement(Word, { cx: 100, cy: 50, text: 'jump', at: 2, size: 30 })));
    expect(markup.match(/data-mark="typed"/g)).toHaveLength(2);
    expect(markup.match(/data-mark="next"/g)).toHaveLength(1);
    expect(markup.match(/<text/g)).toHaveLength(4);
  });
});

describe('the final titles', () => {
  it('are the approved ones, each game keeping its keyboard world', () => {
    expect(Object.fromEntries(Object.entries(GAMES).map(([id, game]) => [id, game.title]))).toEqual({
      'finger-match': 'Sky Spotter',
      'word-train': 'Tunnel Train',
      'word-drops': 'Backyard Balloons',
      'code-lock': 'City Detective',
      'pick-a-path': 'Rooftop Swing',
      'memory-flash': 'Noodle Reef',
      'pace-race': 'Toy Dash',
      'careful-climb': 'Jump Run',
    });
  });

  it('name the picked characters in their stories', () => {
    expect(GAMES['word-train'].story).toContain('Nubbin the mole');
    expect(GAMES['word-drops'].story).toContain('Sorrel and Teasel');
    expect(GAMES['code-lock'].story).toContain('Ottley the owl');
    expect(GAMES['pick-a-path'].story).toContain('Hooksley the gibbon');
    expect(GAMES['memory-flash'].story).toContain('Ladle');
    expect(GAMES['pace-race'].story).toContain('Clatter, Sockling');
    expect(GAMES['careful-climb'].story).toContain('Hopley the kangaroo');
  });
});
