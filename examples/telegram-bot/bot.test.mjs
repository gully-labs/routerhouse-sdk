import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQuote, fmt, answer } from './bot.mjs';

test('parses /quote and refuses bad input', () => {
  const p = parseQuote('/quote base ETH USDC 0.01');
  assert.equal(p.chainId, 8453); assert.equal(p.amount, '10000000000000000');
  assert.match(parseQuote('/quote mars ETH USDC 1').error, /Chains/);
  assert.match(parseQuote('/quote base ETH DOGE 1').error, /Tokens on base/);
  assert.match(parseQuote('/quote base ETH USDC abc').error, /number/);
  assert.equal(fmt('1234567', 6), '1.234567');
});
test('live quote answer', { skip: !process.env.LIVE && 'set LIVE=1' }, async () => {
  const t = await answer('/quote base ETH USDC 0.001');
  assert.match(t, /Venues compared/, t);
});
