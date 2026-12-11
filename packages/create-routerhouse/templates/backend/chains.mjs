// One quote on every chain RouterHouse serves, with the routes compared after their network fee, and (with a wallet
// address) the UNSIGNED order for that wallet. Reads only: nothing here signs or sends.
//   node chains.mjs                     # Base
//   node chains.mjs solana              # Solana (mints instead of 0x addresses)
//   node chains.mjs all                 # every chain below
//   node chains.mjs base 0xYourWallet   # also build the unsigned order (approvals first when needed)
import { quote, order, routesAfterFee, minOut, shareLink, isSolana, NATIVE, SOL } from './routerhouse.mjs';

/** A small native-coin sale per chain. */
export const PAIRS = {
  base: { chainId: 8453, sell: NATIVE, buy: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', amount: 10n ** 15n, label: '0.001 ETH', symbol: 'USDC', decimals: 6 },
  bnb: { chainId: 56, sell: NATIVE, buy: '0x55d398326f99059fF775485246999027B3197955', amount: 10n ** 16n, label: '0.01 BNB', symbol: 'USDT', decimals: 18 },
  robinhood: { chainId: 4663, sell: NATIVE, buy: '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168', amount: 10n ** 15n, label: '0.001 ETH', symbol: 'USDG', decimals: 6 },
  elysium: { chainId: 99901, sell: NATIVE, buy: '0xb47c4C8F73F009CC0C0d3f92B388d13E293F0B65', amount: 10n ** 16n, label: '0.01 HYPE', symbol: 'USDC', decimals: 6 },
  solana: { chainId: 'solana', sell: SOL, buy: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', amount: 10n ** 7n, label: '0.01 SOL', symbol: 'USDC', decimals: 6 },
};

export const units = (raw, decimals) => (Number(raw) / 10 ** decimals).toFixed(4);

/** The lines to print for one chain (an array of strings); never throws. */
export async function lines(name, taker, deps = { quote, order }) {
  const p = PAIRS[name];
  const out = [];
  let q;
  try { q = await deps.quote({ chainId: p.chainId, sell: p.sell, buy: p.buy, amount: p.amount }); }
  catch (e) { return [`${name}: no quote: ${e.code ?? ''} ${e.message}${e.retryAfter ? ` (retry after ${e.retryAfter} s)` : ''}`]; }
  if (isSolana(p.chainId)) {
    out.push(`${name}: ${p.label} -> ${units(q.outAmount, p.decimals)} ${p.symbol} via ${(q.routePlan ?? []).map((l) => l.venue ?? l.label).join(' + ') || '?'} (at least ${units(minOut(q), p.decimals)})`);
  } else {
    out.push(`${name}: ${p.label} -> ${units(q.outAmount, p.decimals)} ${p.symbol} via ${q.route.venue} (at least ${units(minOut(q), p.decimals)})`);
    for (const v of routesAfterFee(q).slice(0, 5)) out.push(`  ${v.chosen ? '*' : ' '} ${v.name}: ${units(v.netOutAmount, p.decimals)} ${p.symbol} after network fee`);
    if (q.ranking?.text) out.push(`  ${q.ranking.text}`);
    if (q.fairPrice) out.push(`  fair price: ${q.fairPrice.verdict} (${String(q.fairPrice.text).slice(0, 110)})`);
    if (q.safety) out.push(`  checks: ${q.safety.summary} (${String(q.safety.summaryText ?? '').slice(0, 110)})`);
    if (q.tradable === false) out.push(`  not tradable: ${q.tradableReason}`);
    out.push(`  share: ${shareLink(p.chainId, p.buy)}`);
  }
  if (!taker) return out;
  try {
    const o = await deps.order({ chainId: p.chainId, sell: p.sell, buy: p.buy, amount: p.amount, taker });
    if (typeof o.transaction === 'string') out.push(`  unsigned transaction for ${taker}: ${o.transaction.length} base64 characters`);
    else if (o.transaction) out.push(`  unsigned transaction for ${taker}: to ${o.transaction.to}, value ${o.transaction.value}, ${o.transaction.data.length / 2 - 1} bytes of data`);
    else out.push(`  ${(o.approvals ?? []).length} approval step(s) first, then ask for the order again`);
  } catch (e) { out.push(`  no order: ${e.code ?? ''} ${e.message}`); }
  return out;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('node-backend/chains.mjs') || process.argv[1]?.endsWith('chains.mjs')) {
  const [which = 'base', taker] = process.argv.slice(2);
  if (which !== 'all' && !PAIRS[which]) { console.error(`unknown chain ${which}: use ${Object.keys(PAIRS).join(', ')} or all`); process.exit(2); }
  let bad = 0;
  for (const name of which === 'all' ? Object.keys(PAIRS) : [which]) {
    const l = await lines(name, taker);
    if (/: no quote: /.test(l[0])) bad++;
    console.log(l.join('\n'));
  }
  process.exit(bad ? 1 : 0);
}
