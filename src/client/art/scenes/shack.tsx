import { visible, type MemoryFlash } from '../../../shared/games/memory-flash';
import { Cast } from '../Cast';
import { fish } from '../characters';
import { e, f, g, line, ol, p, r } from '../ink';
import { Word } from '../parts';
import type { Scene, SceneProps } from '../Stage';

const EDGE = '#0f4450';
const WOOD = '#8b5a3c';
const WOOD_EDGE = '#5e3a22';
const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Markup from this app's own drawing helpers, set inside a scene's <svg>. */
function Raw({ markup }: { markup: string }) {
  return <g dangerouslySetInnerHTML={{ __html: markup }} />;
}

/** The order the front fish calls: its word while the round shows it, otherwise '?'. */
function order({ state, at }: SceneProps) {
  if (!state) return { number: 0, word: '', shown: false, typed: 0 };
  const flash = state as MemoryFlash;
  return { number: flash.index + 1, word: flash.words[flash.index]!, shown: visible(flash, at), typed: flash.typed };
}

export const shack: Scene = {
  label: (props) => {
    const o = order(props);
    const total = (props.state as MemoryFlash | null)?.words.length ?? 10;
    const base = 'Noodle Reef, an undersea noodle stand: Ladle the otter cook behind the counter and a queue of fish.';
    if (!o.number) return `${base} The first order is waiting for you to start.`;
    const order_ = o.shown ? `Its order is ${o.word}, ${o.typed} typed.` : `The order is hidden, ${o.typed} typed.`;
    return `${base} Order ${o.number} of ${total}. ${order_}`;
  },
  draw: (props) => {
    const o = order(props);
    const bubbleWidth = o.shown ? Math.max(90, o.word.length * 30 * 0.602 + 36) : 74;
    const beam = (x: number, w: number) => (
      <path d={`M${x} 0 l ${w} 0 l ${w / 2} 250 l ${-w} 0 Z`} fill="#ffffff" opacity={0.07} />
    );
    const awning = Array.from({ length: 8 }, (_, k) => {
      const ax = 380 + k * 42;
      return (
        <path
          key={k}
          d={`M${ax} 40 L${ax + 42} 40 L${ax + 42} 66 Q ${ax + 21} 80 ${ax} 66 Z`}
          fill={k % 2 ? '#ffffff' : '#2a9d9a'}
          stroke={EDGE}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      );
    });
    const kelp = [30, 56, 736].map((x, i) => (
      <path key={x} d={`M${x} 300 q -14 -50 6 -100 q 16 -40 -4 -96`} fill="none" stroke={i % 2 ? '#2f8a4a' : '#3fa05a'} strokeWidth={10} strokeLinecap="round" />
    ));
    const bubbles = [[150, 60, 5], [176, 30, 3], [340, 80, 4], [700, 120, 5], [690, 90, 3]].map(([x, y, rad]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r={rad} fill="none" stroke="#e6fbff" strokeWidth={1.4} opacity={0.8} />
    ));
    return (
      <>
        <defs>
          <linearGradient id="sh-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3fb0bd" />
            <stop offset="1" stopColor="#14606e" />
          </linearGradient>
        </defs>
        <rect width={750} height={300} fill="url(#sh-sea)" />
        {beam(60, 120)}
        {beam(300, 90)}
        {beam(520, 110)}
        <path d="M0 252 Q 180 238 380 250 T 750 246 L750 300 L0 300 Z" fill="#e7d3a1" stroke="#c9b07a" strokeWidth={2} strokeLinejoin="round" />
        {kelp}
        {bubbles}
        <Raw
          markup={
            r(392, 70, 10, 182, 2, WOOD, ol(2, WOOD_EDGE)) +
            r(698, 70, 10, 182, 2, WOOD, ol(2, WOOD_EDGE))
          }
        />
        <Cast name="ladle" x={556} y={238} scale={1.18} pose />
        {awning}
        <Raw
          markup={
            r(372, 30, 352, 14, 4, WOOD, ol(2, WOOD_EDGE)) +
            [426, 674]
              .map(
                (lx) =>
                  line(lx, 72, lx, 84, WOOD_EDGE, 1.6) +
                  e(lx, 98, 11, 15, '#e86a4a', ol(1.8, '#8a2f1e')) +
                  line(lx - 8, 98, lx + 8, 98, '#8a2f1e', 1.2),
              )
              .join('') +
            r(380, 196, 340, 60, 6, '#c08a5a', ol(2.6, WOOD_EDGE)) +
            r(380, 196, 340, 12, 4, '#d9a877', ol(2, WOOD_EDGE)) +
            p('M462 196 q0 -24 26 -24 q26 0 26 24 Z', '#f3ead7', ol(2.2, EDGE)) +
            p('M476 168 q-6 -10 0 -18 M490 166 q-6 -10 0 -18 M504 168 q-6 -10 0 -18', 'none', ' stroke="#ffffff" stroke-width="2" opacity="0.7" fill="none"') +
            e(620, 196, 30, 8, '#f3ead7', ol(2, EDGE)) +
            p('M590 196 q30 22 60 0', '#f3ead7', ol(2, EDGE)) +
            g(84, 178, 1.1, fish('#ffb84d')) +
            g(150, 214, 1.1, fish('#ff8fb8')) +
            g(270, 150, 1.7, fish('#7ad7ff'))
          }
        />
        <path d="M300 112 l14 -18 l10 6 z" fill="#ffffff" stroke={EDGE} strokeWidth={2.4} strokeLinejoin="round" />
        <rect x={270} y={36} width={f(bubbleWidth)} height={62} rx={24} fill="#ffffff" stroke={EDGE} strokeWidth={2.4} strokeLinejoin="round" />
        {o.shown ? (
          <Word cx={270 + bubbleWidth / 2} cy={78} text={o.word} at={o.typed} size={30} ink={EDGE} />
        ) : (
          <text x={f(270 + bubbleWidth / 2)} y={80} fontSize={34} fill={EDGE} fontFamily={SANS} fontWeight={700} textAnchor="middle">
            ?
          </text>
        )}
      </>
    );
  },
};
