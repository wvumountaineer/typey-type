import { INACTIVE_MONTHS, KEYSTROKE_DAYS, SITE } from '../shared/site';

export function Privacy({ onBack }: { onBack: () => void }) {
  return (
    <main className="prose">
      <button onClick={onBack}>Back to the game</button>
      <h1>Privacy notice</h1>
      <p>
        This notice covers {SITE.name} at {SITE.domain}, a typing game for children. It is written for parents and
        carers.
      </p>
      <p>
        <strong>Who runs it:</strong> {SITE.operator}.<br />
        <strong>Contact:</strong> {SITE.contactEmail}.
      </p>

      <h2>What we ask for</h2>
      <p>
        Nothing about your child. There are no accounts, and we never ask for a name, email address, age, birthday or
        location. Players pick a made-up name from a list we generate, and cannot type their own.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>A random player number, kept in a cookie in your browser so the game knows who is playing.</li>
        <li>The made-up player name.</li>
        <li>
          The best score of each player on the world leaderboard. Anyone can see the made-up player name and that score.
        </li>
        <li>A five-word save code, stored by us only in a scrambled form.</li>
        <li>Games played, scores, stars, goals and badges, when they happened and the date where you played.</li>
        <li>
          The keys pressed during a game and their timing, to work out speed and accuracy and to check that a person
          typed them. These are deleted after {KEYSTROKE_DAYS} days.
        </li>
      </ul>
      <p>The browser also keeps its own copy of the player name, save code, progress and sound settings, so play continues offline.</p>

      <h2>Why, and what we do not do</h2>
      <p>
        The player number is a persistent identifier. We collect it only to support the internal operations of this
        site: remembering who is playing, saving progress, awarding goals and badges, ranking scores, and keeping the
        game secure and fair.
        Because of that, the US Children&apos;s Online Privacy Protection Rule does not require parental consent for it
        (16 CFR 312.5(c)(7)).
      </p>
      <p>
        We do not use it to contact a child, to build a profile of one, to show advertising, or to follow anyone across
        other sites. We do not sell or share it. The game has no ads, chat or third-party trackers.
      </p>

      <h2>Services we rely on</h2>
      <p>
        Cloudflare hosts the game. It handles your internet (IP) address to deliver pages and to limit how often one
        address can guess save codes, send games or read the leaderboard; we do not store or log it. When a player is
        created or restored, Cloudflare Turnstile checks that a person, not a program, is asking, using information from
        the browser. Cloudflare Web Analytics counts page visits without cookies and without recording who visited.
      </p>

      <h2>How long we keep it</h2>
      <p>
        A player who has not played for {INACTIVE_MONTHS} months is deleted, with all of their progress. Parents can ask
        us to delete a player sooner: send the save code to the contact above.
      </p>
    </main>
  );
}
