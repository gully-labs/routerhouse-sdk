# routerhouse (CLI: `rh`)

```sh
npx routerhouse chains
npx routerhouse venues --chain elysium
npx routerhouse quote --chain base --in ETH --out USDC --amount 0.01
npx routerhouse order --chain base --in USDC --out ETH --amount 5 --taker 0xYou --dry-run
npx routerhouse status --chain base --tx 0x...
```

`--json` on every command; `--api-key` or `ROUTERHOUSE_API_KEY` (a Gully RPC key). `rh` never signs or sends: `order`
needs `--dry-run` and prints the unsigned transaction. To sign from a terminal, use `gullycore router swap`
(@gullylabs/core-cli). Exit codes: 0 ok, 1 error, 2 usage, 75 retry later. MIT.
