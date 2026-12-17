# Typey Type

A typing game for children, for `typey-type.com`. It is live at `https://typey-type.com`.

## Run it

Needs Node 22.19 or newer.

```sh
npm install
npm run dev          # builds, applies the database migrations locally and serves http://localhost:8787
npm run dev:client   # optional: live reload for the front end, beside `npm run dev`
```

Local runs use a database under `.wrangler/` and Cloudflare's published Turnstile test keys, which need a network
connection. To run the nightly clean-up by hand: `curl http://localhost:8787/cdn-cgi/local/scheduled`.

## The game

Six chapters, the home row, the top row, the bottom row, capitals and marks, whole words, then sentences and flow,
have four mini-games each. Eight games are shared: odd chapters play Sky Spotter, Tunnel Train, Backyard Balloons and
City Detective, even chapters Rooftop Swing, Noodle Reef, Toy Dash and Jump Run, each with the keys and content of its
chapter. A star (80% accuracy) opens the next game; a chapter opens once the one before has a star on every game and
2 stars on its last, or by passing its last game as a skip test. Mastering chapter 6 earns the Touch Typist badge.
Chapters, rounds, goals, badges and the Speed Trial are listed in `src/shared/definitions.ts`, the order of play in
`src/shared/path.ts`, and each game's rules in `src/shared/games/`. The browser and the server run the same rules: a
round is its content, a seed and the keys pressed, and the server replays them before awarding anything. Words and
sentences for chapters 1 to 4 are in `src/shared/games/words.ts`; a word added there must need a key of the chapter it
is for, or it changes what earlier chapters deal. Chapters 5 and 6 draw from their own lists in
`src/shared/games/whole-words.ts`: chapter 5 deals whole words (Code Lock opens with words), and chapter 6 deals short
sentences, with whole sentences in Toy Dash and Jump Run. They teach no new key, so their "keys to practise" are the
most common letters (chapter 5) and the marks that join words into sentences (chapter 6).

The Speed Trial opens once chapter 3 is mastered. It is the only ranked mode, and it needs a saved player: everyone
types one of the lowercase passages in `TRIALS`, which the server picks. It counts for no goal or round.

Every game shows a five-row US QWERTY keyboard under the play area, with gloved hands that rest on the home row.
Before each key the right finger glides there and glows in its colour, a line below names it in words, and a wrong
key flashes red for a third of a second. A game's definition names its keyboard world (`world` in
`src/shared/definitions.ts`); the worlds' materials and colours are in `src/client/keyboard/worlds.ts`, the finger
chart and hand shapes in `src/client/keyboard/layout.ts`, and the art settings (finger colours, key colour,
dimming, letter case, hand opacity) in `SETTINGS`. Fonts and other outside code are listed in `THIRD_PARTY.md`.

Above the typing area a game can show a scene: one 750 x 300 SVG with a single label that names where the round
stands (`Stage` in `src/client/art/Stage.tsx`). A world's scene is registered in `SCENES` there; a world without one
keeps the plain board. The 14 characters (`src/client/art/characters.ts`, drawn with the helpers in `ink.ts`), and the
`Word`, `Glow`, `Cloud` and `Heart` pieces (`parts.tsx`) are hand-written SVG with no outside pictures. Their motion
is one small bob that stops under reduced motion, and their colours do not change with the page theme.
Scenes live in `src/client/art/scenes/`. Tunnel Train's (`mine.tsx`) replaces the row of 12 blocks: four carts of three
slots fill as blocks are dug, and the word to type stays text below it.
Sky Spotter's meadow replaces the big letter key and the progress bar; those two
stay in the page as text for screen readers, and the finger prompt line is unchanged.

## Leaderboard

Game rounds never rank. Ranked runs are Speed Trial runs: one started while the server is reachable and passing the
bot check is ranked, which means the server picks the text, signs the run and scores the keys it gets back. A run
needs 90% of its keys right (`RANK_ACCURACY`) to appear on the weekly and all-time boards, and its score is words a
minute × accuracy × 10. Runs that
look scripted (`src/worker/checks.ts`) stay off the board until someone reviews them:

```sh
npm run moderate -- list --env production           # flagged runs
npm run moderate -- top --env production            # what is on the board, with run ids
npm run moderate -- hide <run-id> --env production
npm run moderate -- restore <run-id> --env production
```

Leave out `--env` to act on this computer's database. Which boards exist (all-time, weekly, per trial) is
`BOARD_KINDS` in `src/shared/definitions.ts`. The top 100 is cached for 60 seconds, which only takes effect on a custom
domain.

## Check it

```sh
npx playwright install chromium   # once
npm run check                     # types, lint, unit and API tests, browser journeys
```

After changing `src/worker/schema.ts`, run `npm run db:generate` and commit the new file in `migrations/`.

## Layout

- `src/client` the React app; it keeps its own copy of progress so play continues offline
- `src/worker` the API on `/api/*` (Hono, D1 through Drizzle) and the nightly clean-up
- `src/shared` rules both sides use: typing engine, the games and their content, awards, names
- `redirect` the small Worker that sends `www.typey-type.com` to the bare domain
- `docs` retention policy and security program

## Deploying

The site is at `https://typey-type.com`. `wrangler.jsonc` has a `preview` and a `production` environment, each with its own
D1 database and Turnstile widget (their ids and site keys are in the file; both are public). Deploys run from a computer
that holds a Cloudflare API token, as `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`:

```sh
npm run deploy
```

It builds, applies the migrations to the production database, deploys the production Worker, then deploys the
redirect Worker that sends `www.typey-type.com` to the bare domain with a 301.

The production Worker is reachable only at the domain; its workers.dev and preview addresses are off. Each environment
needs two secrets, set once with `wrangler secret bulk --env <name>`: `TURNSTILE_SECRET_KEY` (rotate it in the
Turnstile widget if lost) and `RUN_TOKEN_SECRET`, a long random value. Without the first nobody can create a player;
without the second no run reaches the leaderboard.

Cloudflare Web Analytics is on for the domain with automatic setup, so the page gets Cloudflare's cookieless
beacon; `public/_headers` lets only that script and its reporting address through. `privacy@typey-type.com`
forwards to the operator through Email Routing.
