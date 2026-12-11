// A small price-watch bot on RouterHouse: asks for a quote on a timer and tells you when the price crosses your line.
// Node 18+, no dependencies, quotes only: it never holds a key, never signs and never sends.
//
//   node bot.mjs                                   # 0.01 ETH -> USDC on Base, every 30 s
//   PAIR=BNB/USDT CHAIN=56 AMOUNT=0.1 ABOVE=60 node bot.mjs
//   ROUTERHOUSE_API_KEY=... node bot.mjs           # a Gully RPC key lifts the keyless limit (keep it on your server)
const API = process.env.ROUTERHOUSE_API ?? 'https://api.routerhouse.xyz';
const KEY = process.env.ROUTERHOUSE_API_KEY ?? '';

/** Well-known tokens per chain: [address, decimals]. Anything else: pass an address as SELL / BUY with *_DECIMALS. */
export const TOKENS = {
  8453: { ETH: ['0x0000000000000000000000000000000000000000', 18], USDC: ['0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', 6] },
  56: { BNB: ['0x0000000000000000000000000000000000000000', 18], USDT: ['0x55d398326f99059fF775485246999027B3197955', 18] },
};

export const toUnits = (amount, decimals) => {
  const [i, f = ''] = String(amount).split('.');
  return (BigInt(i || '0') * 10n ** BigInt(decimals) + BigInt((f + '0'.repeat(decimals)).slice(0, decimals) || '0')).toString();
};

export async function quote({ chainId, sell, buy, amount }, fetchFn = fetch) {
  const url = `${API}/v1/quote?` + new URLSearchParams({ chainId, inputToken: sell, outputToken: buy, amount });
  const r = await fetchFn(url, { headers: { accept: 'application/json', ...(KEY ? { 'x-api-key': KEY } : {}) } });
  const j = await r.json().catch(() => null);
  if (!r.ok) { const e = new Error(j?.error?.message ?? `HTTP ${r.status}`); e.status = r.status; e.retryAfter = Number(r.headers.get('retry-after')) || 0; throw e; }
  return j;
}

/**
 * Solana: sell all and reclaim the deposit. An UNSIGNED order that sells the wallet's whole balance of `mint` for SOL;
 * closeInputAccount=auto closes the emptied token account in the same transaction, so its rent deposit returns to the
 * wallet (no fee on it). The wallet's owner signs; this bot never does. `balance` = the whole balance, smallest unit.
 */
export async function sellAllOrder({ mint, balance, taker }, fetchFn = fetch) {
  const url = `${API}/v1/order?` + new URLSearchParams({ chain: 'solana', inputMint: mint, outputMint: 'So11111111111111111111111111111111111111112', amount: String(balance), taker, closeInputAccount: 'auto' });
  const r = await fetchFn(url, { headers: { accept: 'application/json', ...(KEY ? { 'x-api-key': KEY } : {}) } });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.error?.message ?? `HTTP ${r.status}`);
  return j; // j.transaction (base64, to sign), j.closeAccount { applied, reason?, rentReclaimLamports }
}

/** Price of 1 sell token in buy tokens, from a quote's amounts. */
export const price = (q, sellDecimals, buyDecimals) => (Number(q.outAmount) / 10 ** buyDecimals) / (Number(q.inAmount) / 10 ** sellDecimals);

/** What to say for a new price, given the last state. Speaks only when a line is crossed. */
export function decide(p, { above, below }, last) {
  const side = above !== undefined && p >= above ? 'above' : below !== undefined && p <= below ? 'below' : 'inside';
  return { side, alert: side !== 'inside' && side !== last ? `price ${p.toFixed(6)} is ${side} your line (${side === 'above' ? above : below})` : null };
}

async function main() {
  const chainId = Number(process.env.CHAIN ?? 8453);
  const [s, b] = (process.env.PAIR ?? 'ETH/USDC').split('/');
  const known = TOKENS[chainId] ?? {};
  const [sell, sd] = known[s] ?? [process.env.SELL, Number(process.env.SELL_DECIMALS ?? 18)];
  const [buy, bd] = known[b] ?? [process.env.BUY, Number(process.env.BUY_DECIMALS ?? 18)];
  if (!sell || !buy) { console.error(`unknown pair ${s}/${b} on chain ${chainId}: set SELL and BUY to token addresses`); process.exit(2); }
  const lines = { above: process.env.ABOVE ? Number(process.env.ABOVE) : undefined, below: process.env.BELOW ? Number(process.env.BELOW) : undefined };
  const every = Math.max(10, Number(process.env.EVERY_S ?? 30)) * 1000;
  const amount = toUnits(process.env.AMOUNT ?? '0.01', sd);
  let last = 'inside';
  for (;;) {
    let wait = every;
    try {
      const q = await quote({ chainId, sell, buy, amount });
      const p = price(q, sd, bd);
      const d = decide(p, lines, last); last = d.side;
      console.log(`${new Date().toISOString()} 1 ${s} = ${p.toFixed(6)} ${b} via ${q.route.venue} (${q.venues.length} routes compared, ranked after network fee)${d.alert ? '  << ' + d.alert : ''}`);
      if (q.ranking && !main.told) { main.told = true; console.log(q.ranking.text); }
    } catch (e) { console.error(`no quote: ${e.message}`); if (e.retryAfter) wait = Math.max(wait, e.retryAfter * 1000); }
    if (process.env.ONCE) break;
    await new Promise((r) => setTimeout(r, wait));
  }
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) main();
