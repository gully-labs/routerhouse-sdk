# Listing text (for registries and lists that take free text)

**Name:** Gully MCP (with RouterHouse tools)

**One line:** Swap quotes with every venue compared, and unsigned orders, on Base, BNB Chain, Robinhood Chain and
Kinetiq Elysium; plus read-only chain, token and contract data.

**Description:**
An MCP server for agents that need on-chain facts and swap routes. RouterHouse tools: list chains and venues, quote a
swap with the venue comparison, explain a route in plain words, read an order written in plain language, and build an
unsigned order for the user's wallet. The router picks the route; no tool asks a model to choose one. The server never
signs, never sends and takes no private key. Results are marked as untrusted data for the model.

**Install (after the npm publish):**

```json
{ "mcpServers": { "gully": { "command": "npx", "args": ["-y", "@gullylabs/mcp"] } } }
```

**Until then:** `npx -y github:gully-labs/gully-mcp`

**Tools:** router_chains, router_venues, router_quote, router_explain, router_build_order, router_parse_order,
chain_info, get_balance, get_transaction, get_logs, get_price_feeds, get_contract_source, get_token, get_token_holders,
get_trades, get_account_activity, get_gully_core_addresses, quote_swap, resolve_name, search_docs,
explain_transaction, security_scan_summary.

**Category:** Finance / Blockchain. **Licence:** MIT. **Repo:** https://github.com/gully-labs/gully-mcp
**Docs:** https://docs.routerhouse.xyz

**Safety notes for reviewers:** read-only and build-only; orders are unsigned and are refused when a step is outside
the chain's own router, Permit2 or an exact-amount approval of the input token. Token prices can fall to zero.
