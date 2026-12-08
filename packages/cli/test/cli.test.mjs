import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, parseArgs, chainOf } from '../dist/cli.js';
import { RouterHouse } from '@routerhouse/sdk';

const QUOTE = { inAmount: '10000000000000000', outAmount: '14531027', minOutAmount: '14487434', slippageBps: 30, slippageMode: 'auto', priceImpactBps: 0, routerFee: { bps: 15 }, venues: [{ name: 'Uniswap v3', outAmount: '14531027', chosen: true, vsChosenBps: 0 }], notes: ['not audited'] };
function client(seen) {
  return new RouterHouse({ fetch: async (url) => { seen.push(String(url)); const u = new URL(url);
    const body = u.pathname === '/v1/order' ? { ...QUOTE, approvals: [], transaction: { chainId: 8453, to: '0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6', value: '1', data: '0xab' } } : u.pathname === '/v1/chains' ? { chains: [{ name: 'Base', chainId: 8453, status: 'live', venues: 8, routerFeeBps: 15 }] } : QUOTE;
    return new Response(JSON.stringify(body), { status: 200 }); } });
}

test('quote resolves symbols and decimals', async () => {
  const seen = []; const lines = [];
  const c = await run(['quote', '--chain', 'base', '--in', 'ETH', '--out', 'USDC', '--amount', '0.01'], (l) => lines.push(l), client(seen));
  assert.equal(c, 0);
  const u = new URL(seen.find((x) => x.includes('/v1/quote')));
  assert.equal(u.searchParams.get('amount'), '10000000000000000');
  assert.equal(u.searchParams.get('outputToken'), '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913');
  assert.match(lines.join('\n'), /about 14\.531027 USDC on Base/);
  assert.match(lines.join('\n'), /not audited/);
});

test('order refuses without --dry-run and prints the unsigned tx with it', async () => {
  const lines = [];
  assert.equal(await run(['order', '--chain', '8453', '--in', 'ETH', '--out', 'USDC', '--amount', '0.01', '--taker', '0x' + '1'.repeat(40)], (l) => lines.push(l), client([])), 2);
  const l2 = [];
  assert.equal(await run(['order', '--chain', '8453', '--in', 'ETH', '--out', 'USDC', '--amount', '0.01', '--taker', '0x' + '1'.repeat(40), '--dry-run'], (l) => l2.push(l), client([])), 0);
  assert.match(l2.join('\n'), /unsigned/);
});

test('json and usage errors', async () => {
  const l = [];
  assert.equal(await run(['chains', '--json'], (x) => l.push(x), client([])), 0);
  assert.equal(JSON.parse(l[0])[0].chainId, 8453);
  assert.equal(await run(['quote', '--chain', 'mars'], () => {}, client([])), 2);
  assert.deepEqual(parseArgs(['x', '--a', '1', '--b']).f, { a: '1', b: true });
  assert.equal(chainOf('elysium'), 99901);
});
