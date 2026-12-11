# Discord bot (slash commands over HTTP)

A small Discord bot on RouterHouse that you can copy and change. Two slash commands, answered with embeds and link
buttons:

```
/quote chain:Base sell:ETH buy:USDC amount:0.1    the route, every route compared after its network fee, the checks
/venues chain:Base                                the venues RouterHouse routes through on that chain today
```

It quotes only. It never holds a key, never signs and never sends: **Swap in app** opens app.routerhouse.xyz, where the
user's own wallet signs; **Share card** is a link that unfurls as a card in the channel.

## Run it

```bash
node --test                                          # signed test interactions against the real server, no Discord needed
DISCORD_PUBLIC_KEY=<hex> node server.mjs             # POST /interactions on http://localhost:8788
DISCORD_APP_ID=<id> DISCORD_BOT_TOKEN=<token> node register.mjs [guild id]   # register /quote and /venues (once)
```

1. Create an application at https://discord.com/developers/applications. Copy its **Application ID** and **Public Key**.
2. Run `server.mjs` behind https and put `https://your-host/interactions` in **Interactions Endpoint URL**. Discord
   sends a signed PING and two requests with a bad signature; the server must answer the first and refuse the others
   with 401, which `verify.mjs` does (Ed25519 over timestamp + raw body, `node:crypto`, no dependency).
3. Run `register.mjs` once with the bot token (Bot page). The token is used only there; the server needs no token.
4. Invite the app with the `applications.commands` scope.

- No dependencies (Node 18+). `bot.mjs` is the logic with no network; `server.mjs` the HTTP wire; `rh.mjs` the
  RouterHouse client (plain fetch). Keep the token and keys in your environment, never in the repo or a chat.
- A quote can take longer than Discord's 3 seconds, so a command is answered "thinking" at once and filled in
  through the interaction's own webhook.
- When the router is busy (`503 BUSY`, `429 RATE_LIMITED`) the bot says so with the wait from `Retry-After`.
- `live.test.mjs` runs against the real Discord API only when `ROUTERHOUSE_TEST_DISCORD_TOKEN`,
  `ROUTERHOUSE_TEST_DISCORD_APP_ID` and `ROUTERHOUSE_TEST_DISCORD_PUBLIC_KEY` are set (a throwaway test app).
