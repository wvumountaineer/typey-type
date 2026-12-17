/**
 * The course: chapters, games, goals and badges. Round, goal and badge ids are stored in the
 * database, so keep an id when its meaning stays and never reuse one for another.
 */
export const DEFINITIONS_VERSION = 2;

export type GameId =
  | 'finger-match'
  | 'word-train'
  | 'word-drops'
  | 'code-lock'
  | 'pick-a-path'
  | 'memory-flash'
  | 'pace-race'
  | 'careful-climb';

/**
 * How a game's keyboard is dressed. Plain is Typey Type's own look, for the home screen, the path, menus and the
 * Speed Trial, and for any game whose world was not chosen.
 */
export type WorldId =
  | 'plain'
  | 'sprites'
  | 'swing'
  | 'jump'
  | 'mine'
  | 'balloons'
  | 'shack'
  | 'toys'
  | 'detective';

/**
 * Ids name the mechanic, which later chapters reuse with new keys. Titles and stories are original
 * working names, still to be checked against trademarks before the site is published. A game's world is the
 * keyboard dress its art plan chose for it; its scene art draws the world the title names.
 */
export const GAMES: Record<GameId, { title: string; story: string; world: WorldId }> = {
  'finger-match': {
    title: 'Sky Spotter',
    story: "Weather sprites hide in the long grass. Press each letter with the finger it names to spot one.",
    world: 'sprites',
  },
  'word-train': {
    title: 'Tunnel Train',
    story: "Help Nubbin the mole fill the tunnel train. Each word digs a clay block, and a slip knocks one off.",
    world: 'mine',
  },
  'word-drops': {
    title: 'Backyard Balloons',
    story: "Balloons drift down over Sorrel and Teasel's garden. Type a balloon's word before it lands.",
    world: 'balloons',
  },
  'code-lock': {
    title: 'City Detective',
    story: "Help Ottley the owl open 10 locks by typing each code. A slip starts that code again.",
    world: 'detective',
  },
  'pick-a-path': {
    title: 'Rooftop Swing',
    story: "Hooksley the gibbon needs a sky-hook. Type one of the words to swing that way.",
    world: 'swing',
  },
  'memory-flash': {
    title: 'Noodle Reef',
    story: "A fish calls out its order, then swims off. Type it from memory so Ladle can cook it. A slip brings it back briefly.",
    world: 'shack',
  },
  'pace-race': {
    title: 'Toy Dash',
    story: "Race Clatter, Sockling and the morning light back to the shelf. Type to run ahead of them.",
    world: 'toys',
  },
  'careful-climb': {
    title: 'Jump Run',
    story: "Hopley the kangaroo hops up the islands line by line. Each line gives you 3 hearts, and a slip costs one.",
    world: 'jump',
  },
};

/** Every chapter's four games run in this order. */
export const ROLES = ['Meet', 'Practice', 'Play', 'Master'] as const;
export const MASTER = ROLES.length - 1;

export interface Chapter {
  number: number;
  title: string;
  /** The keys the chapter adds, one group for each round of its first game. */
  keyGroups: string[];
  games: [GameId, GameId, GameId, GameId];
}

export const CHAPTERS: Chapter[] = [
  {
    number: 1,
    title: 'Home row',
    keyGroups: ['fj', 'dk', 'sl', 'a;', 'gh '],
    games: ['finger-match', 'word-train', 'word-drops', 'code-lock'],
  },
  {
    number: 2,
    title: 'Top row',
    keyGroups: ['ei', 'ru', 'ty', 'wo', 'qp'],
    games: ['pick-a-path', 'memory-flash', 'pace-race', 'careful-climb'],
  },
  {
    number: 3,
    title: 'Bottom row',
    keyGroups: ['vm', 'bn', 'c,', 'xz', '.'],
    games: ['finger-match', 'word-train', 'word-drops', 'code-lock'],
  },
  {
    // Shift is the new skill: a capital or a shifted mark is typed with the Shift key on the other hand.
    number: 4,
    title: 'Capitals and marks',
    keyGroups: ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', '?', '!', "'"],
    games: ['pick-a-path', 'memory-flash', 'pace-race', 'careful-climb'],
  },
  {
    // No key is new here: the groups are the letters whole words lean on most, five a round, which Sky Spotter
    // and the other games of the chapter practise inside whole words.
    number: 5,
    title: 'Whole words',
    keyGroups: ['etao', 'insr', 'hdlu', 'cmwf', 'ypbg'],
    games: ['finger-match', 'word-train', 'word-drops', 'code-lock'],
  },
  {
    // The marks that join words into sentences, one group for each round of Rooftop Swing.
    number: 6,
    title: 'Sentences and flow',
    keyGroups: [',', '.', "'", '?', '!'],
    games: ['pick-a-path', 'memory-flash', 'pace-race', 'careful-climb'],
  },
];

