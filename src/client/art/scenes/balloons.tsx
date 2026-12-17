import { Cast } from '../Cast';
import { Cloud, Word } from '../parts';
import { OL, f } from '../ink';
import type { Scene, SceneProps } from '../Stage';
import { DROPS, caught, falling, spawnedAt, type WordDrops } from '../../../shared/games/word-drops';

const BALLOONS = ['#e85d5d', '#f2c14e', '#5bbcf0', '#8fd16a', '#c38be8', '#ff9f5a'];
const ACCENT = '#3f4fd8';
const FENCE_EDGE = '#b98a54';
const LETTER = 22;
const CELL = LETTER * 0.602;

/**
 * Where a word's balloon sits, from the same left and top percentages the game's own board used for it: the
 * column is 8, 40 or 72 percent across, and the top runs from 0 to 85 percent as it falls.
 */
export function placeBalloon(state: WordDrops, index: number, at: number) {
  const left = 8 + (index % 3) * 32;
  const top = ((at - spawnedAt(state, index)) / state.fall) * 85;
  const rx = Math.max(46, (state.words[index]!.length * CELL) / 2 + 20);
  return { cx: 200 + (left / 100) * 420 + rx, cy: 44 + (top / 85) * 170, rx };
}

function Balloon({ state, index, at }: { state: WordDrops; index: number; at: number }) {
  const { cx, cy, rx } = placeBalloon(state, index, at);
  const colour = BALLOONS[index % BALLOONS.length]!;
  const locked = state.locked === index;
  return (
    <g data-balloon={index}>
      <path
        d={`M${f(cx)} ${f(cy + 32)} q -10 22 4 40 q 12 14 0 30`}
        fill="none"
        stroke="#5a4630"
        strokeWidth={1.6}
      />
      <ellipse
        cx={f(cx)}
        cy={f(cy)}
        rx={f(rx)}
        ry={32}
        fill={colour}
        stroke={locked ? ACCENT : OL}
        strokeWidth={locked ? 5 : 2.4}
        strokeLinejoin="round"
      />
      <ellipse cx={f(cx - rx * 0.45)} cy={f(cy - 14)} rx={f(rx * 0.22)} ry={7} fill="#ffffff" opacity={0.55} />
      <path
        d={`M${f(cx - 6)} ${f(cy + 38)} l6 -7 l6 7 z`}
        fill={colour}
        stroke={OL}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Word cx={cx} cy={cy + 8} text={state.words[index]!} at={locked ? state.typed : undefined} size={LETTER} />
    </g>
  );
}

function label({ state, at }: SceneProps) {
  const garden = 'The garden: an oak with a rope swing, a fence, and the badgers Sorrel and Teasel reaching up';
  if (!state) return `${garden}. Balloons with words will fall when the round starts.`;
  const drops = state as WordDrops;
  const air = falling(drops, at).length;
  return `${garden}. ${air} ${air === 1 ? 'balloon' : 'balloons'} falling, ${caught(drops)} of ${DROPS} caught.`;
}

function draw({ state, at }: SceneProps) {
  const drops = state as WordDrops | null;
  return (
    <>
      <defs>
        <linearGradient id="balloons-sky" x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor="#a8dcfb" />
          <stop offset={1} stopColor="#e6f6ff" />
        </linearGradient>
      </defs>
      <rect width={750} height={300} fill="url(#balloons-sky)" />
      <Cloud x={260} y={40} />
      <Cloud x={560} y={26} scale={0.8} />
      {Array.from({ length: 21 }, (_, i) => {
        const x = 150 + i * 30;
        return (
          <path
            key={x}
            d={`M${x} 252 L${x} 196 L${x + 12} 186 L${x + 24} 196 L${x + 24} 252 Z`}
            fill="#ecd2a4"
            stroke={FENCE_EDGE}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        );
      })}
      {[206, 234].map((y) => (
        <rect key={y} x={140} y={y} width={620} height={10} rx={2} fill="#d9b47a" stroke={FENCE_EDGE} strokeWidth={1.6} strokeLinejoin="round" />
      ))}
      <rect y={248} width={750} height={52} fill="#8cc46c" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={i * 90} y={248} width={45} height={52} fill="#97cd76" />
      ))}
      <g aria-hidden="true">
        <path d="M56 252 L66 120 L92 120 L104 252 Z" fill="#7a5232" stroke="#4a2e12" strokeWidth={2.6} strokeLinejoin="round" />
        <path d="M80 170 q24 -14 40 -40" fill="none" stroke="#7a5232" strokeWidth={9} strokeLinecap="round" />
        {(
          [
            [78, 70, 58, '#4f9a3e'],
            [30, 100, 40, '#5fae48'],
            [132, 96, 44, '#5fae48'],
            [86, 30, 40, '#6cbc52'],
            [150, 50, 30, '#6cbc52'],
          ] as const
        ).map(([cx, cy, r, fill]) => (
          <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={r} fill={fill} />
        ))}
        <rect x={40} y={150} width={4} height={50} rx={1} fill="#c9a777" />
        <rect x={80} y={150} width={4} height={50} rx={1} fill="#c9a777" />
        <rect x={34} y={198} width={56} height={9} rx={3} fill="#e8c896" stroke="#a5743f" strokeWidth={1.8} strokeLinejoin="round" />
        {(
          [
            [200, 266, '#ff8fb8'],
            [226, 272, '#ffd166'],
            [252, 266, '#c38be8'],
            [278, 272, '#ff8fb8'],
          ] as const
        ).map(([x, y, fill]) => (
          <g key={x}>
            <line x1={x} y1={y + 14} x2={x} y2={y} stroke="#3f7f3a" strokeWidth={2} strokeLinecap="round" />
            <circle cx={x} cy={y} r={6} fill={fill} stroke={OL} strokeWidth={1.4} />
          </g>
        ))}
      </g>
      <Cast name="sorrel" x={668} y={298} scale={1.08} />
      <Cast name="teasel" x={580} y={298} scale={1.05} pose />
      {drops && falling(drops, at).map((index) => <Balloon key={index} state={drops} index={index} at={at} />)}
    </>
  );
}

/** The garden for Backyard Balloons, ported from the approved mock-up. */
export const balloonsScene: Scene = { label, draw };
