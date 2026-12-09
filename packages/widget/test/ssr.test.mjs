import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

// Next.js / Remix render on a server with no DOM: importing the widget there must not throw.
test('imports on a server (ESM and CommonJS) without a DOM', async () => {
  assert.equal(typeof globalThis.HTMLElement, 'undefined');
  const esm = await import('../dist/react.js');
  assert.equal(typeof esm.RouterHouseSwap, 'function');
  const idx = await import('../dist/index.js');
  assert.equal(typeof idx.defineRouterHouseSwap, 'function');
  const cjs = createRequire(import.meta.url)('../dist/react.cjs');
  assert.equal(typeof cjs.RouterHouseSwap, 'function');
});

test('Kit modules import on a server without a DOM', async () => {
  const kit = await import('../dist/kit.js');
  assert.equal(typeof kit.defineRouterHouseKit, 'function');
  kit.defineRouterHouseKit();
  const r = await import('../dist/kit-react.js');
  for (const n of ['RouterHouseTokenPicker', 'RouterHouseChainPicker', 'RouterHouseRoute', 'RouterHouseOrderStatus', 'RouterHouseFee']) assert.equal(typeof r[n], 'function', n);
  const cjs = createRequire(import.meta.url)('../dist/kit-react.cjs');
  assert.equal(typeof cjs.RouterHouseRoute, 'function');
  const icons = await import('../dist/token-icons.js');
  assert.equal(typeof icons.tokenIconUrl, 'function');
});
