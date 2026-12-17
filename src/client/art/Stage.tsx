import type { ReactNode } from 'react';
import type { Round, WorldId } from '../../shared/definitions';
import type { Tally } from '../../shared/games';
import { balloonsScene } from './scenes/balloons';
import { detective } from './scenes/detective';
import { mineScene } from './scenes/mine';
import { sprites } from './scenes/sprites';
import { swingScene } from './scenes/swing';
import { shack } from './scenes/shack';
import { toys } from './scenes/toys';
import { jumpScene } from './scenes/jump';

export interface SceneProps {
  round: Round;
  /** Null on the ready screen, before the first key. */
  state: Tally | null;
  /** Milliseconds since the round started. */
  at: number;
}

export interface Scene {
  /** What a person who cannot see the picture needs: the world and where the round stands. */
  label: (props: SceneProps) => string;
  /** The picture, in a 750 x 300 box. */
  draw: (props: SceneProps) => ReactNode;
}

/** A world's scene, once its art is drawn. A world missing here keeps the plain board. */
export const SCENES: Partial<Record<WorldId, Scene>> = {
  balloons: balloonsScene,
  detective,
  jump: jumpScene,
  mine: mineScene,
  shack,
  sprites,
  swing: swingScene,
  toys,
};

/**
 * The scene above what the player types: one picture with one label. The page's own text stays the typing target,
 * so the picture is never the only place a word appears.
 */
export function Stage({ scene, ...props }: SceneProps & { scene: Scene }) {
  return (
    <figure className="stage">
      <svg viewBox="0 0 750 300" width="100%" role="img" aria-label={scene.label(props)} focusable="false">
        {scene.draw(props)}
      </svg>
    </figure>
  );
}
