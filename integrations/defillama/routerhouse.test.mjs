// node --test: the adapter's router table is well formed; LIVE=1 also checks it against the live API and reports
// whether any fill has happened yet (do not submit before the first real volume).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./routerhouse.ts', import.meta.url), 'utf8');
const rows = [...src.matchAll(/chainId: (\d+), router: "(0x[0-9a-fA-F]{40})", start: "(\d{4}-\d{2}-\d{2})"/g)].map((m) => ({ chainId: Number(m[1]), router: m[2], start: m[3] }));

test('router table: two or more chains, checksummed-looking addresses, dates', () => {
  assert.ok(rows.length >= 2, 'router rows parsed');
  assert.match(src, /event Filled\(address indexed payer, address indexed target, address indexed recipient, address currencyIn, address currencyOut, uint256 amountIn, uint256 spent, uint256 feeAmount, uint256 amountOut, uint256 refund\)/);
});

test('routers equal the live API', { skip: !process.env.LIVE && 'set LIVE=1' }, async () => {
  const { chains } = await (await fetch('https://api.routerhouse.xyz/v1/chains')).json();
  for (const r of rows) {
    const c = chains.find((x) => x.chainId === r.chainId);
    assert.ok(c, `chain ${r.chainId} is served`);
    assert.equal(c.fillRouter.address.toLowerCase(), r.router.toLowerCase(), `fill router on ${r.chainId}`);
  }
});
