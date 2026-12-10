// node --test: the adapter's router table is well formed; LIVE=1 also checks it against the live API.
// Submit only per README.md (DefiLlama turns away adapters with no real activity).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./routerhouse.ts', import.meta.url), 'utf8');
const CHAIN_IDS = { BASE: 8453, BSC: 56, ROBINHOOD: 4663, ELYSIUM: 99901 };
const rows = [...src.matchAll(/\[CHAIN\.([A-Z_]+)\]: \{ router: "(0x[0-9a-fA-F]{40})"(?:, start: "(\d{4}-\d{2}-\d{2})")? \}/g)].map((m) => ({
  key: m[1],
  chainId: CHAIN_IDS[m[1]],
  router: m[2],
  start: m[3],
}));

test('router table: known chains, addresses, Filled event, v2 + pullHourly + breakdown', () => {
  assert.ok(rows.length >= 2, 'router rows parsed');
  for (const r of rows) assert.ok(r.chainId, `known chain key ${r.key}`);
  assert.match(src, /event Filled\(address indexed payer, address indexed target, address indexed recipient, address currencyIn, address currencyOut, uint256 amountIn, uint256 spent, uint256 feeAmount, uint256 amountOut, uint256 refund\)/);
  assert.match(src, /version: 2,/);
  assert.match(src, /pullHourly: true,/);
  assert.match(src, /breakdownMethodology:/);
  assert.doesNotMatch(src, /noTarget/);
});

test('routers equal the live API', { skip: !process.env.LIVE && 'set LIVE=1' }, async () => {
  const { chains } = await (await fetch('https://api.routerhouse.xyz/v1/chains')).json();
  for (const r of rows) {
    const c = chains.find((x) => x.chainId === r.chainId);
    assert.ok(c, `chain ${r.chainId} is served`);
    assert.equal(c.fillRouter.address.toLowerCase(), r.router.toLowerCase(), `fill router on ${r.chainId}`);
  }
});
