import { useCallback, useEffect, useState } from 'react';
import type { Me } from '../shared/api';
import type { Round, Trial } from '../shared/definitions';
import { SITE } from '../shared/site';
import { call } from './api';
import { BreakPrompt } from './BreakPrompt';
import { Home } from './Home';
import { Leaderboard } from './Leaderboard';
import { Play } from './Play';
import { Privacy } from './Privacy';
import { Restore } from './Restore';
import { TrialPlay } from './TrialPlay';
import { SoundButton } from './sound/SoundButton';
import { sound, unlockOnGesture } from './sound/engine';
import { workerRenderer } from './sound/music/browser';
import { loadProfile, saveProfile, type PendingRun, type Profile } from './store';
import { keepRun, sync, withLocalResult } from './sync';
import { Welcome } from './Welcome';

const NOTHING: Me['progress'] = { rounds: [], days: [], achievements: [] };

type Screen =
  | { name: 'loading' }
  | { name: 'welcome' }
  | { name: 'code'; code: string }
  | { name: 'restore' }
  | { name: 'home' }
  | { name: 'board' }
  | { name: 'trial'; trial: Trial }
  | { name: 'play'; round: Round; attempt: number };

export function App() {
  const [path, setPath] = useState(location.pathname);
  const [screen, setScreen] = useState<Screen>({ name: 'loading' });
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [offline, setOffline] = useState(false);
  // Without a player, stars still open the next round until the page closes.
  const [guest, setGuest] = useState(NOTHING);

  const signedOut = useCallback(() => {
    saveProfile(null);
    setProfile(null);
    setScreen({ name: 'welcome' });
  }, []);

  /** Sends anything waiting, then takes the server's copy of the player. */
  const refresh = useCallback(async () => {
    const synced = await sync();
    if (synced === 'signed-out') return signedOut();
    const answer = await call<Me>('/me');
    if (answer.kind === 'refused' && answer.status === 401) return signedOut();
    const known = loadProfile();
    const unreachable = answer.kind !== 'ok' || synced === 'waiting';
    if (answer.kind === 'ok' && synced === 'saved') {
      saveProfile({ saveCode: known?.saveCode, pending: known?.pending ?? [], ...answer.data });
    }
    setOffline(unreachable);
    setProfile(loadProfile());
    setScreen((current) => (current.name === 'loading' ? { name: 'home' } : current));
  }, [signedOut]);

  useEffect(() => unlockOnGesture(sound, window, document), []);

  useEffect(() => {
    if (typeof Worker !== 'undefined') sound.setRenderer(workerRenderer());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- every update in it follows a request
    void refresh();
    const onPop = () => setPath(location.pathname);
    const onOnline = () => void refresh();
    window.addEventListener('popstate', onPop);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('online', onOnline);
    };
  }, [refresh]);

  function go(to: string) {
    history.pushState(null, '', to);
    setPath(to);
  }

  function signedIn(player: Me & { saveCode: string }, next: Screen) {
    const fresh: Profile = { ...player, pending: [] };
    saveProfile(fresh);
    setProfile(fresh);
    setOffline(false);
    setScreen(next);
  }

  async function finished(run: PendingRun): Promise<boolean> {
    if (!loadProfile()) setGuest((progress) => withLocalResult(progress, run));
    keepRun(run);
    setProfile(loadProfile());
    const outcome = await sync();
    if (outcome === 'signed-out') {
      signedOut();
      return false;
    }
    setOffline(outcome === 'waiting');
    setProfile(loadProfile());
    return outcome === 'saved';
  }

  function home() {
    setScreen({ name: 'home' });
    void refresh();
  }

  const progress = profile?.progress ?? guest;
  const play = (round: Round) =>
    setScreen((current) => ({ name: 'play', round, attempt: current.name === 'play' ? current.attempt + 1 : 0 }));

  function content() {
    if (path === '/privacy') return <Privacy onBack={() => go('/')} />;
    switch (screen.name) {
      case 'loading':
        return <main aria-busy="true">Loading</main>;
      case 'welcome':
        return (
          <Welcome
            onCreated={(player) => signedIn(player, { name: 'code', code: player.saveCode })}
            onRestore={() => setScreen({ name: 'restore' })}
          />
        );
      case 'code':
        return (
          <main>
            <h1>Write down your save code</h1>
            <p>These five words bring your progress back on another computer. Keep them secret.</p>
            <p className="code" data-testid="save-code">
              {screen.code}
            </p>
            <button className="primary" onClick={() => setScreen({ name: 'home' })}>
              I wrote it down
            </button>
          </main>
        );
      case 'restore':
        return (
          <Restore
            onRestored={(player) => signedIn(player, { name: 'home' })}
            onBack={() => setScreen(profile || offline ? { name: 'home' } : { name: 'welcome' })}
          />
        );
      case 'home':
        return (
          <Home
            profile={profile}
            progress={progress}
            onPlay={play}
            onRestore={() => setScreen({ name: 'restore' })}
            onBoard={() => setScreen({ name: 'board' })}
            onTrial={(trial) => setScreen({ name: 'trial', trial })}
          />
        );
      case 'board':
        return <Leaderboard nickname={profile?.nickname} onBack={home} />;
      case 'trial':
        return (
          <TrialPlay
            trial={screen.trial}
            onFinished={finished}
            onBoard={() => setScreen({ name: 'board' })}
            onLeave={home}
          />
        );
      case 'play':
        return (
          <Play
            key={`${screen.round.id}:${screen.attempt}`}
            round={screen.round}
            progress={progress}
            canSave={profile !== null}
            onFinished={finished}
            onPlay={play}
            onLeave={home}
          />
        );
    }
  }

  return (
    <>
      <header>
        <span className="brand">{SITE.name}</span>
        <SoundButton />
        {offline && (
          <span className="notice" role="status">
            {profile ? 'Saving is paused. You can keep playing.' : 'You can play, but progress is not being saved.'}
          </span>
        )}
      </header>
      <BreakPrompt />
      {content()}
      <footer>
        <a
          href="/privacy"
          onClick={(event) => {
            event.preventDefault();
            go('/privacy');
          }}
        >
          Privacy notice
        </a>
        <span className="muted">You need a keyboard to play.</span>
      </footer>
    </>
  );
}
