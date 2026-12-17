import { HEARTS, type CarefulClimb } from '../../../shared/games/careful-climb';
import { Cast } from '../Cast';
import { Cloud, Heart } from '../parts';
import { f } from '../ink';
import type { Scene, SceneProps } from '../Stage';

const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const X0 = 100;
const X1 = 660;
const Y0 = 232;
const Y1 = 84;
const WIDTH = 86;

/** Where the round stands. On the ready screen no key has been pressed, so Hopley waits on the first island. */
function standing({ round, state }: SceneProps) {
  const climb = state as CarefulClimb | null;
  const lines = climb?.lines.length ?? 3 + round.level;
  return { lines, line: climb?.line ?? 0, hearts: climb?.hearts ?? HEARTS };
}

function Island({ x, y, number }: { x: number; y: number; number: number }) {
  const left = x - WIDTH / 2;
  const right = x + WIDTH / 2;
  return (
    <g>
      <path
        d={`M${f(left)} ${y} Q ${f(left + 6)} ${f(y + 34)} ${f(x)} ${f(y + 44)} Q ${f(right - 6)} ${f(y + 34)} ${f(right)} ${y} Z`}
        fill="#a0673a"
        stroke="#5a3418"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <g stroke="#5a3418" strokeWidth={1.6} strokeLinecap="round">
        <line x1={f(x - 10)} y1={f(y + 30)} x2={f(x - 14)} y2={f(y + 44)} />
        <line x1={f(x + 8)} y1={f(y + 34)} x2={f(x + 12)} y2={f(y + 46)} />
      </g>
      <rect x={f(left - 4)} y={f(y - 10)} width={f(WIDTH + 8)} height={16} rx={8} fill="#5cc46a" stroke="#2f7a3a" strokeWidth={2.4} />
      <text x={f(x)} y={f(y + 22)} fontSize={14} fill="#fff3e0" fontFamily={SANS} fontWeight={700} textAnchor="middle">
        {number}
      </text>
    </g>
  );
}

function Flag({ x, y }: { x: number; y: number }) {
  return (
    <g data-mark="flag">
      <line x1={f(x + 28)} y1={f(y - 10)} x2={f(x + 28)} y2={f(y - 42)} stroke="#5a3418" strokeWidth={2.4} strokeLinecap="round" />
      <path d={`M${f(x + 28)} ${f(y - 42)} l18 6 l-18 6 z`} fill="#3fa9f5" stroke="#1d5f8f" strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
}

function Seed({ x, y }: { x: number; y: number }) {
  return (
    <g data-mark="seed" transform={`translate(${f(x + 24)} ${f(y - 12)})`}>
      <path d="M0 0 C -7 -6 -6 -14 0 -18 C 6 -14 7 -6 0 0 Z" fill="#f2b134" stroke="#8a5a14" strokeWidth={1.8} strokeLinejoin="round" />
    </g>
  );
}

export const jumpScene: Scene = {
  label: (props) => {
    const { lines, line, hearts } = standing(props);
    return `Jump Run: ${lines} floating islands rising to the right. Hopley the kangaroo stands on island ${line + 1} with ${hearts} of ${HEARTS} hearts. ${line} ${line === 1 ? 'island has a flag' : 'islands have flags'}.`;
  },
  draw: (props) => {
    const { lines, line, hearts } = standing(props);
    return (
      <>
        <defs>
          <linearGradient id="jp-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cc8f2" />
            <stop offset="1" stopColor="#dff3ff" />
          </linearGradient>
        </defs>
        <rect width={750} height={300} fill="url(#jp-sky)" />
        <Cloud x={90} y={60} scale={1.1} />
        <Cloud x={330} y={34} scale={0.8} />
        <Cloud x={640} y={190} scale={1.2} opacity={0.7} />
        <path d="M0 300 L0 262 Q 120 232 240 258 T 480 250 T 750 244 L750 300 Z" fill="#bfe6f7" />
        <path d="M0 300 L0 280 Q 160 262 330 282 T 750 274 L750 300 Z" fill="#a8dcf2" />
        {Array.from({ length: lines }, (_, k) => {
          const along = lines === 1 ? 0.5 : k / (lines - 1);
          const x = X0 + (X1 - X0) * along;
          const y = Y0 + (Y1 - Y0) * along;
          return (
            <g key={k}>
              <Island x={x} y={y} number={k + 1} />
              {k < line && <Flag x={x} y={y} />}
              {k > line && <Seed x={x} y={y} />}
              {k === line && (
                <>
                  <Cast name="hopley" x={x - 6} y={y - 8} scale={0.78} bob />
                  {Array.from({ length: HEARTS }, (_, h) => (
                    <Heart key={h} x={x - 24 + h * 24} y={y - 112} scale={0.95} full={h < hearts} />
                  ))}
                </>
              )}
            </g>
          );
        })}
      </>
    );
  },
};
