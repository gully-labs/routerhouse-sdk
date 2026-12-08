import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, writeFileSync, mkdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { create, parse, RANGES, FALLBACK_CHAINS, findChain, loadChains } from '../bin/create.mjs';

const tmp = () => mkdtempSync(join(tmpdir(), 'crh-'));
const ver = (p) => JSON.parse(readFileSync(new URL(`../../${p}/package.json`, import.meta.url), 'utf8')).version;

test('ranges follow the packages in this repo', () => {
  const [ma, mi] = ver('sdk').split('.');
  assert.equal(RANGES.sdk, `^${ma}.${mi}.0`);
  assert.equal(RANGES.widget, ver('widget').split('.').slice(0, 2).join('.'));
});

test('node template', () => {
  const d = tmp();
  const r = create(parse(['My App']), d);
  assert.equal(r.name, 'my-app');
  const pkg = JSON.parse(readFileSync(join(r.dir, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies['@routerhouse/sdk'], RANGES.sdk);
  assert.match(readFileSync(join(r.dir, 'quote.mjs'), 'utf8'), /process\.env\.CHAIN \?\? 8453/);
  assert.ok(existsSync(join(r.dir, '.env.example')));
  assert.match(readFileSync(join(r.dir, '.gitignore'), 'utf8'), /\.env/);
});

test('web template on elysium', () => {
  const r = create(parse(['w', '--template', 'web', '--chain', 'elysium']), tmp());
  const html = readFileSync(join(r.dir, 'index.html'), 'utf8');
  assert.match(html, /chain="99901"/);
  assert.match(html, /@routerhouse\/widget@0\.1\//);
});

test('refuses a non-empty folder, unknown template and chain', () => {
  const d = tmp(); mkdirSync(join(d, 'x')); writeFileSync(join(d, 'x', 'a'), '1');
  assert.throws(() => create(parse(['x']), d), /not empty/);
  assert.throws(() => create(parse(['y', '--template', 'vue']), d), /unknown template/);
  assert.throws(() => create(parse(['y', '--chain', 'mars']), d), /unknown chain/);
});

test('runs through a bin symlink (npm create path)', (t) => {
  const d = tmp();
  const link = join(d, 'create-routerhouse');
  try { symlinkSync(new URL('../bin/create.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), link); } catch { t.skip('no symlinks here'); return; }
  execFileSync(process.execPath, [link, 'app'], { cwd: d, stdio: 'pipe' });
  assert.ok(existsSync(join(d, 'app', 'quote.mjs')));
});

test('built-in chain list equals the SDK generated fallback (drift)', () => {
  const src = readFileSync(new URL('../../sdk/src/chains.generated.ts', import.meta.url), 'utf8');
  const ids = [...src.matchAll(/chainId: (\d+), name: "([^"]+)", family: "(\w+)", nativeToken: "([^"]+)"/g)].map((m) => ({ chainId: Number(m[1]), name: m[2], family: m[3], nativeToken: m[4] }));
  assert.ok(ids.length >= 5);
  assert.deepEqual(FALLBACK_CHAINS, ids);
});

test('every served chain makes a node starter (Anubis and Elysium included), by name or id', () => {
  for (const c of FALLBACK_CHAINS) {
    const r = create(parse([`a${c.chainId}`, '--chain', String(c.chainId)]), tmp());
    assert.match(readFileSync(join(r.dir, 'quote.mjs'), 'utf8'), new RegExp(`CHAIN \\?\\? ${c.chainId}`));
  }
  assert.equal(findChain('anubis').chainId, 6714);
  assert.equal(findChain('elysium').chainId, 99901);
  assert.equal(findChain('kinetiq-elysium').chainId, 99901);
});

test('a chain only the live API serves is accepted without a code change', async () => {
  const chains = await loadChains(async () => new Response(JSON.stringify({ chains: [...FALLBACK_CHAINS, { chainId: 42161, name: 'Arbitrum One', family: 'evm', nativeToken: 'ETH', status: 'live' }] })));
  const r = create(parse(['arb', '--chain', 'arbitrum']), tmp(), chains);
  assert.equal(r.chain.chainId, 42161);
  const off = await loadChains(async () => { throw new TypeError('offline'); });
  assert.deepEqual(off, FALLBACK_CHAINS);
});
