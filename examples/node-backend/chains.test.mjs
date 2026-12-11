// Offline checks (node --test): query building per chain family, the comparison sorted after network fee, error
// answers (code + Retry-After), the backend's views. LIVE=1 also quotes Solana on https://api.routerhouse.xyz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rh, swapQuery, routesAfterFee, minOut, shareLink } from './routerhouse.mjs';
import { lines, PAIRS } from './chains.mjs';
import { quoteView } from './server.mjs';

test('swapQuery: mints on Solana, token addresses elsewhere, taker and extras kept', () => {
  assert.equal(swapQuery({ chainId: 'solana', sell: 'So1', buy: 'EPj', amount: 5n }), 'chainId=solana&inputMint=So1&outputMint=EPj&amount=5');
  assert.equal(swapQuery({ chainId: 8453, sell: '0xa', buy: '0xb', amount: '7', taker: '0xc', slippageBps: 50, venues: undefined }), 'chainId=8453&inputToken=0xa&outputToken=0xb&amount=7&taker=0xc&slippageBps=50');
});

test('routesAfterFee: sorted on netOutAmount, not on outAmount', () => {
  const q = { venues: [{ venue: 'B', name: 'Bee', outAmount: '11', netOutAmount: '7' }, { venue: 'A', outAmount: '10', netOutAmount: '9', chosen: true }, { venue: 'C', outAmount: '8' }] };
  assert.deepEqual(routesAfterFee(q).map((v) => [v.name, v.netOutAmount, v.chosen]), [['A', '9', true], ['C', '8', false], ['Bee', '7', false]]);
  assert.equal(minOut({ otherAmountThreshold: '5' }), '5');
  assert.match(shareLink(8453, '0xabc'), /\/s\/swap\?chain=8453&buy=0xabc$/);
});

test('rh: 503 BUSY is tried again after Retry-After; a refusal carries the API code', async () => {
  const waits = []; let n = 0;
  const busyThenOk = async () => (++n === 1
    ? new Response(JSON.stringify({ error: { code: 'BUSY', message: 'busy' } }), { status: 503, headers: { 'retry-after': '3' } })
    : new Response('{"ok":true}', { status: 200 }));
  assert.deepEqual(await rh('/v1/quote?x=1', { fetchFn: busyThenOk, wait: async (ms) => { waits.push(ms); } }), { ok: true });
  assert.deepEqual(waits, [3000]);
  const refuse = async () => new Response(JSON.stringify({ error: { code: 'VENUE_NOT_AVAILABLE', message: 'not routed' } }), { status: 422 });
  await assert.rejects(rh('/v1/quote?x=1', { fetchFn: refuse }), (e) => e.code === 'VENUE_NOT_AVAILABLE' && e.status === 422 && e.retryAfter === 0);
  const limited = async () => new Response(JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'slow down' } }), { status: 429, headers: { 'retry-after': '2' } });
  await assert.rejects(rh('/v1/quote?x=1', { fetchFn: limited, retries: 0 }), (e) => e.code === 'RATE_LIMITED' && e.retryAfter === 2);
});

test('lines: an EVM quote prints the comparison after network fee, the checks and a share link; an order stays unsigned', async () => {
  const q = { outAmount: '1500000', minOutAmount: '1490000', route: { venue: 'UNISWAP_V3' }, ranking: { text: 'Ranked on amount out after network fee.' }, fairPrice: { verdict: 'ok', text: 'within band' }, safety: { summary: 'reference-token', summaryText: 'A well-known token.' }, tradable: true,
    venues: [{ venue: 'X', name: 'Xswap', outAmount: '1510000', netOutAmount: '1400000' }, { venue: 'UNISWAP_V3', name: 'Uniswap v3', outAmount: '1500000', netOutAmount: '1495000', chosen: true }] };
  const seen = [];
  const deps = { quote: async (p) => { seen.push(p); return q; }, order: async (p) => { seen.push(p); return { ...q, approvals: [], transaction: { to: '0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6', value: '1000000000000000', data: '0xdeadbeef' } }; } };
  const l = await lines('base', `0x${'a'.repeat(40)}`, deps);
  assert.match(l[0], /^base: 0\.001 ETH -> 1\.5000 USDC via UNISWAP_V3 \(at least 1\.4900\)$/);
  assert.match(l[1], /^ {2}\* Uniswap v3: 1\.4950 USDC after network fee$/);
  assert.match(l[2], /^ {4}Xswap: 1\.4000 USDC after network fee$/);
  assert.ok(l.some((x) => /fair price: ok/.test(x)) && l.some((x) => /checks: reference-token/.test(x)) && l.some((x) => /share: .*\/s\/swap\?chain=8453/.test(x)));
  assert.match(l.at(-1), /unsigned transaction for 0xa+: to 0x7577.*4 bytes of data/);
  assert.equal(seen[1].taker, `0x${'a'.repeat(40)}`);
});

test('lines: Solana prints the route legs; an error line names the code and the wait', async () => {
  const l = await lines('solana', null, { quote: async (p) => { assert.equal(p.chainId, 'solana'); return { outAmount: '592187', otherAmountThreshold: '590410', routePlan: [{ venue: 'Raydium CLMM' }, { venue: 'DeepSwap' }] }; } });
  assert.deepEqual(l, ['solana: 0.01 SOL -> 0.5922 USDC via Raydium CLMM + DeepSwap (at least 0.5904)']);
  const e = Object.assign(new Error('The router is busy'), { code: 'BUSY', retryAfter: 3 });
  assert.deepEqual(await lines('elysium', null, { quote: async () => { throw e; } }), ['elysium: no quote: BUSY The router is busy (retry after 3 s)']);
});

test('quoteView: what the backend hands to a page', () => {
  const v = quoteView({ chainId: 8453, outAmount: '10', minOutAmount: '9', route: { venue: 'A' }, venues: [{ venue: 'A', outAmount: '10', netOutAmount: '9', chosen: true }], ranking: { text: 'r' }, fairPrice: { verdict: 'warn', text: 't' }, safety: { summary: 'caution', summaryText: 's', notChecked: ['sell-back'] }, tradable: false, tradableReason: 'x' }, { chainId: '8453', buy: '0xabc' });
  assert.equal(v.venues[0].netOutAmount, '9'); assert.equal(v.fairPrice.verdict, 'warn'); assert.deepEqual(v.safety.notChecked, ['sell-back']); assert.equal(v.tradable, false); assert.match(v.share, /buy=0xabc/);
  const s = quoteView({ outAmount: '5', otherAmountThreshold: '4', routePlan: [{ venue: 'DeepSwap' }] }, { chainId: 'solana' });
  assert.deepEqual([s.chainId, s.minOutAmount, s.route], ['solana', '4', ['DeepSwap']]);
});

test('live: Solana and Elysium quotes', { skip: !process.env.LIVE && 'set LIVE=1 to call the live API' }, async () => {
  for (const name of ['solana', 'elysium']) {
    const l = await lines(name);
    assert.ok(!/no quote/.test(l[0]) || /BUSY|RATE_LIMITED|STATE_UNREADABLE|UPSTREAM/.test(l[0]), l[0]);
  }
  assert.ok(PAIRS.solana.chainId === 'solana');
});
