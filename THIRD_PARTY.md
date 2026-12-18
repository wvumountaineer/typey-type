# Third-party fonts, sounds, code and test data

Everything in Typey Type that someone else made. Typey Type itself is under the MIT licence (`LICENSE`), apart from the test data marked otherwise below. Everything listed here allows commercial use.

## Fonts

| Font | Used for | Source | Licence |
| --- | --- | --- | --- |
| Andika, Bold, Latin subset (`src/client/fonts/andika-latin-700.woff2`) | Letters on the on-screen keyboard | SIL International, through the `@fontsource/andika` 5.3.1 package | SIL Open Font License 1.1, full text in `src/client/fonts/ANDIKA-LICENSE.txt` |

The font is served from this site's own files. No page loads a font from anyone else.

## Sounds

Every sound is made at run time by this repository's own code (`src/client/sound/`) and plays through the browser's Web Audio. That covers the shared game sounds, the eight world themes (original melodies and chords written for this game, rendered in a background worker) and each world's signature sounds and tunes. All of it is under the MIT licence of this repository, uses no recording, sample, AI music tool or package, and loads no audio file.

## Code that ships to the browser or the Worker

| Package | Licence |
| --- | --- |
| react, react-dom | MIT |
| hono | MIT |
| drizzle-orm | Apache-2.0 |

The bot check on the welcome page loads Cloudflare Turnstile from Cloudflare at run time; it is a service, not bundled code.
Build and test tools (Vite, Vitest, Playwright, Wrangler, ESLint, TypeScript) are not shipped.
Cloudflare Web Analytics adds its beacon script from `static.cloudflareinsights.com` at the edge, with no cookies; it is a service, not bundled code.

## Test data

Recordings of real people typing, cut short and kept in the tests to show the leaderboard's checks accept them. They
are not shipped to players. The beginners are adults copying at a child's typing speed, because no recording of
children typing was found under a licence that allows commercial use.

| File | Source | Licence |
| --- | --- | --- |
| `test/fixtures/recordings-adults.ts` | KeyRecs: Keystroke Dynamics Dataset, by Tiago Dias, João Vitorino, Eva Maia, Orlando Sousa and Isabel Praça (2023), https://doi.org/10.5281/zenodo.7886743 | CC BY 4.0 |
| `test/fixtures/recordings-beginners.ts` | The KLiCKe corpus: Keystroke logging in compositions for knowledge evaluation, by Yu Tian, Scott Crossley and Luuk Van Waes (2025), https://doi.org/10.17239/jowr-2025.17.01.02, published by The Learning Agency Lab with its files at https://github.com/terryyutian/KLiCKe-Corpus | CC BY 4.0 |
