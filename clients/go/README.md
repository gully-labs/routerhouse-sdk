<!-- rh:head (shared: edit tools/readmes.mjs, then node tools/readmes.mjs) -->
<p align="center">
  <a href="https://routerhouse.xyz"><img src="https://routerhouse.xyz/brand/npm/go.gif" width="960" alt="RouterHouse by Gully Core: go. Go client for the RouterHouse swap API."></a>
</p>
<p align="center">
  <a href="https://github.com/routerhouse/routerhouse-sdk/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-0F0E0B"></a>
  <a href="https://github.com/routerhouse/routerhouse-sdk/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/gully-labs/routerhouse-sdk/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://status.routerhouse.xyz"><img alt="Status page" src="https://img.shields.io/badge/status-status.routerhouse.xyz-0F0E0B"></a>
</p>
<!-- /rh:head -->

# routerhouse (Go)

Go client for the RouterHouse swap API, generated from its OpenAPI spec. Standard library only.

## Quickstart

Not tagged yet: the module path is `github.com/routerhouse/routerhouse-sdk/clients/go` and `go get` works once the
first `clients/go/v*` tag is pushed. Until then, vendor the folder.

```go
c := routerhouse.New("") // or your Gully RPC key
q, err := c.GetQuote(ctx, routerhouse.QuoteParams{ChainID: "8453", InputToken: "0x0000000000000000000000000000000000000000",
	OutputToken: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", Amount: "10000000000000000"})
var quote routerhouse.Quote // GetQuote returns raw JSON (an EVM quote or a Solana quote): decode an EVM answer into Quote
err = json.Unmarshal(*q, &quote)
```

## What you get

- Every API operation as a method (`GetChains`, `GetQuote`, `GetOrder`, `GetStatus`, ...).
- `GetOrder` returns a ready-to-sign transaction (or approval steps). The client never signs.

<!-- rh:foot (shared: edit tools/readmes.mjs, then node tools/readmes.mjs) -->
## For AI agents

- Build **unsigned** orders only. The user's own wallet signs and sends. RouterHouse never signs, and nothing here holds a key.
- Never ask for, store or print a private key, seed phrase or wallet password.
- Before the user signs, show the minimum out, the router fee, the fair-price verdict and the safety checks. Never
  call a route the cheapest or the top price: say it is the route RouterHouse chose from the venues it compared.
- A feature that is not open yet answers `NOT_OPEN_YET`. Report it; do not work around it.
- Agent skill: `npx skills add docs.routerhouse.xyz` (the same file is in the repo: [`skills/routerhouse`](https://github.com/routerhouse/routerhouse-sdk/tree/main/skills/routerhouse)).
- Rules for agents in this repo: [AGENTS.md](https://github.com/routerhouse/routerhouse-sdk/blob/main/AGENTS.md). Plain-text docs for models: https://docs.routerhouse.xyz/llms.txt
- MCP server on your own computer (stdio): `npx routerhouse mcp` ([`@routerhouse/mcp`](https://www.npmjs.com/package/@routerhouse/mcp)).

## Links

<p>
  <a href="https://routerhouse.xyz"><img src="https://routerhouse.xyz/kit/mark/mark-roofline-on-light.svg" height="16" alt=""> Website</a> ·
  <a href="https://docs.routerhouse.xyz/sdks/">Docs</a> ·
  <a href="https://docs.routerhouse.xyz/api-reference/">API reference</a> ·
  <a href="https://status.routerhouse.xyz">Status</a> ·
  <a href="https://x.com/RouterHouse"><img src="https://routerhouse.xyz/marks/social/x-black.png" height="14" alt=""> X</a> ·
  <a href="https://t.me/Router_House"><img src="https://routerhouse.xyz/marks/social/telegram.svg" height="14" alt=""> Telegram</a> ·
  <a href="https://t.me/routerhousebot"><img src="https://routerhouse.xyz/marks/social/telegram.svg" height="14" alt=""> Bot</a> ·
  <a href="https://github.com/routerhouse"><img src="https://routerhouse.xyz/marks/social/github-black.svg" height="14" alt=""> GitHub</a>
</p>

## Support and security

Questions: the [Telegram channel](https://t.me/Router_House) or a [GitHub issue](https://github.com/routerhouse/routerhouse-sdk/issues). Security problems:
write to team@gullylabs.xyz, not a public issue. Service health: https://status.routerhouse.xyz.

MIT. RouterHouse by Gully Core.
<!-- /rh:foot -->
