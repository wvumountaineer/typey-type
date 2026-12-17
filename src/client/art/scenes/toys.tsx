import { OL, f } from '../ink';
import { paceAt, PACERS, type PaceRace } from '../../../shared/games/pace-race';
import { Cast, type CastName } from '../Cast';
import { Glow } from '../parts';
import type { Scene, SceneProps } from '../Stage';

const WOOD = '#6b4a33';
const LANES = [152, 200, 248, 296];
const START = 120;
const RUN = 500;

interface Racer {
  name: string;
  who: CastName | 'sunrise';
  scale: number;
  /** Letters of the sentence this racer has covered. */
  gone: number;
}

/** The player and the three pacers, each with how far along the sentence it is. Before the first key all stand at the start. */
export function racers({ state, at }: Pick<SceneProps, 'state' | 'at'>): { racers: Racer[]; length: number } {
  const race = state as PaceRace | null;
  const length = race?.text.length ?? 1;
  const pacers = race ? PACERS.map((wpm) => Math.min(paceAt(wpm, at), length)) : PACERS.map(() => 0);
  const gone = [race?.index ?? 0, ...pacers];
  const who: Racer[] = [
    { name: 'You', who: 'woolsey', scale: 0.56, gone: gone[0]! },
    { name: 'Clatter', who: 'clatter', scale: 0.7, gone: gone[1]! },
    { name: 'Sockling', who: 'sockling', scale: 0.62, gone: gone[2]! },
    { name: 'Sunrise', who: 'sunrise', scale: 1, gone: gone[3]! },
  ];
  return { racers: who, length };
}

/** 1 for the racer furthest along; racers level on progress share a place. */
export const placeOf = (all: Racer[], racer: Racer) => 1 + all.filter((other) => other.gone > racer.gone).length;

const ORDINAL = ['', '1st', '2nd', '3rd', '4th'];

function label(props: SceneProps) {
  const { racers: all } = racers(props);
  const world = 'Toy shop at night: Woolsey, Clatter, Sockling and the sunrise race to the shelf';
  if (!props.state) return `${world}. Ready.`;
  const places = all.map((racer) => `${racer.name} ${ORDINAL[placeOf(all, racer)]}`).join(', ');
  return `${world}. ${places}.`;
}

function Pill({ y, name, place }: { y: number; name: string; place: number | null }) {
  return (
    <g>
      <rect x={8} y={y - 30} width={80} height={22} rx={11} fill={WOOD} opacity={0.85} />
      <text x={18} y={y - 14} fontSize={13} fill="#fff3e0" fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif" fontWeight={700}>
        {name}
      </text>
      {place !== null && (
        <text x={96} y={y - 14} fontSize={11} fill="#fff3e0" fontFamily="ui-monospace, Menlo, Consolas, monospace" fontWeight={600}>
          {ORDINAL[place]}
        </text>
      )}
    </g>
  );
}

function Sunrise({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse cx={f(x)} cy={f(y)} rx={52} ry={18} fill="url(#ty-sun)" />
      <g transform={`translate(${f(x)} ${f(y)}) scale(0.9)`}>
        <circle r={8} fill="#ffe08a" stroke="#c98a2a" strokeWidth={1.6} />
        {Array.from({ length: 8 }, (_, k) => {
          const a = (k * Math.PI) / 4;
          return (
            <line
              key={k}
              x1={f(Math.cos(a) * 11)}
              y1={f(Math.sin(a) * 11)}
              x2={f(Math.cos(a) * 16)}
              y2={f(Math.sin(a) * 16)}
              stroke="#ffe08a"
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </g>
  );
}

function ShelfToys() {
  const edge = { stroke: OL, strokeWidth: 1.6, strokeLinejoin: 'round' as const };
  return (
    <g>
      <circle cx={690} cy={58} r={10} fill="#e5484d" {...edge} />
      <rect x={708} y={50} width={18} height={18} rx={4} fill="#5bbcf0" {...edge} />
      <path d="M676 136 l12 -24 l12 24 z" fill="#f2c14e" {...edge} />
      <rect x={704} y={116} width={26} height={22} rx={4} fill="#7cc47a" {...edge} />
      <circle cx={700} cy={196} r={12} fill="#c38be8" {...edge} />
      <ellipse cx={724} cy={200} rx={9} ry={7} fill="#ff9f5a" {...edge} />
    </g>
  );
}

function ShopFloor(props: SceneProps) {
  const { racers: all, length } = racers(props);
  const started = props.state !== null;
  return (
    <>
      <defs>
        <Glow id="ty-sun" color="#ffe08a" />
      </defs>
      <rect width={750} height={300} fill="#1b2140" />
      {Array.from({ length: 21 }, (_, k) => (
        <rect key={k} x={k * 36} y={0} width={18} height={140} fill="#20284c" />
      ))}
      <rect x={300} y={12} width={170} height={88} rx={6} fill="#0d1230" stroke={WOOD} strokeWidth={5} />
      <line x1={385} y1={14} x2={385} y2={98} stroke={WOOD} strokeWidth={4} />
      <line x1={302} y1={56} x2={468} y2={56} stroke={WOOD} strokeWidth={4} />
      <circle cx={432} cy={34} r={13} fill="#f3ead7" />
      <circle cx={426} cy={30} r={13} fill="#0d1230" />
      {[[330, 30, 1.6], [356, 80, 1.4], [410, 84, 1.6]].map(([x, y, r]) => (
        <circle key={`${x}`} cx={x} cy={y} r={r} fill="#ffffff" />
      ))}
      <rect y={112} width={750} height={188} fill="#b08658" />
      {[112, 160, 208, 256].map((y, i) => (
        <g key={y}>
          <rect y={y} width={750} height={46} fill={i % 2 ? '#a77d50' : '#b8905f'} />
          <line x1={0} y1={y} x2={750} y2={y} stroke="#8f6a42" strokeWidth={1.4} />
        </g>
      ))}
      <rect x={654} y={14} width={92} height={286} rx={4} fill={WOOD} stroke="#3e2a1c" strokeWidth={2.6} />
      {[70, 140, 210].map((y) => (
        <rect key={y} x={660} y={y} width={80} height={8} rx={2} fill="#8a6244" stroke="#3e2a1c" strokeWidth={1.6} />
      ))}
      <ShelfToys />
      <line x1={644} y1={140} x2={644} y2={300} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" strokeDasharray="8 6" opacity={0.8} />
      {all.map((racer, index) => {
        const y = LANES[index]!;
        const x = START + (racer.gone / length) * RUN;
        return (
          <g key={racer.name} data-lane={racer.name}>
            <Pill y={y} name={racer.name} place={started ? placeOf(all, racer) : null} />
            {racer.who === 'sunrise' ? <Sunrise x={x} y={y - 14} /> : <Cast name={racer.who} x={x} y={y - 2} scale={racer.scale} />}
          </g>
        );
      })}
    </>
  );
}

export const toys: Scene = { label, draw: (props) => <ShopFloor {...props} /> };
