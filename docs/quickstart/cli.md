# Quickstart: CLI

```sh
npx routerhouse chains
npx routerhouse venues --chain elysium
npx routerhouse quote --chain base --in ETH --out USDC --amount 0.01
npx routerhouse quote --chain bnb --in BNB --out USDT --amount 0.05 --slippage 50 --json
npx routerhouse order --chain base --in USDC --out ETH --amount 5 --taker 0xYourWallet --dry-run
npx routerhouse status --chain base --tx 0x<hash>
```

`rh` (also installed as `routerhouse`) only reads. `order` needs `--dry-run` and prints the unsigned transaction (and
any approval transactions first). To sign from a terminal use `gullycore router swap` from `@gullylabs/core-cli`.
Key: `--api-key` or `ROUTERHOUSE_API_KEY`. Exit codes: 0 ok, 1 error, 2 usage, 75 retry later.
