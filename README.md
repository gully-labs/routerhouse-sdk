# RouterHouse SDK

Developer kit for **RouterHouse by Gully Core**: one swap API for Base, BNB Chain, Robinhood Chain, Kinetiq Elysium, Solana
and Anubis. Free to integrate. Every quote lists the venues it compared. RouterHouse never signs: transactions go to your
user's own wallet.

| Package | What |
|---|---|
| [`@routerhouse/sdk`](packages/sdk) | TypeScript client (browser, Node 18+, Bun, Deno, React Native): `quote`, `order`, `venues`, `chains`, `status`, `executeOrder`, typed errors |
| [`@routerhouse/react`](packages/react) | `useQuote`, `useOrder`, `RouterHouseProvider` |
| [`@routerhouse/widget`](packages/widget) | `<routerhouse-swap>` for any page (one script tag) and a React component |
| [`routerhouse`](packages/cli) | CLI, commands `routerhouse` and `rh`: `quote`, `order --dry-run`, `venues`, `status`, `chains`, `init`, `keys`, `doctor`, `--json` |
| [`create-routerhouse`](packages/create-routerhouse) | `npm create routerhouse@latest my-app` (node or web starter) |
| [`@routerhouse/react-native`](packages/react-native) | the SDK plus a native swap sheet |
| [`clients/python`](clients/python) | Python client generated from the OpenAPI spec (standard library only) |
| [`clients/go`](clients/go) | Go client generated from the OpenAPI spec (standard library only) |

API: `https://api.routerhouse.xyz` ([OpenAPI 3.1](openapi/openapi.json)). Keys are Gully RPC keys
(https://app.gullyrpc.xyz/dashboard/keys); without a key a small per-IP limit applies.

```ts
import { RouterHouse, NATIVE } from '@routerhouse/sdk';
const rh = new RouterHouse();
const q = await rh.quote({ chainId: 8453, inputToken: NATIVE, outputToken: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', amount: 10n ** 16n });
console.log(q.outAmount, q.venues.map((v) => v.name));
```

No npm needed: the widget and the SDK are also hosted, version-pinned, with hashes (`https://routerhouse.xyz/sdk/manifest.json`,
[docs/distribution/hosted-builds.md](docs/distribution/hosted-builds.md)):

```html
<script src="https://routerhouse.xyz/sdk/0.1.0/routerhouse-widget.js"
        integrity="sha384-a9jl9DL5rqdtY6tF3jBSbcQqlYeLN+LApHNJiOhQSuLPs6qr0QVeEra7642qcfh2"
        crossorigin="anonymous" defer></script>
<routerhouse-swap chain="8453" sell="ETH" buy="USDC"></routerhouse-swap>
```

Build on it anywhere:

| | |
|---|---|
| Starters | [`examples/`](examples): plain HTML, Next.js, Vite, Node backend, Node bot, Telegram bot, Discord bot, Python, Go |
| WordPress | [`integrations/wordpress`](integrations/wordpress): a swap block and a shortcode |
| Postman, Bruno | [`collections/`](collections), generated from the live OpenAPI spec |
| Integration kits | [`docs/distribution/kits`](docs/distribution/kits): wallets, price comparers, trading bots, launchpads, portfolio apps |
| AI agents | [`packages/mcp`](packages/mcp): the RouterHouse MCP server (hosted https://mcp.routerhouse.xyz/mcp, or `npx routerhouse mcp`) |
| Moving from Odos | [`docs/distribution/migrating-from-odos.md`](docs/distribution/migrating-from-odos.md) |
| DefiLlama | [`integrations/defillama`](integrations/defillama): aggregator adapter, prepared |

Plain facts:
- Routes at outside venues pass through the GullyCoreFillRouter contract (see https://docs.routerhouse.xyz/fees/). Gully
  Core pool routes do not use it and pay no router fee.
- Integrator fees are **not supported yet** (they need the next fill router contract). The API refuses a fee request
  rather than ignoring it.
<<<<<<< HEAD
- Kinetiq Elysium routes through Gully Core pools and five outside venues (Uniswap v3, Ramses CL, BOXA V3, ElysPump V3,
  Uniswap v2). Solana routes through DEEP and the Solana venues listed by `GET /v1/chains/solana/venues`.
=======
- Kinetiq Elysium routes through outside venues as well as Gully Core pools; Anubis through Gully Core pools only. Solana
  quotes and orders use mints (`chainId=solana`); Orca is not offered there.
>>>>>>> 0281725 (Hold every RouterHouse surface here to the live API: stack check + rh-* checks, Solana starter, stale Elysium wording)

npm organization: [`routerhouse`](https://www.npmjs.com/org/routerhouse). Nothing is published yet.

## Follow RouterHouse

| | |
|---|---|
| Website | https://routerhouse.xyz |
| Docs | https://docs.routerhouse.xyz |
| Status | https://status.routerhouse.xyz |
| X | https://x.com/RouterHouse |
| Telegram channel | https://t.me/Router_House |
| Telegram bot | https://t.me/routerhousebot |
| GitHub | https://github.com/routerhouse |
| npm | https://www.npmjs.com/org/routerhouse |

Develop: `npm ci && npm run build && npm test`. Regenerate the Python and Go clients after a spec change:
`npm run gen:clients`. Live example (quotes only): `node examples/live.mjs`.

MIT licence.
