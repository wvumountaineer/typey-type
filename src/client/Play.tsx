import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Progress } from '../shared/api';
import { localDay } from '../shared/awards';
import { CHAPTERS, GAMES, ROLES, roundsFor, type Round } from '../shared/definitions';
import {
  isSeed,
  outcomeOf,
  pressKey,
  randomSeed,
  READY_KEY,
  settle,
  startRound,
  type Outcome,
  type Tally,
} from '../shared/games';
import { beaten, PACERS, type PaceRace } from '../shared/games/pace-race';
import { caught, DROPS, type WordDrops } from '../shared/games/word-drops';
import { gameStars, isGameOpen, isRoundOpen, nextRound } from '../shared/path';
import { MAX_KEYSTROKES, type Keystroke } from '../shared/typing';
import { call } from './api';
import { notePlay } from './breaks';
import { SCENES, Stage } from './art/Stage';
import { Board, NewKeys } from './games/Board';
import { FLASH_MS, Keyboard } from './keyboard/Keyboard';
import { keyOf } from './keyboard/layout';
import { nextCharacter } from './keyboard/target';
import { sound } from './sound/engine';
import { worldCues } from './sound/world-events';
import { Stars } from './Stars';
import type { PendingRun } from './store';
import { sync } from './sync';

/** Games whose picture changes while no key is pressed. */
const CLOCKED = ['word-drops', 'memory-flash', 'pace-race'];

interface Issued {
  runId?: string;
  seed: number;
}

