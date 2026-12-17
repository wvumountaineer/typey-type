import type { ReactNode } from 'react';
import { PROMPTS, type FingerMatch } from '../../../shared/games/finger-match';
import { Cast } from '../Cast';
import { OL, f } from '../ink';
import { Cloud, Word } from '../parts';
import type { Scene, SceneProps } from '../Stage';

const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const EDGE = '#7a5a36';

/** Where the round stands: the letter on the card and how many are spotted. Before the first key, none are. */
function reading({ state }: SceneProps) {
  if (!state) return { key: null, index: 0, total: PROMPTS };
  const { keys, index } = state as FingerMatch;
  return { key: keys[index] ?? null, index, total: keys.length };
}

/** Grass blades from a fixed seed, so the meadow looks the same on every draw. */
function blades(count: number, seed: number) {
  let s = seed;
  const random = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const colors = ['#4f9a3e', '#5fae48', '#6cbc52'];
  const base = 302;
  return Array.from({ length: count }, (_, i) => {
    const x = 750 * random();
    const h = 58 * (0.6 + random() * 0.6);
    const lean = (random() - 0.5) * 18;
    const d =
      `M${f(x - 4)} ${base} Q ${f(x + lean * 0.4)} ${f(base - h * 0.6)} ${f(x + lean)} ${f(base - h)} ` +
      `Q ${f(x + 2 + lean * 0.3)} ${f(base - h * 0.5)} ${f(x + 5)} ${base} Z`;
    return <path key={i} d={d} fill={colors[i % colors.length]} />;
  });
}

function Letter({ letter }: { letter: string | null }) {
  if (letter === null) return null;
  if (letter === ' ') {
    // The space bar is a whole word on the card, so all of it is the next mark.
    return (
      <g>
        <rect data-mark="next" x={f(373 - 55)} y={f(150 - 36 * 0.8)} width={110} height={f(36 * 1.06)} rx={3} fill="#3f4fd8" />
        <text x={373} y={150} fontSize={36} fill="#ffffff" fontFamily={MONO} fontWeight={600} textAnchor="middle">
          space
        </text>
      </g>
    );
  }
  return <Word cx={373} cy={150} text={letter} at={0} size={96} drop={8} />;
}

function Journal({ index, total }: { index: number; total: number }) {
  return (
    <g transform="translate(632 150)">
      <path d="M-92 -86 L0 -78 L92 -86 L92 72 L0 80 L-92 72 Z" fill="#fdf6e3" stroke={EDGE} strokeWidth={2.6} strokeLinejoin="round" />
      <line x1={0} y1={-78} x2={0} y2={80} stroke="#c9b48c" strokeWidth={2} />
      <text x={-46} y={-56} fontSize={13} fill="#5a4630" fontFamily={SANS} fontWeight={700} textAnchor="middle">
        Field journal
      </text>
      <text x={-46} y={-32} fontSize={20} fill="#33333d" fontFamily={SANS} fontWeight={700} textAnchor="middle">
        {index} of {total}
      </text>
      <text x={-46} y={-14} fontSize={13} fill="#5a4630" fontFamily={SANS} fontWeight={600} textAnchor="middle">
        spotted
      </text>
      <Cast name="nimbet" x={-64} y={34} scale={0.34} />
      <Cast name="sunpip" x={-24} y={34} scale={0.42} />
      <Cast name="splosh" x={-46} y={66} scale={0.4} />
      {Array.from({ length: total }, (_, i) => (
        <circle
          key={i}
          data-dot={i < index ? 'spotted' : 'open'}
          cx={18 + (i % 5) * 14}
          cy={-54 + Math.floor(i / 5) * 16}
          r={5}
          fill={i < index ? '#7ccf6a' : '#fdf6e3'}
          stroke={EDGE}
          strokeWidth={1.6}
        />
      ))}
    </g>
  );
}

function draw(props: SceneProps): ReactNode {
  const { key, index, total } = reading(props);
  return (
    <>
      <defs>
        <linearGradient id="sp-sky" x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor="#a9dcf7" />
          <stop offset={0.7} stopColor="#e3f5ff" />
        </linearGradient>
      </defs>
      <rect width={750} height={300} fill="url(#sp-sky)" />
      <Cloud x={120} y={46} scale={1.2} />
      <Cloud x={470} y={30} scale={0.9} />
      <Cloud x={690} y={60} />
      <path d="M0 200 Q 120 140 260 182 T 520 170 T 750 178 L750 300 L0 300 Z" fill="#b6dd95" />
      <path d="M0 222 Q 180 186 380 214 T 750 206 L750 300 L0 300 Z" fill="#9fd07e" />
      <rect y={248} width={750} height={52} fill="#8cc46c" />
      {/* fence post with Sunpip on top */}
      <rect x={64} y={176} width={18} height={86} rx={3} fill="#b07a4a" stroke={OL} strokeWidth={2.2} strokeLinejoin="round" />
      <rect x={58} y={172} width={30} height={8} rx={3} fill="#c98d5a" stroke={OL} strokeWidth={2.2} strokeLinejoin="round" />
      <Cast name="sunpip" x={74} y={172} scale={0.92} />
      {/* puddle with Splosh */}
      <ellipse cx={196} cy={272} rx={54} ry={11} fill="#9fdcef" stroke="#5aa9c4" strokeWidth={2} />
      <ellipse cx={186} cy={269} rx={30} ry={5} fill="#d4f1fa" />
      <Cast name="splosh" x={198} y={274} scale={0.95} />
      {/* Nimbet beside the card, which stands on its stake */}
      <Cast name="nimbet" x={470} y={262} scale={1.05} />
      <rect x={366} y={186} width={14} height={80} rx={3} fill="#9a6a3e" stroke={OL} strokeWidth={2.2} />
      <rect x={306} y={40} width={134} height={152} rx={16} fill="#fffaf0" stroke="#4a4a55" strokeWidth={3.2} strokeLinejoin="round" />
      <rect x={316} y={50} width={114} height={132} rx={10} fill="none" stroke="#d9cdb5" strokeWidth={2} strokeDasharray="6 5" />
      <Letter letter={key} />
      <g>{blades(70, 11)}</g>
      <Journal index={index} total={total} />
    </>
  );
}

export const sprites: Scene = {
  label: (props) => {
    const { key, index, total } = reading(props);
    if (key === null) return `Meadow, ready. ${index} of ${total} spotted.`;
    return `Letter ${key === ' ' ? 'space' : key}. ${index} of ${total} spotted.`;
  },
  draw,
};
