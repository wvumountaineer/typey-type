// Intent: the approved plan's anonymous players: random id in a secure cookie, nickname from the
// lists, hashed five-word save code, bot check on create and restore, rate-limited restore.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { normalizeSaveCode } from '../../src/shared/names';
import { api, HUMAN, newPlayer, useDatabaseAndTurnstile } from './helpers';

useDatabaseAndTurnstile();

const playerCount = async () =>
  (await env.DB.prepare('SELECT count(*) AS n FROM players').first<{ n: number }>())!.n;

describe('a new player', () => {
  it('gets a protected cookie and a save code the database cannot read back', async () => {
    const player = await newPlayer();

    expect(player.status).toBe(201);
    expect(player.setCookie).toMatch(/^pid=[0-9a-f]{32};/);
    expect(player.setCookie).toContain('HttpOnly');
    expect(player.setCookie).toContain('Secure');
    expect(player.setCookie).toContain('SameSite=Lax');
    expect(normalizeSaveCode(player.saveCode)).toBe(player.saveCode);
    const row = await env.DB.prepare('SELECT * FROM players').first();
    expect(row!.nickname).toBe('Brave Otter 27');
    expect(JSON.stringify(row)).not.toContain(player.saveCode);
  });

  it('is not created with a typed name or without passing the bot check', async () => {
    const before = await playerCount();

    const typed = await api('/players', { body: { nickname: 'Sam Smith', turnstileToken: HUMAN } });
    const bot = await api('/players', { body: { nickname: 'Brave Otter 27', turnstileToken: 'bot' } });

    expect([typed.status, bot.status]).toEqual([400, 403]);
    expect(await playerCount()).toBe(before);
  });
});

describe('restoring with a save code', () => {
  it('signs a fresh browser in as the same player', async () => {
    const player = await newPlayer('Calm Koala 12');
    const typed = player.saveCode.toUpperCase().replaceAll(' ', '-');

    const restored = await api('/players/restore', { body: { saveCode: typed, turnstileToken: HUMAN }, ip: 'a' });

    expect(restored.status).toBe(200);
    expect(restored.data.nickname).toBe('Calm Koala 12');
    expect(restored.headers.get('set-cookie')!.split(';')[0]).toBe(player.cookie);
  });

  it('refuses a code nobody has, and one without the bot check', async () => {
    const player = await newPlayer();
    const nobody = { saveCode: 'acorn acorn acorn acorn acorn', turnstileToken: HUMAN };
    const bot = { saveCode: player.saveCode, turnstileToken: 'bot' };

    expect((await api('/players/restore', { body: nobody, ip: 'b' })).status).toBe(404);
    expect((await api('/players/restore', { body: bot, ip: 'b' })).status).toBe(403);
  });

  it('stops one address after five tries a minute, without stopping others', async () => {
    const guess = { saveCode: 'acorn acorn acorn acorn acorn', turnstileToken: HUMAN };
    const statuses = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      statuses.push((await api('/players/restore', { body: guess, ip: 'c' })).status);
    }

    expect(statuses).toEqual([404, 404, 404, 404, 404, 429]);
    expect((await api('/players/restore', { body: guess, ip: 'd' })).status).toBe(404);
  });
});

describe('without a player', () => {
  it.each(['/me', '/runs'])('refuses %s', async (path) => {
    const answer = await api(path, path === '/runs' ? { body: { roundId: 'c1-finger-match-1' } } : {});
    expect(answer.status).toBe(401);
  });

  it('still reports health from the database', async () => {
    const answer = await api('/health');
    expect([answer.status, answer.data]).toEqual([200, { ok: true }]);
  });
});
