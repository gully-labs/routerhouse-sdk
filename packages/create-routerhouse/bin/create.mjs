#!/usr/bin/env node
// create-routerhouse: writes a small starter that uses RouterHouse by Gully Core. No dependencies; never asks for a key
// or a private key. Usage: npm create routerhouse@latest my-app [-- --template node|web] [--chain base]
import { mkdirSync, writeFileSync, readdirSync, existsSync, realpathSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Version ranges written into new projects. Kept equal to the packages in this repo by test/create.test.mjs. */
export const RANGES = { sdk: '^0.1.0', widget: '0.1' };
export const TEMPLATES = ['node', 'web'];
const CHAINS = { base: [8453, 'ETH', 'USDC'], bnb: [56, 'BNB', 'USDT'], robinhood: [4663, 'ETH', 'USDG'], elysium: [99901, 'HYPE', 'WETH'], anubis: [6714, 'GASDAI', 'WETH'] };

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

function files(template, name, chainKey) {
  const [chainId, sell, buy] = CHAINS[chainKey];
  const common = {
    '.gitignore': 'node_modules\n.env\n',
    'README.md': `# ${name}

Made with \`create-routerhouse\`. RouterHouse by Gully Core: one swap API across chains (https://docs.routerhouse.xyz).

- Free to integrate. Optional key: a Gully RPC key (https://app.gullyrpc.xyz/dashboard/keys) in \`ROUTERHOUSE_API_KEY\`;
  without one a small per-IP limit applies. Never commit your key.
- RouterHouse never signs: transactions go to your user's own wallet.
- Routes at outside venues pass through a fill router that is not audited.
`,
  };
  if (template === 'node') return {
    ...common,
    'package.json': JSON.stringify({ name, private: true, type: 'module', scripts: { quote: 'node quote.mjs' }, dependencies: { '@routerhouse/sdk': RANGES.sdk } }, null, 2) + '\n',
    '.env.example': 'ROUTERHOUSE_API_KEY=\n',
    'quote.mjs': `// Quote ${sell} -> ${buy} on chain ${chainId} and list every venue RouterHouse compared. Reads only.
import { RouterHouse, resolveToken, parseUnits, formatUnits } from '@routerhouse/sdk';

const rh = new RouterHouse({ apiKey: process.env.ROUTERHOUSE_API_KEY });
const chainId = ${chainId};
const tin = resolveToken(chainId, '${sell}');
const tout = resolveToken(chainId, '${buy}');
const q = await rh.quote({ chainId, inputToken: tin.address, outputToken: tout.address, amount: parseUnits('0.01', tin.decimals), slippageBps: 'auto' });
console.log(\`0.01 \${tin.symbol} -> about \${formatUnits(q.outAmount, tout.decimals)} \${tout.symbol}\`);
for (const v of q.venues) console.log(\`\${v.chosen ? '>' : ' '} \${v.name}: \${formatUnits(v.outAmount, tout.decimals)}\`);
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
  <routerhouse-swap chain="${chainId}" sell="${sell}" buy="${buy}"></routerhouse-swap>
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

export function create(opts, cwd = process.cwd()) {
  if (!opts.dir) throw new Error('name a folder: npm create routerhouse@latest my-app');
  if (!TEMPLATES.includes(opts.template)) throw new Error(`unknown template "${opts.template}" (${TEMPLATES.join(', ')})`);
  if (!CHAINS[opts.chain]) throw new Error(`unknown chain "${opts.chain}" (${Object.keys(CHAINS).join(', ')})`);
  const dir = resolve(cwd, opts.dir);
  const name = basename(dir).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[._-]+/, '') || 'routerhouse-app';
  if (existsSync(dir) && readdirSync(dir).length) throw new Error(`${dir} is not empty`);
  mkdirSync(dir, { recursive: true });
  const fs = files(opts.template, name, opts.chain);
  for (const [f, body] of Object.entries(fs)) writeFileSync(join(dir, f), body);
  return { dir, name, files: Object.keys(fs) };
}

const HELP = `create-routerhouse: start a RouterHouse by Gully Core project

  npm create routerhouse@latest my-app                       Node script that quotes a swap (template node)
  npm create routerhouse@latest my-app -- --template web     a page with the swap widget
  options: --template node|web, --chain base|bnb|robinhood|elysium|anubis`;

function main() {
  let o;
  try { o = parse(process.argv.slice(2)); } catch (e) { console.error(`error: ${e.message}\n\n${HELP}`); return 2; }
  if (o.help) { console.log(HELP); return 0; }
  try {
    const r = create(o);
    console.log(`${ORANGE('╱╲ RouterHouse')} project ready: ${r.dir}`);
    console.log(o.template === 'node' ? `next: cd ${o.dir} && npm install && npm run quote` : `next: cd ${o.dir} && npm start`);
    return 0;
  } catch (e) { console.error(`error: ${e.message}`); return 1; }
}

const self = fileURLToPath(import.meta.url);
let isMain = false;
try { isMain = !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(self); } catch { /* not main */ }
if (!isMain && process.argv[1]) isMain = /(?:^|[\\/])create-routerhouse$/.test(process.argv[1]);
if (isMain) process.exitCode = main();
