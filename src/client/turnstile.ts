import { call } from './api';

interface Turnstile {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let script: Promise<Turnstile> | null = null;

/** Loaded only for the moments that need a bot check: creating or restoring a player, and starting a lesson. */
function load(): Promise<Turnstile> {
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    element.onload = () => resolve(window.turnstile!);
    element.onerror = () => {
      script = null;
      element.remove();
      reject(new Error('Turnstile did not load'));
    };
    document.head.append(element);
  });
  return script;
}

/** A token is good for one request, so each call renders its own widget. Null when none can be had. */
export async function botCheckToken(patience = 30_000): Promise<string | null> {
  const config = await call<{ turnstileSiteKey: string }>('/config');
  if (config.kind !== 'ok') return null;
  const turnstile = await load().catch(() => null);
  if (!turnstile) return null;

  const container = document.createElement('div');
  document.body.append(container);
  let widget: string | undefined;
  const token = await new Promise<string | null>((resolve) => {
    const timer = setTimeout(() => resolve(null), patience);
    const done = (value: string | null) => {
      clearTimeout(timer);
      resolve(value);
    };
    widget = turnstile.render(container, {
      sitekey: config.data.turnstileSiteKey,
      callback: done,
      'error-callback': () => done(null),
    });
  });
  if (widget) turnstile.remove(widget);
  container.remove();
  return token;
}
