// Intent: the approved plan's engine rules: one audio context made or resumed inside a click or keydown (Esc does not
// unlock it); suspended while the tab is hidden or the break prompt shows; master gain, then a limiter with a -1 dBFS
// ceiling; music and effects buses; mute silences the master; the music sits 6 dB softer while typing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEngine, FADE_S, unlockOnGesture, type ContextLike, type Engine, type ThemeRenderer } from '../../src/client/sound/engine';
import { SETTINGS_KEY } from '../../src/client/sound/settings';

type Param = {
  value: number;
  ramps: [value: number, at: number][];
  setTargetAtTime: (v: number) => void;
  setValueAtTime: (v: number, at: number) => void;
  linearRampToValueAtTime: (v: number, at: number) => void;
  cancelScheduledValues: () => void;
};
const param = (): Param => {
  const p: Param = {
    value: 0,
    ramps: [],
    setValueAtTime(v) {
      p.value = v;
    },
    linearRampToValueAtTime(v, at) {
      p.ramps.push([v, at]);
    },
    // The real node eases to its target; the stand-in lands on it so that a test can read where it is going.
    setTargetAtTime(v) {
      p.value = v;
    },
    cancelScheduledValues() {},
  };
  return p;
};

class FakeNode {
  gain = param();
  threshold = param();
  knee = param();
  ratio = param();
  attack = param();
  release = param();
  to: FakeNode[] = [];
  buffer: unknown = null;
  loop = false;
  started = 0;
  stoppedAt: number | null = null;
  connect(node: FakeNode) {
    this.to.push(node);
  }
  start() {
    this.started++;
  }
  stop(at: number) {
    this.stoppedAt = at;
  }
}

class FakeContext {
  static made: FakeContext[] = [];
  state: 'suspended' | 'running' = 'suspended';
  currentTime = 0;
  destination = new FakeNode();
  nodes: Record<string, FakeNode[]> = { gain: [], limiter: [], source: [] };
  calls: string[] = [];
  constructor() {
    FakeContext.made.push(this);
  }
  createGain() {
    const node = new FakeNode();
    this.nodes.gain!.push(node);
    return node;
  }
  createDynamicsCompressor() {
    const node = new FakeNode();
    this.nodes.limiter!.push(node);
    return node;
  }
  createBufferSource() {
    const node = new FakeNode();
    this.nodes.source!.push(node);
    return node;
  }
  createBuffer(channels: number, length: number) {
    const copied: Float32Array[] = [];
    return { channels, length, copied, copyToChannel: (samples: Float32Array, channel: number) => void (copied[channel] = samples) };
  }
  async resume() {
    this.calls.push('resume');
    this.state = 'running';
  }
  async suspend() {
    this.calls.push('suspend');
    this.state = 'suspended';
  }
}

let storage: Map<string, string>;
const engineWith = (stored?: object, renderTheme?: ThemeRenderer): Engine => {
  if (stored) storage.set(SETTINGS_KEY, JSON.stringify(stored));
  return createEngine(() => new FakeContext() as unknown as ContextLike, renderTheme);
};
const context = () => FakeContext.made.at(-1)!;
// Nodes are made in this order: master, effects, music.
const [MASTER, EFFECTS, MUSIC] = [0, 1, 2];

