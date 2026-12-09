# Python

```sh
python quote.py                      # standard library only
LIVE=1 python -m unittest test_quote # webhook signature test vector + one live quote
```
`verify_webhook(raw_body, header, secret)` checks the `RouterHouse-Signature` header of a webhook.
