import { useEffect, useRef, useState } from 'react';
import type { Lesson } from '../shared/definitions';
import { MAX_KEYSTROKES, press, replay, START, type Keystroke, type Result } from '../shared/typing';
import { call } from './api';
import type { PendingRun } from './store';
import { botCheckToken } from './turnstile';

interface Round {
  runId?: string;
  token?: string;
  passage: Lesson['passages'][number];
}

const randomPassage = (lesson: Lesson) => lesson.passages[Math.floor(Math.random() * lesson.passages.length)]!;

export function Play({
  lesson,
  canSave,
  onFinished,
  onLeave,
  onAgain,
  onBoard,
}: {
  lesson: Lesson;
  canSave: boolean;
  onFinished: (run: PendingRun) => Promise<boolean>;
  onLeave: () => void;
  onAgain: () => void;
  onBoard: () => void;
}) {
  const [round, setRound] = useState<Round | null>(null);
  const [typed, setTyped] = useState(START);
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState<boolean | null>(null);
  const issued = useRef<Promise<Round> | null>(null);

  useEffect(() => {
    let current = true;
    // Kept in a ref so that React running this effect twice still issues one run.
    issued.current ??= (async () => {
      // A short wait: without the check the lesson still plays and saves, only off the leaderboard.
      const turnstileToken = canSave ? await botCheckToken(5000) : null;
      const answer = canSave
        ? await call<{ runId: string; passageId: string; token?: string }>('/runs', {
            lessonId: lesson.id,
            turnstileToken: turnstileToken ?? undefined,
          })
        : null;
      if (answer?.kind !== 'ok') return { passage: randomPassage(lesson) };
      const passage = lesson.passages.find((candidate) => candidate.id === answer.data.passageId);
      // A page older than the server may not know the passage it picked.
      const { runId, token } = answer.data;
      return passage ? { runId, token, passage } : { passage: randomPassage(lesson) };
    })();
    void issued.current.then((value) => current && setRound(value));
    return () => {
      current = false;
    };
  }, [lesson, canSave]);

  useEffect(() => {
    if (!round || result) return;
    const log: Keystroke[] = [];
    let state = START;
    let started = 0;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') return onLeave();
      // AltGr reports both Ctrl and Alt and types a character; either one alone is a shortcut.
      if (event.repeat || event.metaKey || event.ctrlKey !== event.altKey || event.key.length > 20) return;
      if ([...event.key].length === 1) event.preventDefault();
      if (log.length === 0) started = event.timeStamp;
      log.push([event.key, Math.max(0, Math.round(event.timeStamp - started))]);
      state = press(round!.passage.text, state, event.key);
      if (log.length >= MAX_KEYSTROKES) {
        log.length = 0;
        state = START;
      }
      setTyped(state);
      if (!state.done) return;
      window.removeEventListener('keydown', onKeyDown);
      setResult(replay(round!.passage.text, log));
      const { runId, token, passage } = round!;
      void onFinished({ runId, token, lessonId: lesson.id, passageId: passage.id, keystrokes: log }).then(setSaved);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // The log lives in this effect, so it must not restart while a round is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, result]);

  if (!round) return <main aria-busy="true">Getting your words ready</main>;
  const { text } = round.passage;

  return (
    <main>
      <h1>{lesson.title}</h1>
      <p className="passage" data-testid="passage" aria-label={text}>
        {[...text].map((character, index) => (
          <span
            key={index}
            className={index < typed.position ? 'done' : index === typed.position ? 'next' : undefined}
            aria-hidden="true"
          >
            {character}
          </span>
        ))}
      </p>
      {result ? (
        <section aria-live="polite">
          <h2>Finished</h2>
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
            {!canSave
              ? 'This round was not saved.'
              : saved === null
                ? 'Saving'
                : saved
                  ? 'Saved.'
                  : 'Kept on this computer. It will save when the game can connect.'}
          </p>
          {canSave && !round.token && <p className="muted">This round does not count for the leaderboard.</p>}
          <div className="row">
            <button onClick={onLeave}>All lessons</button>
            {/* Held until the run is sent, so the board asked for next includes it. */}
            <button onClick={onBoard} disabled={canSave && saved === null}>
              Leaderboard
            </button>
            <button className="primary" onClick={onAgain}>
              Play again
            </button>
          </div>
        </section>
      ) : (
        <>
          <p role="status">
            {typed.position === 0 ? 'Start typing when you are ready.' : `Mistakes: ${typed.mistakes}`}
          </p>
          <button onClick={onLeave}>All lessons</button>
        </>
      )}
    </main>
  );
}
