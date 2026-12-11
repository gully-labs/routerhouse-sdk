// Cross-chain helpers (opens when RouterHouse switches cross-chain on). Fixtures only, no live call.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RouterHouse, RouterHouseError, executeXchainOrder, checkXchainOrder, decodeOpenCalldata, xchainQuery, waitForXchain, GULLY_ORDER_DATA_TYPEHASH } from '../dist/index.js';

const ZERO = '0x0000000000000000000000000000000000000000';
const USDC = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const U = '0x1111111111111111111111111111111111111111';
const OS = '0x9999999999999999999999999999999999999999';
const N = '0x' + '22'.repeat(32);
const w = (x) => BigInt(x).toString(16).padStart(64, '0');
const a = (x) => x.toLowerCase().slice(2).padStart(64, '0');

// open() calldata for this order (pinned against `cast calldata` in gully-ops l3/routerhouse-api/tests/xchain.test.mjs)
const DATA = { inputToken: USDC, inputAmount: '10000000', destinationChainId: 4663, outputToken: ZERO, outputAmount: '4919700000000000', recipient: U, refundTo: U, nonce: N };
const openData = (d = DATA, deadline = 1765368600) => '0xe917a962' + w(32) + w(deadline) + GULLY_ORDER_DATA_TYPEHASH.slice(2) + w(96) + w(256) + a(d.inputToken) + w(d.inputAmount) + w(d.destinationChainId) + a(d.outputToken) + w(d.outputAmount) + a(d.recipient) + a(d.refundTo) + N.slice(2);
const ORDER = () => ({
  state: 'ready',
  orderId: '0x' + 'ab'.repeat(32),
  order: { originChainId: 8453, originSettler: OS, user: U, fillDeadline: 1765368600, orderDataType: GULLY_ORDER_DATA_TYPEHASH, orderData: { ...DATA } },
  steps: [
    { step: 'approve-lock', chainId: 8453, transaction: { chainId: 8453, from: U, to: USDC, data: '0x095ea7b3' + a(OS) + w(DATA.inputAmount), value: '0' } },
    { step: 'open', chainId: 8453, transaction: { chainId: 8453, from: U, to: OS, data: openData(), value: '0' } },
  ],
  next: 'sign',
});
const PARAMS = { from: 8453, to: 4663, tokenIn: USDC, amountIn: 10_000_000n, tokenOut: ZERO, sender: U };

function fake(routes) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    const h = routes(new URL(url), init);
    return new Response(JSON.stringify(h.body), { status: h.status ?? 200, headers: { 'content-type': 'application/json' } });
  };
  return { fetch, calls };
}

test('xchainQuery: names the API uses, bigint amounts as integers', () => {
  const q = new URLSearchParams(xchainQuery({ ...PARAMS, slippageBps: 'auto' }));
  assert.equal(q.get('from'), '8453');
  assert.equal(q.get('to'), '4663');
  assert.equal(q.get('amountIn'), '10000000');
  assert.equal(q.get('slippageBps'), 'auto');
});

test('client.xchain: pairs and quote are GETs, order is a JSON POST with the sender, status names both chains', async () => {
  const f = fake((u) => ({ body: u.pathname === '/v1/xchain/order' ? ORDER() : { ok: true } }));
  const rh = new RouterHouse({ fetch: f.fetch });
  await rh.xchain.pairs();
  await rh.xchain.quote(PARAMS);
  await rh.xchain.order(PARAMS);
  await rh.xchain.status('0x' + 'ab'.repeat(32), 8453, 4663);
  assert.deepEqual(f.calls.map((c) => [c.init.method, new URL(c.url).pathname]), [['GET', '/v1/xchain/pairs'], ['GET', '/v1/xchain/quote'], ['POST', '/v1/xchain/order'], ['GET', '/v1/xchain/orders/0x' + 'ab'.repeat(32)]]);
  assert.deepEqual(JSON.parse(f.calls[2].init.body), { from: 8453, to: 4663, tokenIn: USDC, amountIn: '10000000', tokenOut: ZERO, sender: U });
  assert.equal(new URL(f.calls[3].url).search, '?from=8453&to=4663');
});

test('while cross-chain is off the API answers 404 and the helpers reject with it', async () => {
  const f = fake(() => ({ status: 404, body: { error: { code: 'NOT_FOUND', message: 'Unknown path' } } }));
  const rh = new RouterHouse({ fetch: f.fetch, retries: 0 });
  await assert.rejects(rh.xchain.quote(PARAMS), (e) => e instanceof RouterHouseError && e.status === 404);
  await assert.rejects(executeXchainOrder(rh, { sendTransaction: async () => { throw new Error('must not sign'); } }, PARAMS), (e) => e.status === 404);
});

