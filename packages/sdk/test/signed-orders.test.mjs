import { test } from 'node:test';
import assert from 'node:assert/strict';
// Node 18 has no Web Crypto global (the SDK then asks for an explicit nonce); the tests give it one
if (!globalThis.crypto) globalThis.crypto = (await import('node:crypto')).webcrypto;
const viem = await import('viem').catch(() => null);
import { buildLimitOrder, buildDcaSlices, signedOrderTypedData, typedDataJson, approvalTotal, orderJson, SignedOrders, cancelMessage } from '../dist/index.js';

const A = (n) => '0x' + String(n).repeat(40);

test('typed data hashes to the digest GullyCoreSignedOrders + Permit2 check on chain', { skip: viem ? false : 'viem is not installed here (the order-book service and the forge test check the same constant)' }, () => {
  const { hashTypedData } = viem;
  const o = { maker: A(1), recipient: A(2), tokenIn: A(3), tokenOut: A(4), amountIn: 1000n, minOut: 1900n, notBefore: 3600n, deadline: 7200n, nonce: 7n, maxFeePips: 850, dcaSlices: 3, dcaIndex: 1, dcaInterval: 3600, dcaStart: 0n };
  // same constant as the forge test test_hashes_matchTheServiceTypedData
  assert.equal(hashTypedData(signedOrderTypedData(485590, A(5), o)), '0x26222bdb78f683fab22b3232e399aff544ad714062888cfc80af8c20b25e5bf2');
  const j = JSON.parse(typedDataJson(485590, A(5), o));
  assert.equal(j.message.witness.amountIn, '1000');
  assert.ok(j.types.EIP712Domain);
});

test('limit order and DCA builders follow the contract rules', () => {
  const l = buildLimitOrder({ maker: A(1), tokenIn: A(3), tokenOut: A(4), amountIn: 10n, minOut: 19n, now: 1000 });
  assert.equal(l.deadline - l.notBefore, 7n * 86400n);
  assert.equal(l.maxFeePips, 850);
  assert.throws(() => buildLimitOrder({ maker: A(1), tokenIn: A(3), tokenOut: A(4), amountIn: 10n, minOut: 0n }));
  assert.throws(() => buildLimitOrder({ maker: A(1), tokenIn: A(3), tokenOut: A(4), amountIn: 10n, minOut: 1n, lifetimeSec: 31 * 86400 }));
  const d = buildDcaSlices({ maker: A(1), tokenIn: A(3), tokenOut: A(4), amountPerSlice: 5n, minOutPerSlice: 9n, slices: 4, intervalSec: 3600, start: 1000 });
  assert.equal(d.length, 4);
  assert.equal(d[2].notBefore, 1000n + 7200n);
  assert.equal(d[2].deadline, 1000n + 10800n);
  assert.equal(new Set(d.map((x) => x.nonce)).size, 4);
  assert.equal(approvalTotal(d), 20n);
  assert.throws(() => buildDcaSlices({ maker: A(1), tokenIn: A(3), tokenOut: A(4), amountPerSlice: 5n, minOutPerSlice: 9n, slices: 200, intervalSec: 2 * 86400 }));
  assert.equal(orderJson(d[0]).dcaSlices, '4');
});

test('client posts to the order book and surfaces API errors', async () => {
  const calls = [];
  const fetch = async (url, init) => { calls.push({ url, init }); return { ok: url.includes('/limit/'), status: url.includes('/limit/') ? 200 : 404, json: async () => (url.includes('/limit/') ? { id: 'lim_1' } : { error: { code: 'NOT_OPEN', message: 'not open' } }) }; };
  const c = new SignedOrders({ apiKey: 'k', fetch });
  assert.equal((await c.getLimit('lim_1')).id, 'lim_1');
  await assert.rejects(c.placeLimit(485590, buildLimitOrder({ maker: A(1), tokenIn: A(3), tokenOut: A(4), amountIn: 1n, minOut: 2n }), '0x'), /not open/);
  assert.equal(calls[1].init.headers['x-api-key'], 'k');
  assert.equal(JSON.parse(calls[1].init.body).order.amountIn, '1');
  assert.equal(cancelMessage('lim_1'), 'Cancel RouterHouse order lim_1');
});

test('a floor is required: minOut 0, 1 or missing is refused by the builders (FLOOR_REQUIRED)', () => {
  const base = { maker: A(1), tokenIn: A(3), tokenOut: A(4), amountIn: 10n };
  for (const minOut of [0n, 1n, undefined]) assert.throws(() => buildLimitOrder({ ...base, minOut }), (e) => e.code === 'FLOOR_REQUIRED');
  const dca = { maker: A(1), tokenIn: A(3), tokenOut: A(4), amountPerSlice: 5n, slices: 4, intervalSec: 3600 };
  for (const minOutPerSlice of [0n, 1n, undefined]) assert.throws(() => buildDcaSlices({ ...dca, minOutPerSlice }), (e) => e.code === 'FLOOR_REQUIRED');
  assert.equal(buildLimitOrder({ ...base, minOut: 2n }).minOut, 2n);
});