export interface Round {
  id: string;
  chapter: number;
  /** Which of the chapter's four games, from 0. */
  slot: number;
  game: GameId;
  /** From 0; later levels are harder. */
  level: number;
  /** Every key taught by the end of this round. */
  keys: string;
  /** The keys this round's content draws on most. */
  focus: string;
}

function roundsOf(chapter: Chapter, index: number): Round[] {
  const before = CHAPTERS.slice(0, index)
    .flatMap((earlier) => earlier.keyGroups)
    .join('');
  const own = chapter.keyGroups.join('');
  return chapter.games.flatMap((game, slot) => {
    // The first game introduces one key group a round; the others mix the whole chapter.
    const levels = slot === 0 ? chapter.keyGroups.length : 3;
    return Array.from({ length: levels }, (_, level) => ({
      id: `c${chapter.number}-${game}-${level + 1}`,
      chapter: chapter.number,
      slot,
      game,
      level,
      keys: before + (slot === 0 ? chapter.keyGroups.slice(0, level + 1).join('') : own),
      focus: slot === 0 ? chapter.keyGroups[level]! : own,
    }));
  });
}

/** In path order. */
export const ROUNDS: Round[] = CHAPTERS.flatMap(roundsOf);

export function findRound(id: string): Round | undefined {
  return ROUNDS.find((round) => round.id === id);
}

export const roundsFor = (chapter: number, slot: number) =>
  ROUNDS.filter((round) => round.chapter === chapter && round.slot === slot);

/** A fixed text everyone types: the only kind of run that can rank. */
export interface Trial {
  id: string;
  /** The chapter that must be mastered first; a trial without one is always open. */
  opensAfter?: number;
  passages: { id: string; text: string }[];
}

/** A run ranks from this accuracy. Below it the player still sees their score, but no board does. */
export const RANK_ACCURACY = 0.9;

/**
 * Lowercase passages of about 190 characters, spelled with letters and spaces only, which a player has
 * learned by the end of chapter 3. Each of the eight is as likely as the others.
 */
export const TRIALS: Trial[] = [
  {
    id: 'speed-trial',
    opensAfter: 3,
    passages: [
      { id: 'speed-trial-1', text: 'the little fox woke before the sun and tiptoed across the wet grass to the creek where a family of ducks was paddling in a quiet circle and he sat down to watch them for a long while' },
      { id: 'speed-trial-2', text: 'every morning the baker lit the oven and kneaded dough for bread and buns while the street slowly woke up and neighbors came by with baskets to pick up warm loaves and chat about the weather' },
      { id: 'speed-trial-3', text: 'a small blue boat bobbed on the lake as two friends packed a picnic of apples and cheese and cold lemon drinks and then they rowed to the island to find a shady tree and a flat rock for lunch' },
      { id: 'speed-trial-4', text: 'our class planted seeds in a window box and watered them each day until green sprouts pushed up through the soil and we measured how much each one had grown and drew a map of the tallest plants' },
      { id: 'speed-trial-5', text: 'when the storm passed the sky turned a soft orange and the whole village came outside to see a huge rainbow that stretched from the mountain to the sea and everyone agreed they had never seen one so bright' },
      { id: 'speed-trial-6', text: 'the robot in the museum could name every planet and loved to tell visitors that a day on one of them is longer than a year and the children laughed and asked it to explain how that could possibly work' },
      { id: 'speed-trial-7', text: 'at the market a woman sold jars of honey and a man sold ripe plums and a boy sold paper kites that he had made himself and by noon the boy had sold every kite and bought a big bag of warm nuts' },
      { id: 'speed-trial-8', text: 'my grandmother keeps a notebook of every bird that visits her garden and she let me add a new page for a bright yellow finch that sang from the fence and then flew away over the old red barn' },
    ],
  },
];