export function Play({
  round,
  progress,
  canSave,
  onFinished,
  onPlay,
  onLeave,
}: {
  round: Round;
  progress: Progress;
  canSave: boolean;
  onFinished: (run: PendingRun) => Promise<boolean>;
  onPlay: (round: Round) => void;
  onLeave: () => void;
}) {
  const [issued, setIssued] = useState<Issued | null>(null);
  const [state, setState] = useState<Tally | null>(null);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<{ outcome: Outcome; state: Tally } | null>(null);
  const [saved, setSaved] = useState<boolean | null>(null);
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const request = useRef<Promise<Issued> | null>(null);
  const game = GAMES[round.game];
  const scene = SCENES[game.world];

  // On the root, not the page body, so the tint also covers the area outside the centred column.
  useEffect(() => {
    document.documentElement.dataset.world = game.world;
    return () => {
      delete document.documentElement.dataset.world;
    };
  }, [game.world]);

  // The world's theme starts as the ready screen opens, so that it is made by the first key, and fades out on leaving.
  useEffect(() => {
    sound.music(game.world);
    return () => sound.music(null);
  }, [game.world]);

  useEffect(() => {
    let current = true;
    // Kept in a ref so that React running this effect twice still issues one run.
    request.current ??= (async () => {
      if (!canSave) return { seed: randomSeed() };
      // Rounds still on their way can be what opened this one.
      await sync();
      const answer = await call<{ runId: string; seed: number }>('/runs', { roundId: round.id });
      return answer.kind === 'ok' && isSeed(answer.data.seed) ? answer.data : { seed: randomSeed() };
    })();
    void request.current.then((value) => current && setIssued(value));
    return () => {
      current = false;
    };
  }, [round, canSave]);

  // A layout effect, so the listener is on before the ready screen can be drawn or take a key. A passive effect would
  // run a task later, after React yields to the browser to draw, and miss a space bar pressed in between.
  useLayoutEffect(() => {
    if (!issued) return;
    const { runId, seed } = issued;
    let log: Keystroke[] = [];
    let committed: Tally | null = null;
    // What the player last saw: the committed state brought up to the clock.
    let shown: Tally | null = null;
    let started = 0;
    let frame = 0;
    let flashTimer: ReturnType<typeof setTimeout> | undefined;

    function flash(key: string) {
      clearTimeout(flashTimer);
      setWrongKey(key);
      flashTimer = setTimeout(() => setWrongKey(null), FLASH_MS);
    }

    function cue(before: Tally | null, after: Tally) {
      for (const id of worldCues(round, before, after)) sound.play(id);
    }

    function end(final: Tally) {
      cancelAnimationFrame(frame);
      cue(shown, final);
      sound.typing(false);
      window.removeEventListener('keydown', onKeyDown);
      notePlay();
      setState(final);
      setResult({ outcome: outcomeOf(round, final), state: final });
      const run = { runId, roundId: round.id, seed, day: localDay(Date.now()), keystrokes: log };
      void onFinished(run).then(setSaved);
    }

    // Only keys change the committed state, as in the server's replay. The clock just redraws it.
    function tick() {
      const at = performance.now() - started;
      const view = settle(round, committed!, at);
      if (view.done) return end(view);
      cue(shown, view);
      shown = view;
      setState(view);
      setNow(at);
      frame = requestAnimationFrame(tick);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') return onLeave();
      // AltGr reports both Ctrl and Alt and types a character; either one alone is a shortcut.
      if (event.repeat || event.metaKey || event.ctrlKey !== event.altKey || event.key.length > 20) return;
      if ([...event.key].length === 1) event.preventDefault();
      if (!committed) {
        if (event.key !== READY_KEY) return;
        notePlay();
        started = event.timeStamp;
        log = [[READY_KEY, 0]];
        committed = startRound(round, seed);
        shown = committed;
        cue(null, committed);
        sound.typing(true);
        setState(committed);
        setNow(0);
        if (CLOCKED.includes(round.game)) frame = requestAnimationFrame(tick);
        return;
      }
      const at = Math.max(0, Math.round(event.timeStamp - started));
      log.push([event.key, at]);
      notePlay();
      const before = committed;
      committed = pressKey(round, committed, event.key, at);
      const slip = keyOf(event.key);
      if (committed.wrong > before.wrong && slip) flash(slip);
      if (committed.done) return end(committed);
      // Too long to send: back to the ready screen.
      if (log.length >= MAX_KEYSTROKES) {
        cancelAnimationFrame(frame);
        committed = null;
        shown = null;
        sound.typing(false);
        setState(null);
        return;
      }
      cue(shown, committed);
      shown = committed;
      setState(committed);
      setNow(at);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(flashTimer);
      sound.typing(false);
      window.removeEventListener('keydown', onKeyDown);
    };
    // The log lives in this effect, so it must not restart while a round is being played.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issued]);

  if (!issued) return <main aria-busy="true">Getting the game ready</main>;

  const chapter = CHAPTERS[round.chapter - 1]!;
  const rounds = roundsFor(round.chapter, round.slot);

  return (
    <main className="play">
      <p className="muted">
        Chapter {round.chapter}: {chapter.title}. {ROLES[round.slot]}, round {round.level + 1} of {rounds.length}.
      </p>
      <h1>{game.title}</h1>
      {scene && !result && <Stage scene={scene} round={round} state={state} at={now} />}
      {!state && (
        <section className="ready">
          <p>{game.story}</p>
          {round.slot === 0 && <NewKeys keys={round.focus} label={round.chapter >= 5 ? 'Keys to practise' : 'New keys'} />}
          <p className="prompt">Press the space bar to start.</p>
          <Keyboard world={game.world} taught={round.keys} next={READY_KEY} wrongKey={null} />
          <button onClick={onLeave}>All games</button>
        </section>
      )}
      {state && !result && (
        <>
          <Board round={round} state={state} at={now} staged={!!scene} />
          <Keyboard
            world={game.world}
            taught={round.keys}
            next={nextCharacter(round, state, now)}
            wrongKey={wrongKey}
          />
          <button onClick={onLeave}>All games</button>
        </>
      )}
      {result && (
        <Result
          round={round}
          progress={progress}
          {...result}
          note={
            !canSave
              ? 'This round was not saved.'
              : saved === null
                ? 'Saving'
                : saved
                  ? 'Saved.'
                  : 'Kept on this computer. It will save when the game can connect.'
          }
          onPlay={onPlay}
          onLeave={onLeave}
        />
      )}
    </main>
  );
}

function Result({
  round,
  progress,
  outcome,
  state,
  note,
  onPlay,
  onLeave,
}: {
  round: Round;
  progress: Progress;
  outcome: Outcome;
  state: Tally;
  note: string;
  onPlay: (round: Round) => void;
  onLeave: () => void;
}) {
  const done = progress.rounds;
  const following = roundsFor(round.chapter, round.slot)[round.level + 1];
  const nextSlot = round.slot + 1;
  const nextGame =
    nextSlot < 4 && gameStars(done, round.chapter, round.slot) > 0 && isGameOpen(done, round.chapter, nextSlot)
      ? nextRound(done, round.chapter, nextSlot)
      : null;
  const nextLevel = following && outcome.stars > 0 && isRoundOpen(done, following) ? following : null;
  const onward = nextLevel ?? nextGame;

  return (
    <section aria-live="polite">
      <h2>{outcome.stars > 0 ? 'Round won' : 'Not this time'}</h2>
      <p>
        <Stars count={outcome.stars} />
      </p>
      <dl className="stats">
        <div>
          <dt>Accuracy</dt>
          <dd>{Math.floor(outcome.accuracy * 100)}%</dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd>{outcome.score}</dd>
        </div>
        {round.game === 'word-drops' && (
          <div>
            <dt>Balloons caught</dt>
            <dd>
              {caught(state as WordDrops)} of {DROPS}
            </dd>
          </div>
        )}
        {round.game === 'pace-race' && (
          <>
            <div>
              <dt>Pacers beaten</dt>
              <dd>
                {beaten(state as PaceRace)} of {PACERS.length}
              </dd>
            </div>
            <div>
              <dt>Words a minute</dt>
              <dd>{Math.round(outcome.wpm)}</dd>
            </div>
          </>
        )}
      </dl>
      {outcome.stars === 0 && <p>{howToWin(round)}</p>}
      <p>{note}</p>
      <div className="row">
        <button onClick={onLeave}>All games</button>
        <button className={onward ? undefined : 'primary'} onClick={() => onPlay(round)}>
          Play again
        </button>
        {onward && (
          <button className="primary" onClick={() => onPlay(onward)}>
            {nextLevel ? 'Next round' : `Next game: ${GAMES[onward.game].title}`}
          </button>
        )}
      </div>
    </section>
  );
}

function howToWin(round: Round): string {
  if (round.game === 'word-drops') return 'A star takes 8 balloons with 80% of your keys right.';
  if (round.game === 'pace-race') return 'A star takes beating the first pacer with 80% of your keys right.';
  return 'A star takes 80% of your keys right.';
}
