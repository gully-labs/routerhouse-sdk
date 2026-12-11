// Server-side RouterHouse calls (your key never reaches the browser). The same calls are in @routerhouse/sdk
// (new RouterHouse({ apiKey }).quote(...)); this file keeps the example on published packages only until the SDK ships.
import { createHmac, timingSafeEqual } from 'node:crypto';

const API = process.env.ROUTERHOUSE_API ?? 'https://api.routerhouse.xyz';

export async function rh<T>(path: string): Promise<T> {
  const key = process.env.ROUTERHOUSE_API_KEY;
  const r = await fetch(API + path, { headers: { accept: 'application/json', ...(key ? { 'x-api-key': key } : {}) }, cache: 'no-store' });
  const j = await r.json().catch(() => null);
  // the API's own code (BUSY, RATE_LIMITED, NO_ROUTE, ...) and Retry-After in seconds, for the caller to pass on
  if (!r.ok) throw Object.assign(new Error(j?.error?.message ?? `HTTP ${r.status}`), { status: r.status, code: j?.error?.code ?? `HTTP_${r.status}`, retryAfter: Number(r.headers.get('retry-after')) || 0 });
  return j as T;
}

export function verifyWebhook(rawBody: string, header: string | null, secret: string, nowS = Math.floor(Date.now() / 1000)): boolean {
  const p = Object.fromEntries((header ?? '').split(',').map((x) => x.trim().split('=')).filter((x) => x.length === 2));
  const t = Number(p.t);
  if (!Number.isInteger(t) || !/^[0-9a-f]{64}$/.test(p.v1 ?? '') || Math.abs(nowS - t) > 300) return false;
  return timingSafeEqual(createHmac('sha256', secret).update(`${t}.${rawBody}`).digest(), Buffer.from(p.v1, 'hex'));
}
