# Examples

Each folder runs against the live API (https://api.routerhouse.xyz). All but telegram-bot install only published packages (telegram-bot uses the SDK from this repo until it is on npm).

| Folder | What | Run |
|---|---|---|
| `html-hosted` | The same swap box and the SDK from `routerhouse.xyz/sdk/<version>/` with a hash: nothing to download | open `index.html` from any web server |
| `vite-swap` | Vite page: widget + a table of every route compared (hosted builds, hash-checked) | `npm install && npm run dev` |
| `node-bot` | Price-watch bot: quotes on a timer, a line when your level is crossed (quotes only) | `node bot.mjs` |
| `html-widget` | One script, one element: a swap box in a plain page | `curl -fsSLO https://app.routerhouse.xyz/vendor/routerhouse-widget/routerhouse-widget-0.1.0.js && npx serve .` |
| `nextjs-swap` | Next.js page: widget + server quote route + webhook route | `npm install && npm run dev` |
| `node-backend` | Quote, build an order for your user's wallet, receive webhooks | `node server.mjs` |
| `node-backend/solana.mjs` | Solana: quote SOL to USDC with every route leg, build the unsigned transaction for the user's own Solana wallet | `node solana.mjs 10000000 <your Solana public key>` |
| `telegram-bot` | Trading bot starter: quotes + unsigned orders for the user's own wallet (never signs) | `node examples/telegram-bot/index.mjs` (dry run) |
| `python` | Quote + webhook check, standard library | `python quote.py` |
| `go` | Quote + webhook check, standard library | `go run .` |
| `live.mjs` | The SDK's live checks | `npm run build && npm run live` |

`fixtures/webhook.json` is one shared test vector for `RouterHouse-Signature`; every example's check is tested
against it. `tools/examples-check.sh` runs every example (offline tests + one live quote each) in containers.
