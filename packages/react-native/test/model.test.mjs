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
