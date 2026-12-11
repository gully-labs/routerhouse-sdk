// Writes the shared metadata from tools/package-meta.json into every published package.json (repository, bugs,
// homepage, author, license, engines, keywords). Usage: node tools/sync-meta.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
export const PACKAGES = ['packages/sdk', 'packages/react', 'packages/widget', 'packages/react-native', 'packages/cli', 'packages/create-routerhouse', 'packages/mcp', 'packages/stealth'];

export function expected(dir, pkg, meta = JSON.parse(readFileSync(new URL('tools/package-meta.json', ROOT), 'utf8'))) {
  const out = { ...pkg };
  out.license = meta.license;
  out.author = meta.author;
  out.homepage = meta.homepage[dir];
  out.bugs = { url: `${meta.repository}/issues` };
  out.repository = { type: 'git', url: `git+${meta.repository}.git`, directory: dir };
  out.engines = { ...(pkg.engines ?? {}), ...(meta.enginesFor?.[dir] ?? meta.engines) };
  out.keywords = meta.keywords[dir];
  return out;
}

const ORDER = ['name', 'version', 'description', 'keywords', 'homepage', 'bugs', 'repository', 'license', 'author', 'type', 'sideEffects', 'bin', 'main', 'module', 'types', 'react-native', 'exports', 'unpkg', 'jsdelivr', 'files', 'scripts', 'dependencies', 'peerDependencies', 'peerDependenciesMeta', 'engines', 'publishConfig'];
export function ordered(o) {
  const r = {};
  for (const k of ORDER) if (k in o) r[k] = o[k];
  for (const k of Object.keys(o)) if (!(k in r)) r[k] = o[k];
  return r;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let drift = 0;
  for (const dir of PACKAGES) {
    const f = new URL(`${dir}/package.json`, ROOT);
    const cur = readFileSync(f, 'utf8');
    const next = JSON.stringify(ordered(expected(dir, JSON.parse(cur))), null, 2) + '\n';
    if (cur.replace(/\r\n/g, '\n') !== next) {
      if (process.argv.includes('--check')) { console.error(`${dir}/package.json differs from tools/package-meta.json`); drift++; }
      else writeFileSync(f, next);
    }
  }
  if (drift) process.exit(1);
}
