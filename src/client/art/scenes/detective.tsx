import type { CodeLock } from '../../../shared/games/code-lock';
import { Cast } from '../Cast';
import { f } from '../ink';
import { Glow } from '../parts';
import type { Scene, SceneProps } from '../Stage';

const NIGHT = '#0f1b2c';
const GOLD = '#c9a24a';
const LAMP = '#f0c36a';
const HOUSES = ['#2f4a5a', '#3b3a5a', '#4a3a3a', '#2f4a44', '#3d4560'];
const STARS: [number, number][] = [[80, 30], [210, 18], [400, 40], [520, 24], [600, 70]];
const LAMP_REFLECTIONS: [number, string][] = [[120, LAMP], [420, LAMP], [640, '#f3ead7']];

/** The bridge rail is one quadratic curve; a padlock sits at a fraction t along it. */
function along(t: number, from: number, mid: number, to: number) {
  return (1 - t) * (1 - t) * from + 2 * (1 - t) * t * mid + t * t * to;
}

function houses() {
  const out: { x: number; w: number; top: number; fill: string; windows: { x: number; y: number; lit: boolean }[] }[] = [];
  for (let x = 0, k = 0; x < 750; k++) {
    const w = 64 + (k % 3) * 10;
    const h = 120 + ((k * 37) % 50);
    const top = 226 - h;
    const windows = [];
    for (let y = top + 14; y < 210; y += 30) for (let wx = x + 12; wx < x + w - 14; wx += 22) windows.push({ x: wx, y, lit: (wx + y) % 3 !== 0 });
    out.push({ x, w, top, fill: HOUSES[k % HOUSES.length]!, windows });
    x += w;
  }
  return out;
}
const TOWN = houses();

function Padlock({ x, y, open, current }: { x: number; y: number; open: boolean; current: boolean }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)}) scale(${current ? 1.5 : 1})`} data-lock={open ? 'open' : current ? 'current' : 'shut'}>
      {current && <circle cx={0} cy={6} r={15} fill="none" stroke="#e0b84f" strokeWidth={2.4} />}
      <path
        d={open ? 'M-5 4 L-5 -6 Q 0 -13 5 -6 L5 -1' : 'M-5 4 L-5 -3 Q 0 -10 5 -3 L5 4'}
        fill="none"
        stroke="#1d1d1d"
        strokeWidth={2.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect x={-8} y={4} width={16} height={13} rx={3} fill={open ? '#e0b84f' : '#a5a29a'} stroke="#1d1d1d" strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx={0} cy={10} r={1.8} fill="#1d1d1d" />
    </g>
  );
}

/** What a person who cannot see the canal needs: the world, the lock the code belongs to and how many are open. */
export function detectiveLabel({ state }: SceneProps): string {
  const lock = state as CodeLock | null;
  const total = lock?.codes.length ?? 10;
  const index = lock?.index ?? 0;
  const place = 'City Detective: a canal town at night, Ottley the owl and Inkly the hummingbird at a bridge with a padlock for each code';
  if (index >= total) return `${place}. All ${total} locks open.`;
  return `${place}. Lock ${index + 1} of ${total}, ${index} open.`;
}

function draw({ state }: SceneProps) {
  const lock = state as CodeLock | null;
  const total = lock?.codes.length ?? 10;
  const index = lock?.index ?? 0;
  return (
    <>
      <defs>
        <linearGradient id="dt-sky" x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor={NIGHT} />
          <stop offset={1} stopColor="#2a4064" />
        </linearGradient>
        <Glow id="dt-lamp" color={LAMP} />
      </defs>
      <rect width={750} height={300} fill="url(#dt-sky)" />
      <circle cx={668} cy={46} r={22} fill="#f3ead7" />
      {STARS.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={1.5} fill="#f3ead7" />
      ))}
      {TOWN.map((house) => (
        <g key={house.x}>
          <path
            d={`M${house.x} 226 L${house.x} ${house.top} L${house.x + house.w / 2} ${house.top - 26} L${house.x + house.w} ${house.top} L${house.x + house.w} 226 Z`}
            fill={house.fill}
            stroke={NIGHT}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {house.windows.map((win) => (
            <rect key={`${win.x}-${win.y}`} x={win.x} y={win.y} width={12} height={16} rx={2} fill={win.lit ? LAMP : '#1d2a40'} />
          ))}
        </g>
      ))}
      <rect y={226} width={750} height={16} fill="#4a4a55" stroke={NIGHT} strokeWidth={1.6} />
      <rect y={242} width={750} height={58} fill={NIGHT} />
      {LAMP_REFLECTIONS.map(([x, color]) => (
        <g key={x} stroke={color} strokeWidth={2} strokeLinecap="round">
          <line x1={x - 10} y1={256} x2={x + 10} y2={256} opacity={0.5} />
          <line x1={x - 18} y1={270} x2={x + 18} y2={270} opacity={0.3} />
        </g>
      ))}
      <path d="M196 244 Q 400 166 604 244 L604 262 L572 262 Q 400 200 228 262 L196 262 Z" fill="#6e6656" stroke="#1d1d1d" strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M228 262 Q 400 200 572 262" fill="none" stroke="#4a4436" strokeWidth={1.6} />
      {Array.from({ length: 9 }, (_, step) => {
        const t = step / 8;
        return (
          <line
            key={step}
            x1={along(t, 212, 400, 588)}
            y1={along(t, 208, 126, 208)}
            x2={along(t, 212, 400, 588)}
            y2={along(t, 244, 166, 244) + 4}
            stroke="#4a4436"
            strokeWidth={3}
            strokeLinecap="round"
          />
        );
      })}
      <path d="M212 208 Q 400 126 588 208" fill="none" stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
      {Array.from({ length: total }, (_, i) => {
        const t = (i + 0.5) / total;
        return <Padlock key={i} x={along(t, 212, 400, 588)} y={along(t, 210, 128, 210)} open={i < index} current={i === index} />;
      })}
      <rect x={612} y={150} width={6} height={78} rx={2} fill="#1d1d1d" />
      <circle cx={615} cy={146} r={34} fill="url(#dt-lamp)" />
      <rect x={604} y={136} width={22} height={18} rx={4} fill={LAMP} stroke="#1d1d1d" strokeWidth={2} strokeLinejoin="round" />
      <Cast name="ottley" x={104} y={230} scale={1.2} pose />
      <Cast name="inkly" x={200} y={112} scale={1.15} pose={0.4} bob />
      <g>
        <rect x={258} y={22} width={150} height={32} rx={8} fill="#f3ead7" stroke="#1d1d1d" strokeWidth={2} strokeLinejoin="round" />
        <text x={333} y={44} fontSize={16} fill="#1d1d1d" fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif" fontWeight={700} textAnchor="middle" data-plaque="">
          {`Lock ${Math.min(index + 1, total)} of ${total}`}
        </text>
      </g>
    </>
  );
}

export const detective: Scene = { label: detectiveLabel, draw };
