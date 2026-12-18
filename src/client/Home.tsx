import { useState } from 'react';
import type { Progress } from '../shared/api';
import { goalState, localDay } from '../shared/awards';
import {
  BADGE_FAMILIES,
  BADGES,
  CHAPTERS,
  GAMES,
  GOALS,
  MASTER,
  ROLES,
  roundsFor,
  type Chapter,
  RANK_ACCURACY,
  TRIALS,
  type Round,
  type Trial,
} from '../shared/definitions';
import {
  gameStars,
  isChapterOpen,
  isGameOpen,
  isMastered,
  isTrialOpen,
  nextRound,
  reviewRound,
  roundStars,
} from '../shared/path';
import { Stars } from './Stars';
import { Intro, IntroFold } from './Intro';
import type { Profile } from './store';

const titleOf = (chapter: Chapter, slot: number) => GAMES[chapter.games[slot]!].title;

function ChapterPath({
  chapter,
  progress,
  onPlay,
}: {
  chapter: Chapter;
  progress: Progress;
  onPlay: (round: Round) => void;
}) {
  const done = progress.rounds;
  const open = isChapterOpen(done, chapter.number);
  const mastered = isMastered(done, chapter.number);
  const before = CHAPTERS[chapter.number - 2];

  return (
    <section aria-label={`Chapter ${chapter.number}`}>
      <h2>
        Chapter {chapter.number}: {chapter.title}
        {mastered && <span className="pill">Mastered</span>}
      </h2>
      {!open && before && (
        <p className="muted">
          Opens when {before.title} is mastered: a star on all 4 of its games and 2 stars on {titleOf(before, MASTER)}.
          Know these keys already? Win 2 stars in every round of {titleOf(chapter, MASTER)} to skip ahead.
        </p>
      )}
      <ol className="cards">
        {chapter.games.map((game, slot) => {
          const rounds = roundsFor(chapter.number, slot);
          const available = isGameOpen(done, chapter.number, slot);
          const won = rounds.filter((round) => roundStars(done, round) > 0).length;
          const title = titleOf(chapter, slot);
          return (
            <li key={game} className={slot === MASTER ? 'master' : undefined}>
              <span className="muted">
                {slot + 1}. {ROLES[slot]}
              </span>
              <strong>{title}</strong>
              <Stars count={gameStars(done, chapter.number, slot)} />
              <span className="muted">
                {won} of {rounds.length} rounds
              </span>
              {available ? (
                <button
                  className="primary"
                  aria-label={open ? `Play ${title}` : `Skip test: ${title}`}
                  onClick={() => onPlay(nextRound(done, chapter.number, slot))}
                >
                  {open ? 'Play' : 'Skip test'}
                </button>
              ) : (
                <span className="locked muted">
                  {open ? `Opens with a star on ${titleOf(chapter, slot - 1)}` : 'Locked'}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Home({
  profile,
  progress,
  onPlay,
  onRestore,
  onBoard,
  onTrial,
}: {
  profile: Profile | null;
  progress: Progress;
  onPlay: (round: Round) => void;
  onRestore: () => void;
  onBoard: () => void;
  onTrial: (trial: Trial) => void;
}) {
  const [showCode, setShowCode] = useState(false);
  const [today] = useState(() => localDay(Date.now()));
  const goals = GOALS.map((goal) => ({ goal, ...goalState(goal, progress.days, today) }));
  const dayDone = goals.some(({ goal, progress: count }) => goal.period === 'day' && count >= goal.target);
  const review = dayDone ? reviewRound(progress.rounds) : null;

  return (
    <main>
      {profile ? (
        <>
          <h1>Hi, {profile.nickname}</h1>
          <IntroFold privacy={<a href="/privacy">Privacy notice</a>} />
        </>
      ) : (
        <Intro privacy={<a href="/privacy">Privacy notice</a>} />
      )}
      <button onClick={onBoard}>World leaderboards</button>

      <h2>Goals</h2>
      <ul className="goals">
        {goals.map(({ goal, progress: count }) => (
          <li key={goal.id}>
            <span>{goal.title}</span>
            <progress value={count} max={goal.target} aria-label={goal.title} />
            <span className="muted">{count >= goal.target ? 'Done' : `${count} of ${goal.target}`}</span>
          </li>
        ))}
      </ul>
      {review && (
        <p className="review">
          Today’s goal is done. For a review, try {GAMES[review.game].title}, round {review.level + 1}.{' '}
          <button onClick={() => onPlay(review)}>Play the review</button>
        </p>
      )}

      {CHAPTERS.map((chapter) => (
        <ChapterPath key={chapter.number} chapter={chapter} progress={progress} onPlay={onPlay} />
      ))}

      {TRIALS.map((trial) => {
        const open = isTrialOpen(progress.rounds, trial);
        return (
          <section key={trial.id} aria-label="Speed Trial">
            <h2>Speed Trial</h2>
            <p className="muted">
              Type a longer passage as fast as you can. Runs with {Math.round(RANK_ACCURACY * 100)}% of keys right rank on
              the weekly and all-time leaderboards.
            </p>
            {open && profile ? (
              <button className="primary" onClick={() => onTrial(trial)}>
                Start the Speed Trial
              </button>
            ) : (
              <p className="locked muted">
                {open ? 'Needs a player name to rank.' : `Opens when ${CHAPTERS[trial.opensAfter! - 1]!.title} is mastered.`}
              </p>
            )}
          </section>
        );
      })}

      {profile && (
        <>
          <h2>Badges</h2>
          {BADGE_FAMILIES.map((family) => (
            <section key={family} aria-label={`${family} badges`}>
              <h3>{family}</h3>
              <ul className="badges">
                {BADGES.filter((badge) => badge.family === family).map((badge) => {
                  const earned = progress.achievements.includes(badge.id);
                  return (
                    <li key={badge.id} className={earned ? 'earned' : undefined}>
                      {badge.title}
                      <span className="muted">{earned ? 'Earned' : 'Not yet'}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </>
      )}

      <div className="row">
        {profile?.saveCode && (
          <button onClick={() => setShowCode(!showCode)} aria-expanded={showCode}>
            My save code
          </button>
        )}
        <button onClick={onRestore}>Use a different save code</button>
      </div>
      {showCode && <p className="code">{profile?.saveCode}</p>}
    </main>
  );
}
