import type { Round } from '../../shared/definitions';
import type { Tally } from '../../shared/games';
import { HEARTS, type CarefulClimb } from '../../shared/games/careful-climb';
import type { CodeLock } from '../../shared/games/code-lock';
import type { FingerMatch } from '../../shared/games/finger-match';
import { visible, type MemoryFlash } from '../../shared/games/memory-flash';
import { paceAt, PACERS, type PaceRace } from '../../shared/games/pace-race';
import type { PickAPath } from '../../shared/games/pick-a-path';
import { caught, falling, spawnedAt, type WordDrops } from '../../shared/games/word-drops';
import { BLOCKS_TO_BUILD, currentWord, type WordTrain } from '../../shared/games/word-train';

const FINGERS: [keys: string, finger: string][] = [
  ['a;qpz/', 'little'],
  ['slwox.', 'ring'],
  ['dkeic,', 'middle'],
  ['fjrtyughvbnm', 'pointer'],
];
const LEFT = 'qwertasdfgzxcvb';

export function fingerFor(key: string): string {
  if (key === ' ') return 'either thumb';
  const finger = FINGERS.find(([keys]) => keys.includes(key))![1];
  return `your ${LEFT.includes(key) ? 'left' : 'right'} ${finger} finger`;
}

const keyName = (key: string) => (key === ' ' ? 'space' : key);

export function NewKeys({ keys }: { keys: string }) {
  return (
    <ul className="new-keys" aria-label="New keys">
      {[...keys].map((key) => (
        <li key={key}>
          <kbd>{keyName(key)}</kbd> with {fingerFor(key)}
        </li>
      ))}
    </ul>
  );
}

/** Text with what is typed marked and the next character lit. */
function Typed({ text, at, label = true }: { text: string; at: number; label?: boolean }) {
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

function FingerBoard({ state }: { state: FingerMatch }) {
  const key = state.keys[state.index]!;
  return (
    <>
      <p className="big-key" data-testid="target" aria-label={key}>
        {keyName(key)}
      </p>
      <p className="prompt">Use {fingerFor(key)}.</p>
      <progress value={state.index} max={state.keys.length} aria-label="Letters done" />
    </>
  );
}

function BlockBoard({ state }: { state: WordTrain }) {
  return (
    <>
      <div className="blocks" role="img" aria-label={`${state.blocks} of ${BLOCKS_TO_BUILD} blocks`}>
        {Array.from({ length: BLOCKS_TO_BUILD }, (_, index) => (
          <span key={index} className={index < state.blocks ? 'filled' : undefined} />
        ))}
      </div>
      <p className="passage centered">
        <Typed text={currentWord(state)} at={state.typed} />
      </p>
    </>
  );
}

function BalloonBoard({ state, at }: { state: WordDrops; at: number }) {
  return (
    <>
      <p>
        {caught(state)} caught, {state.fate.filter((fate) => fate === 'lost').length} landed, {state.words.length} in all.
      </p>
      <div className="sky">
        {falling(state, at).map((index) => (
          <span
            key={index}
            data-testid="balloon"
            aria-label={state.words[index]}
            className={state.locked === index ? 'balloon locked' : 'balloon'}
            style={{ left: `${8 + (index % 3) * 32}%`, top: `${((at - spawnedAt(state, index)) / state.fall) * 85}%` }}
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
      <p className="locks" role="img" aria-label={`${state.index} of ${state.codes.length} locks open`}>
        {state.codes.map((_, index) => (
          <span key={index}>{index < state.index ? '🔓' : '🔒'}</span>
        ))}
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
      <ul className="hooks">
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
        Sprite {state.index + 1} of {state.words.length}.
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

function RaceBoard({ state, at }: { state: PaceRace; at: number }) {
  const length = state.text.length;
  const racers = [
    { name: 'You', gone: state.index },
    ...PACERS.map((wpm) => ({ name: `Pacer at ${wpm}`, gone: Math.min(paceAt(wpm, at), length) })),
  ];
  return (
    <>
      <ul className="race">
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

export function Board({ round, state, at }: { round: Round; state: Tally; at: number }) {
  switch (round.game) {
    case 'finger-match':
      return <FingerBoard state={state as FingerMatch} />;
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
