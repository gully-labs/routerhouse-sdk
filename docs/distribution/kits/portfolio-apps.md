# Kit: portfolio and dashboard apps

Add "swap this" to a balance row, and exit quotes to a portfolio.

- **Value a position at exit price:** `GET /v1/quote` from the token to a stablecoin for the held amount gives what the
  user would receive now (`outAmount`), the least after slippage (`minOutAmount`) and the price impact. That is more
  honest than a mid price for thin tokens. Cache per token for 15 to 30 s; batch across rows with a small concurrency.
- **Swap from a row:** open the widget prefilled (`sell`, `buy`, `amount` attributes), or build the order yourself and
  pass it to the user's connected wallet.
- **History:** `GET /v1/status/{tx}?chainId=` decodes a RouterHouse swap by transaction hash.
- **Stocks:** read `tradable` before offering a stock order; `GET /v1/stocks?chainId=` and `/v1/stocks/quote` on chains that list tokenised stocks.
- **Public figures for your own charts:** `GET /v1/public/{improvement|routes|venues|pairs|proof}`.

Use a key on your server for portfolio refreshes (many quotes at once); never ship it in the app.
