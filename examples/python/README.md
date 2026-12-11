# Python

```sh
python quote.py                      # 0.001 ETH -> USDC on Base; standard library only
python quote.py solana               # Solana: mints instead of 0x addresses
python quote.py all                  # Base, BNB Chain, Robinhood Chain, Kinetiq Elysium, Solana
python quote.py base --taker 0x...   # also the UNSIGNED order for that wallet (nothing is signed or sent)
LIVE=1 python -m unittest test_quote # offline tests + live quotes
```
Each quote prints the routes compared after their network fee (sorted on `netOutAmount`), the fair-price verdict, the
checks and a share link. A refusal raises `ApiError` with the API's `code`; `429` and `503` are retried after
`Retry-After`. `verify_webhook(raw_body, header, secret)` checks the `RouterHouse-Signature` header of a webhook.