test('decodeOpenCalldata reads the terms back', () => {
  const d = decodeOpenCalldata(openData());
  assert.equal(d.fillDeadline, 1765368600);
  assert.deepEqual(d.orderData, { ...DATA, inputToken: USDC });
});

test('checkXchainOrder refuses an order that pays someone else, refunds elsewhere, approves too much or hides other terms in open()', () => {
  assert.doesNotThrow(() => checkXchainOrder(ORDER(), PARAMS));
  const other = '0x7777777777777777777777777777777777777777';
  const o1 = ORDER(); o1.order.orderData.recipient = other;
  assert.throws(() => checkXchainOrder(o1, PARAMS), /another recipient/);
  const o2 = ORDER(); o2.order.orderData.refundTo = other;
  assert.throws(() => checkXchainOrder(o2, PARAMS), /refunds would go/);
  const o3 = ORDER(); o3.steps[0].transaction.data = '0x095ea7b3' + a(OS) + w(10n ** 30n);
  assert.throws(() => checkXchainOrder(o3, PARAMS), (e) => e.code === 'UNSAFE_APPROVAL');
  const o4 = ORDER(); o4.steps[1].transaction.data = openData({ ...DATA, recipient: other });
  assert.throws(() => checkXchainOrder(o4, PARAMS), /open\(\) carries another recipient/);
  const o5 = ORDER(); o5.steps[1].transaction.to = other;
  assert.throws(() => checkXchainOrder(o5, PARAMS), /not sent to the order settler/);
  const o6 = ORDER(); o6.steps[0].chainId = 56;
  assert.throws(() => checkXchainOrder(o6, PARAMS), /not on chain 8453/);
  const o7 = ORDER(); o7.steps[1].transaction.value = '5';
  assert.throws(() => checkXchainOrder(o7, PARAMS), /wrong value/);
});

test('executeXchainOrder: the wallet signs approve then open, each mined before the next; the destination swap is left to the recipient', async () => {
  let n = 0;
  const f = fake((u) => {
    if (u.pathname === '/v1/xchain/order') return { body: ORDER() };
    if (u.pathname.startsWith('/v1/status/')) return { body: { status: 'success' } };
    return { status: 404, body: {} };
  });
  const rh = new RouterHouse({ fetch: f.fetch });
  const sent = [];
  const sender = { sendTransaction: async (tx) => { sent.push(tx); return '0x' + String(++n).padStart(64, '0'); } };
  const r = await executeXchainOrder(rh, sender, PARAMS);
  assert.equal(r.orderId, '0x' + 'ab'.repeat(32));
  assert.equal(sent.length, 2);
  assert.ok(sent[0].data.startsWith('0x095ea7b3'));
  assert.ok(sent[1].data.startsWith('0xe917a962'));
  assert.ok(sent.every((t) => t.chainId === 8453 && t.account === U));
  assert.equal(r.hashes.length, 2);
});

test('executeXchainOrder: nothing is signed when the order fails the checks', async () => {
  const bad = ORDER(); bad.order.orderData.recipient = '0x7777777777777777777777777777777777777777';
  const f = fake(() => ({ body: bad }));
  const rh = new RouterHouse({ fetch: f.fetch });
  await assert.rejects(executeXchainOrder(rh, { sendTransaction: async () => { throw new Error('must not sign'); } }, PARAMS), (e) => e.code === 'UNSAFE_ORDER');
});

test('executeXchainOrder: a batching wallet gets the steps in one request', async () => {
  const f = fake(() => ({ body: ORDER() }));
  const rh = new RouterHouse({ fetch: f.fetch });
  let batch = null;
  const sender = { sendTransaction: async () => { throw new Error('one by one not expected'); }, sendCalls: async (calls) => { batch = calls; return ['0x' + '01'.repeat(32), '0x' + '02'.repeat(32)]; } };
  const r = await executeXchainOrder(rh, sender, PARAMS);
  assert.equal(batch.length, 2);
  assert.equal(r.hashes.length, 2);
});

test('waitForXchain polls until a final state', async () => {
  let i = 0;
  const f = fake(() => ({ body: { state: ++i < 2 ? 'open' : 'claimed' } }));
  const rh = new RouterHouse({ fetch: f.fetch });
  const st = await waitForXchain(rh, '0x' + 'ab'.repeat(32), 8453, 4663, { intervalMs: 1 });
  assert.equal(st.state, 'claimed');
});
