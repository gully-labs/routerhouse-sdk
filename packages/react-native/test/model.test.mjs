import { test } from 'node:test';
import assert from 'node:assert/strict';
import { factsOf, amountRaw, THEMES } from '../dist/model.js';

test('facts and amounts', () => {
  const usdc = { address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', symbol: 'USDC', decimals: 6 };
  const q = { outAmount: '14531027', minOutAmount: '14487434', slippageBps: 30, slippageMode: 'auto', routerFee: { bps: 0 }, route: { venue: 'X' }, venues: [{ name: 'Gully Core CL', outAmount: '14531027', chosen: true, vsChosenBps: 0 }] };
  const f = factsOf(q, usdc);
  assert.equal(f.out, '14.531027');
  assert.equal(f.routerFee, 'none (Gully Core pools)');
  assert.equal(f.venues[0].note, 'route');
  assert.equal(amountRaw('0.5', usdc), 500000n);
  assert.equal(amountRaw('abc', usdc), null);
  assert.ok(THEMES.dark.accent);
});

test('fair price and safety lines; a refused or stock route is not tradable', () => {
  const usdc = { address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', symbol: 'USDC', decimals: 6 };
  const base = { outAmount: '1', minOutAmount: '1', slippageBps: 30, slippageMode: 'auto', routerFee: { bps: 15 }, route: { venue: 'X' }, venues: [] };
  const ok = factsOf({ ...base, tradable: true, tradableReason: null, fairPrice: { verdict: 'ok', text: 'Within 0.14 %' }, safety: { summary: 'no-red-flags', summaryText: 'No red flags found.', risks: [{ level: 'caution', text: 'Thin pool' }] } }, usdc);
  assert.deepEqual(ok.checks.map((c) => c.level), ['ok', 'ok', 'warn']);
  assert.equal(ok.tradable, true);
  const refused = factsOf({ ...base, tradable: false, tradableReason: 'Refused: 9 % under the independent price', fairPrice: { verdict: 'refuse', text: '9 % under' } }, usdc);
  assert.equal(refused.tradable, false);
  assert.match(refused.blockedReason, /Refused/);
});
