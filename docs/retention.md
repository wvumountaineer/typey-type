# Data retention policy

Children's personal information is kept only as long as the purpose below needs it, and is never kept indefinitely.

| Data | Why it is kept | Deleted |
| --- | --- | --- |
| Player number, made-up name, scrambled save code | Knows who is playing and restores progress | With the player, after 12 months without play |
| Game, goal and badge progress, run scores, the date of each day played | Shows progress and awards goals and badges | With the player |
| Leaderboard entries, and why a run was flagged | Ranks best scores and lets a moderator review odd ones | With the player |
| Keys pressed and their timing | Works out speed and accuracy | 30 days after the run started |
| Runs started and never finished | None once abandoned | 30 days after they started |

A nightly job (`src/worker/cleanup.ts`) does the deleting; `test/api/cleanup.test.ts` holds it to this table.
Change the periods in `src/shared/site.ts`, which the privacy notice reads, and in this table together.

D1 keeps point-in-time recovery copies for 7 days on the Workers Free plan and 30 days on Workers Paid, so deleted data
can persist there for that long.

## Deleting a player on request

A parent sends the save code. Normalise it (lower case, single spaces), take its SHA-256, and delete the matching row;
progress rows follow by cascade.

```sh
HASH=$(printf '%s' 'five words from the parent here' | shasum -a 256 | cut -d' ' -f1)
npx wrangler d1 execute DB --env production --remote --command "DELETE FROM players WHERE save_code_hash = '$HASH'"
```
