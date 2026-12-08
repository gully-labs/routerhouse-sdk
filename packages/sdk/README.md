# @routerhouse/sdk

TypeScript client for the RouterHouse by Gully Core Order API (`https://api.routerhouse.xyz`). Browser, Node 18+, Bun,
Deno, React Native. No dependencies.

```ts
import { RouterHouse, executeOrder, eip1193Sender, NATIVE } from '@routerhouse/sdk';

const rh = new RouterHouse({ apiKey: process.env.GULLY_RPC_KEY }); // optional key: your Gully RPC key
const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

const q = await rh.quote({ chainId: 8453, inputToken: NATIVE, outputToken: USDC, amount: 10n ** 16n, slippageBps: 'auto' });
console.log(q.outAmount, q.minOutAmount, q.venues); // every route the router compared

// In a browser: the user's wallet signs every step (approvals first when needed, then the swap)
const { hash } = await executeOrder(rh, eip1193Sender(window.ethereum), { chainId: 8453, inputToken: NATIVE, outputToken: USDC, amount: 10n ** 16n, taker: account });
console.log(await rh.waitForStatus(hash, 8453));
```

Errors are `RouterHouseError` with the API's `code` (`NO_ROUTE`, `RATE_LIMITED`, `NOT_SUPPORTED_YET`, …), `status`,
`retryAfter` and `retryable`. viem's WalletClient fits `TransactionSender` directly.

Facts: integrator fees are not supported yet (the API refuses `platformFeeBps` > 0); outside venues pass through a fill
router that is not audited; Kinetiq Elysium routes through Gully Core pools only. MIT.
