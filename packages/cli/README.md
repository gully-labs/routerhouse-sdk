# routerhouse (commands `routerhouse` and `rh`)

```sh
npm install -g routerhouse      # or npx routerhouse ...
npx routerhouse                 # mark, commands, docs link
npx routerhouse doctor
npx routerhouse chains
npx routerhouse venues --chain elysium
npx routerhouse quote --chain base --in ETH --out USDC --amount 0.01
npx routerhouse order --chain base --in USDC --out ETH --amount 5 --taker 0xYou --dry-run
npx routerhouse status --chain base --tx 0x...
npx routerhouse stocks list --chain robinhood          # tokenised stocks; whether stock orders are open
npx routerhouse stocks quote --chain robinhood --token NVDA --usd 100
npx routerhouse init --chain elysium
npx routerhouse keys set < key.txt   # Gully RPC key from stdin, never printed
```

Chains come from the API (`routerhouse chains`); `--chain` takes a short name (`base`, `bnb`, `robinhood`, `elysium`,
`anubis`, ...), a full name or an id, so a new chain works without a CLI update. `quote` prints the fair-price verdict and the safety checks under the venue comparison. `--json` on every command (plain, no colour, no hints). Key: `--api-key`, `ROUTERHOUSE_API_KEY`, `GULLY_RPC_KEY` or the
settings file. The CLI never signs, sends or holds a private key: `order` needs `--dry-run` and prints the unsigned
transaction. To sign from a terminal, use `gullycore router swap` (@gullylabs/core-cli). Outside venues pass through the
fill router contract (https://docs.routerhouse.xyz/fees/). Exit codes: 0 ok, 1 error, 2 usage, 75 try again later. MIT.

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
