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

## Kit (`@routerhouse/widget/kit`)

The swap parts beside `<routerhouse-swap>`, themed by the same tokens (`themeStyle(preset)` or `--rh-*`, `theme`,
`accent`). Plain custom elements in a shadow root, text only (no markup from data), 44 px targets, reduced motion
respected. One import or one script tag defines all five:

```html
<script src="https://unpkg.com/@routerhouse/widget@0.1/dist/routerhouse-kit.js"></script>
```

| Element | React (`@routerhouse/widget/kit/react`) | What it does |
|---|---|---|
| `<routerhouse-token-picker chain="8453">` | `RouterHouseTokenPicker` | Search by name, symbol or address. Logos, a Thin chip (liquidity under $500) and the `/v1/quote` safety flags. Properties `tokens` (token-list entries: `address`, `symbol`, `decimals`, `name`, `logoURI`, `liquidityUsd`), `safety` (a quote's `safety`). Event `routerhouse:token-select`. |
| `<routerhouse-chain-picker selected="8453">` | `RouterHouseChainPicker` | Chains from `GET /v1/chains` (built-in list when the API cannot be reached). Test networks are never listed; a chain the API lists but does not serve shows "Swaps open soon". Events `routerhouse:chain-select`, `routerhouse:chains`. |
| `<routerhouse-route out-decimals="6" out-symbol="USDC">` | `RouterHouseRoute` | Draws a quote: split arcs per leg, the venue comparison, router fee, price impact, fair-price verdict and checks. Property `quote`. |
| `<routerhouse-order-status tx="0x…" chain="8453" toast>` | `RouterHouseOrderStatus` | Sent, Confirmed, Done or Failed from `GET /v1/status/:tx`; stops polling at a final state or after `timeout` ms. Attributes `interval`, `timeout`, `done-after`. Events `routerhouse:status`, `routerhouse:done`, `routerhouse:failed`, `routerhouse:status-timeout`. |
| `<routerhouse-fee bps="25" chain="8453">` | `RouterHouseFee` | Integrator fee preview. Integrator fees need FillRouter v2, which is not live yet: the element says "Integrator fees: coming" unless `v2-chains` lists the chain. |

Logos: every Kit part asks one module, `@routerhouse/widget/token-icons`. With nothing configured it draws a neutral
glyph (never letters). Plug a logo source in once for the whole page:

```js
import { configureIcons } from '@routerhouse/widget/token-icons';
configureIcons({ token: (chainId, address) => `https://your.cdn/${chainId}/${address}.png` });
```

Only `https:` and `data:image/...` URLs are loaded; a token's own `logoURI` wins. Vue, Svelte and plain HTML render the
elements as they are (Vue: mark tags starting with `routerhouse-` as custom elements).

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
