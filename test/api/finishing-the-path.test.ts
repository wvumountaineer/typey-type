// Intent: the approved plan's part 3: chapter 5 opens once chapter 4 is mastered, chapter 6 once chapter 5 is, and
// mastering chapter 6 earns the path badges and Touch Typist; the server replays the new content like any other.
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Me } from '../../src/shared/api';
import { findRound, ROUNDS } from '../../src/shared/definitions';
import { contentOf, startRound as dealRound } from '../../src/shared/games';
import type { Keystroke } from '../../src/shared/typing';
import type { Recorded } from '../fixtures/game-logs';
import { api, newPlayer, playRound, startRound, useDatabaseAndTurnstile } from './helpers';

useDatabaseAndTurnstile();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.parse('2026-12-17T02:00:00Z'));
});
afterEach(() => void vi.useRealTimers());

/** A round typed with no mistakes, 150 ms a key: what its content asks for, joined as the game deals it. */
function perfect(roundId: string, seed: number): Recorded {
  const round = findRound(roundId)!;
  const keys = [...contentOf(round, dealRound(round, seed)).join('')];
  const keystrokes: Keystroke[] = [[' ', 0], ...keys.map((key, index): Keystroke => [key, (index + 1) * 150])];
  return { roundId, seed, keystrokes };
}

const lastGame = (chapter: number) => (chapter === 5 ? 'c5-code-lock' : 'c6-careful-climb');
const typed = (chapter: number, level: number) =>
  perfect(`${lastGame(chapter)}-${level}`, 1000 + level);

/** Chapter 4's skip test, as the player would have it saved. */
async function masterChapter4(cookie: string) {
  const playerId = cookie.split('=')[1]!;
  for (const level of [1, 2, 3]) {
    await env.DB.prepare('INSERT INTO lesson_progress VALUES (?, ?, 100, 2, 1)')
      .bind(playerId, `c4-careful-climb-${level}`)
      .run();
  }
}

/** A star in every round of the first three games of a chapter, which opens its last game. */
async function starFirstThree(cookie: string, chapter: number) {
  const playerId = cookie.split('=')[1]!;
  for (const round of ROUNDS.filter((candidate) => candidate.chapter === chapter && candidate.slot < 3)) {
    await env.DB.prepare('INSERT INTO lesson_progress VALUES (?, ?, 100, 1, 1)').bind(playerId, round.id).run();
  }
}

const me = async (cookie: string) => (await api<Me>('/me', { cookie })).data.progress;
const start = (cookie: string, roundId: string) => startRound(cookie, { roundId, seed: 7, keystrokes: [] });

describe('finishing the path', () => {
  it('opens chapter 5 only after chapter 4 and chapter 6 only after chapter 5', async () => {
    const { cookie } = await newPlayer();
    expect(await start(cookie, 'c5-finger-match-1')).toMatchObject({ status: 403, error: 'locked' });

    await masterChapter4(cookie);
    expect((await start(cookie, 'c5-finger-match-1')).status).toBe(201);
    expect(await start(cookie, 'c6-pick-a-path-1')).toMatchObject({ status: 403, error: 'locked' });

    await starFirstThree(cookie, 5);
    for (const level of [1, 2, 3]) {
      const round = typed(5, level);
      expect((await playRound(cookie, round, '2026-12-16')).status).toBe(200);
    }

    expect((await start(cookie, 'c6-pick-a-path-1')).status).toBe(201);
    expect((await me(cookie)).achievements).toEqual(expect.arrayContaining(['whole-words-master']));
    expect((await me(cookie)).achievements).not.toContain('touch-typist');
  });

  it('gives Touch Typist for Jump Run in chapter 6 passed as a skip test', async () => {
    const { cookie } = await newPlayer();

    for (const level of [1, 2, 3]) {
      const answer = await playRound(cookie, typed(6, level), '2026-12-16');
      expect(answer.data.result).toMatchObject({ stars: 3 });
    }

    expect((await me(cookie)).achievements).toEqual(
      expect.arrayContaining(['home-row-master', 'capitals-master', 'whole-words-master', 'sentences-master', 'touch-typist']),
    );
  });
});
