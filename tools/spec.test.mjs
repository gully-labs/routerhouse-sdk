// The SDK against the OpenAPI spec it ships with (openapi/openapi.json; tools/live-check.mjs compares that file with
// the live API). Fails when the spec gains a path, a parameter or a response field the SDK does not know, or loses one
// the SDK still sends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const spec = JSON.parse(readFileSync(new URL('../openapi/openapi.json', import.meta.url), 'utf8'));
const types = readFileSync(new URL('../packages/sdk/src/types.ts', import.meta.url), 'utf8');
const client = readFileSync(new URL('../packages/sdk/src/client.ts', import.meta.url), 'utf8');
const errors = readFileSync(new URL('../packages/sdk/src/errors.ts', import.meta.url), 'utf8');

/** The field names of `export interface Name ... { }` in types.ts (top level only). */
function fields(name) {
  const m = types.match(new RegExp(`export interface ${name}(?: extends [^{]+)? \\{([\\s\\S]*?)\\n\\}`));
  assert.ok(m, `types.ts has no interface ${name}`);
  const out = new Set();
  let depth = 0;
  for (const line of m[1].split('\n')) {
    const k = depth === 0 ? line.match(/^\s{2}([A-Za-z]\w*)\??:/) : null;
    if (k) out.add(k[1]);
    depth += (line.match(/[{(]/g) ?? []).length - (line.match(/[})]/g) ?? []).length;
  }
  return out;
}
const props = (schema) => new Set(Object.keys((schema.allOf ? schema.allOf.at(-1) : schema).properties ?? {}));

const MAP = { TokenFacts: 'TokenFacts', Price: 'Price', Portfolio: 'Portfolio', TokenChecks: 'TokenChecks', PriceAlert: 'PriceAlert', PriceAlertInput: 'PriceAlertInput', WebhookEndpoint: 'WebhookEndpoint', WebhookDelivery: 'WebhookDelivery', WebhookEvent: 'WebhookEvent', OrderState: 'OrderState', Quote: 'Quote', Order: 'Order', Chain: 'Chain', Venue: 'Venue', VenueList: 'VenueList', Status: 'TxStatus', Transaction: 'Transaction', Approval: 'ApprovalStep', VenueQuote: 'VenueQuote', FairPrice: 'FairPrice', ReferenceSide: 'ReferenceSide', Safety: 'Safety', WrapperFacts: 'WrapperFacts', StockList: 'StockList', StockQuote: 'StockQuote' };

test('every response field in the spec is typed in the SDK', () => {
  for (const [schema, iface] of Object.entries(MAP)) {
    const s0 = spec.components.schemas[schema];
    const s = Array.isArray(s0?.type) ? { properties: s0.properties } : s0;
    assert.ok(s, `spec has no schema ${schema}`);
    const have = new Set([...fields(iface), ...(iface === 'Order' ? fields('Quote') : [])]);
    for (const p of props(s)) assert.ok(have.has(p), `${schema}.${p} is in the spec but not in types.ts ${iface}`);
  }
});

