# Third-party fonts, sounds and code

Everything Typey Type ships that someone else made. Typey Type itself is under the MIT licence (`LICENSE`).

## Fonts

| Font | Used for | Source | Licence |
| --- | --- | --- | --- |
| Andika, Bold, Latin subset (`src/client/fonts/andika-latin-700.woff2`) | Letters on the on-screen keyboard | SIL International, through the `@fontsource/andika` 5.3.1 package | SIL Open Font License 1.1, full text in `src/client/fonts/ANDIKA-LICENSE.txt` |

The font is served from this site's own files. No page loads a font from anyone else.

## Sounds

None.

## Code that ships to the browser or the Worker

| Package | Licence |
| --- | --- |
| react, react-dom | MIT |
| hono | MIT |
| drizzle-orm | Apache-2.0 |

The bot check on the welcome page loads Cloudflare Turnstile from Cloudflare at run time; it is a service, not bundled code.
Build and test tools (Vite, Vitest, Playwright, Wrangler, ESLint, TypeScript) are not shipped.
Cloudflare Web Analytics adds its beacon script from `static.cloudflareinsights.com` at the edge, with no cookies; it is a service, not bundled code.
