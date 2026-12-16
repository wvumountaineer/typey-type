export interface Env {
  DB: D1Database;
  RESTORE_LIMITER: RateLimit;
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  /** Set in production: a Turnstile token solved on any other hostname is refused. */
  EXPECTED_HOSTNAME?: string;
}
