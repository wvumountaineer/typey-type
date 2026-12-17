import { memo, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BASE,
  FINGERS_OF_HAND,
  FINGER_IDS,
  FINGER_OF,
  KEYS,
  PALM,
  PLATE,
  WIDTH,
  fingerLine,
  homeOf,
  kindOf,
  keysFor,
  pressFor,
  reachOf,
  type FingerId,
  type KeyCap,
} from './layout';
import { paletteOf, SETTINGS, TYPEWRITER_MODIFIER, WORLDS, WRONG, type KeyboardSettings, type World, type WorldId } from './worlds';

/** How long a wrong key stays red: a third of a second. */
export const FLASH_MS = 333;

type Point = [number, number];
type Tips = Record<FingerId, Point>;

const FONT = "'Andika', system-ui, sans-serif";
const LETTER_SIZE = 18;

function useStill(): boolean {
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStill(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return still;
}

/** Fingertips that glide to their goals, or jump there when the player asks for less motion. */
function useGlide(goals: Tips, still: boolean): Tips {
  const [tips, setTips] = useState(goals);
  const current = useRef(goals);
  useEffect(() => {
    if (still) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      // Exponential easing with a 70 ms time constant, so the pace does not depend on the frame rate.
      const ease = 1 - Math.exp(-(now - last) / 70);
      last = now;
      let moving = false;
      const next = { ...current.current };
      for (const finger of FINGER_IDS) {
        const [x, y] = current.current[finger];
        const [gx, gy] = goals[finger];
        const near = Math.abs(gx - x) + Math.abs(gy - y) < 0.6;
        next[finger] = near ? [gx, gy] : [x + (gx - x) * ease, y + (gy - y) * ease];
        moving ||= !near;
      }
      current.current = next;
      setTips(next);
      if (moving) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [goals, still]);
  return still ? goals : tips;
}

const rest = (): Tips => Object.fromEntries(FINGER_IDS.map((finger) => [finger, homeOf(finger)])) as Tips;

interface KeyState {
  target: boolean;
  wrong: boolean;
  dim: boolean;
}

function KeyViewBase({
  cap,
  world,
  settings,
  state,
  colour,
}: {
  cap: KeyCap;
  world: World;
  settings: KeyboardSettings;
  state: KeyState;
  colour: string | null;
}) {
  const { target, wrong } = state;
  const round = world.materials.includes('round');
  const roundKey = round && cap.isChar && cap.id !== ' ';
  const lift = world.raised && target ? -3 : 0;
  const [, edge, radius] = world.key;
  let fill = world.rowFill ? world.rowFill[cap.row]! : world.key[0];
  let rim = edge;
  let corner = world.key[2];
  if (round && !roundKey) {
    corner = 9;
    if (cap.id !== ' ') [fill, rim] = [TYPEWRITER_MODIFIER, '#000000'];
  }
  if (target) fill = world.target[0];
  if (wrong) fill = WRONG.fill;
  const { x, w, h, cx } = cap;
  const y = cap.y + lift;
  const parts: ReactNode[] = [];

  if (target && world.glow) {
    parts.push(
      <rect key="glow" x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={corner + 4} fill={world.target[0]} opacity={0.85} filter="url(#blur)" />,
    );
  }

  if (roundKey) {
    const cy = cap.cy + lift;
    parts.push(
      <circle key="shade" cx={cx} cy={cy + 2.5} r={18.5} fill={world.shade} />,
      <circle key="face" cx={cx} cy={cy} r={18.5} fill={fill} stroke="#8a7f6a" strokeWidth={3} />,
      <circle key="ring" cx={cx} cy={cy} r={14.5} fill="none" stroke={rim} strokeWidth={1} opacity={0.35} />,
    );
    if (colour && settings.keyColour === 'whole' && !target) {
      parts.push(<circle key="whole" cx={cx} cy={cy} r={17} fill={colour} opacity={0.38} />);
    } else if (colour && settings.keyColour === 'strip') {
      parts.push(<rect key="strip" x={cx - 9} y={cy + 9.5} width={18} height={4} rx={2} fill={colour} />);
    }
    if (target) parts.push(<circle key="halo" cx={cx} cy={cy} r={22.5} fill="none" stroke="#ffffff" strokeWidth={3} />);
  } else {
    parts.push(
      <rect key="shade" x={x} y={cap.y + (world.raised ? 4 : 2.5)} width={w} height={h} rx={corner} fill={world.shade} />,
      <rect key="face" x={x} y={y} width={w} height={h} rx={corner} fill={fill} stroke={rim} strokeWidth={1.5} />,
    );
    const has = (material: string) => (world.materials as string[]).includes(material);
    if (has('grass') && !wrong) {
      parts.push(
        <rect key="grass" x={x} y={y} width={w} height={10} rx={Math.min(radius, 6)} fill="#6cc04a" />,
        <rect key="grass2" x={x} y={y + 6} width={w} height={4} fill="#6cc04a" />,
        <path key="grass3" d={`M${x + 4} ${y + 10} q 4 4 8 0 q 4 4 8 0`} fill="#6cc04a" />,
      );
    }
    if (has('ridge') && !target) parts.push(<rect key="ridge" x={x + 1} y={y + 1} width={w - 2} height={3} rx={1.5} fill="#51618f" />);
    if (has('sketch')) {
      parts.push(<rect key="sketch" x={x + 1.6} y={y - 1.4} width={w} height={h} rx={corner} fill="none" stroke={rim} strokeWidth={1} opacity={0.45} />);
    }
    if (has('stitch')) {
      parts.push(
        <rect key="stitch" x={x + 3.5} y={y + 3.5} width={w - 7} height={h - 7} rx={Math.max(2, corner - 3)} fill="none" stroke="#9a6a58" strokeWidth={1.2} strokeDasharray="3 2.5" opacity={0.8} />,
      );
    }
    if (has('bubble')) parts.push(<ellipse key="bubble" cx={x + 11} cy={y + 9} rx={6} ry={3.2} fill="#ffffff" opacity={0.75} />);
    if (has('grain') && !target) {
      parts.push(
        <path key="grain" d={`M${x + 4} ${y + 12} q ${w / 2 - 4} -3 ${w - 8} 1 M${x + 6} ${y + 27} q ${w / 2 - 6} 3 ${w - 12} -1`} fill="none" stroke="#c9a777" strokeWidth={1} opacity={0.8} />,
      );
    }
    if (has('clay') && !target) {
      parts.push(<ellipse key="clay" cx={x + 0.32 * w} cy={y + 8} rx={Math.min(14, 0.2 * w)} ry={3} fill="#ffffff" opacity={0.16} />);
    }
    if (world.raised && target) {
      parts.push(<rect key="lift" x={x - 2} y={y - 2} width={w + 4} height={h + 4} rx={corner + 2} fill="none" stroke="#ffffff" strokeWidth={3} />);
    }
    if (colour && settings.keyColour === 'whole' && !target) {
      parts.push(<rect key="whole" x={x} y={y} width={w} height={h} rx={corner} fill={colour} opacity={0.38} />);
    } else if (colour && settings.keyColour === 'strip') {
      parts.push(<rect key="strip" x={x + 5} y={y + h - 8} width={w - 10} height={5} rx={2.5} fill={colour} />);
    }
  }

  if (!cap.isChar && cap.label) {
    parts.push(
      <text key="name" x={x + 7} y={y + h - 10} fontFamily={FONT} fontWeight={700} fontSize={12} fill={target ? world.target[1] : world.mod}>
        {cap.label}
      </text>,
    );
  }

  return (
    <g
      data-key={cap.id}
      data-target={target ? 'true' : undefined}
      data-wrong={wrong ? 'true' : undefined}
      opacity={state.dim && !target && !wrong ? 0.38 : 1}
    >
      {parts}
    </g>
  );
}

const KeyView = memo(KeyViewBase);

/** Letters sit above the hands, with a halo of the key's own colour, so a glove never hides one. */
function LetterBase({ cap, world, settings, state }: { cap: KeyCap; world: World; settings: KeyboardSettings; state: KeyState }) {
  if (!cap.isChar || cap.id === ' ') return null;
  const lift = world.raised && state.target ? -3 : 0;
  const ink = state.wrong ? WRONG.letter : state.target ? world.target[1] : world.text;
  const halo = state.wrong ? WRONG.fill : state.target ? world.target[0] : world.rowFill ? world.rowFill[cap.row]! : world.key[0];
  const letter = settings.letterCase === 'caps' ? cap.id.toUpperCase() : cap.id;
  return (
    <text
      x={cap.cx}
      y={cap.cy + lift + 0.36 * LETTER_SIZE - 0.5}
      textAnchor="middle"
      fontFamily={FONT}
      fontWeight={700}
      fontSize={LETTER_SIZE}
      fill={ink}
      stroke={halo}
      strokeWidth={4}
      strokeLinejoin="round"
      paintOrder="stroke"
      opacity={state.dim && !state.target && !state.wrong ? 0.38 : 1}
      data-letter={cap.id}
    >
      {letter}
    </text>
  );
}

const Letter = memo(LetterBase);

function Hands({
  world,
  settings,
  tips,
  active,
  outline,
}: {
  world: World;
  settings: KeyboardSettings;
  tips: Tips;
  active: FingerId[];
  outline: string;
}) {
  const palette = paletteOf(world, settings);
  const opacity = settings.handOpacityPct / 100;
  const shape = (hand: 'left' | 'right', colour: string) => {
    const palm = (hand === 'left' ? PALM.left : PALM.right).map(([x, y]) => `${x} ${y}`).join(' L');
    return (
      <>
        <path d={`M${palm} Z`} fill={colour} stroke={colour} strokeWidth={26} strokeLinejoin="round" />
        {FINGERS_OF_HAND[hand].map((finger) => (
          <line
            key={finger}
            x1={BASE[finger][0]}
            y1={BASE[finger][1]}
            x2={tips[finger][0]}
            y2={tips[finger][1]}
            stroke={colour}
            strokeWidth={WIDTH[finger]}
            strokeLinecap="round"
          />
        ))}
      </>
    );
  };
  const wrist = (hand: 'left' | 'right') => {
    const palm = hand === 'left' ? PALM.left : PALM.right;
    const from = Math.min(palm[6]![0], palm[5]![0]) - 8;
    const to = Math.max(palm[6]![0], palm[5]![0]) + 8;
    const seams = hand === 'left' ? 225 : 456;
    return (
      <>
        <line x1={from} y1={518} x2={to} y2={518} stroke={world.glove} strokeWidth={3} opacity={opacity} />
        {[-20, 0, 20].map((shift) => (
          <path key={shift} d={`M${seams + shift} 452 q 3 18 0 34`} fill="none" stroke={world.glove} strokeWidth={2.5} strokeLinecap="round" opacity={0.8 * opacity} />
        ))}
      </>
    );
  };
  return (
    <g pointerEvents="none" data-hands="">
      {(['left', 'right'] as const).map((hand) => (
        <g key={hand}>
          <g opacity={opacity}>{shape(hand, '#ffffff')}</g>
          {wrist(hand)}
        </g>
      ))}
      {active.map((finger) => {
        const colour = palette[kindOf(finger)];
        const props = { x1: BASE[finger][0], y1: BASE[finger][1], x2: tips[finger][0], y2: tips[finger][1], strokeLinecap: 'round' as const };
        return (
          <g key={finger} data-glow={finger}>
            <line {...props} stroke={colour} strokeWidth={WIDTH[finger] + 14} opacity={0.32} />
            <line {...props} stroke={colour} strokeWidth={WIDTH[finger]} opacity={0.6} />
          </g>
        );
      })}
      {FINGER_IDS.map((finger) => (
        <circle
          key={finger}
          data-tip={finger}
          cx={tips[finger][0]}
          cy={tips[finger][1]}
          r={WIDTH[finger] / 2 - 1.5}
          fill={palette[kindOf(finger)]}
          opacity={0.95}
        />
      ))}
      {(['left', 'right'] as const).map((hand) => (
        <g key={hand} filter={`url(#${outline})`} opacity={0.95}>
          {shape(hand, '#000000')}
        </g>
      ))}
    </g>
  );
}

export interface KeyboardProps {
  world: WorldId;
  /** Every key the round has taught; the rest are dimmed. */
  taught: string;
  /** The character to type next, or null while the hands rest. */
  next: string | null;
  /** A key to show wrong right now. */
  wrongKey: string | null;
  settings?: KeyboardSettings;
}

function KeyboardView({ world: id, taught, next, wrongKey, settings = SETTINGS }: KeyboardProps) {
  const world = WORLDS[id];
  const palette = paletteOf(world, settings);
  const ids = useId().replace(/:/g, '');
  const outline = `${ids}-outline`;
  const press = useMemo(() => (next === null ? null : pressFor(next)), [next]);
  const still = useStill();

  const goals = useMemo(() => {
    const tips = rest();
    if (press) tips[press.finger] = reachOf(press.finger, press.key);
    if (press?.shift) tips[press.shift.finger] = reachOf(press.shift.finger, press.shift.key);
    return tips;
  }, [press]);
  const tips = useGlide(goals, still);

  const active: FingerId[] = press ? [press.finger, ...(press.shift ? [press.shift.finger] : [])] : [];
  const keys = useMemo(() => {
    const open = keysFor(taught);
    const lit = new Set([press?.key, press?.shift?.key]);
    return KEYS.map((cap) => {
      const state: KeyState = {
        target: lit.has(cap.id),
        wrong: wrongKey === cap.id,
        dim: settings.otherKeys === 'dim' && !open.has(cap.id),
      };
      const finger = FINGER_OF[cap.id];
      return { cap, state, colour: finger ? palette[kindOf(finger)] : null };
    });
  }, [press, wrongKey, taught, settings, palette]);

  const chips = active.map((finger) => palette[kindOf(finger)]);
  return (
    <figure className="keyboard" data-world={id}>
      <svg viewBox="0 184 750 380" width="100%" aria-hidden="true" focusable="false" data-testid="keyboard">
        <defs>
          <filter id="blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <filter id={outline} filterUnits="userSpaceOnUse" x={0} y={184} width={750} height={380}>
            <feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="grown" />
            <feComposite in="grown" in2="SourceAlpha" operator="out" result="ring" />
            <feFlood floodColor={world.glove} />
            <feComposite in2="ring" operator="in" />
          </filter>
        </defs>
        <rect x={0} y={184} width={750} height={380} rx={14} fill={world.floor} />
        <rect x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} rx={world.plate[2]} fill={world.plate[0]} stroke={world.plate[1]} strokeWidth={2} />
        {world.materials.includes('stitch') && (
          <rect x={25} y={195} width={696} height={236} rx={world.plate[2] - 3} fill="none" stroke="#e9c89a" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.7} />
        )}
        {keys.map(({ cap, state, colour }) => (
          <KeyView key={cap.id} cap={cap} world={world} settings={settings} state={state} colour={colour} />
        ))}
        <Hands world={world} settings={settings} tips={tips} active={active} outline={outline} />
        {keys.map(({ cap, state }) => (
          <Letter key={cap.id} cap={cap} world={world} settings={settings} state={state} />
        ))}
      </svg>
      <figcaption className="finger-line" role="status" data-testid="finger-line">
        {chips.map((colour, index) => (
          <i key={index} aria-hidden="true" style={{ background: colour }} />
        ))}
        {fingerLine(next)}
      </figcaption>
    </figure>
  );
}

export const Keyboard = memo(KeyboardView);
