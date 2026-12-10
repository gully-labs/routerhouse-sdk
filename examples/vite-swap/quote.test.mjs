// node --test: the page's quote code against a stand-in SDK; LIVE=1 runs it on the live API with the repo's SDK build
// (or the hosted file when HOSTED_SDK is a path to it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { compare } from './src/quote.js';

test('compare: rows for every route, the chosen venue named', async () => {
  class Fake { async quote(p) { assert.equal(p.chainId, 8453); return { route: { venue: 'A' }, minOutAmount: '9', ranking: { basis: 'netOutAmount', text: 'ranked after network fee' }, venues: [{ venue: 'A', outAmount: '10', netOutAmount: '9' }, { venue: 'B', outAmount: '11', netOutAmount: '7' }] }; } }
  // B lists more out but less after its network fee: rows keep the router's order and carry `net`.
  assert.deepEqual(await compare(Fake), { best: 'A', minOut: '9', ranking: 'ranked after network fee', rows: [{ venue: 'A', out: '10', net: '9' }, { venue: 'B', out: '11', net: '7' }] });
});

test('live quote on Base through the hosted SDK file', { skip: !(process.env.LIVE && process.env.HOSTED_SDK) && 'set LIVE=1 and HOSTED_SDK=<path to routerhouse-sdk.mjs>' }, async () => {
  const { RouterHouse } = await import(pathToFileURL(process.env.HOSTED_SDK).href);
  const r = await compare(RouterHouse);
  assert.ok(r.rows.length >= 1 && /^\d+$/.test(r.minOut), JSON.stringify(r));
});
