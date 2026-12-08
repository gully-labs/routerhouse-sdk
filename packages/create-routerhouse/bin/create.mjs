#!/usr/bin/env node
// create-routerhouse: writes a small starter that uses RouterHouse by Gully Core. No dependencies; never asks for a key
// or a private key. Usage: npm create routerhouse@latest my-app [-- --template node|web] [--chain base]
import { mkdirSync, writeFileSync, readdirSync, existsSync, realpathSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Version ranges written into new projects. Kept equal to the packages in this repo by test/create.test.mjs. */
export const RANGES = { sdk: '^0.1.0', widget: '0.1' };
export const TEMPLATES = ['node', 'web'];
export const API = 'https://api.routerhouse.xyz';

/**
 * Used only when https://api.routerhouse.xyz/v1/chains cannot be reached while the project is created. The live list
 * always wins, so a chain RouterHouse adds can be picked without a new version of this package. test/create.test.mjs
 * keeps this equal to @routerhouse/sdk's generated FALLBACK_CHAINS.
 */
export const FALLBACK_CHAINS = [
  { chainId: 56, name: 'BNB Chain', family: 'evm', nativeToken: 'BNB' },
  { chainId: 4663, name: 'Robinhood Chain', family: 'evm', nativeToken: 'ETH' },
  { chainId: 6714, name: 'Anubis', family: 'evm', nativeToken: 'gasDAI' },
  { chainId: 8453, name: 'Base', family: 'evm', nativeToken: 'ETH' },
  { chainId: 99901, name: 'Kinetiq Elysium', family: 'evm', nativeToken: 'HYPE' },
];

const ORANGE = (s) => (process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[1;38;2;253;119;22m${s}\x1b[0m` : s);

export function parse(argv) {
  const o = { dir: undefined, template: 'node', chain: 'base', help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') o.help = true;
    else if (a === '--template' || a === '-t') o.template = argv[++i];
    else if (a === '--chain') o.chain = argv[++i];
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else if (!o.dir) o.dir = a;
    else throw new Error(`unexpected argument "${a}"`);
  }
  return o;
}

/** "base", "bnb", "robinhood", "elysium", "anubis", a full name ("kinetiq-elysium") or a chain id. */
export function findChain(v, chains = FALLBACK_CHAINS) {
  const x = String(v ?? '').toLowerCase().trim();
  const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return chains.find((c) => {
    const words = c.name.toLowerCase().split(/\s+/);
    const short = words[0] === 'kinetiq' && words[1] ? words[1] : words[0];
    return String(c.chainId) === x || short === x || slug(c.name) === slug(x) || (x === 'bsc' && c.chainId === 56);
  }) ?? null;
}

/** The chain list from the API, or the built-in list when the API cannot be reached (never fails). */
export async function loadChains(fetchFn = globalThis.fetch) {
  try {
    const r = await fetchFn(`${API}/v1/chains`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(6000) });
    const j = await r.json();
    const list = (j.chains ?? []).filter((c) => c.family === 'evm' && c.status !== 'unavailable');
    return list.length ? list : FALLBACK_CHAINS;
  } catch { return FALLBACK_CHAINS; }
}

function files(template, name, chain) {
  const common = {
    '.gitignore': 'node_modules\n.env\n',
    'README.md': `# ${name}

Made with \`create-routerhouse\`. RouterHouse by Gully Core: one swap API across chains (https://docs.routerhouse.xyz).

- Free to integrate. Optional key: a Gully RPC key (https://app.gullyrpc.xyz/dashboard/keys) in \`ROUTERHOUSE_API_KEY\`;
  without one a small per-IP limit applies. Never commit your key.
- RouterHouse never signs: transactions go to your user's own wallet.
- Routes at outside venues pass through the fill router contract (https://docs.routerhouse.xyz/fees/).
- The chains come from the API (\`GET /v1/chains\`); a chain RouterHouse adds works here without changing code.
`,
  };
  if (template === 'node') return {
    ...common,
    'package.json': JSON.stringify({ name, private: true, type: 'module', scripts: { quote: 'node quote.mjs' }, dependencies: { '@routerhouse/sdk': RANGES.sdk } }, null, 2) + '\n',
    '.env.example': 'ROUTERHOUSE_API_KEY=\n# CHAIN=8453   SELL=native   BUY=0x...   BUY_DECIMALS=18\n',
    'quote.mjs': `// Quote a swap on ${chain.name} (or CHAIN=<id>) and list every venue RouterHouse compared. Reads only, never signs.
// SELL / BUY: a symbol, "native" or a 0x address (with SELL_DECIMALS / BUY_DECIMALS for tokens the SDK does not list).
import { RouterHouse, RouterHouseError, resolveToken, tokensFor, chainName, parseUnits, formatUnits } from '@routerhouse/sdk';

const rh = new RouterHouse({ apiKey: process.env.ROUTERHOUSE_API_KEY });
const chainId = Number(process.env.CHAIN ?? ${chain.chainId});
const chains = await rh.getChains();
if (!chains.some((c) => c.chainId === chainId)) {
  console.error(\`RouterHouse does not serve chain \${chainId}. Served: \${chains.map((c) => \`\${c.name} \${c.chainId}\`).join(', ')}\`);
  process.exit(1);
}
const pick = (v, dec) => resolveToken(chainId, v, chains) ?? (/^0x[0-9a-fA-F]{40}$/.test(v) && dec ? { address: v, symbol: v.slice(0, 8), decimals: Number(dec) } : null);
const tin = pick(process.env.SELL ?? 'native', process.env.SELL_DECIMALS);
const tout = process.env.BUY ? pick(process.env.BUY, process.env.BUY_DECIMALS) : tokensFor(chainId, chains).find((t) => t.address !== tin?.address);
if (!tin || !tout) {
  console.log(\`Name the tokens to quote on \${chainName(chainId, chains)}: BUY=0x... BUY_DECIMALS=18 npm run quote\`);
  process.exit(0);
}
try {
  const q = await rh.quote({ chainId, inputToken: tin.address, outputToken: tout.address, amount: parseUnits(process.env.AMOUNT ?? '0.01', tin.decimals), slippageBps: 'auto' });
  console.log(\`\${formatUnits(q.inAmount, tin.decimals)} \${tin.symbol} -> about \${formatUnits(q.outAmount, tout.decimals)} \${tout.symbol} on \${chainName(chainId, chains)}\`);
  for (const v of q.venues) console.log(\`\${v.chosen ? '>' : ' '} \${v.name}: \${formatUnits(v.outAmount, tout.decimals)}\`);
} catch (e) {
  if (e instanceof RouterHouseError) { console.log(\`\${e.code}: \${e.message}\`); process.exit(e.code === 'NO_ROUTE' ? 0 : 1); }
  throw e;
}
`,
  };
  return {
    ...common,
    'package.json': JSON.stringify({ name, private: true, type: 'module', scripts: { start: 'node serve.mjs' } }, null, 2) + '\n',
    'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name}</title>
  <script src="https://unpkg.com/@routerhouse/widget@${RANGES.widget}/dist/routerhouse-widget.js" defer></script>
</head>
<body>
  <!-- The chain menu lists every chain RouterHouse serves (read from the API). -->
  <routerhouse-swap chain="${chain.chainId}"></routerhouse-swap>
</body>
</html>
`,
    'serve.mjs': `// Serves this folder on http://127.0.0.1:5173 (node only, no packages).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([\\\\/])+/, '') || 'index.html';
  if (p.startsWith('..')) { res.writeHead(403).end(); return; }
  try { const b = await readFile(join(process.cwd(), p)); res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' }).end(b); }
  catch { res.writeHead(404).end('not found'); }
}).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'));
`,
  };
}

/** Writes the starter. `chains` is the list to pick --chain from (the API's, from loadChains()). */
export function create(opts, cwd = process.cwd(), chains = FALLBACK_CHAINS) {
  if (!opts.dir) throw new Error('name a folder: npm create routerhouse@latest my-app');
  if (!TEMPLATES.includes(opts.template)) throw new Error(`unknown template "${opts.template}" (${TEMPLATES.join(', ')})`);
  const chain = findChain(opts.chain, chains);
  if (!chain) throw new Error(`unknown chain "${opts.chain}" (served: ${chains.map((c) => `${c.name} ${c.chainId}`).join(', ')})`);
  const dir = resolve(cwd, opts.dir);
  const name = basename(dir).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[._-]+/, '') || 'routerhouse-app';
  if (existsSync(dir) && readdirSync(dir).length) throw new Error(`${dir} is not empty`);
  mkdirSync(dir, { recursive: true });
  const fs = files(opts.template, name, chain);
  for (const [f, body] of Object.entries(fs)) writeFileSync(join(dir, f), body);
  return { dir, name, chain, files: Object.keys(fs) };
}

const HELP = `create-routerhouse: start a RouterHouse by Gully Core project

  npm create routerhouse@latest my-app                       Node script that quotes a swap (template node)
  npm create routerhouse@latest my-app -- --template web     a page with the swap widget
  options: --template node|web, --chain <short name or id> (any chain RouterHouse serves; default base)`;

async function main() {
  let o;
  try { o = parse(process.argv.slice(2)); } catch (e) { console.error(`error: ${e.message}\n\n${HELP}`); return 2; }
  if (o.help) { console.log(HELP); return 0; }
  try {
    const r = create(o, process.cwd(), await loadChains());
    console.log(`${ORANGE('╱╲ RouterHouse')} project ready: ${r.dir} (${r.chain.name})`);
    console.log(o.template === 'node' ? `next: cd ${o.dir} && npm install && npm run quote` : `next: cd ${o.dir} && npm start`);
    return 0;
  } catch (e) { console.error(`error: ${e.message}`); return 1; }
}

const self = fileURLToPath(import.meta.url);
let isMain = false;
try { isMain = !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(self); } catch { /* not main */ }
if (!isMain && process.argv[1]) isMain = /(?:^|[\\/])create-routerhouse$/.test(process.argv[1]);
if (isMain) main().then((c) => { process.exitCode = c; });
