import { BLOCKS_TO_BUILD, currentWord, type WordTrain } from '../../../shared/games/word-train';
import { Cast } from '../Cast';
import { beetleBody } from '../characters';
import { f } from '../ink';
import { Glow, Word } from '../parts';
import type { Scene, SceneProps } from '../Stage';

const CART_SLOTS = 3;
const CART_STEP = 108;
const CART_FIRST = 190;
const BLOCK_FILLS = ['#d98a4a', '#c8693a', '#b85a32'];
const CLAY = '#3a2820';
const CLAY_ALT = '#35241c';
const STEEL = '#2a2f36';
const WHEEL = '#3a3f46';

/** Brick rows are offset by half a brick so the wall reads as brickwork; the two clay tones are scattered by a fixed rule. */
const BRICKS: { x: number; y: number; fill: string }[] = [];
for (let row = 0, y = 4; y < 300; y += 30, row += 1) {
  for (let x = row % 2 ? -20 : 0, n = 0; x < 750; x += 52, n += 1) {
    BRICKS.push({ x: x + 3, y: y + 3, fill: (row * 7 + n * 3) % 5 < 2 ? CLAY : CLAY_ALT });
  }
}

const BEETLES: [number, number][] = [[130, 64], [375, 50], [620, 64]];

function Beetle({ x, y, scale }: { x: number; y: number; scale: number }) {
  return <g dangerouslySetInnerHTML={{ __html: beetleBody(x, y, scale) }} />;
}

function view({ state }: SceneProps) {
  const train = state as WordTrain | null;
  return { word: train ? currentWord(train) : '', typed: train?.typed ?? 0, blocks: train?.blocks ?? 0 };
}

function Cart({ index, blocks }: { index: number; blocks: number }) {
  const cx = CART_FIRST + index * CART_STEP;
  return (
    <g data-cart={index}>
      <path d={`M${cx - 48} 214 L${cx + 48} 214 L${cx + 42} 262 L${cx - 42} 262 Z`} fill="#6a7884" stroke={STEEL} strokeWidth={2.6} strokeLinejoin="round" />
      <circle cx={cx - 26} cy={266} r={10} fill={WHEEL} stroke="#1a1d22" strokeWidth={2.2} />
      <circle cx={cx + 26} cy={266} r={10} fill={WHEEL} stroke="#1a1d22" strokeWidth={2.2} />
      {index > 0 && <line x1={cx - 56} y1={246} x2={cx - 48} y2={246} stroke={STEEL} strokeWidth={4} strokeLinecap="round" />}
      {Array.from({ length: CART_SLOTS }, (_, slot) => {
        const n = index * CART_SLOTS + slot;
        const bx = cx - 42 + slot * 28;
        return n < blocks ? (
          <rect key={slot} data-slot="filled" x={f(bx)} y={190} width={26} height={26} rx={8} fill={BLOCK_FILLS[n % 3]} stroke="#4e2410" strokeWidth={2.2} strokeLinejoin="round" />
        ) : (
          <rect key={slot} data-slot="empty" x={f(bx + 2)} y={192} width={22} height={22} rx={7} fill="none" stroke="#f0d2b8" strokeWidth={1.6} strokeDasharray="4 3" opacity={0.6} />
        );
      })}
    </g>
  );
}

function Engine({ x }: { x: number }) {
  return (
    <g>
      <line x1={x - 64} y1={246} x2={x - 50} y2={246} stroke={STEEL} strokeWidth={4} strokeLinecap="round" />
      <rect x={x - 50} y={206} width={92} height={56} rx={10} fill="#4f9a5a" stroke="#23502a" strokeWidth={2.6} strokeLinejoin="round" />
      <rect x={x - 40} y={176} width={40} height={34} rx={6} fill="#5fae68" stroke="#23502a" strokeWidth={2.6} strokeLinejoin="round" />
      <rect x={x + 18} y={186} width={14} height={22} rx={3} fill={WHEEL} stroke="#1a1d22" strokeWidth={2} strokeLinejoin="round" />
      <circle cx={x - 20} cy={193} r={8} fill="#ffe7b0" stroke="#23502a" strokeWidth={1.8} />
      <circle cx={x + 38} cy={232} r={6} fill="url(#mn-glow)" />
      <Beetle x={x + 44} y={230} scale={0.8} />
      <circle cx={x - 26} cy={266} r={11} fill={WHEEL} stroke="#1a1d22" strokeWidth={2.2} />
      <circle cx={x + 22} cy={266} r={11} fill={WHEEL} stroke="#1a1d22" strokeWidth={2.2} />
    </g>
  );
}

/**
 * Tunnel Train: a clay tunnel lit by lantern beetles. Nubbin digs the block carved with the current word; each word
 * typed fills the next slot in the carts behind the green engine.
 */
export const mineScene: Scene = {
  label: (props) => {
    const { word, blocks } = view(props);
    const dug = `${blocks} of ${BLOCKS_TO_BUILD} blocks dug`;
    return word
      ? `Tunnel Train: Nubbin digs a clay block carved with the word ${word}. ${dug}.`
      : `Tunnel Train: Nubbin beside the train in a clay tunnel. ${dug}.`;
  },
  draw: (props) => {
    const { word, typed, blocks } = view(props);
    const carts = Math.ceil(BLOCKS_TO_BUILD / CART_SLOTS);
    const engineX = CART_FIRST + carts * CART_STEP + 4;
    return (
      <>
        <defs>
          <Glow id="mn-glow" color="#ffd35a" />
          <linearGradient id="mn-in" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a2419" />
            <stop offset="1" stopColor="#1f140e" />
          </linearGradient>
        </defs>
        <rect width={750} height={300} fill="#2b1d17" />
        {BRICKS.map((b, i) => (
          <rect key={i} x={b.x} y={b.y} width={46} height={24} rx={10} fill={b.fill} />
        ))}
        <path d="M30 300 L30 120 Q 30 40 160 40 L590 40 Q 720 40 720 120 L720 300 Z" fill="url(#mn-in)" stroke="#5a3a2a" strokeWidth={3} strokeLinejoin="round" />
        {BEETLES.map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={46} fill="url(#mn-glow)" />
            <Beetle x={x} y={y} scale={1.3} />
          </g>
        ))}
        <rect x={232} y={84} width={286} height={62} rx={22} fill="#c8693a" stroke="#4e2410" strokeWidth={3} strokeLinejoin="round" />
        <path d="M250 96 q8 10 0 20 M500 132 q-10 -6 -6 -14" fill="none" stroke="#8a3f1e" strokeWidth={1.6} strokeLinecap="round" />
        {word && <Word cx={375} cy={128} text={word} at={typed} size={34} ink="#3a1e0c" />}
        <line x1={0} y1={276} x2={750} y2={276} stroke="#8a6a4a" strokeWidth={4} strokeLinecap="round" />
        <line x1={0} y1={290} x2={750} y2={290} stroke="#8a6a4a" strokeWidth={4} strokeLinecap="round" />
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x={10 + i * 34} y={272} width={8} height={22} rx={1} fill="#5a3a2a" />
        ))}
        {Array.from({ length: carts }, (_, k) => (
          <Cart key={k} index={k} blocks={blocks} />
        ))}
        <Engine x={engineX} />
        <Cast name="nubbin" x={62} y={270} scale={0.86} bob />
      </>
    );
  },
};
