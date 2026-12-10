# Go

```sh
go run .                 # standard library only
LIVE=1 go test ./...     # webhook signature test vector + one live quote
```
`VerifyWebhook(rawBody, header, secret, time.Now())` checks the `RouterHouse-Signature` header of a webhook.
