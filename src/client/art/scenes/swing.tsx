import type { SceneProps, Scene } from '../Stage';
import type { PickAPath } from '../../../shared/games/pick-a-path';
import { Cast } from '../Cast';
import { f } from '../ink';
import { Word } from '../parts';

const ROPE = '#c9b48c';
const IRON = '#141a2e';

/** Heights come from a fixed generator so the skyline is the same picture on every draw. */
function skyline() {
  let seed = 3;
  const next = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const blocks: { x: number; y: number; w: number; h: number }[] = [];
  for (let x = 200; x < 640; ) {
    const w = 22 + next() * 30;
    const h = 16 + next() * 40;
    blocks.push({ x, y: 226 - h, w: w - 3, h });
    x += w;
  }
  return blocks;
}
const SKYLINE = skyline();

const ROOFS = [
  { x: 0, y: 196, w: 120 },
  { x: 120, y: 222, w: 80 },
  { x: 620, y: 208, w: 130 },
];

function HookShape({ x, y, big }: { x: number; y: number; big: boolean }) {
  const d = big ? `M${x} ${y} q0 18 -11 18 q-10 0 -10 -10` : `M${x} ${y} q0 14 -9 14 q-8 0 -8 -8`;
  return (
    <>
      <path d={d} fill="none" stroke="#8a6a2a" strokeWidth={big ? 6 : 5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#e0b04a" strokeWidth={big ? 3 : 2.6} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function wordSize(words: string[]) {
  // A tag is 28 wider than its letters and the hooks are 160 apart.
  return Math.min(26, Math.floor(120 / (0.602 * Math.max(...words.map((word) => word.length)))));
}

export const swingScene: Scene = {
  label: ({ state }: SceneProps) => {
    const s = state as PickAPath | null;
    const base = 'Rooftop Swing: a harbor city at dusk, with Hooksley the gibbon hanging from a hook';
    if (!s || s.done) return `${base}.`;
    const words = s.forks[s.index]!;
    const typing = s.choice === null ? '' : ` Typing ${words[s.choice]}, ${s.typed} of ${words[s.choice]!.length} letters done.`;
    return `${base}. Swing ${s.index + 1} of ${s.forks.length}: ${words.length} sky-hooks carry the words ${words.join(', ')}.${typing}`;
  },
  draw: ({ state }: SceneProps) => {
    const s = state as PickAPath | null;
    const words = s && !s.done ? s.forks[s.index]! : [];
    const xs = words.length === 2 ? [380, 580] : [320, 480, 640];
    const size = words.length ? wordSize(words) : 26;
    return (
      <>
        <defs>
          <linearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2a2350" />
            <stop offset="0.55" stopColor="#6a3f72" />
            <stop offset="0.9" stopColor="#f08a5d" />
          </linearGradient>
          <linearGradient id="sw-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b2f66" />
            <stop offset="1" stopColor="#1d1838" />
          </linearGradient>
        </defs>
        <rect width={750} height={300} fill="url(#sw-sky)" />
        {[[60, 30], [180, 18], [330, 40], [520, 22], [700, 34], [610, 60], [250, 70]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill="#ffe2a8" opacity={0.8} />
        ))}
        <circle cx={470} cy={214} r={38} fill="#ffb36b" opacity={0.95} />
        {SKYLINE.map((b) => (
          <rect key={b.x} x={f(b.x)} y={f(b.y)} width={f(b.w)} height={f(b.h)} rx={2} fill="#4a3a78" />
        ))}
        <rect y={226} width={750} height={74} fill="url(#sw-sea)" />
        {[[420, 520], [436, 504], [450, 490]].map(([a, b], i) => (
          <line key={a} x1={a} y1={238 + i * 12} x2={b} y2={238 + i * 12} stroke="#ffb36b" strokeWidth={3} strokeLinecap="round" opacity={0.75 - i * 0.2} />
        ))}
        <path d="M300 262 l60 0 l-8 10 l-46 0 z" fill={IRON} />
        <line x1={330} y1={262} x2={330} y2={236} stroke={IRON} strokeWidth={2} strokeLinecap="round" />
        <path d="M331 238 l18 20 l-18 0 z" fill="#ffe2a8" opacity={0.8} />
        {ROOFS.map((b, i) => (
          <g key={b.x}>
            <rect x={b.x} y={b.y} width={b.w} height={300 - b.y} fill="#231d40" stroke={IRON} strokeWidth={2} strokeLinejoin="round" />
            {Array.from({ length: Math.ceil((290 - b.y - 18) / 30) }, (_, row) => b.y + 18 + row * 30).flatMap((wy) =>
              Array.from({ length: Math.ceil((b.w - 30) / 26) }, (_, col) => b.x + 14 + col * 26).map((wx) => (
                <rect key={`${wx}-${wy}`} x={wx} y={wy} width={11} height={14} rx={2} fill={(wx + wy + i) % 4 ? '#3a3160' : '#ffd27a'} />
              )),
            )}
          </g>
        ))}
        <rect x={30} y={166} width={36} height={30} rx={4} fill="#4a2f36" stroke={IRON} strokeWidth={2} strokeLinejoin="round" />
        <line x1={36} y1={196} x2={36} y2={204} stroke={IRON} strokeWidth={3} strokeLinecap="round" />
        <line x1={60} y1={196} x2={60} y2={204} stroke={IRON} strokeWidth={3} strokeLinecap="round" />
        <line x1={700} y1={208} x2={700} y2={170} stroke={IRON} strokeWidth={3} strokeLinecap="round" />
        <line x1={690} y1={180} x2={710} y2={180} stroke={IRON} strokeWidth={2} strokeLinecap="round" />
        <line x1={150} y1={0} x2={150} y2={54} stroke={ROPE} strokeWidth={2.4} strokeLinecap="round" />
        <HookShape x={150} y={54} big={false} />
        <Cast name="hooksley" x={138} y={64} pose={1} bob />
        {words.map((word, i) => {
          const hx = xs[i]!;
          const locked = s!.choice === i;
          return (
            <g key={word}>
              <line x1={hx} y1={0} x2={hx} y2={64} stroke={ROPE} strokeWidth={2.4} strokeLinecap="round" />
              <HookShape x={hx} y={64} big />
              <line x1={hx - 12} y1={84} x2={hx} y2={112} stroke={ROPE} strokeWidth={1.6} strokeLinecap="round" />
              <line x1={hx - 12} y1={84} x2={hx - 24} y2={112} stroke={ROPE} strokeWidth={1.6} strokeLinecap="round" />
              <Word
                cx={hx - 12}
                cy={140}
                text={word}
                at={locked ? s!.typed : -1}
                size={size}
                ink="#2a2350"
                label={{ bg: '#fff4dc', edge: locked ? '#ffd166' : IRON, w: locked ? 5 : 2.4, pad: 14 }}
              />
            </g>
          );
        })}
      </>
    );
  },
};

