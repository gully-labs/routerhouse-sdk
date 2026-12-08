// Compares this repo with the live API: openapi/openapi.json must equal https://api.routerhouse.xyz/openapi.json, and
// packages/sdk/src/chains.generated.ts must list the chains /v1/chains serves. Run in CI (`npm run check:live`) and
// before every publish. Exit 1 on drift, 2 when the API cannot be reached.
import { readFileSync } from 'node:fs';
import { live, render, OUT } from './gen-chains.mjs';

const BASE = process.env.ROUTERHOUSE_BASE_URL || 'https://api.routerhouse.xyz';
let bad = 0;
let spec;
try {
  const r = await fetch(BASE + '/openapi.json', { signal: AbortSignal.timeout(20000) });
  spec = await r.json();
} catch (e) { console.error('could not reach the API:', e.message); process.exit(2); }
const mine = JSON.parse(readFileSync(new URL('../openapi/openapi.json', import.meta.url), 'utf8'));
if (JSON.stringify(spec) !== JSON.stringify(mine)) { console.error('openapi/openapi.json differs from the live spec: refresh it, then run npm run gen:clients and npm test'); bad++; }
else console.log('openapi.json = live spec');
const chains = await live();
if (readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') !== render(chains)) { console.error('chains.generated.ts differs from /v1/chains: run node tools/gen-chains.mjs'); bad++; }
else console.log(`chains.generated.ts = live /v1/chains (${chains.map((c) => c.chainId).join(', ')})`);
process.exit(bad ? 1 : 0);
