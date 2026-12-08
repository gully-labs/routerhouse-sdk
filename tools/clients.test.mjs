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

// Owner rule 2026-12-08: the audit status of the fill router is said in ONE place, docs.routerhouse.xyz/fees/. Nothing
// this repo ships (packages, clients, docs, spec, examples) repeats it. The API's `audited` / `fillRouterAudited`
// fields are data, not wording, and stay typed.
test('audit wording appears nowhere in this repo (it lives on docs.routerhouse.xyz/fees/)', async () => {
  const { readdirSync } = await import('node:fs');
  const root = new URL('../', import.meta.url);
  // Built files (dist/) are read too: what npm ships is what counts.
  const SKIP = new Set(['node_modules', '.git', 'package-lock.json']);
  const files = [];
  const walk = (dir) => {
    for (const e of readdirSync(new URL(dir || './', root), { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const p = dir + e.name;
      if (e.isDirectory()) walk(p + '/');
      else if (p !== 'tools/clients.test.mjs' && !/[.](png|jpg|webp|ico|woff2?|tgz|pyc)$/.test(e.name)) files.push(p);
    }
  };
  walk('');
  assert.ok(files.length > 50, 'the walk listed the repo');
  for (const f of files) assert.doesNotMatch(readFileSync(new URL(f, root), 'utf8'), /not audited|unaudited|not been audited|no external audit/i, f);
});