beforeEach(() => {
  FakeContext.made = [];
  storage = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('before a click or a key', () => {
  it('makes no audio context and plays nothing', () => {
    const engine = engineWith();
    engine.play('start');

    expect(FakeContext.made).toHaveLength(0);
  });
});

describe('unlocking', () => {
  it('makes one context and resumes it, however many keys follow', () => {
    const engine = engineWith();
    engine.unlock();
    engine.unlock();

    expect(FakeContext.made).toHaveLength(1);
    expect(context().state).toBe('running');
    expect(context().calls).toEqual(['resume']);
  });

  describe('by the page', () => {
    let window: EventTarget;
    let document: EventTarget & { hidden: boolean };
    let engine: Engine;
    beforeEach(() => {
      window = new EventTarget();
      document = Object.assign(new EventTarget(), { hidden: false });
      engine = engineWith();
      unlockOnGesture(engine, window, document);
    });
    const press = (key: string) => window.dispatchEvent(Object.assign(new Event('keydown'), { key }));

    it('happens on a letter key, the space bar and a click', () => {
      press('a');
      expect(FakeContext.made).toHaveLength(1);

      FakeContext.made = [];
      const second = engineWith();
      unlockOnGesture(second, window, document);
      window.dispatchEvent(new Event('click'));
      expect(FakeContext.made).toHaveLength(1);
    });

    it('does not happen on Escape, which the browser does not count as a gesture', () => {
      press('Escape');

      expect(FakeContext.made).toHaveLength(0);
    });

    it('suspends the context while the tab is hidden and resumes it when it shows', () => {
      press(' ');
      document.hidden = true;
      document.dispatchEvent(new Event('visibilitychange'));
      expect(context().state).toBe('suspended');

      document.hidden = false;
      document.dispatchEvent(new Event('visibilitychange'));
      expect(context().state).toBe('running');
    });

    it('does not resume on a key while the tab is hidden', () => {
      document.hidden = true;
      document.dispatchEvent(new Event('visibilitychange'));
      press('a');

      expect(context().state).toBe('suspended');
    });
  });
});

describe('the break prompt', () => {
  it('suspends the sound while it shows and resumes it when it goes', () => {
    const engine = engineWith();
    engine.unlock();
    engine.hold('break', true);
    expect(context().state).toBe('suspended');

    engine.play('tick');
    expect(context().nodes.source).toHaveLength(0);

    engine.hold('break', false);
    expect(context().state).toBe('running');
  });

  it('keeps the sound held until both the break prompt and a hidden tab have ended', () => {
    const engine = engineWith();
    engine.unlock();
    engine.hold('break', true);
    engine.hold('hidden', true);
    engine.hold('break', false);
    expect(context().state).toBe('suspended');

    engine.hold('hidden', false);
    expect(context().state).toBe('running');
  });
});

describe('the mix', () => {
  it('runs the buses through the master gain and then a limiter at -1 dBFS to the speakers', () => {
    const engine = engineWith();
    engine.unlock();
    const [master, effects, music] = context().nodes.gain!;
    const [limiter] = context().nodes.limiter!;

    expect(effects!.to).toEqual([master]);
    expect(music!.to).toEqual([master]);
    expect(master!.to).toEqual([limiter]);
    expect(limiter!.to).toEqual([context().destination]);
    expect(limiter!.threshold.value).toBe(-1);
    expect(limiter!.ratio.value).toBe(20);
  });

  it('opens the buses at the saved settings: effects 80 is -8 dB and music 60 is -16 dB', () => {
    const engine = engineWith();
    engine.unlock();
    const gains = context().nodes.gain!;

    expect(gains[MASTER]!.gain.value).toBe(1);
    expect(gains[EFFECTS]!.gain.value).toBeCloseTo(10 ** (-8 / 20), 9);
    expect(gains[MUSIC]!.gain.value).toBeCloseTo(10 ** (-16 / 20), 9);
  });

  it('plays a sound through the effects bus', () => {
    const engine = engineWith();
    engine.unlock();
    engine.play('start');

    const [source] = context().nodes.source!;
    expect(source!.started).toBe(1);
    expect(source!.to).toEqual([context().nodes.gain![EFFECTS]]);
  });

  it('drops the music by 6 dB while a child types and brings it back after', () => {
    const engine = engineWith();
    engine.unlock();
    const music = context().nodes.gain![MUSIC]!;
    const resting = music.gain.value;

    engine.typing(true);
    expect(music.gain.value / resting).toBeCloseTo(10 ** (-6 / 20), 9);

    engine.typing(false);
    expect(music.gain.value).toBeCloseTo(resting, 12);
  });
});

describe('muting', () => {
  it('closes the master gain, plays nothing and keeps the choice for the next visit', () => {
    const engine = engineWith();
    engine.unlock();
    engine.update({ on: false });
    engine.play('win3');

    expect(context().nodes.gain![MASTER]!.gain.value).toBe(0);
    expect(context().nodes.source).toHaveLength(0);
    expect(JSON.parse(storage.get(SETTINGS_KEY)!)).toMatchObject({ on: false });
  });

  it('opens the master gain again when the switch goes back on', () => {
    const engine = engineWith({ on: false, music: 60, effects: 80 });
    engine.unlock();
    expect(context().nodes.gain![MASTER]!.gain.value).toBe(0);

    engine.update({ on: true });
    engine.play('start');

    expect(context().nodes.gain![MASTER]!.gain.value).toBe(1);
    expect(context().nodes.source).toHaveLength(1);
  });

  it('silences the effects with their slider at 0 while the music slider and switch stay as they were', () => {
    const engine = engineWith();
    engine.unlock();
    engine.update({ effects: 0 });
    engine.play('tick');

    expect(context().nodes.gain![EFFECTS]!.gain.value).toBe(0);
    expect(context().nodes.source).toHaveLength(0);
    expect(engine.settings()).toEqual({ on: true, music: 60, effects: 0 });
  });

  it('tells a listener when a setting changes', () => {
    const engine = engineWith();
    const seen = vi.fn();
    engine.subscribe(seen);
    engine.update({ music: 10 });

    expect(seen).toHaveBeenCalledTimes(1);
    expect(engine.settings().music).toBe(10);
  });
});

describe('the world music', () => {
  const loop = () => ({ left: Float32Array.of(0.1, -0.1, 0.2), right: Float32Array.of(0.3, 0.2, 0.1) });
  /** A renderer that answers when the test says, so that the order of render, unlock and play can be set. */
  const slowRenderer = () => {
    const asked: string[] = [];
    let answer: (() => void) | undefined;
    const renderer: ThemeRenderer = (world) => {
      asked.push(world);
      return new Promise((resolve) => (answer = () => resolve(loop())));
    };
    return { renderer, asked, finish: () => answer!() };
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('starts to make the theme as the ready screen opens, before any key has unlocked the sound', () => {
    const { renderer, asked } = slowRenderer();
    const engine = engineWith(undefined, renderer);
    engine.music('mine');

    expect(asked).toEqual(['mine']);
    expect(FakeContext.made).toHaveLength(0);
  });

  it('plays it in a loop on the music bus, fading in over 0.8 s, once it is made and the sound is unlocked', async () => {
    const { renderer, finish } = slowRenderer();
    const engine = engineWith(undefined, renderer);
    engine.music('mine');
    engine.unlock();
    expect(context().nodes.source).toHaveLength(0);

    finish();
    await settle();
    const [source] = context().nodes.source!;
    const fader = context().nodes.gain!.at(-1)!;

    expect(source!.started).toBe(1);
    expect(source!.loop).toBe(true);
    expect(source!.to).toEqual([fader]);
    expect(fader.to).toEqual([context().nodes.gain![MUSIC]]);
    expect(fader.gain.ramps).toEqual([[1, FADE_S]]);
    expect(FADE_S).toBe(0.8);
    expect((source!.buffer as { copied: Float32Array[] }).copied).toEqual([loop().left, loop().right]);
  });

  it('plays it as soon as the sound unlocks when it was made first', async () => {
    const engine = engineWith(undefined, async () => loop());
    engine.music('toys');
    await settle();
    engine.unlock();

    expect(context().nodes.source).toHaveLength(1);
  });

  it('fades the theme out over 0.8 s and stops it when the screen is left', async () => {
    const engine = engineWith(undefined, async () => loop());
    engine.unlock();
    engine.music('jump');
    await settle();
    const [source] = context().nodes.source!;
    const fader = context().nodes.gain!.at(-1)!;
    engine.music(null);

    expect(fader.gain.ramps.at(-1)).toEqual([0, FADE_S]);
    expect(source!.stoppedAt).toBe(FADE_S);
  });

  it('makes a theme once and plays the kept one on the next visit', async () => {
    const asked: string[] = [];
    const engine = engineWith(undefined, async (world) => (asked.push(world), loop()));
    engine.unlock();
    engine.music('swing');
    await settle();
    engine.music(null);
    engine.music('swing');

    expect(asked).toEqual(['swing']);
    expect(context().nodes.source).toHaveLength(2);
  });

  it('plays no music, and makes none, while the switch is off or the music slider is at 0', async () => {
    const asked: string[] = [];
    const render: ThemeRenderer = async (world) => (asked.push(world), loop());
    const engine = engineWith({ on: true, music: 0, effects: 80 }, render);
    engine.unlock();
    engine.music('shack');
    await settle();
    expect(asked).toEqual([]);

    engine.update({ music: 50 });
    await settle();
    expect(context().nodes.source).toHaveLength(1);

    engine.update({ on: false });
    expect(context().nodes.source![0]!.stoppedAt).toBe(FADE_S);
  });

  it('plays nothing for the plain world of the Speed Trial', () => {
    const asked: string[] = [];
    const engine = engineWith(undefined, async (world) => (asked.push(world), loop()));
    engine.unlock();
    engine.music('plain');

    expect(asked).toEqual([]);
  });
});
