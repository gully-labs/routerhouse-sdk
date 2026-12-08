import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

test('CommonJS build has the same exports as the ESM build', async () => {
  const esm = await import('../dist/index.js');
  const cjs = createRequire(import.meta.url)('../dist/index.cjs');
  assert.deepEqual(Object.keys(cjs).sort(), Object.keys(esm).sort());
  assert.equal(new cjs.RouterHouse({ fetch: async () => new Response('{}') }).baseUrl, 'https://api.routerhouse.xyz');
});
