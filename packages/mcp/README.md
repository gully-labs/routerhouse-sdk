# @routerhouse/mcp

The RouterHouse MCP server: swap quotes with the venue comparison, venues, transaction status and **unsigned** orders
for AI agents. Base, BNB Chain, Robinhood Chain, Kinetiq Elysium, Anubis and Solana. It never signs, never sends and
never takes a private key: every transaction it builds is for the user's own wallet.

## No install: the hosted server

Add one URL to your agent (Streamable HTTP, stateless):

```
https://mcp.routerhouse.xyz/mcp
```

Claude Code: `claude mcp add --transport http routerhouse https://mcp.routerhouse.xyz/mcp`
Other clients: `{ "mcpServers": { "routerhouse": { "url": "https://mcp.routerhouse.xyz/mcp" } } }`

Without a key the API's small per-IP limit applies. For your plan's limits add your Gully RPC key
(https://app.gullyrpc.xyz/dashboard/keys) as the `X-API-Key` header of the connection.

## Local: stdio

```sh
npx routerhouse mcp          # the routerhouse CLI
# or: npx @routerhouse/mcp
```

`{ "mcpServers": { "routerhouse": { "command": "npx", "args": ["-y", "routerhouse", "mcp"], "env": { "ROUTERHOUSE_API_KEY": "<optional>" } } } }`

## Tools

| Tool | What it does |
|---|---|
| `chains` | Chains served right now, venue counts, the router fee, the fill router |
| `venues` | Venues on a chain, how each is reached, and its public listing checks |
| `quote` | Exact-input quote: every route compared, ranked on `netOutAmount` (after that route's network fee), fair price, safety checks |
| `explain_route` | The chosen route in plain words (fixed templates, no model) |
| `build_order` | UNSIGNED transaction(s) for the taker's wallet, simulated from it; `batch: true` for smart accounts. Every call is checked: only RouterHouse router contracts, Permit2, or the input token's approve |
| `order_status` | Pending / success / reverted, and the order state with your key |
| `parse_order` | One plain-English swap order to a structured order with fixed rules; anything unclear is refused |

The route is always picked by the router's fixed rules, never by AI. Tool output is untrusted data. Nothing here is
financial advice. Docs: https://docs.routerhouse.xyz/mcp/

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
