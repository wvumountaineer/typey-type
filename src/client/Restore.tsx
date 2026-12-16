import { useState, type FormEvent } from 'react';
import type { Me } from '../shared/api';
import { normalizeSaveCode } from '../shared/names';
import { call } from './api';
import { botCheckToken } from './turnstile';

const PROBLEMS: Record<string, string> = {
  'code-not-found': 'We could not find that save code. Check each word and try again.',
  'too-many-tries': 'Too many tries. Wait a minute, then try again.',
};
const GENERAL = 'That did not work. Please try again in a moment.';

export function Restore({
  onRestored,
  onBack,
}: {
  onRestored: (player: Me & { saveCode: string }) => void;
  onBack: () => void;
}) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  async function restore(event: FormEvent) {
    event.preventDefault();
    const saveCode = normalizeSaveCode(text);
    if (!saveCode) return setProblem('A save code is five words. Check the spelling of each one.');
    setBusy(true);
    setProblem('');
    const turnstileToken = await botCheckToken();
    const answer = turnstileToken ? await call<Me>('/players/restore', { saveCode, turnstileToken }) : null;
    setBusy(false);
    if (answer?.kind === 'ok') onRestored({ ...answer.data, saveCode });
    else setProblem((answer?.kind === 'refused' && PROBLEMS[answer.error]) || GENERAL);
  }

  return (
    <main>
      <h1>Use your save code</h1>
      <form onSubmit={restore}>
        <label htmlFor="code">Your five words</label>
        <input id="code" value={text} onChange={(event) => setText(event.target.value)} autoComplete="off" autoFocus />
        <div className="row">
          <button type="button" onClick={onBack}>
            Back
          </button>
          <button className="primary" disabled={busy || !text.trim()}>
            {busy ? 'Looking' : 'Get my progress'}
          </button>
        </div>
      </form>
      {problem && <p role="alert">{problem}</p>}
    </main>
  );
}
