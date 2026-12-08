// Live example against https://api.routerhouse.xyz (run from a machine that can reach it). Quotes only: nothing is signed
// or sent. Base, BNB Chain and Robinhood Chain route through outside venues and Gully Core pools; Kinetiq Elysium through
// Gully Core pools only (so a quote there answers NO_ROUTE until a pool exists for the pair).
import { RouterHouse, NATIVE, DEFAULT_TOKENS, formatUnits, isRouterHouseError } from '../packages/sdk/dist/index.js';

const rh = new RouterHouse({ apiKey: process.env.ROUTERHOUSE_API_KEY, baseUrl: process.env.ROUTERHOUSE_BASE_URL });
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) fails++; };

const chains = await rh.chains();
ok(chains.length >= 4 && chains.every((c) => c.fillRouter === null || c.fillRouter.audited === false), `chains: ${chains.map((c) => `${c.name} ${c.status}`).join(', ')}`);
for (const [chainId, amount] of [[8453, 10n ** 15n], [56, 10n ** 16n], [4663, 10n ** 15n]]) {
  const out = DEFAULT_TOKENS[chainId][1];
  try {
    const q = await rh.quote({ chainId, inputToken: NATIVE, outputToken: out.address, amount });
    ok(q.venues.length >= 1 && q.venues.some((v) => v.chosen), `quote ${chainId}: ${formatUnits(q.outAmount, out.decimals)} ${out.symbol} via ${q.route.venue}, ${q.venues.length} venue(s) compared, router fee ${q.routerFee.bps} bps`);
  } catch (e) { ok(false, `quote ${chainId}: ${isRouterHouseError(e) ? e.code + ' ' + e.message : e}`); }
}
const ely = await rh.venues(99901);
ok(ely.venues.every((v) => v.via === 'gully-core-pools'), `Elysium venues: ${ely.venues.map((v) => v.name).join(', ')} (Gully Core pools only)`);
const usdc = DEFAULT_TOKENS[8453][1];
const o = await rh.order({ chainId: 8453, inputToken: usdc.address, outputToken: NATIVE, amount: 1000000n, taker: '0x000000000000000000000000000000000000dEaD' });
ok(o.transaction === null && o.approvals.length >= 1, `order (USDC sell from a fresh address): ${o.approvals.length} approval step(s) first, then the swap`);
try { await rh.quote({ chainId: 8453, inputToken: NATIVE, outputToken: usdc.address, amount: 10n ** 15n, platformFeeBps: 10 }); ok(false, 'integrator fee accepted'); }
catch (e) { ok(isRouterHouseError(e) && e.code === 'NOT_SUPPORTED_YET', 'integrator fee answered NOT_SUPPORTED_YET'); }
console.log(fails ? `${fails} FAILED` : 'all live checks passed', 'limits:', JSON.stringify(rh.lastRateLimit));
process.exit(fails ? 1 : 0);
