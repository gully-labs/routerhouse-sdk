import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PACKAGES, expected, ordered } from './sync-meta.mjs';

test('every package.json carries the shared metadata from tools/package-meta.json', () => {
  for (const dir of PACKAGES) {
    const cur = JSON.parse(readFileSync(new URL(`../${dir}/package.json`, import.meta.url), 'utf8'));
    assert.deepEqual(cur, ordered(expected(dir, cur)), `${dir}: run node tools/sync-meta.mjs`);
  }
});

test('internal dependencies pin the version in this repo', () => {
  const v = JSON.parse(readFileSync(new URL('../packages/sdk/package.json', import.meta.url), 'utf8')).version;
  for (const dir of PACKAGES) {
    const p = JSON.parse(readFileSync(new URL(`../${dir}/package.json`, import.meta.url), 'utf8'));
    if (p.dependencies?.['@routerhouse/sdk']) assert.equal(p.dependencies['@routerhouse/sdk'], v, dir);
    // @routerhouse/stealth ships on the npm tag 'experimental' only: its version is the release version + -experimental.N
    if (dir === 'packages/stealth') assert.match(p.version, new RegExp(`^${v.replace(/\./g, '\\.')}-experimental\\.\\d+$`), `${dir} version`);
    else assert.equal(p.version, v, `${dir} version`);
  }
});
