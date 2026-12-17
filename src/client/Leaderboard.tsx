import { useEffect, useState } from 'react';
import type { BoardEntry, OwnRank } from '../shared/api';
import { BOARD_SIZE, boardsFor } from '../shared/boards';
import { RANK_ACCURACY } from '../shared/definitions';
import { call } from './api';

/** The Speed Trial's boards, in the order BOARD_KINDS lists them. */
const TABS = [
  { kind: 'all-time', label: 'All time' },
  { kind: 'week', label: 'This week' },
] as const;

const boardOf = (kind: (typeof TABS)[number]['kind']) => boardsFor('speed-trial', Date.now(), [kind])[0]!;

export function Leaderboard({ nickname, onBack }: { nickname?: string; onBack: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['kind']>('all-time');
  const [entries, setEntries] = useState<BoardEntry[] | 'unavailable' | null>(null);
  const [own, setOwn] = useState<OwnRank | null>(null);

  useEffect(() => {
    const id = boardOf(tab);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new board starts from an empty view
    setEntries(null);
    setOwn(null);
    let current = true;
    void call<{ entries: BoardEntry[] }>(`/leaderboard/${id}`).then(
      (answer) => current && setEntries(answer.kind === 'ok' ? answer.data.entries : 'unavailable'),
    );
    if (nickname) {
      void call<OwnRank>(`/leaderboard/${id}/me`).then((answer) => current && answer.kind === 'ok' && setOwn(answer.data));
    }
    return () => {
      current = false;
    };
  }, [nickname, tab]);

  return (
    <main aria-busy={entries === null}>
      <button onClick={onBack}>All games</button>
      <h1>World leaderboards</h1>
      <div className="row" role="group" aria-label="Leaderboard">
        {TABS.map(({ kind, label }) => (
          <button key={kind} aria-pressed={tab === kind} onClick={() => setTab(kind)}>
            {label}
          </button>
        ))}
      </div>
      <p className="muted">
        Speed Trial scores from runs with {Math.round(RANK_ACCURACY * 100)}% of keys right. The top {BOARD_SIZE} best
        scores; the list updates about once a minute.
      </p>
      {own && (
        <p className="own-rank">
          {own.rank === null
            ? 'You are not on this leaderboard yet. The Speed Trial opens it.'
            : `Your place: ${own.rank}, with a score of ${own.score}.`}
        </p>
      )}
      {entries === null && <p>Loading</p>}
      {entries === 'unavailable' && <p role="alert">The leaderboard cannot be reached. Try again in a moment.</p>}
      {Array.isArray(entries) &&
        (entries.length === 0 ? (
          <p>No scores yet. The Speed Trial opens the leaderboard.</p>
        ) : (
          <table className="board">
            <thead>
              <tr>
                <th scope="col">Place</th>
                <th scope="col">Player</th>
                <th scope="col">Score</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, index) => (
                <tr
                  key={index}
                  // Nicknames can repeat, so the row also has to carry the player's own score.
                  className={entry.nickname === nickname && entry.score === own?.score ? 'mine' : undefined}
                >
                  <td>{entry.rank}</td>
                  <td>{entry.nickname}</td>
                  <td>{entry.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
    </main>
  );
}
