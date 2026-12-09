# Examples

Each folder runs against the live API (https://api.routerhouse.xyz) and installs only published packages.

| Folder | What | Run |
|---|---|---|
| `html-widget` | One script, one element: a swap box in a plain page | `curl -fsSLO https://app.routerhouse.xyz/vendor/routerhouse-widget/routerhouse-widget-0.1.0.js && npx serve .` |
| `nextjs-swap` | Next.js page: widget + server quote route + webhook route | `npm install && npm run dev` |
| `node-backend` | Quote, build an order for your user's wallet, receive webhooks | `node server.mjs` |
| `telegram-bot` | A bot that quotes swaps (never signs) | `TELEGRAM_BOT_TOKEN=... node bot.mjs` |
| `python` | Quote + webhook check, standard library | `python quote.py` |
| `go` | Quote + webhook check, standard library | `go run .` |
| `live.mjs` | The SDK's live checks | `npm run build && npm run live` |

`fixtures/webhook.json` is one shared test vector for `RouterHouse-Signature`; every example's check is tested
against it. `tools/examples-check.sh` runs every example (offline tests + one live quote each) in containers.
