import { useState } from 'react';
import type { Me } from '../shared/api';
import { randomNickname } from '../shared/names';
import { call } from './api';
import { botCheckToken } from './turnstile';
import { Intro } from './Intro';

const threeNames = () => [randomNickname(), randomNickname(), randomNickname()];

export function Welcome({
  onCreated,
  onRestore,
}: {
  onCreated: (player: Me & { saveCode: string }) => void;
  onRestore: () => void;
}) {
  const [names, setNames] = useState(threeNames);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  async function start() {
    setBusy(true);
    setProblem('');
    const turnstileToken = await botCheckToken();
    const answer = turnstileToken
      ? await call<Me & { saveCode: string }>('/players', { nickname: chosen, turnstileToken })
      : null;
    setBusy(false);
    if (answer?.kind === 'ok') onCreated(answer.data);
    else setProblem('That did not work. Please try again in a moment.');
  }

  return (
    <main>
      <Intro privacy={<a href="/privacy">Privacy notice</a>} />
      <h2>Pick your player name</h2>
      <p>It shows on the world leaderboard beside your best score.</p>
      <div className="choices" role="group" aria-label="Player names">
        {names.map((name, index) => (
          <button key={index} className="choice" aria-pressed={chosen === name} onClick={() => setChosen(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="row">
        <button
          onClick={() => {
            setNames(threeNames());
            setChosen(null);
          }}
        >
          Show other names
        </button>
        <button className="primary" disabled={!chosen || busy} onClick={start}>
          {busy ? 'Getting ready' : 'Start playing'}
        </button>
      </div>
      {problem && <p role="alert">{problem}</p>}
      <p>
        <button className="link" onClick={onRestore}>
          I have a save code
        </button>
      </p>
    </main>
  );
}
