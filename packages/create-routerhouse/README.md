# create-routerhouse

```sh
npm create routerhouse@latest my-app                          # Node script that quotes a swap (no dependencies)
npm create routerhouse@latest my-app -- --template web        # a page with the <routerhouse-swap> widget
npm create routerhouse@latest my-app -- --template backend    # Node server: quote, order for your user's wallet, webhooks
npm create routerhouse@latest my-app -- --template nextjs     # Next.js page: widget + server quote route + webhook route
npm create routerhouse@latest my-app -- --template vite       # Vite page: widget + the routes compared (hosted builds, hash-checked)
npm create routerhouse@latest my-app -- --template bot        # Node price-watch bot (quotes only)
npm create routerhouse@latest my-app -- --template telegram   # Telegram bot: menu, chain picker, quotes, unsigned orders (never signs)
npm create routerhouse@latest my-app -- --template discord    # Discord bot: /quote and /venues with signed interactions (never signs)
npm create routerhouse@latest my-app -- --template python     # quote + webhook check, standard library
npm create routerhouse@latest my-app -- --template go         # quote + webhook check, standard library
```

`--chain <short name or id>` sets the chain of the node and web templates (any chain RouterHouse serves, read from the
API). A new project installs only published packages: until `@routerhouse/sdk` / `@routerhouse/widget` are on npm, the
node template uses plain fetch and the web and nextjs templates copy the widget file from app.routerhouse.xyz. The
backend, nextjs, vite, bot, telegram, discord, python and go templates are the repo's `examples/`. It never asks for a key: put a Gully RPC
key in `ROUTERHOUSE_API_KEY` if you have one. RouterHouse never signs. MIT.

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
