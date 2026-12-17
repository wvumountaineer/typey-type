import { useEffect, useState } from 'react';
import type { BoardEntry, OwnRank } from '../shared/api';
import { BOARD_SIZE, boardsFor } from '../shared/boards';
import { call } from './api';

// The Speed Trial chooses which boards to show; until then, the first one a ranked run counts on.
const board = () => boardsFor('speed-trial', Date.now())[0]!;

export function Leaderboard({ nickname, onBack }: { nickname?: string; onBack: () => void }) {
  const [entries, setEntries] = useState<BoardEntry[] | 'unavailable' | null>(null);
  const [own, setOwn] = useState<OwnRank | null>(null);

  useEffect(() => {
    const id = board();
    void call<{ entries: BoardEntry[] }>(`/leaderboard/${id}`).then((answer) =>
      setEntries(answer.kind === 'ok' ? answer.data.entries : 'unavailable'),
    );
    if (nickname) {
      void call<OwnRank>(`/leaderboard/${id}/me`).then((answer) => answer.kind === 'ok' && setOwn(answer.data));
    }
  }, [nickname]);

  return (
    <main aria-busy={entries === null}>
      <button onClick={onBack}>All games</button>
      <h1>World leaderboard</h1>
      <p className="muted">The top {BOARD_SIZE} best scores. The list updates about once a minute.</p>
      {own && (
        <p className="own-rank">
          {own.rank === null
            ? 'You are not on the leaderboard yet. The Speed Trial will open it.'
            : `Your place: ${own.rank}, with a score of ${own.score}.`}
        </p>
      )}
      {entries === null && <p>Loading</p>}
      {entries === 'unavailable' && <p role="alert">The leaderboard cannot be reached. Try again in a moment.</p>}
      {Array.isArray(entries) &&
        (entries.length === 0 ? (
          <p>No scores yet. The Speed Trial will open the leaderboard.</p>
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
