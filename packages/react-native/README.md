# @routerhouse/react-native

The SDK plus a native swap sheet (Modal, View, TextInput: no web view).

```sh
npm install @routerhouse/react-native
```

```tsx
import { SwapSheet } from '@routerhouse/react-native';
<SwapSheet visible={open} onClose={() => setOpen(false)} chainId={8453} taker={account} sender={walletSender} theme="dark" />
```

`sender` is a `TransactionSender` (`sendTransaction({ to, data, value, chainId, account })`) backed by the user's wallet
(WalletConnect, a wallet SDK, the Gully Wallet); the sheet never signs. Chain names come from the API (`/v1/chains`), so a
chain RouterHouse adds works without an app update. Type-checked and unit-tested; not yet run inside a React Native app.
MIT.

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
