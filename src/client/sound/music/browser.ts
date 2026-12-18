import type { ThemeRenderer } from '../engine';
import type { Loop } from './render';
import type { ThemedWorld } from '../world-sounds';

/**
 * Renders themes in one worker, kept for the life of the page: eight themes take a second or more each on a slow
 * computer, long enough to stutter the ready screen if made on its thread. Call it only where `Worker` exists.
 */
export function workerRenderer(): ThemeRenderer {
  let worker: Worker | null = null;
  const waiting = new Map<ThemedWorld, { resolve: (loop: Loop) => void; reject: (error: Error) => void }>();
  return (world) =>
    new Promise<Loop>((resolve, reject) => {
      if (!worker) {
        worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (event: MessageEvent<Loop & { world: ThemedWorld }>) => {
          waiting.get(event.data.world)?.resolve(event.data);
          waiting.delete(event.data.world);
        };
        worker.onerror = (event) => {
          for (const { reject: fail } of waiting.values()) fail(new Error(event.message));
          waiting.clear();
        };
      }
      waiting.set(world, { resolve, reject });
      worker.postMessage(world);
    });
}
