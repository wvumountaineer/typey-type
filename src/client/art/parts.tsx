import { OL, f } from './ink';

const MONO = "ui-monospace, Menlo, Consolas, monospace";
const ACCENT = '#3f4fd8';
const DONE = '#17703d';

/**
 * A word as the games type it: letters done are green and the next one sits on a lit block. The scene's own colours
 * stay put in both page themes, so these are plain colours and not the page's variables.
 */
export function Word({
  cx,
  cy,
  text,
  at,
  size,
  ink = '#1c2033',
  label,
  drop = 0,
}: {
  cx: number;
  cy: number;
  text: string;
  /** How many letters are typed; leave out to mark nothing. */
  at?: number;
  size: number;
  ink?: string;
  /** A card behind the word. */
  label?: { pad?: number; rx?: number; bg?: string; edge?: string; w?: number };
  /** Extra height of the lit block below the baseline, for big letters whose tails (g, j, p, q, y) would leave it. */
  drop?: number;
}) {
  const cell = size * 0.602;
  const left = cx - (text.length * cell) / 2;
  const pad = label?.pad ?? 12;
  return (
    <g>
      {label && (
        <rect
          x={f(left - pad)}
          y={f(cy - size * 0.95)}
          width={f(text.length * cell + pad * 2)}
          height={f(size * 1.45)}
          rx={label.rx ?? 10}
          fill={label.bg ?? '#ffffff'}
          stroke={label.edge ?? OL}
          strokeWidth={label.w ?? 2.4}
          strokeLinejoin="round"
        />
      )}
      {[...text].map((letter, index) => {
        const next = index === at;
        const fill = next ? '#ffffff' : at !== undefined && index < at ? DONE : ink;
        return (
          <g key={index}>
            {next && (
              <rect data-mark="next" x={f(left + index * cell - 1)} y={f(cy - size * 0.8)} width={f(cell + 2)} height={f(size * 1.06 + drop)} rx={3} fill={ACCENT} />
            )}
            {letter !== ' ' && (
              <text
                data-mark={at !== undefined && index < at ? 'typed' : undefined}
                x={f(left + index * cell + cell / 2)}
                y={f(cy)}
                fontSize={size}
                fill={fill}
                fontFamily={MONO}
                fontWeight={600}
                textAnchor="middle"
              >
                {letter}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** A soft round glow, used as fill="url(#id)". The id must be unique on the page. */
export function Glow({ id, color }: { id: string; color: string }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor={color} stopOpacity={0.85} />
      <stop offset="1" stopColor={color} stopOpacity={0} />
    </radialGradient>
  );
}

export function Cloud({ x, y, scale = 1, color = '#ffffff', opacity = 0.9 }: { x: number; y: number; scale?: number; color?: string; opacity?: number }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)}) scale(${scale})`} opacity={opacity}>
      <ellipse cx={0} cy={0} rx={34} ry={12} fill={color} />
      <ellipse cx={-14} cy={-8} rx={18} ry={12} fill={color} />
      <ellipse cx={10} cy={-12} rx={20} ry={14} fill={color} />
    </g>
  );
}

export function Heart({ x, y, scale = 1, full = true }: { x: number; y: number; scale?: number; full?: boolean }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)}) scale(${scale})`} data-heart={full ? 'full' : 'empty'}>
      <path
        d="M0 6 C -10 -2 -10 -10 -4 -11 C -1 -11.5 0 -9 0 -7 C 0 -9 1 -11.5 4 -11 C 10 -10 10 -2 0 6 Z"
        fill={full ? '#e5484d' : '#ffffff'}
        stroke={OL}
        strokeWidth={1.8}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </g>
  );
}
