// Copies the examples into packages/create-routerhouse/templates (the files `npm create routerhouse` writes).
//   node tools/sync-templates.mjs           write
//   node tools/sync-templates.mjs --check   exit 1 when a template differs from its example (also a test)
// Test files are left out (they read ../fixtures, which a new project does not have). npm drops .gitignore files from
// published packages, so a template keeps it as _gitignore (and .env.example
// as _env.example: the package check refuses dot files) and create-routerhouse writes them back.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const MAP = { backend: 'node-backend', nextjs: 'nextjs-swap', python: 'python', go: 'go', vite: 'vite-swap', bot: 'node-bot', telegram: 'telegram-bot', discord: 'discord-bot' };
// also what running the examples leaves behind (tools/examples-check.sh runs before npm test in CI)
const SKIP = /(^|\/)(node_modules|\.next|__pycache__|dist)(\/|$)|(^|\/)src\/vendor(\/|$)|(^|\/)public\/routerhouse-widget\.js$|\.test\.mjs$|^test_.*\.py$|_test\.go$|\.gitkeep$|routerhouse-widget-[\d.]+\.js$|(^|\/)next-env\.d\.ts$|(^|\/)package-lock\.json$|(^|\/)\.env(\.local)?$|\.tsbuildinfo$|(^|\/)routerhouse-example-go$/;

export function listFiles(dir) {
  const out = [];
  const walk = (d) => { for (const n of readdirSync(d).sort()) { const p = join(d, n); const rel = relative(dir, p).replace(/\\/g, '/'); if (SKIP.test(rel) || SKIP.test(n)) continue; if (statSync(p).isDirectory()) walk(p); else out.push(rel); } };
  walk(dir);
  return out;
}
export function expected() {
  const files = {};
  for (const [t, ex] of Object.entries(MAP)) for (const f of listFiles(join(root, 'examples', ex))) files[`${t}/${f.replace(/(^|\/)\.(gitignore|env\.example)$/, '$1_$2')}`] = readFileSync(join(root, 'examples', ex, f), 'utf8');
  return files;
}
const tdir = join(root, 'packages/create-routerhouse/templates');
export function actual() {
  const files = {};
  if (!existsSync(tdir)) return files;
  for (const f of listFiles(tdir)) files[f] = readFileSync(join(tdir, f), 'utf8');
  return files;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const want = expected();
  if (process.argv.includes('--check')) {
    const have = actual();
    const diff = [...new Set([...Object.keys(want), ...Object.keys(have)])].filter((k) => want[k] !== have[k]);
    if (diff.length) { console.error(`templates differ from examples: ${diff.join(', ')} (run node tools/sync-templates.mjs)`); process.exit(1); }
    console.log(`templates match examples (${Object.keys(want).length} files)`);
  } else {
    rmSync(tdir, { recursive: true, force: true });
    for (const [k, v] of Object.entries(want)) { mkdirSync(dirname(join(tdir, k)), { recursive: true }); writeFileSync(join(tdir, k), v); }
    console.log(`wrote ${Object.keys(want).length} template files`);
  }
}
