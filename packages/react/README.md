# @routerhouse/react

React hooks for RouterHouse by Gully Core. ESM and CommonJS, with types.

```sh
npm install @routerhouse/react @routerhouse/sdk react
```

```tsx
import { RouterHouseProvider, useChains, useQuote, useOrder } from '@routerhouse/react';

<RouterHouseProvider options={{ apiKey: GULLY_RPC_KEY }}><Swap /></RouterHouseProvider>

function Swap() {
  const { data: chains } = useChains(); // every chain RouterHouse serves, from the API
  const { data: quote, loading, error } = useQuote({ chainId, inputToken, outputToken, amount });
  const { data: order } = useOrder(account ? { chainId, inputToken, outputToken, amount, taker: account } : null);
  // order.approvals first, then order.transaction: hand them to the user's wallet (or use executeOrder from the SDK)
}
```

`useQuote` refreshes every 15 s and debounces input (350 ms); pass `null` to pause. `useOrder` does not refresh by
itself. `useChains` reads `/v1/chains` (the SDK's built-in list only while the API cannot be reached). MIT.

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
