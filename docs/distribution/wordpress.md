# WordPress plugin

`integrations/wordpress/routerhouse-swap` adds a swap box to a WordPress site.

- **Block:** "RouterHouse Swap" (Widgets). Pick the chain, the two tokens, a starting amount and the theme.
- **Shortcode:** `[routerhouse_swap chain="8453" sell="ETH" buy="USDC" theme="dark"]`.
- The plugin ships the widget file itself (the same bytes as the hosted, version-pinned file). Under
  Settings > Reading you can load it from `routerhouse.xyz` instead, checked by its hash.
- It holds no keys and never signs; the visitor's own wallet signs. It writes no API key into a page.
- Needs WordPress 6.1+ and PHP 7.4+.

Build the zip: `npm run build && node integrations/wordpress/build.mjs` (writes
`integrations/wordpress/dist/routerhouse-swap-wordpress-<version>.zip` and `SHA256SUMS`; the same sources give the same zip).
Install: Plugins > Add New > Upload Plugin.
