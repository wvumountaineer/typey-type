import { f, g } from './ink';
import * as cast from './characters';

/** What each character's drawing takes beyond where to put it: a pose, in that drawing's own meaning. */
const DRAW = {
  nimbet: () => cast.nimbet(),
  sunpip: () => cast.sunpip(),
  splosh: () => cast.splosh(),
  /** Reach 0 to 1: how far the free arm stretches toward the next hook. */
  hooksley: (pose?: number | boolean) => cast.hooksley(typeof pose === 'number' ? pose : undefined),
  hopley: () => cast.hopley(),
  nubbin: () => cast.nubbin(),
  sorrel: () => cast.sorrel(),
  /** True: both arms reach up. */
  teasel: (pose?: number | boolean) => cast.teasel(pose === true),
  /** True: holding the ladle. */
  ladle: (pose?: number | boolean) => cast.ladle(pose === true),
  woolsey: () => cast.woolsey(),
  clatter: () => cast.clatter(),
  sockling: () => cast.sockling(),
  /** True: holding the magnifier. */
  ottley: (pose?: number | boolean) => cast.ottley(pose === true),
  /** Wing beat 0 to 1. */
  inkly: (pose?: number | boolean) => cast.inkly(typeof pose === 'number' ? pose : undefined),
};

export type CastName = keyof typeof DRAW;
export const CAST_NAMES = Object.keys(DRAW) as CastName[];

/** The markup of a character, positioned like the scenes place it: origin at the feet, then scaled. */
export function castMarkup(name: CastName, x: number, y: number, scale = 1, flip = false, pose?: number | boolean) {
  return g(x, y, scale, DRAW[name](pose), flip);
}

/**
 * One of the 14 characters inside a scene's <svg>. The markup comes from this app's own drawing code and never from
 * a player or the network, so it is set as markup rather than rebuilt element by element.
 */
export function Cast({
  name,
  x,
  y,
  scale = 1,
  flip = false,
  pose,
  bob = false,
}: {
  name: CastName;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  pose?: number | boolean;
  /** A small bounce that stops under reduced motion. */
  bob?: boolean;
}) {
  return (
    <g transform={`translate(${f(x)} ${f(y)})`}>
      <g className={bob ? 'art-bob' : undefined} dangerouslySetInnerHTML={{ __html: g(0, 0, scale, DRAW[name](pose), flip) }} />
    </g>
  );
}
