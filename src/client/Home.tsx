import { useState } from 'react';
import { periodKey } from '../shared/awards';
import { ACHIEVEMENTS, GOALS, LESSONS, type Lesson } from '../shared/definitions';
import type { Profile } from './store';

const NOTHING = { lessons: [], goals: [], achievements: [] };

export function Home({
  profile,
  onPlay,
  onRestore,
  onBoard,
}: {
  profile: Profile | null;
  onPlay: (lesson: Lesson) => void;
  onRestore: () => void;
  onBoard: () => void;
}) {
  const [showCode, setShowCode] = useState(false);
  const progress = profile?.progress ?? NOTHING;
  const [now] = useState(Date.now);

  return (
    <main>
      <h1>{profile ? `Hi, ${profile.nickname}` : 'Learn to type'}</h1>
      <button onClick={onBoard}>World leaderboard</button>

      <h2>Lessons</h2>
      <ul className="cards">
        {LESSONS.map((lesson) => {
          const done = progress.lessons.find((entry) => entry.lessonId === lesson.id);
          const stars = done?.stars ?? 0;
          return (
            <li key={lesson.id}>
              <strong>{lesson.title}</strong>
              <span className="stars" role="img" aria-label={`${stars} of 3 stars`}>
                {'★'.repeat(stars) + '☆'.repeat(3 - stars)}
              </span>
              <span className="muted">{done ? `Best score ${done.bestScore}` : 'Not played yet'}</span>
              <button className="primary" aria-label={`Play ${lesson.title}`} onClick={() => onPlay(lesson)}>
                Play
              </button>
            </li>
          );
        })}
      </ul>

      {profile && (
        <>
          <h2>Goals</h2>
          <ul className="goals">
            {GOALS.map((goal) => {
              // Yesterday's count, still in this browser's copy, does not count today.
              const state = progress.goals.find(
                (entry) => entry.goalId === goal.id && entry.periodKey === periodKey(goal.period, now),
              );
              const count = state?.progress ?? 0;
              return (
                <li key={goal.id}>
                  <span>{goal.title}</span>
                  <progress value={count} max={goal.target} aria-label={goal.title} />
                  <span className="muted">
                    {count >= goal.target ? 'Done' : `${count} of ${goal.target}`}
                  </span>
                </li>
              );
            })}
          </ul>

          <h2>Badges</h2>
          <ul className="badges">
            {ACHIEVEMENTS.map((achievement) => {
              const earned = progress.achievements.includes(achievement.id);
              return (
                <li key={achievement.id} className={earned ? 'earned' : undefined}>
                  {achievement.title}
                  <span className="muted">{earned ? 'Earned' : 'Not yet'}</span>
                </li>
              );
            })}
          </ul>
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
