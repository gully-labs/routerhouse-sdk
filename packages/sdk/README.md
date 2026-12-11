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
- **Coin facts and more reads:** `tokenFacts(chainId, address)` (USD price, market cap, pool depth with `thin` under $500,
  a 24 h series), `prices()`, `portfolio()`, `tokenChecks()`, `walletSwaps()`, `leaderboard()`; with your key on a
  server: `alerts.*` and `follows.*`.
- **Private mode:** `private: true` on a quote or order (the call is counted with no chain or dollar figure, never cached).
- **Integrator fees:** on Solana, `platformFeeBps` + `feeAccount` work today. On EVM chains they are **not open yet** (they
  need RouterHouse FillRouter v2): the SDK throws `NOT_OPEN_YET` rather than dropping the field. See "Not open yet".
- Outside venues pass through the fill router contract (https://docs.routerhouse.xyz/fees/); `GET /v1/chains/<id>/venues`
  says which venues a chain has.

MIT.

## Not open yet

These ship in 0.2.0 so their types are ready, but RouterHouse has not opened them. Every call ends in a
`RouterHouseError` with code `NOT_OPEN_YET` (`details.feature`, and `details.apiCode` = the API's own answer), never a
silent failure. Nothing here works today; the starters and the widget do not show them.

| Feature | In the SDK | Today |
|---|---|---|
| Signed limit orders and DCA | `SignedOrders` (`notOpenYet: true`), CLI `routerhouse orders` | the order book is not live: `NOT_OPEN_YET` (or `KEY_REQUIRED` without a key) |
| Cross-chain orders | `rh.xchain.*` (`notOpenYet: true`), `executeXchainOrder` | cross-chain is switched off: `NOT_OPEN_YET` |
| Integrator fee on EVM chains | `integratorFeeBps` / `integrator` (sent as the API's `platformFeeBps` / `feeRecipient`) | needs RouterHouse FillRouter v2, not live: `NOT_OPEN_YET`. Solana integrator fees (`platformFeeBps` + `feeAccount`) work today |
| Solana sell all and reclaim the deposit | `closeInputAccount` on a Solana `order()` | the API does not close the account yet: `NOT_OPEN_YET` when the answer has no `closeAccount`; leave it out to get the order |
| Stealth receive addresses | `@routerhouse/stealth` (npm tag `experimental` only) | experimental, switched off (`STEALTH_ENABLED = false`) |

`NOT_OPEN_YET` lists the exact wording per feature: `import { NOT_OPEN_YET } from '@routerhouse/sdk'`.

## Cross-chain orders (NOT OPEN YET)

Not open yet: until RouterHouse switches cross-chain on, every `rh.xchain` call and these helpers reject with
`NOT_OPEN_YET`. When it opens: Between Base, BNB Chain, Robinhood Chain and Kinetiq Elysium: the user locks funds on
one chain, a solver pays the exact fill on the other, a Hyperlane proof repays the solver, and a lock with no fill can be
refunded after its deadline by anyone, to the refund address only.

```ts
import { executeXchainOrder, waitForXchain, eip1193Sender } from '@routerhouse/sdk';

const q = await rh.xchain.quote({ from: 8453, to: 4663, tokenIn: usdc.address, amountIn: 10_000_000n, tokenOut: '0x0000000000000000000000000000000000000000' });
console.log(q.fill.amountHuman, q.fill.symbol, q.fees, q.refund.text);

const { orderId } = await executeXchainOrder(rh, eip1193Sender(window.ethereum), { from: 8453, to: 4663, tokenIn: usdc.address, amountIn: 10_000_000n, tokenOut: '0x0000000000000000000000000000000000000000', sender: account });
console.log(await waitForXchain(rh, orderId, 8453, 4663));
```

`executeXchainOrder` checks every step before the wallet signs (`checkXchainOrder`): all steps on the origin chain and
for the sender; the lock approval is an exact ERC-20 approve to the order settler; `open()` is the last step, goes to the
order settler, and its calldata carries exactly the terms the API returned (recipient = the sender unless
`allowOtherRecipient`, refund address, amounts, destination, deadline). The destination swap (when the token you want is
not a fill asset) is not sent here: after the fill arrives the recipient runs it with `executeOrder` on the destination
chain (`order.destinationSwap.after`). Also: `rh.xchain.pairs()`, `rh.xchain.status(id, from, to)`.

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