export function findTrial(id: string): Trial | undefined {
  return TRIALS.find((trial) => trial.id === id);
}

export type Period = 'day' | 'week';

export interface Goal {
  id: string;
  title: string;
  period: Period;
  target: number;
}

export const GOALS: Goal[] = [
  { id: 'daily-rounds', title: 'Win a star in 3 rounds today', period: 'day', target: 3 },
  { id: 'weekly-days', title: 'Practice on 3 days this week', period: 'week', target: 3 },
];

/** A round earns a star from this accuracy; the later entries earn more. */
export const STAR_ACCURACY = [0.8, 0.9, 0.97];

/** The words a minute, at 90% of keys right in a ranked Speed Trial run, that each speed rank badge asks for. */
export const SPEED_RANKS = [10, 16, 22, 28, 34, 40] as const;

export const BADGE_FAMILIES = ['Path', 'Skill', 'Habit', 'Explorer'] as const;

export const BADGES = [
  { id: 'first-star', family: 'Path', title: 'First star' },
  { id: 'home-row-master', family: 'Path', title: 'Home row mastered' },
  { id: 'top-row-master', family: 'Path', title: 'Top row mastered' },
  { id: 'bottom-row-master', family: 'Path', title: 'Bottom row mastered' },
  { id: 'capitals-master', family: 'Path', title: 'Capitals and marks mastered' },
  { id: 'whole-words-master', family: 'Path', title: 'Whole words mastered' },
  { id: 'sentences-master', family: 'Path', title: 'Sentences and flow mastered' },
  { id: 'touch-typist', family: 'Path', title: 'Touch Typist: all 6 chapters mastered' },
  { id: 'clean-round', family: 'Skill', title: 'A round with no mistakes' },
  { id: 'speed-rank-10', family: 'Skill', title: 'Speed rank: 10 words a minute' },
  { id: 'speed-rank-16', family: 'Skill', title: 'Speed rank: 16 words a minute' },
  { id: 'speed-rank-22', family: 'Skill', title: 'Speed rank: 22 words a minute' },
  { id: 'speed-rank-28', family: 'Skill', title: 'Speed rank: 28 words a minute' },
  { id: 'speed-rank-34', family: 'Skill', title: 'Speed rank: 34 words a minute' },
  { id: 'speed-rank-40', family: 'Skill', title: 'Speed rank: 40 words a minute' },
  { id: 'gold-master', family: 'Skill', title: '3 stars on a chapter’s last game' },
  { id: 'every-balloon', family: 'Skill', title: 'Caught every balloon' },
  { id: 'fastest-pacer', family: 'Skill', title: 'Beat the fastest pacer' },
  { id: 'daily-goal', family: 'Habit', title: 'Met a daily goal' },
  { id: 'weekly-goal', family: 'Habit', title: 'Practiced 3 days in one week' },
  { id: 'rounds-25', family: 'Habit', title: '25 rounds finished' },
  { id: 'four-games', family: 'Explorer', title: 'Played 4 games' },
  { id: 'eight-games', family: 'Explorer', title: 'Played 8 games' },
  { id: 'came-back', family: 'Explorer', title: 'Came back to a round on another day' },
  { id: 'speed-trial', family: 'Explorer', title: 'Finished a Speed Trial' },
] as const satisfies { id: string; family: (typeof BADGE_FAMILIES)[number]; title: string }[];

export type BadgeId = (typeof BADGES)[number]['id'];

/**
 * The leaderboards a ranked run counts on: one for all time, one per week and one per trial can be
 * combined. Each extra kind costs more database writes per run. The Speed Trial is the only trial, so
 * it uses all time and weekly.
 */
export const BOARD_KINDS: ('all-time' | 'week' | 'lesson')[] = ['all-time', 'week'];
