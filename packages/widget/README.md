# @routerhouse/widget

A swap box for any page. Before anything is signed it shows the fair-price verdict and the safety checks; a route the
API marks not tradable (fair price refused, or a tokenised stock) keeps the Swap button off and says why. It never signs: it lists the visitor's wallets (EIP-6963, the Gully Wallet first; or
`window.ethereum`) and every transaction is confirmed in that wallet.

```sh
npm install @routerhouse/widget     # or the script tag below, no install
```

```html
<script src="https://unpkg.com/@routerhouse/widget@0.1/dist/routerhouse-widget.js"></script>
<routerhouse-swap chain="8453" sell="ETH" buy="USDC" theme="dark"></routerhouse-swap>
```

Attributes: `chain` (a chain id; the chain menu lists every chain the API serves, read from `/v1/chains`), `sell`, `buy` (symbol or address from the token list), `amount`,
`api-key` (a Gully RPC key), `base-url`, `theme` (`dark` | `light`), `accent` (`ember` | `lime` | `rail`). Property
`tokens` adds tokens per chain. Every `--rh-*` colour can be overridden on the element. Events: `routerhouse:quote`,
`routerhouse:sent`, `routerhouse:error`.

React: `import { RouterHouseSwap } from '@routerhouse/widget/react'`.

On a site Gully has not reviewed, the Gully Wallet signs only a RouterHouse swap to the visitor's own account plus its
exact approval (taker = recipient, approvals before the swap, Permit2 expiry at most 1 hour); the widget sends orders that
way. It renders on the server without errors (`@routerhouse/widget/react` in Next.js) and defines the element in the browser.
CSP: `connect-src https://api.routerhouse.xyz`.
Outside venues pass through the fill router contract (https://docs.routerhouse.xyz/fees/). Script bundle about 7 KB gzip. Colours are the RouterHouse
kit tokens (a proposal until the brand kit is approved). MIT.

## Themes (`@routerhouse/widget/theme`)

```js
import { PRESETS, checkTheme, themeStyle, snippet } from '@routerhouse/widget/theme';
const theme = { ...PRESETS.midnight, accent: '#7C9BFF', radius: 16 };
checkTheme(theme);            // [] or plain reasons (WCAG AA contrast, #RRGGBB colours, radius on the 4 px grid)
el.setAttribute('style', themeStyle(theme));
snippet(theme, { chain: 8453 }); // { html, react }: the code to paste
```

Presets: `dark`, `light` (the kit tokens), `midnight`, `mono`, `paper`, `lime`. A theme that would make text unreadable
is refused, so a copied snippet is always readable. The dashboard's theme builder uses these same functions.
