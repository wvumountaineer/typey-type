# Information security program

The amended COPPA rule (16 CFR 312.8) asks for a written program sized to the site. This is a small site that holds no
names, addresses or contact details of children.

## Responsibility and review

The site's operator is responsible for this program. They review it, the privacy notice and the retention policy once a
year, and whenever the site starts to collect something new or adds an outside service.

## Risks and the measures against them

| Risk | Measure |
| --- | --- |
| Someone takes over a player | 128-bit random player number in a `Secure`, `HttpOnly`, `SameSite=Lax` cookie |
| Faked leaderboard scores | The server scores the keys itself against a signed, single-use run, checks its own clock, speed and key timing, limits requests per player and per address, and keeps suspicious runs off the board until reviewed. A careful script that types like a person can still pass |
| Guessing save codes | Five random words (about 43 bits), Turnstile, and five tries a minute per address |
| A leaked database | No names, emails or addresses are held. Save codes are hashed, but 43 bits can be searched by someone holding the database, and player numbers work as sign-ins: treat a leak as exposing every player, and replace numbers and codes |
| Personal details typed into the game | No free text is stored; names come from fixed lists, and the server refuses anything else |
| Injected or third-party scripts | Content Security Policy in `public/_headers` allows only the site, Cloudflare Turnstile and Cloudflare's Web Analytics beacon |
| Addresses ending up in logs | Workers Logs are off; the Worker logs no requests; Turnstile is not sent the address |
| Outdated dependencies | `npm audit` and updates at each yearly review and before a release |

## Providers

Cloudflare (hosting, database, Turnstile, rate limiting, cookieless Web Analytics) is the only provider that handles player data. Accounts that can
reach it use two-factor sign-in.

## Incidents

If player data is exposed: stop the exposure, replace player numbers and secrets, record what happened, and tell parents
through a notice on the site, plus any authority the law requires.
