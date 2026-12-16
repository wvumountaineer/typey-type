// Intent: the approved plan's "no free text anywhere": names and save codes come only from the lists.
import { describe, expect, it } from 'vitest';
import { isNickname, normalizeSaveCode } from '../../src/shared/names';

describe('nicknames', () => {
  it('accepts a listed adjective, animal and two digits', () => {
    expect(isNickname('Brave Otter 27')).toBe(true);
  });

  it.each(['Sam Smith', 'Brave Otter', 'Brave Otter 007', 'Brave Otter 27 Main Street', 'brave otter 27'])(
    'refuses %s',
    (name) => {
      expect(isNickname(name)).toBe(false);
    },
  );
});

describe('save codes as a child might type them', () => {
  it('forgives capitals, commas, hyphens and extra spaces', () => {
    expect(normalizeSaveCode('  Maple, River-comet   TULIP frog ')).toBe('maple river comet tulip frog');
  });

  it.each(['maple river comet tulip', 'maple river comet tulip frog toad', 'maple river comet tulip Sam'])(
    'refuses %s',
    (code) => {
      expect(normalizeSaveCode(code)).toBeNull();
    },
  );
});
