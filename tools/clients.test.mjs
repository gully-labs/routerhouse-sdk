import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate } from './gen-clients.mjs';

test('generated Python and Go clients are current with openapi/openapi.json', () => {
  for (const [p, s] of Object.entries(generate())) assert.equal(readFileSync(new URL('../' + p, import.meta.url), 'utf8'), s, `${p} is stale: run npm run gen:clients`);
});

test('public wording rules: no "best price", "cheapest" or "only router" anywhere shipped', () => {
  const files = ['openapi/openapi.json', 'packages/widget/src/element.ts', 'packages/cli/src/cli.ts', 'packages/react-native/src/SwapSheet.tsx', 'clients/python/README.md', 'README.md', 'docs/gully-wallet.md',
    ...['sdk', 'react', 'widget', 'react-native', 'cli', 'create-routerhouse'].map((d) => `packages/${d}/README.md`)];
  for (const f of files) assert.doesNotMatch(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /best price|cheapest|only router/i, f);
});
