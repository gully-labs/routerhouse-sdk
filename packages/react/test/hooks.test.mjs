import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as mod from '../dist/index.js';

// The hooks need a React renderer; here we check the module's surface and that it builds without a DOM.
test('exports', () => {
  for (const k of ['useQuote', 'useOrder', 'useChains', 'useRouterHouse', 'RouterHouseProvider', 'RouterHouse', 'RouterHouseError']) assert.equal(typeof mod[k], 'function', k);
});
