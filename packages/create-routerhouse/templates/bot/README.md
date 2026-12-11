# Node bot (price watch)

Asks RouterHouse for a quote on a timer and prints a line when the price crosses a level you set. No dependencies,
quotes only: it never holds a key, never signs and never sends. A starting point for alert bots and keepers.

```bash
node bot.mjs                                        # 0.01 ETH -> USDC on Base every 30 s
PAIR=BNB/USDT CHAIN=56 AMOUNT=0.1 ABOVE=600 node bot.mjs
ONCE=1 node bot.mjs                                 # one quote, then exit
```

It waits at least 10 s between quotes and honours `Retry-After`. For trading, build an unsigned order with
`/v1/order` and hand it to the user's own wallet (see `../telegram-bot`). On Solana, `sellAllOrder()` in `bot.mjs` shows "sell all and reclaim the deposit": an order for the whole balance with `closeInputAccount=auto` also closes the emptied token account, and its rent deposit returns to the wallet in the same transaction.
