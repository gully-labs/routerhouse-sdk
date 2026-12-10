import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RouterHouse, RouterHouseError, verifyWebhookSignature, parseWebhook } from '../dist/index.js';

const fx = JSON.parse(readFileSync(new URL('../../../examples/fixtures/webhook.json', import.meta.url), 'utf8'));

test('verifyWebhookSignature: shared test vector passes; a changed body, old timestamp or other secret fails', async () => {
  assert.equal(await verifyWebhookSignature(fx.body, fx.header, fx.secret, { nowS: fx.t + 10 }), true);
  assert.equal(await verifyWebhookSignature(fx.body + ' ', fx.header, fx.secret, { nowS: fx.t + 10 }), false);
  assert.equal(await verifyWebhookSignature(fx.body, fx.header, fx.secret, { nowS: fx.t + 301 }), false);
  assert.equal(await verifyWebhookSignature(fx.body, fx.header, 'whsec_other', { nowS: fx.t + 10 }), false);
  assert.equal(await verifyWebhookSignature(fx.body, null, fx.secret), false);
  assert.equal(await verifyWebhookSignature(fx.body, 't=1,v1=zz', fx.secret), false);
  const ev = await parseWebhook(fx.body, fx.header, fx.secret, { nowS: fx.t });
  assert.equal(ev.type, 'order.filled');
});

test('webhooks.create POSTs JSON with the key and is never retried; orderState and status with orderId', async () => {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    if (init.method === 'POST' && calls.length === 1) return new Response(JSON.stringify({ error: { code: 'BUSY', message: 'busy' } }), { status: 503, headers: { 'content-type': 'application/json' } });
    return new Response(JSON.stringify({ id: 'whe_x', secret: 'whsec_x', state: 'filled' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const rh = new RouterHouse({ fetch, apiKey: 'rk_x' });
  await assert.rejects(rh.webhooks.create({ url: 'https://example.com/hook', events: ['order.filled'] }), RouterHouseError);
  assert.equal(calls.length, 1, 'a POST is not retried');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers['content-type'], 'application/json');
  assert.deepEqual(JSON.parse(calls[0].init.body), { url: 'https://example.com/hook', events: ['order.filled'] });
  await rh.webhooks.update('whe_x', { active: false });
  assert.equal(calls[1].init.method, 'PATCH');
  await rh.webhooks.deliveries({ endpointId: 'whe_x', limit: 5 });
  assert.equal(new URL(calls[2].url).pathname, '/v1/webhooks/whe_x/deliveries');
  await rh.orderState('ord_1', '0xab');
  assert.equal(new URL(calls[3].url).pathname + new URL(calls[3].url).search, '/v1/orders/ord_1?tx=0xab');
  await rh.status('0xab', 8453, undefined, 'ord_1');
  assert.equal(new URL(calls[4].url).searchParams.get('orderId'), 'ord_1');
});
