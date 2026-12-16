export interface Env {
  DB: D1Database;
  RESTORE_LIMITER: RateLimit;
  /** Ranked runs and leaderboard reads: one limit per player, a roomier one per address. */
  PLAYER_LIMITER: RateLimit;
  ADDRESS_LIMITER: RateLimit;
  /** Signs ranked runs. Without it no run is ranked. */
  RUN_TOKEN_SECRET: string;
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  /** Set in production: a Turnstile token solved on any other hostname is refused. */
  EXPECTED_HOSTNAME?: string;
}
