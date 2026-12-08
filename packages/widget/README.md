# @routerhouse/widget

A swap box for any page. It never signs: it lists the visitor's wallets (EIP-6963, the Gully Wallet first; or
`window.ethereum`) and every transaction is confirmed in that wallet.

```html
<script src="https://unpkg.com/@routerhouse/widget/dist/routerhouse-widget.js"></script>
<routerhouse-swap chain="8453" sell="ETH" buy="USDC" theme="dark"></routerhouse-swap>
```

Attributes: `chain` (8453, 56, 4663, 99901, 6714), `sell`, `buy` (symbol or address from the token list), `amount`,
`api-key` (a Gully RPC key), `base-url`, `theme` (`dark` | `light`), `accent` (`ember` | `lime` | `rail`). Property
`tokens` adds tokens per chain. Every `--rh-*` colour can be overridden on the element. Events: `routerhouse:quote`,
`routerhouse:sent`, `routerhouse:error`.

React: `import { RouterHouseSwap } from '@routerhouse/widget/react'`.

The Gully Wallet signs mainnet transactions only for sites Gully ID allows; elsewhere the visitor picks another wallet.
Outside venues pass through a fill router that is not audited. Script bundle about 7 KB gzip. Colours are the RouterHouse
kit tokens (a proposal until the brand kit is approved). MIT.
