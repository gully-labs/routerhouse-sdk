// Checks a RouterHouse webhook request. Header RouterHouse-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>.
// Uses WebCrypto, so it runs in Node 18+, Bun, Deno, Cloudflare Workers and other edge runtimes.
import type { WebhookEvent } from './types.js';

/** WebCrypto: the global one (browsers, Node 19+, Bun, Deno, workers), else Node's node:crypto webcrypto (Node 18). */
async function subtle(): Promise<SubtleCrypto> {
  const g = (globalThis as { crypto?: { subtle?: SubtleCrypto } }).crypto?.subtle;
  if (g) return g;
  const spec = 'node:crypto'; // a variable, so browser bundlers leave it alone
  const m = (await import(/* @vite-ignore */ /* webpackIgnore: true */ spec)) as { webcrypto: { subtle: SubtleCrypto } };
  return m.webcrypto.subtle;
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Constant-time compare of two hex strings. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/**
 * True when `rawBody` (the exact bytes you received, as text) was signed by RouterHouse with your endpoint secret and
 * the timestamp is at most `toleranceS` seconds old (default 300). Refuse the request otherwise.
 * Keep the event ids you handled: retries and resends reuse the id.
 */
export async function verifyWebhookSignature(rawBody: string, header: string | null | undefined, secret: string, opts: { toleranceS?: number; nowS?: number } = {}): Promise<boolean> {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()]; }));
  const t = Number(parts.t);
  const v1 = String(parts.v1 ?? '').toLowerCase();
  if (!Number.isInteger(t) || !/^[0-9a-f]{64}$/.test(v1)) return false;
  const now = opts.nowS ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - t) > (opts.toleranceS ?? 300)) return false;
  const enc = new TextEncoder();
  const sc = await subtle();
  const key = await sc.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = hex(await sc.sign('HMAC', key, enc.encode(`${t}.${rawBody}`)));
  return same(mac, v1);
}

/** verifyWebhookSignature, then JSON.parse: returns the event, or null when the signature does not check out. */
export async function parseWebhook(rawBody: string, header: string | null | undefined, secret: string, opts: { toleranceS?: number; nowS?: number } = {}): Promise<WebhookEvent | null> {
  if (!(await verifyWebhookSignature(rawBody, header, secret, opts))) return null;
  try { return JSON.parse(rawBody) as WebhookEvent; } catch { return null; }
}
