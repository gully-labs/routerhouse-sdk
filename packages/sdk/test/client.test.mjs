import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RouterHouse, RouterHouseError, executeOrder, eip1193Sender, formatUnits, parseUnits, NATIVE } from '../dist/index.js';

const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const TAKER = '0x1111111111111111111111111111111111111111';
function fake(routes) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    const u = new URL(url);
    const h = routes(u, calls.length);
    return new Response(JSON.stringify(h.body), { status: h.status ?? 200, headers: { 'content-type': 'application/json', 'x-ratelimit-limit': '5', 'x-ratelimit-remaining': '4', 'x-ratelimit-tier': 'keyless', ...(h.headers ?? {}) } });
  };
  return { fetch, calls };
}

test('quote builds the query and reads rate-limit headers', async () => {
  const f = fake(() => ({ body: { outAmount: '10', venues: [] } }));
  const rh = new RouterHouse({ fetch: f.fetch, apiKey: 'rk_x' });
  const q = await rh.quote({ chainId: 8453, inputToken: NATIVE, outputToken: USDC, amount: 10n ** 15n, slippageBps: 'auto', excludeVenues: ['UNISWAP_V2'] });
  assert.equal(q.outAmount, '10');
  const u = new URL(f.calls[0].url);
  assert.equal(u.origin, 'https://api.routerhouse.xyz');
  assert.equal(u.pathname, '/v1/quote');
  assert.equal(u.searchParams.get('amount'), '1000000000000000');
  assert.equal(u.searchParams.get('slippageBps'), 'auto');
  assert.equal(u.searchParams.get('excludeVenues'), 'UNISWAP_V2');
  assert.equal(f.calls[0].init.headers['x-api-key'], 'rk_x');
  assert.equal(rh.lastRateLimit.limit, 5);
});

test('errors are typed with the API code and retry hint', async () => {
  const f = fake(() => ({ status: 429, body: { error: { code: 'RATE_LIMITED', message: 'slow down' } }, headers: { 'retry-after': '2' } }));
  const rh = new RouterHouse({ fetch: f.fetch });
  await assert.rejects(rh.chains(), (e) => e instanceof RouterHouseError && e.code === 'RATE_LIMITED' && e.status === 429 && e.retryAfter === 2 && e.retryable);
  const n = new RouterHouse({ fetch: async () => { throw new TypeError('fetch failed'); } });
  await assert.rejects(n.chains(), (e) => e.code === 'NETWORK');
});

test('executeOrder: approvals first, waits for them, then the swap; the wallet signs every step', async () => {
  let orders = 0;
  const f = fake((u) => {
    if (u.pathname === '/v1/order') {
      orders++;
      return { body: orders === 1
        ? { approvals: [{ transaction: { chainId: 8453, to: USDC, data: '0x095ea7b3', value: '0' } }], transaction: null, next: 'approve' }
        : { approvals: [], transaction: { chainId: 8453, to: '0x7577aEcB9862a7a6022Dcf1D3a3623ED91EdD9c6', data: '0xabcdef01', value: '0' } } };
    }
    if (u.pathname.startsWith('/v1/status/')) return { body: { status: 'success' } };
    return { status: 404, body: {} };
  });
  const sent = [];
  const sender = { async sendTransaction(tx) { sent.push(tx); return '0x' + String(sent.length).padStart(64, '0'); } };
  const rh = new RouterHouse({ fetch: f.fetch });
  const r = await executeOrder(rh, sender, { chainId: 8453, inputToken: USDC, outputToken: NATIVE, amount: '1000000', taker: TAKER });
  assert.equal(sent.length, 2);
  assert.equal(sent[0].to, USDC);
  assert.equal(sent[1].data, '0xabcdef01');
  assert.equal(orders, 2);
  assert.match(r.hash, /^0x0+2$/);
});

test('eip1193Sender switches chain when needed and sends hex value', async () => {
  const reqs = [];
  const provider = { async request(a) { reqs.push(a); if (a.method === 'eth_chainId') return '0x1'; return '0xhash'; } };
  const h = await eip1193Sender(provider).sendTransaction({ to: USDC, data: '0x', value: 16n, chainId: 8453, account: TAKER });
  assert.equal(h, '0xhash');
  assert.deepEqual(reqs[1], { method: 'wallet_switchEthereumChain', params: [{ chainId: '0x2105' }] });
  assert.equal(reqs[2].params[0].value, '0x10');
});

test('units', () => {
  assert.equal(formatUnits(1500000n, 6), '1.5');
  assert.equal(parseUnits('0.01', 18), 10n ** 16n);
  assert.throws(() => parseUnits('1.2345678', 6));
});
