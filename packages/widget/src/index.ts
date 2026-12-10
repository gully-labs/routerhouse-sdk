export { RouterHouseSwapElement, defineRouterHouseSwap, discoverWallets } from './element.js';
export { RouterHouseBuyElement, defineRouterHouseBuy } from './buy.js';
export { readFacts, usd, pct, shareUrl, type CoinFacts } from './facts.js';
import { defineRouterHouseSwap } from './element.js';
import { defineRouterHouseBuy } from './buy.js';
defineRouterHouseSwap();
defineRouterHouseBuy();
