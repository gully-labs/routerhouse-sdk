# @routerhouse/sdk

TypeScript client for the RouterHouse by Gully Core Order API (`https://api.routerhouse.xyz`). Browser, Node 18+, Bun,
Deno, edge runtimes, React Native. ESM and CommonJS, with types. No dependencies.

```sh
npm install @routerhouse/sdk
```

```ts
import { RouterHouse, resolveToken, parseUnits, formatUnits } from '@routerhouse/sdk';

const rh = new RouterHouse({ apiKey: process.env.GULLY_RPC_KEY }); // optional: your Gully RPC key
const chains = await rh.getChains();                               // every chain RouterHouse serves, from the API
const eth = resolveToken(8453, 'ETH', chains)!;
const usdc = resolveToken(8453, 'USDC', chains)!;

const q = await rh.quote({ chainId: 8453, inputToken: eth.address, outputToken: usdc.address, amount: parseUnits('0.01', 18), slippageBps: 'auto' });
console.log(formatUnits(q.outAmount, usdc.decimals), 'USDC');
for (const v of q.venues) console.log(v.chosen ? '>' : ' ', v.name, v.outAmount); // every route the router compared
```

In a browser, `executeOrder` runs an order in the user's own wallet (RouterHouse never signs):

```ts
import { executeOrder, eip1193Sender } from '@routerhouse/sdk';
const { hash } = await executeOrder(rh, eip1193Sender(window.ethereum), { chainId: 8453, inputToken: usdc.address, outputToken: eth.address, amount: 5_000_000n, taker: account });
console.log(await rh.waitForStatus(hash, 8453));
```

It follows the Gully Wallet rules (docs: `gully-wallet.md`): the output goes to the taker; approvals are checked to be
for the exact input amount and a Permit2 allowance is cut to under 1 hour (it ends with the swap; there are no standing approvals); approvals go as one `wallet_sendCalls` batch
when the wallet supports it, one by one otherwise; the swap is sent only when its minimum is within 5 % of a fresh quote.
Any other wallet works through a `TransactionSender` (`sendTransaction({ to, data, value, chainId, account })`).

- **Chains** come from `GET /v1/chains` at runtime (`getChains()`, cached 60 s). A chain RouterHouse adds works here with
  no SDK update. The list built into the package (`FALLBACK_CHAINS`, generated from the API) is used only when the API
  cannot be reached. `chainName(id, chains)`, `tokensFor(id, chains)`, `resolveToken(id, 'native', chains)`.
- **Errors** are `RouterHouseError` with the API's `code` (`NO_ROUTE`, `RATE_LIMITED`, `NOT_SUPPORTED_YET`, ...),
  `status`, `retryAfter` and `retryable`. Reads are retried twice on 429 / 503 / network errors, honouring `Retry-After`
  (`retries`, `maxRetryDelayMs`, `timeoutMs` options); every call takes an `AbortSignal`.
- **Fair price and checks:** every quote carries `fairPrice` (the route against an independent price: `ok`, `warn`,
  `refuse`, `none`) and `safety` (transfer, sell-back and liquidity checks in plain words), plus `tradable`. Show both
  before anything is signed. `executeOrder` sends nothing, not even an approval, for a route with `tradable: false`
  (`FAIR_PRICE_REFUSED`, or `STOCK_TRADING_CLOSED` for tokenised stocks).
- **Stocks:** `stocks(chainId)` lists tokenised stocks with the issuer's rules and says whether stock orders are open on
  that chain right now (`tradable`); `stockQuote({ chainId, token, side, amountUsd })` compares a dollar amount against a
  reference price. Orders go through `order()` and are judged against the stock's reference.
- **Coin facts, prices, portfolio, token checks, alerts, follows:** typed (`TokenFacts`, `Price`, `Portfolio`,
  `TokenChecks`, `PriceAlert`); the client methods come with the next SDK version. Until then call the paths with `fetch`
  (see `examples/node-backend/routerhouse.mjs`).
- **Private mode:** `private: true` on a quote or order (the call is counted with no chain or dollar figure, never cached).
- **Integrator fees are not supported yet**: the API refuses `platformFeeBps` > 0 with `NOT_SUPPORTED_YET`, and the SDK
  shows that refusal rather than dropping the field.
- Outside venues pass through the fill router contract (https://docs.routerhouse.xyz/fees/); `GET /v1/chains/<id>/venues`
  says which venues a chain has.

MIT.

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
