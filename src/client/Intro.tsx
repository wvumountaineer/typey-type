import type { ReactNode } from 'react';

const STEPS: { title: string; text: string }[] = [
  { title: 'Pick a name', text: 'Choose a made-up player name. It saves your stars.' },
  { title: 'Play short games', text: 'Glowing fingers on the keyboard show which key to press.' },
  { title: 'Win stars', text: 'A star opens the next game. Six chapters go from the home row to whole sentences.' },
];

function Steps() {
  return (
    <ol className="steps">
      {STEPS.map((step, index) => (
        <li key={step.title}>
          <span className="step-number" aria-hidden="true">
            {index + 1}
          </span>
          <strong>{step.title}</strong>
          <span>{step.text}</span>
        </li>
      ))}
    </ol>
  );
}

function Grownups({ privacy }: { privacy: ReactNode }) {
  return (
    <aside className="grownups" aria-label="For grown-ups">
      <strong>For grown-ups</strong>
      <p>
        Typey Type teaches children about 7 to 11 to touch type on a computer keyboard. It is free, with no ads and no
        chat, and it never asks for a real name or email. A few short games a day is plenty. It needs a physical
        keyboard. {privacy}
      </p>
    </aside>
  );
}

/** The whole intro, for anyone without a player. */
export function Intro({ privacy }: { privacy: ReactNode }) {
  return (
    <section className="intro" aria-labelledby="intro-title">
      <h1 id="intro-title">Learn to type without looking</h1>
      <p className="lead">Typey Type is a free typing game for kids. Short games teach your fingers where every key lives.</p>
      <h2 className="sr-only">How to play</h2>
      <Steps />
      <Grownups privacy={privacy} />
    </section>
  );
}

/** The same intro, folded, for a returning player. */
export function IntroFold({ privacy }: { privacy: ReactNode }) {
  return (
    <details className="intro-fold">
      <summary>How Typey Type works</summary>
      <p className="lead">Typey Type is a free typing game for kids. Short games teach your fingers where every key lives.</p>
      <Steps />
      <Grownups privacy={privacy} />
    </details>
  );
}
