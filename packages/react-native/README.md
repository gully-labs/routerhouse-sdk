# @routerhouse/react-native

The SDK plus a native swap sheet (Modal, View, TextInput: no web view).

```tsx
import { SwapSheet } from '@routerhouse/react-native';
<SwapSheet visible={open} onClose={() => setOpen(false)} chainId={8453} taker={account} sender={walletSender} theme="dark" />
```

`sender` is a `TransactionSender` (`sendTransaction({ to, data, value, chainId, account })`) backed by the user's wallet
(WalletConnect, a wallet SDK, the Gully Wallet); the sheet never signs. MIT.
