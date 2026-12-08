# @routerhouse/react

```tsx
import { RouterHouseProvider, useQuote, useOrder } from '@routerhouse/react';

<RouterHouseProvider options={{ apiKey: GULLY_RPC_KEY }}><Swap /></RouterHouseProvider>

function Swap() {
  const { data: quote, loading, error } = useQuote({ chainId: 8453, inputToken, outputToken, amount });
  const { data: order } = useOrder(account ? { chainId: 8453, inputToken, outputToken, amount, taker: account } : null);
  // order.approvals first, then order.transaction: hand them to the user's wallet
}
```

`useQuote` refreshes every 15 s and debounces input (350 ms); pass `null` to pause. `useOrder` does not refresh by
itself. MIT.
