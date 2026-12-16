import { useCallback, useEffect, useState } from 'react';
import type { Me } from '../shared/api';
import type { Lesson } from '../shared/definitions';
import { SITE } from '../shared/site';
import { call } from './api';
import { Home } from './Home';
import { Leaderboard } from './Leaderboard';
import { Play } from './Play';
import { Privacy } from './Privacy';
import { Restore } from './Restore';
import { loadProfile, saveProfile, type PendingRun, type Profile } from './store';
import { keepRun, sync } from './sync';
import { Welcome } from './Welcome';

type Screen =
  | { name: 'loading' }
  | { name: 'welcome' }
  | { name: 'code'; code: string }
  | { name: 'restore' }
  | { name: 'home' }
  | { name: 'board' }
  | { name: 'play'; lesson: Lesson; round: number };

export function App() {
  const [path, setPath] = useState(location.pathname);
  const [screen, setScreen] = useState<Screen>({ name: 'loading' });
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [offline, setOffline] = useState(false);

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
    keepRun(run);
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
            onPlay={(lesson) => setScreen({ name: 'play', lesson, round: 0 })}
            onRestore={() => setScreen({ name: 'restore' })}
            onBoard={() => setScreen({ name: 'board' })}
          />
        );
      case 'board':
        return <Leaderboard nickname={profile?.nickname} onBack={home} />;
      case 'play':
        return (
          <Play
            key={screen.round}
            lesson={screen.lesson}
            canSave={profile !== null}
            onFinished={finished}
            onLeave={home}
            onAgain={() => setScreen({ ...screen, round: screen.round + 1 })}
            onBoard={() => setScreen({ name: 'board' })}
          />
        );
    }
  }

  return (
    <>
      <header>
        <span className="brand">{SITE.name}</span>
        {offline && (
          <span className="notice" role="status">
            {profile ? 'Saving is paused. You can keep playing.' : 'You can play, but progress is not being saved.'}
          </span>
        )}
      </header>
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
