import { useEffect, useState } from 'react';
import { sound } from './sound/engine';
import { breakDue, loadSitting, noteBreakSeen } from './breaks';

const CHECK_MS = 10_000;

/** A suggestion only: the page stays usable around it. */
export function BreakPrompt() {
  const [due, setDue] = useState(() => breakDue(loadSitting(), Date.now()));

  useEffect(() => {
    const timer = setInterval(() => setDue(breakDue(loadSitting(), Date.now())), CHECK_MS);
    return () => clearInterval(timer);
  }, []);

  // The sound stays held while the prompt shows, so that a pause to rest is a quiet one.
  useEffect(() => {
    sound.hold('break', due);
    return () => sound.hold('break', false);
  }, [due]);

  if (!due) return null;
  return (
    <aside className="break" role="status">
      <span>You have been playing for 20 minutes. It is a good time to stretch and rest your eyes.</span>
      <button
        onClick={() => {
          noteBreakSeen();
          setDue(false);
        }}
      >
        Okay
      </button>
    </aside>
  );
}
