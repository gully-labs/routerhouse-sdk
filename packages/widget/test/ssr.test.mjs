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
