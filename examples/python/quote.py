"""Quote a swap on RouterHouse by Gully Core and check a webhook signature. Python 3.9+, standard library only.

    python quote.py                 # quotes 0.001 ETH -> USDC on Base
    ROUTERHOUSE_API_KEY=... python quote.py

The generated client in clients/python (`from routerhouse import RouterHouse`) does the same calls with types.
"""
import hashlib, hmac, json, os, time, urllib.parse, urllib.request

API = os.environ.get("ROUTERHOUSE_API", "https://api.routerhouse.xyz")


def rh(path: str) -> dict:
    req = urllib.request.Request(API + path, headers={"accept": "application/json", "user-agent": "routerhouse-example-python"})
    key = os.environ.get("ROUTERHOUSE_API_KEY")
    if key:
        req.add_header("x-api-key", key)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def quote(chain_id: int, sell: str, buy: str, amount: int) -> dict:
    q = urllib.parse.urlencode({"chainId": chain_id, "inputToken": sell, "outputToken": buy, "amount": str(amount)})
    return rh("/v1/quote?" + q)


def verify_webhook(raw_body: bytes, header: str, secret: str, tolerance_s: int = 300, now_s=None) -> bool:
    """RouterHouse-Signature: t=<unix>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>. Use the raw body bytes."""
    parts = dict(p.strip().split("=", 1) for p in (header or "").split(",") if "=" in p)
    try:
        t = int(parts.get("t", ""))
    except ValueError:
        return False
    if abs((now_s or int(time.time())) - t) > tolerance_s:
        return False
    want = hmac.new(secret.encode(), f"{t}.".encode() + raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(want, parts.get("v1", ""))


if __name__ == "__main__":
    q = quote(8453, "0x0000000000000000000000000000000000000000", "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 10**15)
    print(f"0.001 ETH -> {int(q['outAmount']) / 1e6:.4f} USDC via {q['route']['venue']}")
    # Routes are ranked on netOutAmount: amount out minus that route's network fee (q["ranking"]["text"] says so).
    for v in q["venues"][:5]:
        net = int(v.get("netOutAmount", v["outAmount"])) / 1e6
        print(f"  {'*' if v['chosen'] else ' '} {v['name']}: {net:.4f} after network fee")
    if q.get("ranking"):
        print(q["ranking"]["text"])
    print("fair price:", q.get("fairPrice", {}).get("verdict"))
