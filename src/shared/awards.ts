import {
  CHAPTERS,
  findRound,
  GOALS,
  MASTER,
  ROUNDS,
  type BadgeId,
  type Goal,
  type Period,
} from './definitions';
import { gameStars, isMastered, roundStars, type RoundProgress } from './path';

const DAY_MS = 86_400_000;

export function periodStart(period: Period, now: number): number {
  const date = new Date(now);
  const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  if (period === 'day') return midnight;
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  return midnight - daysSinceMonday * DAY_MS;
}

/** '2026-12-16' for a day, 'week-of-2026-12-14' for its ISO week. */
export function periodKey(period: Period, now: number): string {
  const day = new Date(periodStart(period, now)).toISOString().slice(0, 10);
  return period === 'day' ? day : `week-of-${day}`;
}

/** The date where the player is, which their goals count in. */
export function localDay(now: number): string {
  const date = new Date(now);
  return periodKey('day', Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

/** A browser's date is believed within a day of the server's, the widest any time zone differs. */
export function acceptedDay(claimed: unknown, now: number): string {
  const server = periodKey('day', now);
  if (typeof claimed !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(claimed)) return server;
  const at = Date.parse(claimed);
  // Parsing rolls 31 November over into December, so the date has to read back unchanged.
  if (Number.isNaN(at) || periodKey('day', at) !== claimed) return server;
  return Math.abs(at - periodStart('day', now)) <= DAY_MS ? claimed : server;
}

/** Rounds won with a star on one of the player's days. */
export interface DayCount {
  day: string;
  rounds: number;
}

export interface GoalState {
  goalId: string;
  periodKey: string;
  progress: number;
  target: number;
}

export function goalState(goal: Goal, days: DayCount[], today: string): GoalState {
  const key = periodKey(goal.period, Date.parse(today));
  const inPeriod = days.filter((entry) => periodKey(goal.period, Date.parse(entry.day)) === key);
  const counted = goal.period === 'day' ? inPeriod.reduce((sum, entry) => sum + entry.rounds, 0) : inPeriod.length;
  return { goalId: goal.id, periodKey: key, progress: Math.min(counted, goal.target), target: goal.target };
}

export const goalStates = (days: DayCount[], today: string): GoalState[] =>
  GOALS.map((goal) => goalState(goal, days, today));

export interface Stats {
  rounds: RoundProgress[];
  days: DayCount[];
  finished: number;
  bestAccuracy: number;
  /** Ids of every round with a finished run. */
  played: string[];
  cameBack: boolean;
  /** Whether a Speed Trial run has been finished. */
  trialRun: boolean;
  /** Words a minute of the fastest ranked Speed Trial run, 0 when there is none. */
  bestRankedWpm: number;
}

/** Whether any day, or week, the player has played met its goal. */
const everMet = (period: Period, days: DayCount[]) =>
  GOALS.filter((goal) => goal.period === period).every((goal) =>
    days.some((entry) => goalState(goal, days, entry.day).progress >= goal.target),
  );

export function earnedBadges(stats: Stats): BadgeId[] {
  const games = new Set(stats.played.flatMap((id) => findRound(id)?.game ?? [])).size;
  const threeStars = (game: string) =>
    ROUNDS.some((round) => round.game === game && roundStars(stats.rounds, round) === 3);
  const earned: Record<BadgeId, boolean> = {
    'first-star': stats.rounds.some((round) => round.stars > 0),
    'home-row-master': isMastered(stats.rounds, 1),
    'top-row-master': isMastered(stats.rounds, 2),
    'bottom-row-master': isMastered(stats.rounds, 3),
    'capitals-master': isMastered(stats.rounds, 4),
    'whole-words-master': isMastered(stats.rounds, 5),
    'sentences-master': isMastered(stats.rounds, 6),
    'touch-typist': isMastered(stats.rounds, CHAPTERS.length),
    'clean-round': stats.bestAccuracy >= 1,
    'gold-master': CHAPTERS.some((chapter) => gameStars(stats.rounds, chapter.number, MASTER) === 3),
    'every-balloon': threeStars('word-drops'),
    'fastest-pacer': threeStars('pace-race'),
    'daily-goal': everMet('day', stats.days),
    'weekly-goal': everMet('week', stats.days),
    'rounds-25': stats.finished >= 25,
    'four-games': games >= 4,
    'eight-games': games >= 8,
    'came-back': stats.cameBack,
    'speed-trial': stats.trialRun,
    'speed-rank-10': stats.bestRankedWpm >= 10,
    'speed-rank-16': stats.bestRankedWpm >= 16,
    'speed-rank-22': stats.bestRankedWpm >= 22,
    'speed-rank-28': stats.bestRankedWpm >= 28,
    'speed-rank-34': stats.bestRankedWpm >= 34,
    'speed-rank-40': stats.bestRankedWpm >= 40,
  };
  return (Object.keys(earned) as BadgeId[]).filter((id) => earned[id]);
}
