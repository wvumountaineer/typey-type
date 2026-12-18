/// <reference lib="webworker" />
// Renders a theme off the page's thread: eight themes take a second or more each on a slow computer, long enough to
// stutter the ready screen if done there.
import type { ThemedWorld } from '../world-sounds';
import { renderLoop } from './render';

self.onmessage = (event: MessageEvent<ThemedWorld>) => {
  const { left, right } = renderLoop(event.data);
  (self as unknown as Worker).postMessage({ world: event.data, left, right }, [left.buffer, right.buffer]);
};
