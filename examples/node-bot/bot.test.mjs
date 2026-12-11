// node --test (offline); LIVE=1 also asks the live API for one quote.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toUnits, price, decide, quote, sellAllOrder, TOKENS } from './bot.mjs';

test('toUnits', () => { assert.equal(toUnits('0.01', 18), '10000000000000000'); assert.equal(toUnits('1.5', 6), '1500000'); assert.equal(toUnits('2', 0), '2'); });
test('price from a quote', () => assert.equal(price({ inAmount: '1000000000000000000', outAmount: '1500000000' }, 18, 6), 1500));
test('decide speaks once per crossing', () => {
  const l = { above: 10, below: 5 };
  const a = decide(11, l, 'inside'); assert.equal(a.side, 'above'); assert.match(a.alert, /above/);
  assert.equal(decide(12, l, a.side).alert, null);
  assert.equal(decide(7, l, 'above').alert, null);
  assert.match(decide(4, l, 'inside').alert, /below/);
});
test('quote: an error answer becomes an Error with the API message', async () => {
  const f = async () => new Response(JSON.stringify({ error: { code: 'BUSY', message: 'busy' } }), { status: 503, headers: { 'retry-after': '3' } });
  await assert.rejects(quote({ chainId: 8453, sell: 'a', buy: 'b', amount: '1' }, f), (e) => e.message === 'busy' && e.retryAfter === 3);
});
test('live quote on Base', { skip: !process.env.LIVE && 'set LIVE=1' }, async () => {
  const t = TOKENS[8453];
  const q = await quote({ chainId: 8453, sell: t.ETH[0], buy: t.USDC[0], amount: toUnits('0.001', 18) });
  assert.ok(q.venues.length >= 1 && price(q, 18, 6) > 0, JSON.stringify(q).slice(0, 300));
});
test('Solana: sell all and reclaim the deposit asks for an order with closeInputAccount=auto', async () => {
  let seen;
  const f = async (u) => { seen = new URL(u); return new Response(JSON.stringify({ transaction: 'AQAB', closeAccount: { applied: true, rentReclaimLamports: 754475, feeLamports: 0 } })); };
  const o = await sellAllOrder({ mint: 'DpyVL7crxmDAgKuCZ6heGVkPzGAWyx7fkRDRrASadeep', balance: 65685549511n, taker: 'BXcKbgkXR3KmWW1xqfY3aRXwMHuGVvVK7AEJe3QcFxjM' }, f);
  assert.equal(seen.pathname, '/v1/order');
  assert.equal(seen.searchParams.get('chain'), 'solana');
  assert.equal(seen.searchParams.get('amount'), '65685549511');
  assert.equal(seen.searchParams.get('closeInputAccount'), 'auto');
  assert.equal(o.closeAccount.rentReclaimLamports, 754475);
});
