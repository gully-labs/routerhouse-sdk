# Quickstart: React Native

```sh
npm install @routerhouse/react-native
```

```tsx
import { SwapSheet, type TransactionSender } from '@routerhouse/react-native';

const sender: TransactionSender = { sendTransaction: (tx) => walletConnect.sendTransaction(tx) }; // your wallet
<SwapSheet visible={open} onClose={() => setOpen(false)} chainId={8453} taker={account} sender={sender} theme="dark" onSent={(h) => track(h)} />
```

A native sheet (Modal, View, TextInput), no web view. It shows the quote, the minimum out, the route, the router fee and
the venues compared; the wallet behind `sender` signs every step. The whole SDK is re-exported.
