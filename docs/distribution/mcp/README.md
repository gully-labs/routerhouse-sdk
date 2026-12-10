# MCP registry listing drafts (not submitted)

The RouterHouse tools for AI agents live in the Gully MCP server (`@gullylabs/mcp`, repo `gully-labs/gully-mcp`):
`router_chains`, `router_venues`, `router_quote`, `router_explain`, `router_build_order`, `router_parse_order`.
They read and build **unsigned** orders only. Nothing signs or sends, and no key is taken as input.

Listing a server needs the package on npm first. Owner steps, in order:

1. Publish `@gullylabs/mcp` to npm (2FA).
2. Official MCP registry (`registry.modelcontextprotocol.io`): put `server.json` (draft beside this file) in the
   gully-mcp repo root, add the `mcpName` it names to `package.json`, then publish with the registry's `mcp-publisher`
   tool signed in with the GitHub org. Check the draft against the registry's current schema first: the schema
   version in the file is the one we knew when writing.
3. Community lists (each takes a PR or a form): the text in `listing.md`.

Nothing here has been sent to any registry.
