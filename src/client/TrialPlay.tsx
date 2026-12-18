import { useEffect, useRef, useState } from 'react';
import { localDay } from '../shared/awards';
import { RANK_ACCURACY, type Trial } from '../shared/definitions';
import { READY_KEY } from '../shared/games';
import { MAX_KEYSTROKES, press, replay, START, type Keystroke, type Result, type TypingState } from '../shared/typing';
import { call } from './api';
import { notePlay } from './breaks';
import { Typed } from './games/Board';
import { sound } from './sound/engine';
import { trialEvents } from './sound/events';
import type { PendingRun } from './store';
import { sync } from './sync';
import { botCheckToken } from './turnstile';

interface Issued {
  passage: { id: string; text: string };
  runId?: string;
  /** Present only for a run the server issued after the bot check: the only kind that can rank. */
  token?: string;
}

/** The server picks the passage and signs the run. Without a connection a passage is chosen here, unranked. */
async function issue(trial: Trial): Promise<Issued | 'locked'> {
  // Rounds still on their way can be what opened this trial.
  await sync();
  const turnstileToken = await botCheckToken();
  if (turnstileToken) {
    const answer = await call<{ runId: string; passageId: string; token?: string }>('/runs', {
      lessonId: trial.id,
      turnstileToken,
    });
    if (answer.kind === 'refused' && answer.error === 'locked') return 'locked';
    const passage = answer.kind === 'ok' && trial.passages.find((candidate) => candidate.id === answer.data.passageId);
    if (answer.kind === 'ok' && passage) return { passage, runId: answer.data.runId, token: answer.data.token };
  }
  return { passage: trial.passages[Math.floor(Math.random() * trial.passages.length)]! };
}

export function TrialPlay({
  trial,
  onFinished,
  onBoard,
  onLeave,
}: {
  trial: Trial;
  onFinished: (run: PendingRun) => Promise<boolean>;
  onBoard: () => void;
  onLeave: () => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [issued, setIssued] = useState<Issued | 'locked' | null>(null);
  const [typing, setTyping] = useState<TypingState | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState<boolean | null>(null);
  // Kept in a ref so that React running the effect twice still issues one run.
  const request = useRef<{ attempt: number; promise: Promise<Issued | 'locked'> } | null>(null);

  useEffect(() => {
    let current = true;
    if (request.current?.attempt !== attempt) request.current = { attempt, promise: issue(trial) };
    void request.current.promise.then((value) => current && setIssued(value));
    return () => {
      current = false;
    };
  }, [trial, attempt]);

  useEffect(() => {
    if (!issued || issued === 'locked') return;
    const { passage, runId, token } = issued;
    let log: Keystroke[] = [];
    let state = START;
    let started: number | null = null;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') return onLeave();
      // AltGr reports both Ctrl and Alt and types a character; either one alone is a shortcut.
      if (event.repeat || event.metaKey || event.ctrlKey !== event.altKey || event.key.length > 20) return;
      if ([...event.key].length === 1) event.preventDefault();
      if (started === null) {
        if (event.key !== READY_KEY) return;
        started = event.timeStamp;
        notePlay();
        for (const id of trialEvents(null, START)) sound.play(id);
        setTyping(START);
        return;
      }
      const at = Math.max(0, Math.round(event.timeStamp - started));
      log.push([event.key, at]);
      notePlay();
      const before = state;
      state = press(passage.text, state, event.key);
      for (const id of trialEvents(before, state)) sound.play(id);
      if (state.done) {
        window.removeEventListener('keydown', onKeyDown);
        const finished = replay(passage.text, log)!;
        setTyping(state);
        setResult(finished);
        if (runId && token) {
          const run = { runId, token, roundId: trial.id, seed: 0, day: localDay(Date.now()), keystrokes: log };
          void onFinished(run).then(setSaved);
        }
        return;
      }
      // Too long to send: back to the ready screen.
      if (log.length >= MAX_KEYSTROKES) {
        log = [];
        state = START;
        started = null;
        setTyping(null);
        return;
      }
      setTyping(state);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // The log lives in this effect, so it must not restart while a run is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issued]);

  if (issued === 'locked') {
    return (
      <main>
        <h1>Speed Trial</h1>
        <p>The Speed Trial opens once chapter {trial.opensAfter} is mastered.</p>
        <button onClick={onLeave}>All games</button>
      </main>
    );
  }
  if (!issued) return <main aria-busy="true">Getting the Speed Trial ready</main>;

  const ranks = issued.token !== undefined;
  return (
    <main className="play">
      <h1>Speed Trial</h1>
      {!typing && (
        <section className="ready">
          <p>
            Type the passage as fast as you can without mistakes. Only runs with {Math.round(RANK_ACCURACY * 100)}% of keys
            right go on the leaderboards.
          </p>
          {!ranks && (
            <p role="status">
              The bot check or the server could not be reached, so this run will not be saved or ranked. You can still
              practice.
            </p>
          )}
          <p className="prompt">Press the space bar to start.</p>
          <button onClick={onLeave}>All games</button>
        </section>
      )}
      {typing && !result && (
        <>
          <p className="passage">
            <Typed text={issued.passage.text} at={typing.position} />
          </p>
          <button onClick={onLeave}>All games</button>
        </>
      )}
      {result && (
        <section aria-live="polite">
          <h2>Trial finished</h2>
          <dl className="stats">
            <div>
              <dt>Words a minute</dt>
              <dd>{Math.round(result.wpm)}</dd>
            </div>
            <div>
              <dt>Accuracy</dt>
              <dd>{Math.floor(result.accuracy * 100)}%</dd>
            </div>
            <div>
              <dt>Score</dt>
              <dd>{result.score}</dd>
            </div>
          </dl>
          <p>
            {!ranks
              ? 'This run was not saved or ranked.'
              : result.accuracy < RANK_ACCURACY
                ? `Not ranked: a run needs ${Math.round(RANK_ACCURACY * 100)}% of keys right. Slow down a little and try again.`
                : saved === null
                  ? 'Saving'
                  : saved
                    ? 'Saved. Your score counts on the leaderboards.'
                    : 'Kept on this computer. It will be sent when the game can connect.'}
          </p>
          <div className="row">
            <button onClick={onLeave}>All games</button>
            <button onClick={onBoard}>Leaderboards</button>
            <button
              className="primary"
              onClick={() => {
                setIssued(null);
                setTyping(null);
                setResult(null);
                setSaved(null);
                setAttempt(attempt + 1);
              }}
            >
              Try again
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
