// Leaderboard moderation for whoever runs the site. Without --env it acts on this computer's database.
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { find, FLAGGED, hide, restore, top } from '../src/worker/moderation.ts';

const USAGE = `npm run moderate -- <command> [--env preview|production]
  list              flagged runs waiting for review
  top [board]       entries on a board, hidden ones last (default: all-time)
  hide <run-id>     take an entry off the board
  restore <run-id>  put a flagged or hidden entry back`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { env: { type: 'string' }, 'persist-to': { type: 'string' } },
});
const [command, argument] = positionals;

function statements(): string[] | null {
  if (command === 'list') return [FLAGGED];
  if (command === 'top') return [top(argument ?? 'all-time')];
  if (command === 'hide' && argument) return [find(argument), ...hide(argument)];
  if (command === 'restore' && argument) return [find(argument), ...restore(argument)];
  return null;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

let sql: string[] | null;
try {
  sql = statements();
} catch (error) {
  fail((error as Error).message);
}
if (!sql) fail(USAGE);

const where = values.env ? ['--env', values.env, '--remote'] : ['--local'];
if (values['persist-to']) where.push('--persist-to', values['persist-to']);
const output = execFileSync(
  'npx',
  ['wrangler', 'd1', 'execute', 'DB', ...where, '--json', '--command', sql.join(';\n')],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
);
const results = JSON.parse(output) as { results: object[] }[];

if (command === 'list' || command === 'top') {
  const rows = results[0]!.results;
  if (rows.length === 0) console.log('Nothing to show.');
  else console.table(rows);
} else if (results[0]!.results.length === 0) {
  fail('No board entry has that run id.');
} else {
  console.log('Done.');
}
