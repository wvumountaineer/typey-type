// Intent: City Detective canal scene (art round 2, part scene-detective, approved on the art round 2 plan):
// 10 padlocks on a gold-railed bridge (open ones gold, the current one ringed), a plaque reading "Lock n of 10",
// Ottley and Inkly drawn in, one role=img whose label names the state, and the locks row's text kept for screen readers.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { codeLock } from '../../src/shared/games/code-lock';
import { ROUNDS } from '../../src/shared/definitions';
import { Board } from '../../src/client/games/Board';
import { SCENES, Stage } from '../../src/client/art/Stage';

const round = ROUNDS.find((r) => r.game === 'code-lock')!;
const scene = SCENES.detective!;
const first = codeLock.start(round, () => 0.5) as ReturnType<typeof codeLock.start> & { codes: string[]; index: number; typed: number };

function stage(index: number) {
  const state = { ...first, index, typed: 0 };
  return renderToStaticMarkup(createElement(Stage, { scene, round, state, at: 0 }));
}

describe('the City Detective scene', () => {
  it('is registered for the detective world', () => {
    expect(scene).toBeDefined();
  });

  it('is one picture whose label names the lock and how many are open', () => {
    const html = stage(3);
    expect(html.match(/role="img"/g)).toHaveLength(1);
    expect(html).toContain('Lock 4 of 10, 3 open');
    expect(html).toContain('Ottley');
    expect(html).toContain('Inkly');
  });

  it('labels the ready screen as the first lock, and a finished round as all open', () => {
    const ready = renderToStaticMarkup(createElement(Stage, { scene, round, state: null, at: 0 }));
    expect(ready).toContain('Lock 1 of 10, 0 open');
    expect(stage(10)).toContain('All 10 locks open');
  });

  it('draws ten padlocks: those before the current one open, one ringed, the rest shut', () => {
    const html = stage(3);
    expect(html.match(/data-lock="open"/g)).toHaveLength(3);
    expect(html.match(/data-lock="current"/g)).toHaveLength(1);
    expect(html.match(/data-lock="shut"/g)).toHaveLength(6);
  });

  it('prints the plaque for the current lock', () => {
    expect(stage(0)).toMatch(/data-plaque[^>]*>Lock 1 of 10</);
    expect(stage(6)).toMatch(/data-plaque[^>]*>Lock 7 of 10</);
  });

  it('uses nothing from outside', () => {
    expect(stage(2)).not.toMatch(/<image|href=|url\(http|@font-face|<script/);
  });
});

describe('the lock board beside the scene', () => {
  it('keeps the locks text for screen readers and the code as typeable text', () => {
    const state = { ...first, index: 2, typed: 1 };
    const html = renderToStaticMarkup(createElement(Board, { round, state, at: 0 }));
    expect(html).toContain('2 of 10 locks open');
    expect(html).not.toContain('role="img"');
    expect(html).toContain(`aria-label="${first.codes[2]}"`);
    expect(html.match(/class="done"/g)).toHaveLength(1);
    expect(html.match(/class="next"/g)).toHaveLength(1);
  });
});
