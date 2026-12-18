import type { WorldId } from '../../shared/definitions';
import { renderSound, SHARED_SOUNDS, SOUND_RATE, type SoundId } from './effects';
import type { Loop } from './music/render';
import { worldSoundIds, type ThemedWorld } from './world-sounds';
import { dbToGain } from './synth/levels';
import { loadSettings, saveSettings, sliderToGain, type SoundSettings } from './settings';

/**
 * Where the limiter starts pressing peaks down, in dBFS. A Web Audio compressor is not a brick wall: peaks pass the
 * threshold a little, and the node adds about 0.6 dB of makeup gain at this ratio, so the output can sit slightly above
 * the effects' own rendered peaks.
 */
export const CEILING_DB = -1;
/** Music sits this much softer while a child types, so that it stays under the words. */
export const TYPING_MUSIC_DB = -6;
/** Music fades in and out over this long, so that a theme never starts or stops with a bump. */
export const FADE_S = 0.8;
/** Time for a gain to settle after a change, so that moving a slider never clicks. */
const SETTLE_S = 0.02;

/** Why the sound is held: a hidden tab and the break prompt both stop it until they end. */
export type Hold = 'hidden' | 'break';

export interface Engine {
  settings(): SoundSettings;
  update(next: Partial<SoundSettings>): void;
  subscribe(listener: () => void): () => void;
  /** Makes or resumes the audio context. Call it only inside a click or keydown handler. */
  unlock(): void;
  play(id: SoundId): void;
  hold(reason: Hold, held: boolean): void;
  /** Lowers the music while a child types. */
  typing(on: boolean): void;
  /**
   * Plays a world's theme, in a loop, from now until `music(null)` or another world. The theme is made when first
   * wanted and kept, so a second visit starts at once.
   */
  music(world: WorldId | null): void;
  /** Where themes are made from now on, such as a worker. */
  setRenderer(renderer: ThemeRenderer): void;
}

/** Makes a world's theme loop. The page's own renders it in a worker; a test gives its own. */
export type ThemeRenderer = (world: ThemedWorld) => Promise<Loop>;

/**
 * The parts of Web Audio the engine uses. They are named here so that the engine and its tests type-check without the
 * browser's own types, which the Worker and test projects do not load.
 */
export interface AudioParamLike {
  value: number;
  setTargetAtTime(value: number, at: number, timeConstant: number): unknown;
  setValueAtTime(value: number, at: number): unknown;
  linearRampToValueAtTime(value: number, at: number): unknown;
  cancelScheduledValues(at: number): unknown;
}
export interface AudioNodeLike {
  connect(to: unknown): unknown;
}
export interface GainLike extends AudioNodeLike {
  gain: AudioParamLike;
}
export interface BufferLike {
  copyToChannel(samples: Float32Array, channel: number): void;
}
export interface SourceLike extends AudioNodeLike {
  buffer: unknown;
  loop: boolean;
  start(): void;
  stop(at: number): void;
}
export interface ContextLike {
  readonly state: string;
  readonly currentTime: number;
  readonly destination: unknown;
  createGain(): GainLike;
  createDynamicsCompressor(): AudioNodeLike & Record<'threshold' | 'knee' | 'ratio' | 'attack' | 'release', AudioParamLike>;
  createBuffer(channels: number, length: number, rate: number): BufferLike;
  createBufferSource(): SourceLike;
  resume(): Promise<void>;
  suspend(): Promise<void>;
}

const browserContext = (): ContextLike =>
  new (globalThis as unknown as { AudioContext: new () => ContextLike }).AudioContext();

/** Renders on the calling thread. The page swaps in a worker (music/browser.ts); a test gives its own renderer. */
const inline: ThemeRenderer = async (world) => (await import('./music/render')).renderLoop(world);

