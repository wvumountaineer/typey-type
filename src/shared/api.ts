import type { DayCount } from './awards';
import type { RoundProgress } from './path';

export interface Progress {
  rounds: RoundProgress[];
  /** The player's recent days with a won round, enough to show this week's goals. */
  days: DayCount[];
  achievements: string[];
}

export interface BoardEntry {
  rank: number;
  nickname: string;
  score: number;
}

/** The player's own place on a board; both are null until they have an entry there. */
export interface OwnRank {
  rank: number | null;
  score: number | null;
}

export interface Me {
  nickname: string;
  progress: Progress;
}
