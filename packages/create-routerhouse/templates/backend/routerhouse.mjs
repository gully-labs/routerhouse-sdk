// The few RouterHouse calls a backend needs, with plain fetch (Node 18+, no dependencies). The same calls are in
// @routerhouse/sdk (quote / order / status); this file keeps the example runnable before the SDK is on npm.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const API = process.env.ROUTERHOUSE_API ?? 'https://api.routerhouse.xyz';
const KEY = process.env.ROUTERHOUSE_API_KEY ?? '';

export async function rh(path, { method = 'GET', body } = {}) {
  const r = await fetch(API + path, {
    method,
    headers: { accept: 'application/json', ...(KEY ? { 'x-api-key': KEY } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) { const e = new Error(j?.error?.message ?? `HTTP ${r.status}`); e.code = j?.error?.code; e.status = r.status; throw e; }
  return j;
}
export const quote = (p) => rh('/v1/quote?' + new URLSearchParams(p));
export const order = (p) => rh('/v1/order?' + new URLSearchParams(p));
export const status = (tx, chainId, orderId) => rh(`/v1/status/${tx}?` + new URLSearchParams({ chainId, ...(orderId ? { orderId } : {}) }));

/**
 * Check a webhook: RouterHouse-Signature = "t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>".
 * Use the RAW request body (not a re-serialised object). Refuse anything older than 5 minutes.
 */
export function verifyWebhook(rawBody, header, secret, { toleranceS = 300, nowS = Math.floor(Date.now() / 1000) } = {}) {
  const p = Object.fromEntries(String(header ?? '').split(',').map((x) => x.trim().split('=')).filter((x) => x.length === 2));
  const t = Number(p.t);
  if (!Number.isInteger(t) || !/^[0-9a-f]{64}$/.test(p.v1 ?? '') || Math.abs(nowS - t) > toleranceS) return false;
  const want = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest();
  return timingSafeEqual(want, Buffer.from(p.v1, 'hex'));
}
