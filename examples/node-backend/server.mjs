// A small backend for a swap app on RouterHouse by Gully Core. Node 18+, no dependencies.
//   GET  /quote?chainId=8453&sell=0x0...0&buy=0x8335...&amount=1000000000000000
//   GET  /order?chainId=...&sell=...&buy=...&amount=...&taker=0x...   -> a ready-to-sign transaction for YOUR USER's wallet
//   POST /webhooks/routerhouse                                        -> order.filled / order.failed / order.expired
// Your API key stays here on the server; the browser calls this backend. RouterHouse never signs and neither does this.
import http from 'node:http';
import { quote, order, verifyWebhook } from './routerhouse.mjs';

const PORT = Number(process.env.PORT ?? 8787);
const SECRET = process.env.ROUTERHOUSE_WEBHOOK_SECRET ?? '';
const seen = new Set(); // event ids already handled (retries and "send again" reuse the id). Use your database in production.

function json(res, code, body) { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); }
const pick = (q, ...names) => { for (const n of names) if (q.get(n)) return q.get(n); return null; };

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET' && (url.pathname === '/quote' || url.pathname === '/order')) {
      const q = url.searchParams;
      const p = { chainId: pick(q, 'chainId') ?? '8453', inputToken: pick(q, 'sell', 'inputToken'), outputToken: pick(q, 'buy', 'outputToken'), amount: pick(q, 'amount') };
      if (!p.inputToken || !p.outputToken || !p.amount) return json(res, 400, { error: 'sell, buy and amount are required' });
      if (url.pathname === '/quote') {
        const r = await quote(p);
        return json(res, 200, { outAmount: r.outAmount, minOutAmount: r.minOutAmount, route: r.route.venue, venues: r.venues.map((v) => ({ name: v.name, outAmount: v.outAmount, netOutAmount: v.netOutAmount, chosen: v.chosen })), ranking: r.ranking?.text ?? null, fairPrice: r.fairPrice?.verdict ?? null });
      }
      const taker = pick(q, 'taker');
      if (!taker) return json(res, 400, { error: 'taker (your user\'s wallet address) is required' });
      const o = await order({ ...p, taker });
      // approvals first when present; then the swap. Hand these to the user's wallet. Keep o.orderId to match webhooks.
      return json(res, 200, { orderId: o.orderId ?? null, approvals: o.approvals, transaction: o.transaction, next: o.next });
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
    return json(res, e.status && e.status < 500 ? e.status : 502, { error: e.message, code: e.code ?? null });
  }
});

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('server.mjs')) {
  server.listen(PORT, () => console.log(`RouterHouse example backend on http://localhost:${PORT}`));
}
