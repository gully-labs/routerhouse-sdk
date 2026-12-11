# routerhouse (Python)

Client for the RouterHouse by Gully Core Order API, generated from its OpenAPI 3.1 spec. Standard library only.

```python
from routerhouse import RouterHouse, RouterHouseError

rh = RouterHouse()  # or RouterHouse(api_key="<your Gully RPC key>")
q = rh.get_quote(chain_id=8453, input_token="0x0000000000000000000000000000000000000000",
                 output_token="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", amount=10**16)
print(q["outAmount"], [v["name"] for v in q["venues"]])
```

`get_order(...)` returns a ready-to-sign transaction for the taker (or the approval transactions to send first). The
client never signs. Outside venues pass through the fill router contract (https://docs.routerhouse.xyz/fees/). Integrator
fees are not supported yet.

---

[routerhouse.xyz](https://routerhouse.xyz) · [Docs](https://docs.routerhouse.xyz) · [X](https://x.com/RouterHouse) · [Telegram](https://t.me/Router_House) · [GitHub](https://github.com/routerhouse)
