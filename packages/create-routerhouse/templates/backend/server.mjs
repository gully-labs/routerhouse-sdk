// A small backend for a swap app on RouterHouse by Gully Core. Node 18+, no dependencies.
//   GET  /quote?chainId=8453&sell=0x0...0&buy=0x8335...&amount=1000000000000000
//   GET  /quote?chainId=solana&sell=So111...112&buy=EPjF...Dt1v&amount=10000000        (Solana: mints)
//   GET  /order?chainId=...&sell=...&buy=...&amount=...&taker=<wallet>   -> an UNSIGNED transaction for YOUR USER's wallet
//   GET  /token?chainId=8453&address=0x...                               -> coin facts (USD price, market cap, pool depth)
//   GET  /stocks?chainId=4663                                            -> stock tokens and whether orders are open
//   POST /webhooks/routerhouse                                           -> order.filled / order.failed / order.expired
// Your API key stays here on the server; the browser calls this backend. RouterHouse never signs and neither does this.
import http from 'node:http';
import { quote, order, tokenFacts, stocks, verifyWebhook, routesAfterFee, minOut, shareLink, isSolana } from './routerhouse.mjs';

const PORT = Number(process.env.PORT ?? 8787);
const SECRET = process.env.ROUTERHOUSE_WEBHOOK_SECRET ?? '';
const seen = new Set(); // event ids already handled (retries and "send again" reuse the id). Use your database in production.

function json(res, code, body, headers = {}) { res.writeHead(code, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(body)); }
const pick = (q, ...names) => { for (const n of names) if (q.get(n)) return q.get(n); return null; };

/** What a page needs from a quote: amounts, the route, every route compared after its network fee, and the checks. */
export function quoteView(r, p) {
  if (isSolana(p.chainId)) {
    return { chainId: 'solana', outAmount: r.outAmount, minOutAmount: minOut(r), route: (r.routePlan ?? []).map((l) => l.venue ?? l.label ?? null).filter(Boolean), priceImpactPct: r.priceImpactPct ?? null, routerFee: r.gullyFee ?? null, notes: r.notes ?? [] };
  }
  return {
    chainId: r.chainId ?? Number(p.chainId), outAmount: r.outAmount, minOutAmount: minOut(r), route: r.route?.venue ?? null,
    venues: routesAfterFee(r), ranking: r.ranking?.text ?? null,
    fairPrice: r.fairPrice ? { verdict: r.fairPrice.verdict, text: r.fairPrice.text } : null,
    safety: r.safety ? { summary: r.safety.summary, text: r.safety.summaryText ?? null, notChecked: r.safety.notChecked ?? [] } : null,
    tradable: r.tradable ?? true, tradableReason: r.tradableReason ?? null,
    share: shareLink(r.chainId ?? p.chainId, p.buy),
  };
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET' && (url.pathname === '/quote' || url.pathname === '/order')) {
      const q = url.searchParams;
      const p = { chainId: pick(q, 'chainId', 'chain') ?? '8453', sell: pick(q, 'sell', 'inputToken', 'inputMint'), buy: pick(q, 'buy', 'outputToken', 'outputMint'), amount: pick(q, 'amount'), slippageBps: pick(q, 'slippageBps') ?? undefined };
      if (!p.sell || !p.buy || !p.amount) return json(res, 400, { error: 'sell, buy and amount are required' });
      if (url.pathname === '/quote') return json(res, 200, quoteView(await quote(p), p));
      const taker = pick(q, 'taker');
      if (!taker) return json(res, 400, { error: 'taker (your user\'s wallet address) is required' });
      const o = await order({ ...p, taker });
      // EVM: approvals first when present, then the swap. Solana: one base64 transaction. Hand these to the user's
      // wallet; nothing is signed here. Keep o.orderId to match webhooks.
      return json(res, 200, { orderId: o.orderId ?? null, approvals: o.approvals ?? [], transaction: o.transaction ?? null, next: o.next ?? null, minOutAmount: minOut(o), tradable: o.tradable ?? true, tradableReason: o.tradableReason ?? null });
    }
    if (req.method === 'GET' && url.pathname === '/token') {
      const chainId = pick(url.searchParams, 'chainId', 'chain') ?? '8453'; const address = pick(url.searchParams, 'address');
      if (!address) return json(res, 400, { error: 'address is required' });
      const f = await tokenFacts(chainId, address);
      return json(res, 200, { symbol: f.symbol, name: f.name, decimals: f.decimals, logo: f.logo, priceUsd: f.priceUsd, unpriced: f.unpriced, marketCapUsd: f.marketCapUsd, liquidityUsd: f.liquidity?.usd ?? null, thin: f.liquidity?.thin ?? null, change24hPct: f.change24hPct, share: shareLink(chainId, address) });
    }
    if (req.method === 'GET' && url.pathname === '/stocks') {
      const s = await stocks(pick(url.searchParams, 'chainId', 'chain') ?? '4663');
      // `tradable` is the API's own answer for the chain right now; never assume it.
      return json(res, 200, { chainId: s.chainId, tradable: s.tradable, tradableReason: s.tradableReason, stocks: (s.stocks ?? []).map((x) => ({ address: x.address, symbol: x.symbol, ticker: x.ticker, issuer: x.issuer, quoted: x.quoted })) });
    }
    if (req.method === 'POST' && url.pathname === '/webhooks/routerhouse') {
      let raw = ''; for await (const c of req) { raw += c; if (raw.length > 65536) return json(res, 413, {}); }
      if (!SECRET || !verifyWebhook(raw, req.headers['routerhouse-signature'], SECRET)) return json(res, 401, { error: 'bad signature' });
      const ev = JSON.parse(raw);
      if (seen.has(ev.id)) return json(res, 200, { duplicate: true });
      seen.add(ev.id);
      // Do your work here (mark the order paid, notify the user, ...). Answer within 10 s; slow work goes to a queue.
      console.log(`${ev.type} ${ev.data?.orderId ?? ''} ${ev.data?.tx ?? ''} out=${ev.data?.outAmount ?? '-'}`);
      return json(res, 200, { ok: true });
    }
    return json(res, 404, { error: 'not found' });
  } catch (e) {
    // Pass the API's own code on (NO_ROUTE, SLIPPAGE_TOO_HIGH, FAIR_PRICE_REFUSED, VENUE_NOT_AVAILABLE, ...). When the
    // router is busy or the limit is reached (503 BUSY, 429 RATE_LIMITED) the caller gets Retry-After to wait on.
    const busy = e.status === 429 || e.status === 503;
    return json(res, e.status && (e.status < 500 || busy) ? e.status : 502, { error: e.message, code: e.code ?? null, retryAfter: e.retryAfter || null }, busy && e.retryAfter ? { 'retry-after': String(e.retryAfter) } : {});
  }
});

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('server.mjs')) {
  server.listen(PORT, () => console.log(`RouterHouse example backend on http://localhost:${PORT}`));
}
