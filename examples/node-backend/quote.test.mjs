// Offline checks (node --test): the webhook check against the shared test vector, and the backend's own routes with
// a stand-in API. LIVE=1 also quotes Base on https://api.routerhouse.xyz through the backend.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifyWebhook } from './routerhouse.mjs';

const fx = JSON.parse(readFileSync(new URL('../fixtures/webhook.json', import.meta.url), 'utf8'));

test('verifyWebhook: the shared test vector passes, a changed body or an old timestamp fails', () => {
  assert.equal(verifyWebhook(fx.body, fx.header, fx.secret, { nowS: fx.t + 10 }), true);
  assert.equal(verifyWebhook(fx.body + ' ', fx.header, fx.secret, { nowS: fx.t + 10 }), false);
  assert.equal(verifyWebhook(fx.body, fx.header, fx.secret, { nowS: fx.t + 301 }), false);
  assert.equal(verifyWebhook(fx.body, fx.header, 'whsec_other', { nowS: fx.t + 10 }), false);
});

test('backend: /quote and webhooks', { skip: !process.env.LIVE && 'set LIVE=1 to call the live API' }, async (t) => {
  process.env.ROUTERHOUSE_WEBHOOK_SECRET = fx.secret;
  const { server } = await import('./server.mjs');
  await new Promise((r) => server.listen(0, r));
  t.after(() => { server.close(); server.closeAllConnections?.(); }); // also when an assertion fails: an open server would keep node --test running
  const base = `http://127.0.0.1:${server.address().port}`;
  const q = await (await fetch(`${base}/quote?chainId=8453&sell=0x0000000000000000000000000000000000000000&buy=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913&amount=1000000000000000`)).json();
  assert.ok(q.venues.length >= 1 && /^\d+$/.test(q.outAmount), JSON.stringify(q));
  const bad = await fetch(`${base}/webhooks/routerhouse`, { method: 'POST', body: fx.body, headers: { 'routerhouse-signature': fx.header } });
  assert.equal(bad.status, 401, 'the vector is older than 5 minutes, so it is refused live');
  server.close();
});

test('Solana: quote and order ask chainId=solana with mints and a taker; nothing is signed here', async () => {
  const seen = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (u) => { seen.push(String(u)); return { ok: true, status: 200, json: async () => ({ outAmount: '592187', minOutAmount: '590410', routePlan: [{ venue: 'Raydium CLMM' }], transaction: 'AQAB' }) }; };
  try {
    const { solanaQuote, solanaOrder, SOL, USDC } = await import('./solana.mjs');
    const q = await solanaQuote({ amount: 10000000 });
    assert.equal(q.outAmount, '592187');
    await solanaOrder({ amount: 10000000, taker: 'BVdhH5HXyVSiV8pGBn5gTpmhexWq1y7mKbBbrqh2Gf7t' });
    assert.match(seen[0], new RegExp(`/v1/quote\\?chainId=solana&inputMint=${SOL}&outputMint=${USDC}&amount=10000000`));
    assert.match(seen[1], /\/v1\/order\?chainId=solana&.*taker=BVdh/);
  } finally { globalThis.fetch = real; }
});
