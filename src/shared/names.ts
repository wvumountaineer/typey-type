import { ADJECTIVES, ANIMALS, CODE_LENGTH, CODE_WORDS } from './words';

/** Uniform index below `size`; values that would favour the low indexes are drawn again. */
function randomBelow(size: number): number {
  const limit = Math.floor(0x1_0000_0000 / size) * size;
  const value = new Uint32Array(1);
  do crypto.getRandomValues(value);
  while (value[0]! >= limit);
  return value[0]! % size;
}

const pick = (list: string[]) => list[randomBelow(list.length)]!;

export function randomNickname(): string {
  return `${pick(ADJECTIVES)} ${pick(ANIMALS)} ${10 + randomBelow(90)}`;
}

export function isNickname(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const [adjective, animal, number, ...rest] = value.split(' ');
  return (
    rest.length === 0 &&
    ADJECTIVES.includes(adjective ?? '') &&
    ANIMALS.includes(animal ?? '') &&
    /^[1-9]\d$/.test(number ?? '')
  );
}

export function randomSaveCode(): string {
  return Array.from({ length: CODE_LENGTH }, () => pick(CODE_WORDS)).join(' ');
}

/** Forgives case, hyphens, commas and extra spaces. Returns null for anything but five listed words. */
export function normalizeSaveCode(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 200) return null;
  const words = value.toLowerCase().split(/[\s,-]+/).filter(Boolean);
  if (words.length !== CODE_LENGTH || !words.every((word) => CODE_WORDS.includes(word))) return null;
  return words.join(' ');
}
