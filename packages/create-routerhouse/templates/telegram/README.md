# Telegram quote bot

```sh
TELEGRAM_BOT_TOKEN=<your bot's token from @BotFather> node bot.mjs
```

In a chat with your bot: `/quote base ETH USDC 0.01`, `/chains`. The bot only quotes: it never signs, never sends a
transaction and never asks anyone for a key. No dependencies, long polling (no public server needed).
`ROUTERHOUSE_API_KEY` (optional) gives your plan's limit instead of the small per-IP one.
