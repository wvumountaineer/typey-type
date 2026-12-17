// The passages the leaderboard's recorded logs were typed against. They stand beside the real Speed Trial text, which
// has other passages and opens only after chapter 3, so tests of the ranked path lend these in its place.
import { TRIALS, type Trial } from '../../src/shared/definitions';

export const PASSAGES: Trial[] = [
  {
    id: 'home-row',
    passages: [
      { id: 'home-row-1', text: 'sad lad; a flask; dad asks' },
      { id: 'home-row-2', text: 'all fall; a lass had a salad' },
    ],
  },
  {
    id: 'top-row',
    passages: [
      { id: 'top-row-1', text: 'we tried to type a pretty poem' },
      { id: 'top-row-2', text: 'our red kite flew up high today' },
    ],
  },
  {
    id: 'sentences',
    passages: [
      { id: 'sentences-1', text: 'The quick brown fox jumps over the lazy dog.' },
      { id: 'sentences-2', text: 'Frogs sing by the pond when the sun goes down.' },
    ],
  },
];

export const passageText = (passageId: string) =>
  PASSAGES.flatMap((trial) => trial.passages).find((passage) => passage.id === passageId)!.text;

export function lendTrials(): void {
  TRIALS.splice(0, TRIALS.length, ...PASSAGES);
}
