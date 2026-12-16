# Typey Type

A typing game for children, for `typey-type.com`. Lessons, goals, badges and scoring are placeholders in
`src/shared/definitions.ts` until the game is designed. The site is not deployed yet.

## Run it

Needs Node 22.19 or newer.

```sh
npm install
npm run dev          # builds, applies the database migrations locally and serves http://localhost:8787
npm run dev:client   # optional: live reload for the front end, beside `npm run dev`
```

Local runs use a database under `.wrangler/` and Cloudflare's published Turnstile test keys, which need a network
connection. To run the nightly clean-up by hand: `curl http://localhost:8787/cdn-cgi/local/scheduled`.

## Check it

```sh
npx playwright install chromium   # once
npm run check                     # types, lint, unit and API tests, browser journey
```

After changing `src/worker/schema.ts`, run `npm run db:generate` and commit the new file in `migrations/`.

## Layout

- `src/client` the React app; it keeps its own copy of progress so play continues offline
- `src/worker` the API on `/api/*` (Hono, D1 through Drizzle) and the nightly clean-up
- `src/shared` rules both sides use: typing engine, awards, names, placeholder content
- `docs` retention policy and security program

## Before publishing

`wrangler.jsonc` has separate `preview` and `production` environments. Nothing here deploys. Before the first deploy:

1. Set the operator's name and contact email in `src/shared/site.ts`; the privacy notice shows both.
2. Create a Turnstile widget (invisible) and set `TURNSTILE_SITE_KEY` in `wrangler.jsonc` and
   `TURNSTILE_SECRET_KEY` with `wrangler secret put`, per environment. Without them nobody can create a player.
3. Create the `preview` and `production` D1 databases and apply the migrations to each.
4. Attach `typey-type.com` to the production Worker.
