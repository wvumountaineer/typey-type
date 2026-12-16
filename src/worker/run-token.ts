/** What a run's token vouches for: none of it can change between issue and finish. */
export interface Issued {
  id: string;
  playerId: string;
  passageId: string;
  startedAt: number;
}

const encode = (text: string) => new TextEncoder().encode(text);

const key = (secret: string) =>
  crypto.subtle.importKey('raw', encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

const message = (run: Issued) => encode(JSON.stringify([run.id, run.playerId, run.passageId, run.startedAt]));

export async function signRun(secret: string, run: Issued): Promise<string> {
  const signature = await crypto.subtle.sign('HMAC', await key(secret), message(run));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Fails closed without a secret. */
export async function isRunToken(secret: string | undefined, run: Issued, token: unknown): Promise<boolean> {
  if (!secret || typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return false;
  const signature = Uint8Array.from(token.match(/../g)!, (pair) => parseInt(pair, 16));
  return crypto.subtle.verify('HMAC', await key(secret), signature, message(run));
}
