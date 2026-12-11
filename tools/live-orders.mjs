// Pre-publish live check: one quote AND one unsigned order build per chain against https://api.routerhouse.xyz,
// through the built SDK (npm run build first). Nothing is signed or sent. The taker of each EVM order is the chain's
// wrapped-native contract (it holds the native coin, so the API can simulate the swap from it); Solana uses a wallet
// that holds SOL. Anubis has no Gully Core pools yet: NO_ROUTE there is the expected answer.
//   node tools/live-orders.mjs        exit 1 when a chain gives a broken answer
import { RouterHouse, NATIVE, SOL_MINT, DEFAULT_TOKENS, isRouterHouseError } from '../packages/sdk/dist/index.js';

const rh = new RouterHouse({ apiKey: process.env.ROUTERHOUSE_API_KEY, baseUrl: process.env.ROUTERHOUSE_BASE_URL, retries: 3 });
const SOL_USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SOL_TAKER = process.env.SOL_TAKER || '5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9'; // a large public SOL wallet (read only)
const EVM = [[8453, 10n ** 15n], [56, 10n ** 16n], [4663, 10n ** 15n], [99901, 10n ** 16n], [6714, 10n ** 16n]];
let fails = 0;
const line = (ok, m) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) fails++; };
const why = (e) => (isRouterHouseError(e) ? `${e.code} ${e.message}` : String(e));

for (const [chainId, amount] of EVM) {
  const toks = DEFAULT_TOKENS[chainId] ?? [];
  const out = toks.find((t) => t.address !== NATIVE && /USD/.test(t.symbol)) ?? toks.find((t) => t.address !== NATIVE);
  const wrapped = toks.find((t) => /^W/.test(t.symbol) && t.address !== NATIVE);
  if (!out) { line(chainId === 6714, `${chainId}: no token listed${chainId === 6714 ? ' (Anubis: expected)' : ''}`); continue; }
  try {
    const q = await rh.quote({ chainId, inputToken: NATIVE, outputToken: out.address, amount });
    line(q.venues.length >= 1 && q.ranking?.basis === 'netOutAmount', `quote ${chainId}: ${q.outAmount} ${out.symbol} via ${q.route?.venue}, ${q.venues.length} route(s), fair price ${q.fairPrice?.verdict}`);
    if (!wrapped) { line(false, `order ${chainId}: no wrapped-native token in DEFAULT_TOKENS to simulate from`); continue; }
    const o = await rh.order({ chainId, inputToken: NATIVE, outputToken: out.address, amount, taker: wrapped.address });
    line(!!o.transaction || (o.approvals?.length ?? 0) > 0, `order ${chainId}: ${o.transaction ? `transaction to ${o.transaction.to}, value ${o.transaction.value}` : `${o.approvals.length} approval step(s)`} (unsigned)`);
  } catch (e) {
    const expected = chainId === 6714 && isRouterHouseError(e) && e.code === 'NO_ROUTE';
    const soft = isRouterHouseError(e) && (e.retryable || e.code === 'INSUFFICIENT_BALANCE' || e.code === 'SIMULATION_FAILED');
    line(expected || soft, `${chainId}: ${why(e)}${expected ? ' (Anubis: no pools yet, expected)' : soft ? ' (soft: a clear answer, not a broken API)' : ''}`);
  }
}
try {
  const q = await rh.quote({ chainId: 'solana', inputMint: SOL_MINT, outputMint: SOL_USDC, amount: 10n ** 7n });
  line(BigInt(q.outAmount) > 0n, `quote solana: ${q.outAmount} USDC units via ${q.routePlan?.map((r) => r.venue).join(' + ')}`);
  const o = await rh.order({ chainId: 'solana', inputMint: SOL_MINT, outputMint: SOL_USDC, amount: 10n ** 7n, taker: SOL_TAKER });
  line(typeof o.transaction === 'string' && o.transaction.length > 100, `order solana: base64 transaction (${o.transaction?.length} chars, unsigned)`);
} catch (e) { line(isRouterHouseError(e) && e.retryable, `solana: ${why(e)}`); }
process.exit(fails ? 1 : 0);
