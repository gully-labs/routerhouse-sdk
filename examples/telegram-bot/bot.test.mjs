import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, parse } from './bot.mjs';

const fake = {
  calls: [],
  async quote(p) { this.calls.push(['quote', p]); return { outAmount: '143351420', minOutAmount: '142921360', routerFee: { bps: 15 }, route: { venue: 'PANCAKESWAP_V3' }, venues: [{ name: 'PancakeSwap v3', chosen: true }, { name: 'Uniswap v3' }] }; },
  async order(p) { this.calls.push(['order', p]); return { minOutAmount: '142921360', approvals: [], transaction: { to: '0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6', value: '100000000000000000', data: '0xdeadbeef' } }; },
};

test('quote: amount in base units, plain reply', async () => {
  const r = await handle('/quote 0.1 ETH USDC base', fake);
  assert.equal(fake.calls.at(-1)[1].amount, 100000000000000000n);
  assert.match(r, /0\.1 ETH → 143\.35142 USDC[\s\S]*PancakeSwap v3[\s\S]*Venues compared: 2/);
});
test('order: needs the user\'s own address, returns the unsigned transaction to sign in their wallet', async () => {
  assert.match(await handle('/order 0.1 ETH USDC base', fake), /your own wallet address/);
  const r = await handle(`/order 0.1 ETH USDC base 0x${'a'.repeat(40)}`, fake);
  assert.equal(fake.calls.at(-1)[1].taker, `0x${'a'.repeat(40)}`);
  assert.match(r, /Sign this transaction in your own wallet[\s\S]*to 0x7577/);
});
test('never asks for keys; unknown input gets help', async () => {
  const h = await handle('hello', fake);
  assert.match(h, /never ask for a private key/);
  assert.match(parse('/quote 1 ETH USDC mars').error, /Unknown chain/);
});
test('Solana /sellall: sell all and reclaim the deposit (closeInputAccount auto), reply says what comes back', async () => {
  const MINT = 'DpyVL7crxmDAgKuCZ6heGVkPzGAWyx7fkRDRrASadeep'; const WALLET = 'BXcKbgkXR3KmWW1xqfY3aRXwMHuGVvVK7AEJe3QcFxjM';
  const calls = [];
  const rh = { async order(p) { calls.push(p); return { transaction: 'AQAB'.repeat(40), otherAmountThreshold: '877737337', closeAccount: p.amount === '65685549511' ? { applied: true, rentReclaimLamports: 754475, feeLamports: 0 } : { applied: false, reason: 'not_full_balance', rentReclaimLamports: 0 } }; } };
  const r = await handle(`/sellall ${MINT} 65685549511 ${WALLET}`, rh);
  assert.deepEqual(calls[0], { chainId: 'solana', inputMint: MINT, outputMint: 'So11111111111111111111111111111111111111112', amount: '65685549511', taker: WALLET, closeInputAccount: 'auto' });
  assert.match(r, /at least 0\.877737 SOL[\s\S]*0\.000754 SOL deposit comes back to you, no fee/);
  assert.match(await handle(`/sellall ${MINT} 5 ${WALLET}`, rh), /stays open \(not_full_balance\)/);
  assert.match(await handle('/sellall nope', rh), /Use: \/sellall/);
});
