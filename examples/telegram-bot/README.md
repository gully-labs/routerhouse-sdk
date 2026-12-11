# Telegram trading bot (starter template)

A small Telegram bot on RouterHouse that you can copy and change. It **quotes** and it **builds an unsigned order for the
user's own wallet address**. It never holds a key, never signs, never sends and never moves funds: the user checks and signs
in their own wallet. Keep that rule when you build on it.

```
/quote 0.1 ETH USDC base                  route, venues compared, the least you get, the router fee
/order 0.1 ETH USDC base 0xYourAddress    the approval step(s) first, or the transaction to sign
/sellall <mint> <balance> <wallet>        Solana: sell all and reclaim the deposit (closeInputAccount: 'auto')
```

## Run it

```bash
npm install && npm run build -w @routerhouse/sdk     # from the repo root (until @routerhouse/sdk is on npm)
node examples/telegram-bot/index.mjs                 # dry run: type commands on stdin, see the replies
TELEGRAM_BOT_TOKEN=... ROUTERHOUSE_API_KEY=... node examples/telegram-bot/index.mjs
```

- Make the bot with @BotFather (`/newbot`); keep the token in your environment, never in the repo or a chat.
- `ROUTERHOUSE_API_KEY` is optional (a Gully RPC key gives your plan's limits; without one a small per-IP limit applies).
- `bot.mjs` is the logic with no network (tested in `bot.test.mjs` with a fake client); `index.mjs` is the Telegram wire
  (long polling, no server). Add tokens in `TOKENS`, or accept 0x addresses.

## Ideas that keep the rule

- Price alerts: poll `rh.quote()` and message the user when the output crosses their number.
- Deep links: send the user to your own web page that runs `executeOrder()` from `@routerhouse/sdk` with their wallet.
- Groups: answer `/quote` only; never post orders in a group.

The official RouterHouse bot follows the same rule: quotes and account alerts, no signing.
