import type { Env } from './env';

/** Fails closed: a missing secret, an unreachable service or an unreadable answer refuses the request. */
export async function passesTurnstile(env: Env, token: unknown): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY || typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;
  try {
    // The visitor's address is left out on purpose: Turnstile works without it.
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
    });
    const outcome = await response.json<{ success?: boolean; hostname?: string }>();
    return outcome.success === true && (!env.EXPECTED_HOSTNAME || outcome.hostname === env.EXPECTED_HOSTNAME);
  } catch {
    return false;
  }
}