export function createEngine(
  makeContext: () => ContextLike = browserContext,
  initialRenderer: ThemeRenderer = inline,
): Engine {
  let current = loadSettings();
  let renderTheme = initialRenderer;
  let isTyping = false;
  let wanted: ThemedWorld | null = null;
  const loops = new Map<ThemedWorld, Loop>();
  const rendering = new Set<ThemedWorld>();
  let playing: { world: ThemedWorld; source: SourceLike; gain: GainLike } | null = null;
  const holds = new Set<Hold>();
  const listeners = new Set<() => void>();
  let audio: {
    context: ContextLike;
    master: GainLike;
    effects: GainLike;
    music: GainLike;
    buffers: Map<SoundId, BufferLike>;
  } | null = null;

  const musicGain = () => sliderToGain(current.music) * (isTyping ? dbToGain(TYPING_MUSIC_DB) : 1);

  function ease(param: AudioParamLike, value: number, context: ContextLike) {
    param.cancelScheduledValues(context.currentTime);
    param.setTargetAtTime(value, context.currentTime, SETTLE_S / 4);
  }

  function apply() {
    if (!audio) return;
    const { context, master, effects, music } = audio;
    ease(master.gain, current.on ? 1 : 0, context);
    ease(effects.gain, sliderToGain(current.effects), context);
    ease(music.gain, musicGain(), context);
  }

  function sync() {
    if (!audio) return;
    if (holds.size > 0) void audio.context.suspend();
    else if (audio.context.state !== 'running') void audio.context.resume();
  }

  function build() {
    const context = makeContext();
    const master = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = CEILING_DB;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0;
    limiter.release.value = 0.05;
    const effects = context.createGain();
    const music = context.createGain();
    effects.connect(master);
    music.connect(master);
    master.connect(limiter);
    limiter.connect(context.destination);
    const buffers = new Map<SoundId, BufferLike>();
    // Nothing has played yet, so the gains start at their settings rather than easing there.
    master.gain.value = current.on ? 1 : 0;
    effects.gain.value = sliderToGain(current.effects);
    music.gain.value = musicGain();
    audio = { context, master, effects, music, buffers };
    warm([...SHARED_SOUNDS, ...(wanted ? worldSoundIds(wanted) : [])]);
  }

  /**
   * Renders sounds ahead of their first use, one at a time while the browser is idle: the page handles the click or
   * key that unlocked the sound first, and a sound needed sooner renders when it plays.
   */
  function warm(ids: SoundId[]) {
    if (!audio) return;
    const { context } = audio;
    const idle = (globalThis as { requestIdleCallback?: (run: () => void) => unknown }).requestIdleCallback;
    const later = (run: () => void) => (idle ? idle(run) : setTimeout(run, 0));
    let next = 0;
    const step = () => {
      const id = ids[next++];
      if (id === undefined || audio?.context !== context) return;
      bufferFor(id);
      later(step);
    };
    later(step);
  }

  /** Starts, changes or stops the theme to match what is wanted, what is on and what is ready. */
  function reconcile() {
    const audible = current.on && current.music > 0;
    const desired = wanted && audible ? wanted : null;
    if (playing && playing.world !== desired) {
      const { context } = audio!;
      const { source, gain } = playing;
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + FADE_S);
      source.stop(now + FADE_S);
      playing = null;
    }
    if (!desired || playing) return;
    const loop = loops.get(desired);
    if (!loop) {
      // Rendering needs no audio context, so a theme is made while the ready screen waits for its first key.
      if (!rendering.has(desired)) {
        rendering.add(desired);
        renderTheme(desired).then(
          (made) => {
            loops.set(desired, made);
            rendering.delete(desired);
            reconcile();
          },
          () => rendering.delete(desired),
        );
      }
      return;
    }
    if (!audio) return;
    const { context, music } = audio;
    const buffer = context.createBuffer(2, loop.left.length, SOUND_RATE);
    buffer.copyToChannel(loop.left, 0);
    buffer.copyToChannel(loop.right, 1);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + FADE_S);
    source.connect(gain);
    gain.connect(music);
    source.start();
    playing = { world: desired, source, gain };
  }

  function bufferFor(id: SoundId): BufferLike {
    const { context, buffers } = audio!;
    let buffer = buffers.get(id);
    if (!buffer) {
      const samples = renderSound(id);
      buffer = context.createBuffer(1, samples.length, SOUND_RATE);
      buffer.copyToChannel(samples, 0);
      buffers.set(id, buffer);
    }
    return buffer;
  }

  return {
    settings: () => current,
    update(next) {
      current = { ...current, ...next };
      saveSettings(current);
      apply();
      reconcile();
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    unlock() {
      if (!audio) build();
      sync();
      reconcile();
    },
    play(id) {
      if (!audio || holds.size > 0 || !current.on || current.effects === 0) return;
      const source = audio.context.createBufferSource();
      source.buffer = bufferFor(id);
      source.connect(audio.effects);
      source.start();
    },
    hold(reason, held) {
      if (held) holds.add(reason);
      else holds.delete(reason);
      sync();
    },
    typing(on) {
      isTyping = on;
      apply();
    },
    setRenderer(renderer) {
      renderTheme = renderer;
    },
    music(world) {
      const next = world === 'plain' ? null : world;
      if (next === wanted) return;
      wanted = next;
      if (next) warm(worldSoundIds(next));
      reconcile();
    },
  };
}

/** The one engine of the page. It makes no audio context until a click or a key unlocks it. */
export const sound: Engine = createEngine();

/**
 * Unlocks on the first click or key that counts as a user gesture; Escape is not one and does not unlock. It also holds
 * the sound while the tab is hidden. Pass the page's window and document.
 */
export function unlockOnGesture(
  engine: Engine,
  win: EventTarget,
  doc: EventTarget & { hidden: boolean },
): () => void {
  const onKey = (event: Event) => {
    if ((event as Event & { key: string }).key !== 'Escape') engine.unlock();
  };
  const onClick = () => engine.unlock();
  const onVisibility = () => engine.hold('hidden', doc.hidden);
  onVisibility();
  win.addEventListener('keydown', onKey, true);
  win.addEventListener('click', onClick, true);
  doc.addEventListener('visibilitychange', onVisibility);
  return () => {
    win.removeEventListener('keydown', onKey, true);
    win.removeEventListener('click', onClick, true);
    doc.removeEventListener('visibilitychange', onVisibility);
  };
}
