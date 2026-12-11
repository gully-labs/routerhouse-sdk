// The agent skill in skills/routerhouse/ must be byte-for-byte the routerhouse pack recorded in skills/SOURCE.json
// (copied by tools/sync-skill.mjs from gully-labs/gully-agent-skills). Edit the pack there, never here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COPIES, SOURCE, sha256 } from './sync-skill.mjs';

const dirOf = (c) => fileURLToPath(new URL(`../${c}`, import.meta.url));
const dir = dirOf(COPIES[0]);
const list = (d, base = '') => readdirSync(d).flatMap((n) => statSync(join(d, n)).isDirectory() ? list(join(d, n), `${base}${n}/`) : [`${base}${n}`]);

for (const c of COPIES) test(`${c} equals the pack at the recorded commit`, () => {
  const src = JSON.parse(readFileSync(SOURCE, 'utf8'));
  assert.match(src.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(list(dirOf(c)).sort(), Object.keys(src.files).sort(), 'file list differs from skills/SOURCE.json');
  for (const [f, h] of Object.entries(src.files)) assert.equal(sha256(readFileSync(join(dirOf(c), f))), h, `${c}${f} was edited here; change the pack and run tools/sync-skill.mjs`);
});

test('@routerhouse/sdk ships the skill (npx skills sync finds skills/<name>/SKILL.md in the package)', () => {
  const pkg = JSON.parse(readFileSync(new URL('../packages/sdk/package.json', import.meta.url), 'utf8'));
  assert.ok(pkg.files.includes('skills'), 'packages/sdk/package.json files lacks "skills"');
});

test('SKILL.md has the Agent Skills front matter (name routerhouse, a description)', () => {
  const md = readFileSync(join(dir, 'SKILL.md'), 'utf8');
  const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(fm, 'front matter');
  assert.match(fm[1], /^name: routerhouse$/m);
  assert.match(fm[1], /^description: .{40,}/m);
});
