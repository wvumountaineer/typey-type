import type { Round } from '../../shared/definitions';
import type { Tally } from '../../shared/games';
import { HEARTS, type CarefulClimb } from '../../shared/games/careful-climb';
import type { CodeLock } from '../../shared/games/code-lock';
import type { FingerMatch } from '../../shared/games/finger-match';
import { visible, type MemoryFlash } from '../../shared/games/memory-flash';
import { paceAt, PACERS, type PaceRace } from '../../shared/games/pace-race';
import type { PickAPath } from '../../shared/games/pick-a-path';
import { caught, falling, type WordDrops } from '../../shared/games/word-drops';
import { fingerFor } from '../keyboard/layout';
import { BLOCKS_TO_BUILD, currentWord, type WordTrain } from '../../shared/games/word-train';

const keyName = (key: string) => (key === ' ' ? 'space' : key);

/** Chapters 5 and 6 teach no key that is new, so their list is the keys the round leans on. */
export function NewKeys({ keys, label = 'New keys' }: { keys: string; label?: string }) {
  return (
    <ul className="new-keys" aria-label={label}>
      {[...keys].map((key) => (
        <li key={key}>
          <kbd>{keyName(key)}</kbd> with {fingerFor(key)}
        </li>
      ))}
    </ul>
  );
}

/** Text with what is typed marked and the next character lit. */
export function Typed({ text, at, label = true }: { text: string; at: number; label?: boolean }) {
  return (
    <span className="typed" aria-label={label ? text : undefined} data-testid="target">
      {[...text].map((character, index) => (
        <span key={index} aria-hidden="true" className={index < at ? 'done' : index === at ? 'next' : undefined}>
          {character}
        </span>
      ))}
    </span>
  );
}

/** With a scene, its card and journal show the letter and the count; this text stays for screen readers and tests. */
function FingerBoard({ state, staged }: { state: FingerMatch; staged: boolean }) {
  const key = state.keys[state.index]!;
  return (
    <>
      <p className={staged ? 'big-key sr-only' : 'big-key'} data-testid="target" aria-label={key}>
        {keyName(key)}
      </p>
      <p className="prompt">Use {fingerFor(key)}.</p>
      <progress className={staged ? 'sr-only' : undefined} value={state.index} max={state.keys.length} aria-label="Letters done" />
    </>
  );
}

function BlockBoard({ state }: { state: WordTrain }) {
  return (
    <>
      <p className="sr-only">
        {state.blocks} of {BLOCKS_TO_BUILD} blocks
      </p>
      <p className="passage centered">
        <Typed text={currentWord(state)} at={state.typed} />
      </p>
    </>
  );
}

/**
 * The balloons are drawn on the scene stage. Their words stay here as text for screen readers and for the typing
 * checks, laid out of sight, in the same order and with the same typed marks as before.
 */
function BalloonBoard({ state, at }: { state: WordDrops; at: number }) {
  return (
    <>
      <p>
        {caught(state)} caught, {state.fate.filter((fate) => fate === 'lost').length} landed, {state.words.length} in all.
      </p>
      <div className="sr-only" aria-label="Falling balloons" role="group">
        {falling(state, at).map((index) => (
          <span
            key={index}
            data-testid="balloon"
            aria-label={state.words[index]}
            className={state.locked === index ? 'balloon locked' : 'balloon'}
          >
            <Typed text={state.words[index]!} at={state.locked === index ? state.typed : -1} label={false} />
          </span>
        ))}
      </div>
    </>
  );
}

function LockBoard({ state }: { state: CodeLock }) {
  return (
    <>
      {/* The canal scene draws the locks; this keeps what the old row said for screen readers. */}
      <p className="sr-only">
        {state.index} of {state.codes.length} locks open
      </p>
      <p className="passage centered">
        <Typed text={state.codes[state.index]!} at={state.typed} />
      </p>
    </>
  );
}

function SwingBoard({ state }: { state: PickAPath }) {
  return (
    <>
      <p>
        Swing {state.index + 1} of {state.forks.length}. Pick a hook.
      </p>
      <ul className="hooks sr-only">
        {state.forks[state.index]!.map((word, index) => (
          <li
            key={word}
            data-testid="option"
            aria-label={word}
            className={state.choice === index ? 'locked' : undefined}
          >
            <Typed text={word} at={state.choice === index ? state.typed : -1} label={false} />
          </li>
        ))}
      </ul>
    </>
  );
}

function SpriteBoard({ state, at }: { state: MemoryFlash; at: number }) {
  const word = state.words[state.index]!;
  const shown = visible(state, at);
  return (
    <>
      <p>
        Order {state.index + 1} of {state.words.length}.
      </p>
      <p className="passage centered">
        {shown ? (
          <Typed text={word} at={state.typed} />
        ) : (
          <span className="typed" aria-label="Hidden word">
            {[...word].map((character, index) => (
              <span key={index} className={index < state.typed ? 'done' : undefined}>
                {index < state.typed ? character : '_'}
              </span>
            ))}
          </span>
        )}
      </p>
      <p className="muted">{shown ? 'Look closely.' : 'Type it from memory.'}</p>
    </>
  );
}

/** The pacers as the Toy Dash scene draws them, slowest first. */
const PACER_NAMES = ['Clatter', 'Sockling', 'Sunrise'];

function RaceBoard({ state, at }: { state: PaceRace; at: number }) {
  const length = state.text.length;
  const racers = [
    { name: 'You', gone: state.index },
    ...PACERS.map((wpm, index) => ({ name: `${PACER_NAMES[index]}, pacer at ${wpm}`, gone: Math.min(paceAt(wpm, at), length) })),
  ];
  return (
    <>
      <ul className="race sr-only">
        {racers.map((racer) => (
          <li key={racer.name}>
            <span>{racer.name}</span>
            <progress value={racer.gone} max={length} aria-label={racer.name} />
          </li>
        ))}
      </ul>
      <p className="passage">
        <Typed text={state.text} at={state.index} />
      </p>
    </>
  );
}

function ClimbBoard({ state }: { state: CarefulClimb }) {
  return (
    <>
      <p>
        Line {state.line + 1} of {state.lines.length}.{' '}
        <span className="hearts" role="img" aria-label={`${state.hearts} of ${HEARTS} hearts`}>
          {'♥'.repeat(state.hearts) + '♡'.repeat(HEARTS - state.hearts)}
        </span>
      </p>
      <p className="passage">
        <Typed text={state.lines[state.line]!} at={state.index} />
      </p>
    </>
  );
}

export function Board({ round, state, at, staged = false }: { round: Round; state: Tally; at: number; staged?: boolean }) {
  switch (round.game) {
    case 'finger-match':
      return <FingerBoard state={state as FingerMatch} staged={staged} />;
    case 'word-train':
      return <BlockBoard state={state as WordTrain} />;
    case 'word-drops':
      return <BalloonBoard state={state as WordDrops} at={at} />;
    case 'code-lock':
      return <LockBoard state={state as CodeLock} />;
    case 'pick-a-path':
      return <SwingBoard state={state as PickAPath} />;
    case 'memory-flash':
      return <SpriteBoard state={state as MemoryFlash} at={at} />;
    case 'pace-race':
      return <RaceBoard state={state as PaceRace} at={at} />;
    case 'careful-climb':
      return <ClimbBoard state={state as CarefulClimb} />;
  }
}
