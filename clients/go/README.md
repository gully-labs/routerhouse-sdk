# RouterHouse Go client

Generated from the RouterHouse Order API OpenAPI spec. Standard library only.

```go
c := routerhouse.New("") // or your Gully RPC key
q, err := c.GetQuote(ctx, routerhouse.QuoteParams{ChainID: "8453", InputToken: "0x0000000000000000000000000000000000000000",
	OutputToken: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", Amount: "10000000000000000"})
```

`GetOrder` returns a ready-to-sign transaction (or approval steps); the client never signs. MIT.

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
