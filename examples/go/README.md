# Go

```sh
go run .                    # 0.001 ETH -> USDC on Base; standard library only
go run . solana             # Solana: mints instead of 0x addresses
go run . all                # Base, BNB Chain, Robinhood Chain, Kinetiq Elysium, Solana
go run . base 0xYourWallet  # also the UNSIGNED order for that wallet (nothing is signed or sent)
LIVE=1 go test ./...        # offline tests + live quotes
```
Each quote prints the routes compared after their network fee (sorted on `netOutAmount`), the fair-price verdict, the
checks and a share link. A refusal is an `*APIError` with the API's code; `429` and `503` are retried after
`Retry-After`. `VerifyWebhook(rawBody, header, secret, time.Now())` checks the `RouterHouse-Signature` header.
