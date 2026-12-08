# RouterHouse developer docs (source for docs.routerhouse.xyz)

Markdown pages for the docs site. Sites lane: render each page as-is; the code blocks are tested shapes (see
`examples/live.mjs`). Facts every page keeps: free to integrate; keys are Gully RPC keys; every quote returns the venue
comparison; the fill router is not audited; integrator fees are not supported yet; no test network; no "best price",
"cheapest" or "only router".

Install lines: show a `npm install` / `npx` / `npm create` line only for a version that is on the npm registry; until
then the page says "Arrives with the first npm release" (same rule as the Gully Core docs). Packages: `routerhouse`
(commands `routerhouse`, `rh`), `create-routerhouse`, `@routerhouse/sdk`, `@routerhouse/react`, `@routerhouse/widget`,
`@routerhouse/react-native` (npm organization `routerhouse`).

| Page | File |
|---|---|
| Quickstart: TypeScript SDK | `quickstart/sdk.md` |
| Quickstart: React hooks | `quickstart/react.md` |
| Quickstart: swap widget (+ configurator) | `quickstart/widget.md`, `widget-configurator.html` |
| Quickstart: CLI | `quickstart/cli.md` |
| Quickstart: new project (`npm create routerhouse`) | `quickstart/create.md` |
| Quickstart: React Native | `quickstart/react-native.md` |
| Quickstart: Python | `quickstart/python.md` |
| Quickstart: Go | `quickstart/go.md` |
| Quickstart: plain HTTP | `quickstart/http.md` |
| Swapping with the Gully Wallet (rules for sites) | `gully-wallet.md` |
| API reference (generated from the OpenAPI spec) | `api-reference.md` |
| Webhooks (design, not live) | `webhooks-design.md` |