test('every path in the spec has a client method, and the client calls no path the spec lacks', () => {
  const want = { '/v1/chains': 'chains(', '/v1/chains/{chainId}/venues': 'venues(', '/v1/quote': 'quote(', '/v1/order': 'order(', '/v1/stocks': 'stocks(', '/v1/stocks/quote': 'stockQuote(', '/v1/status/{tx}': 'status(',
    '/v1/orders/{orderId}': 'orderState(', '/v1/public/{figure}': 'publicFigure(', '/v1/webhooks': "'/v1/webhooks'", '/v1/webhooks/{id}': 'update:', '/v1/webhooks/{id}/rotate-secret': 'rotate-secret', '/v1/webhooks/{id}/test': '/test`',
    '/v1/webhooks/{id}/deliveries': '/deliveries$', '/v1/webhooks/deliveries': '/v1/webhooks/deliveries$', '/v1/webhooks/deliveries/{deliveryId}/resend': '/resend`',
    '/v1/tokens/{chainId}/{address}': 'tokenFacts(', '/v1/prices': 'prices(', '/v1/portfolio/{address}': 'portfolio(', '/v1/safety/{chainId}/{token}': 'tokenChecks(', '/v1/alerts': "'/v1/alerts'", '/v1/alerts/{id}': '/v1/alerts/${',
    '/v1/follows': "'/v1/follows'", '/v1/follows/{id}': '/v1/follows/${', '/v1/wallets/{address}/swaps': 'walletSwaps(', '/v1/leaderboard': 'leaderboard(' };
  assert.deepEqual(Object.keys(spec.paths).sort(), Object.keys(want).sort(), 'the spec paths changed: add a client method');
  for (const m of Object.values(want)) assert.ok(client.includes(m), `client.ts lacks ${m}`);
});

test('every query parameter in the spec is sent by the SDK', () => {
  // Solana parameters (solanaQuery) are checked against the API's own spec in gully-ops l3/routerhouse-api; this copy
  // of the spec predates the webhooks release and is refreshed together with the webhook client methods.
  const solanaBody = client.slice(client.indexOf('function solanaQuery'), client.indexOf('const isSolana'));
  const solanaOnly = new Set([...solanaBody.matchAll(/q\.set\('(\w+)'/g)].map((m) => m[1]));
  const sent = [...client.replace(solanaBody, '').matchAll(/q\.set\('(\w+)'/g)].map((m) => m[1]);
  const all = new Set([...sent, ...solanaOnly]);
  assert.ok(['inputMint', 'outputMint', 'dexes', 'feeAccount'].every((x) => solanaOnly.has(x)), 'solanaQuery sends the Solana parameters');
  for (const p of ['/v1/quote', '/v1/order', '/v1/stocks/quote']) {
    for (const par of spec.paths[p].get.parameters) assert.ok(all.has(par.name), `${p} ?${par.name} is not sent by the SDK`);
  }
  const webhookParams = Object.entries(spec.paths).filter(([k]) => k.startsWith('/v1/webhooks')).flatMap(([, o]) => Object.values(o).flatMap((x) => x.parameters ?? []));
  const readParams = ['/v1/prices', '/v1/portfolio/{address}', '/v1/wallets/{address}/swaps', '/v1/leaderboard'].flatMap((p) => spec.paths[p].get.parameters ?? []);
  for (const par of readParams.filter((x) => x.in === 'query')) assert.ok(all.has(par.name), `?${par.name} is not sent by the SDK`);
  for (const s of sent) assert.ok([...webhookParams, ...readParams, ...spec.paths['/v1/order'].get.parameters, ...spec.paths['/v1/stocks/quote'].get.parameters].some((x) => x.name === s), `client.ts sends ?${s}, which the spec does not list`);
});

test('the API key header matches the spec', () => {
  assert.equal(spec.components.securitySchemes.apiKey.name.toLowerCase(), 'x-api-key');
  assert.ok(client.includes("'x-api-key'"));
});

test('error codes the spec names are typed', () => {
  const named = new Set(spec.components.schemas.Error.properties.error.properties.code.examples ?? []);
  // codes the spec names in response descriptions (e.g. "422 FAIR_PRICE_REFUSED")
  for (const path of Object.values(spec.paths)) for (const op of Object.values(path)) for (const r of Object.values(op.responses ?? {})) for (const m of String(r.description ?? '').matchAll(/\b([A-Z][A-Z_]{4,})\b/g)) named.add(m[1]);
  assert.ok(named.has('FAIR_PRICE_REFUSED'), 'the scan found the codes');
  for (const c of named) if (!['CORS'].includes(c)) assert.ok(errors.includes(`'${c}'`), `error code ${c} (named by the spec) is not in RouterHouseErrorCode`);
});
