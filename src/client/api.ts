export type Answer<T> =
  | { kind: 'ok'; data: T }
  | { kind: 'refused'; status: number; error: string }
  | { kind: 'unavailable' };

/**
 * Separates "the server said no" from "the server cannot answer", which includes Cloudflare's own
 * error pages once a free daily limit is used up. Play continues through the second.
 */
export async function call<T>(path: string, body?: unknown): Promise<Answer<T>> {
  try {
    const response = await fetch(`/api${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await response.json()) as T & { error?: string };
    if (response.ok) return { kind: 'ok', data };
    if (response.status >= 500 || !data.error) return { kind: 'unavailable' };
    return { kind: 'refused', status: response.status, error: data.error };
  } catch {
    return { kind: 'unavailable' };
  }
}
