// The RouterHouse calls the bot needs, with plain fetch (Node 18+, no dependencies): quote, venues, chains.
// `new RouterHouse({ apiKey })` from @routerhouse/sdk has the same methods; this file keeps the bot runnable on its own.
// Reads only: this bot builds no order at all; it links to the app, where the user's own wallet signs.
export function client({ baseUrl = process.env.ROUTERHOUSE_API ?? 'https://api.routerhouse.xyz', apiKey = process.env.ROUTERHOUSE_API_KEY ?? '', fetchFn = fetch } = {}) {
  async function get(path) {
    const r = await fetchFn(baseUrl + path, { headers: { accept: 'application/json', ...(apiKey ? { 'x-api-key': apiKey } : {}) }, signal: AbortSignal.timeout(30_000) })
      .catch((e) => { throw Object.assign(new Error('Could not reach RouterHouse'), { code: e?.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK', status: 0, retryAfter: 0 }); });
    const j = await r.json().catch(() => null);
    if (r.ok) return j;
    // the API's own code (BUSY, RATE_LIMITED, NO_ROUTE, ...) and Retry-After in seconds, for the bot's plain words
    throw Object.assign(new Error(j?.error?.message ?? `HTTP ${r.status}`), { code: j?.error?.code ?? `HTTP_${r.status}`, status: r.status, retryAfter: Number(r.headers.get('retry-after')) || 0 });
  }
  const qs = (p) => new URLSearchParams(Object.entries(p).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)])).toString();
  return {
    quote: (p) => get('/v1/quote?' + qs(p)),
    venues: (chainId) => get(`/v1/chains/${encodeURIComponent(String(chainId))}/venues`),
    chains: async () => (await get('/v1/chains')).chains,
  };
}
