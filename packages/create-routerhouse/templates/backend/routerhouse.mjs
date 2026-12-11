// The few RouterHouse calls a backend needs, with plain fetch (Node 18+, no dependencies). The same calls are in
// @routerhouse/sdk (quote / order / status / tokenFacts / stocks); this file keeps the example runnable before the SDK
// is on npm. Nothing here signs or sends: an order is an UNSIGNED transaction for your user's own wallet.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const API = process.env.ROUTERHOUSE_API ?? 'https://api.routerhouse.xyz';
const KEY = process.env.ROUTERHOUSE_API_KEY ?? '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * One call. A refusal becomes an Error with the API's own `code` (BUSY, RATE_LIMITED, NO_ROUTE, SLIPPAGE_TOO_HIGH,
 * FAIR_PRICE_REFUSED, VENUE_NOT_AVAILABLE, INSUFFICIENT_BALANCE, ...), `status` and `retryAfter` (seconds, from the
 * Retry-After header). Reads answered 429 or 503 are tried again after Retry-After, at most `retries` times.
 */
export async function rh(path, { method = 'GET', body, retries = 2, fetchFn = fetch, wait = sleep } = {}) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetchFn(API + path, {
      method,
      headers: { accept: 'application/json', ...(KEY ? { 'x-api-key': KEY } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await r.json().catch(() => null);
    if (r.ok) return j;
    const retryAfter = Number(r.headers?.get?.('retry-after')) || 0;
    if (method === 'GET' && (r.status === 429 || r.status === 503) && attempt < retries && retryAfter <= 10) { await wait((retryAfter || attempt + 1) * 1000); continue; }
    const e = new Error(j?.error?.message ?? `HTTP ${r.status}`); e.code = j?.error?.code ?? `HTTP_${r.status}`; e.status = r.status; e.retryAfter = retryAfter;
    throw e;
  }
}

export const NATIVE = '0x0000000000000000000000000000000000000000';
export const SOL = 'So11111111111111111111111111111111111111112';
export const isSolana = (chainId) => String(chainId) === 'solana';

/** Query for /v1/quote and /v1/order: mints on Solana (chainId "solana"), token addresses on the other chains. */
export function swapQuery({ chainId, sell, buy, amount, taker, ...extra }) {
  const [a, b] = isSolana(chainId) ? ['inputMint', 'outputMint'] : ['inputToken', 'outputToken'];
  const q = new URLSearchParams({ chainId: String(chainId), [a]: sell, [b]: buy, amount: String(amount) });
  if (taker) q.set('taker', taker);
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  return q.toString();
}
// Both accept { chainId, sell, buy, amount } or the API's own names ({ chainId, inputToken, outputToken, amount }).
const norm = (p) => ('sell' in p || 'buy' in p ? swapQuery(p) : new URLSearchParams(p).toString());
export const quote = (p, o) => rh('/v1/quote?' + norm(p), o);
export const order = (p, o) => rh('/v1/order?' + norm(p), o);
export const status = (tx, chainId, orderId) => rh(`/v1/status/${tx}?` + new URLSearchParams({ chainId, ...(orderId ? { orderId } : {}) }));
/** Coin facts: name, symbol, logo, USD price, market cap, pool depth (thin under $500), a 24 h series. */
export const tokenFacts = (chainId, address, o) => rh(`/v1/tokens/${encodeURIComponent(chainId)}/${encodeURIComponent(address)}`, o);
/** Tokenised stocks on a chain; `tradable` says whether stock orders are open there right now. Orders go through order(). */
export const stocks = (chainId, o) => rh('/v1/stocks?' + new URLSearchParams({ chainId: String(chainId) }), o);

/** Every route the router compared, most output after its network fee first. The router ranks on netOutAmount. */
export function routesAfterFee(q) {
  return (q.venues ?? []).map((v) => ({ venue: v.venue, name: v.name ?? v.venue, outAmount: v.outAmount, netOutAmount: v.netOutAmount ?? v.outAmount, chosen: Boolean(v.chosen) }))
    .sort((x, y) => (BigInt(y.netOutAmount) > BigInt(x.netOutAmount) ? 1 : BigInt(y.netOutAmount) < BigInt(x.netOutAmount) ? -1 : 0));
}
/** The least the user gets: minOutAmount on EVM chains, otherAmountThreshold on Solana. */
export const minOut = (q) => q.minOutAmount ?? q.otherAmountThreshold ?? null;
/** A link that unfurls as a card in chat apps and opens the swap for that coin (EVM chains). */
export const shareLink = (chainId, buy) => `${API}/s/swap?` + new URLSearchParams({ chain: String(chainId), buy });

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
