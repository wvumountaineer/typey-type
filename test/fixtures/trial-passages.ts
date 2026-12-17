// The passages the leaderboard's test logs were typed against. They stand beside the real Speed Trial text, which
// has other passages and opens only after chapter 3, so tests of the ranked path lend these in its place.
import { TRIALS, type Trial } from '../../src/shared/definitions';
import { RECORDINGS } from './recordings';

export const PASSAGES: Trial[] = [
  {
    id: 'home-row',
    passages: [
      { id: 'home-row-1', text: 'sad lad; a flask; dad asks' },
      { id: 'home-row-2', text: 'all fall; a lass had a salad' },
    ],
  },
  {
    id: 'recorded',
    passages: Object.entries(RECORDINGS).map(([id, { text }]) => ({ id, text })),
  },
];

export const passageText = (passageId: string) =>
  PASSAGES.flatMap((trial) => trial.passages).find((passage) => passage.id === passageId)!.text;

export function lendTrials(): void {
  TRIALS.splice(0, TRIALS.length, ...PASSAGES);
}
