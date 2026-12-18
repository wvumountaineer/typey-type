import { renderSound, SHARED_SOUNDS, SOUND_RATE, type SoundId } from './effects';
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
}

/**
 * The parts of Web Audio the engine uses. They are named here so that the engine and its tests type-check without the
 * browser's own types, which the Worker and test projects do not load.
 */
export interface AudioParamLike {
  value: number;
  setTargetAtTime(value: number, at: number, timeConstant: number): unknown;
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
  start(): void;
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

export function createEngine(makeContext: () => ContextLike = browserContext): Engine {
  let current = loadSettings();
  let isTyping = false;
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
    // Rendering all eight sounds takes a moment of work, so it waits for the browser to be idle, one sound at a time:
    // the page handles the click or key that unlocked the sound first, and a sound needed sooner renders when it plays.
    const idle = (globalThis as { requestIdleCallback?: (run: () => void) => unknown }).requestIdleCallback;
    const later = (run: () => void) => (idle ? idle(run) : setTimeout(run, 0));
    let next = 0;
    const warm = () => {
      const id = SHARED_SOUNDS[next++];
      if (id === undefined || audio?.context !== context) return;
      bufferFor(id);
      later(warm);
    };
    later(warm);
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
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    unlock() {
      if (!audio) build();
      sync();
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
