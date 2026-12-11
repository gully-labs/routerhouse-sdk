// Keeps skills/routerhouse/ byte-for-byte equal to the routerhouse pack of gully-labs/gully-agent-skills (the one
// source; the same files are served at https://docs.routerhouse.xyz/.well-known/agent-skills/). Never edit
// skills/routerhouse/ here: change the pack, then copy it with
//   node tools/sync-skill.mjs --from <gully-agent-skills checkout> [--commit <sha>]
// which copies packs/routerhouse/skills/routerhouse/** at that commit into skills/routerhouse/ (for
// `npx skills add <org>/routerhouse-sdk`) and packages/sdk/skills/routerhouse/ (shipped in @routerhouse/sdk, so
// `npx skills sync` links it from node_modules), and rewrites skills/SOURCE.json.
// tools/skill.test.mjs fails when a file here differs from the hashes in skills/SOURCE.json.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
export const SOURCE = new URL('skills/SOURCE.json', ROOT);
export const COPIES = ['skills/routerhouse/', 'packages/sdk/skills/routerhouse/'];
export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
  const from = arg('--from');
  if (!from) { console.error('usage: node tools/sync-skill.mjs --from <gully-agent-skills checkout> [--commit <sha>]'); process.exit(2); }
  const git = (...a) => execFileSync('git', ['-C', from, ...a], { encoding: 'buffer', maxBuffer: 1 << 24 });
  const commit = git('rev-parse', arg('--commit') ?? 'origin/main').toString().trim();
  const prefix = 'packs/routerhouse/skills/routerhouse/';
  const files = git('ls-tree', '-r', '--name-only', commit, prefix).toString().trim().split('\n').filter(Boolean);
  const out = {};
  for (const f of files) {
    const rel = f.slice(prefix.length);
    const buf = git('show', `${commit}:${f}`);
    for (const c of COPIES) {
      const to = new URL(`${c}${rel}`, ROOT);
      mkdirSync(dirname(fileURLToPath(to)), { recursive: true });
      writeFileSync(to, buf);
    }
    out[rel] = sha256(buf);
  }
  writeFileSync(SOURCE, JSON.stringify({ $comment: 'Written by tools/sync-skill.mjs. Do not edit skills/routerhouse/ by hand.', repo: 'gully-labs/gully-agent-skills', path: prefix, commit, files: out }, null, 2) + '\n');
  console.log(`skills/routerhouse = ${commit.slice(0, 8)} (${files.length} files)`);
}
