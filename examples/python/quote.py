"""Quote a swap on RouterHouse by Gully Core, build an UNSIGNED order and check a webhook signature.
Python 3.9+, standard library only. Reads only: nothing here signs or sends, and no private key is ever needed.

    python quote.py                     # 0.001 ETH -> USDC on Base
    python quote.py solana              # 0.01 SOL -> USDC on Solana (mints instead of 0x addresses)
    python quote.py all                 # one quote on every chain in CHAINS
    python quote.py base --taker 0x...  # also build the unsigned order for that wallet (approvals first when needed)
    ROUTERHOUSE_API_KEY=... python quote.py

The generated client in clients/python (`from routerhouse import RouterHouse`) does the same calls with types.
"""
import hashlib, hmac, json, os, sys, time, urllib.error, urllib.parse, urllib.request

API = os.environ.get("ROUTERHOUSE_API", "https://api.routerhouse.xyz")
NATIVE = "0x0000000000000000000000000000000000000000"
SOL = "So11111111111111111111111111111111111111112"

# One small native-coin sale per chain: (chain id, sell, buy, amount in the smallest unit, sell label, buy symbol, buy decimals)
CHAINS = {
    "base": (8453, NATIVE, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 10**15, "0.001 ETH", "USDC", 6),
    "bnb": (56, NATIVE, "0x55d398326f99059fF775485246999027B3197955", 10**16, "0.01 BNB", "USDT", 18),
    "robinhood": (4663, NATIVE, "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168", 10**15, "0.001 ETH", "USDG", 6),
    "elysium": (99901, NATIVE, "0xb47c4C8F73F009CC0C0d3f92B388d13E293F0B65", 10**16, "0.01 HYPE", "USDC", 6),
    "solana": ("solana", SOL, "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", 10**7, "0.01 SOL", "USDC", 6),
}


class ApiError(Exception):
    """A non-2xx answer: the API's own code (BUSY, RATE_LIMITED, NO_ROUTE, SLIPPAGE_TOO_HIGH, FAIR_PRICE_REFUSED,
    VENUE_NOT_AVAILABLE, INSUFFICIENT_BALANCE, ...), its message, and Retry-After in seconds when it sent one."""

    def __init__(self, status: int, code: str, message: str, retry_after: float = 0):
        super().__init__(f"{code}: {message}")
        self.status, self.code, self.message, self.retry_after = status, code, message, retry_after


def rh(path: str, retries: int = 2, opener=urllib.request.urlopen, sleep=time.sleep) -> dict:
    """GET a path. 429 and 503 (RATE_LIMITED, BUSY, ...) are retried after Retry-After, at most `retries` times."""
    for attempt in range(retries + 1):
        req = urllib.request.Request(API + path, headers={"accept": "application/json", "user-agent": "routerhouse-example-python"})
        key = os.environ.get("ROUTERHOUSE_API_KEY")
        if key:
            req.add_header("x-api-key", key)
        try:
            with opener(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            try:
                err = (json.load(e) or {}).get("error") or {}
            except ValueError:
                err = {}
            ra = e.headers.get("retry-after") if e.headers else None
            e.close()
            wait = float(ra) if ra and ra.replace(".", "", 1).isdigit() else 0
            if e.code in (429, 503) and attempt < retries and wait <= 10:
                sleep(wait or 1 + attempt)
                continue
            raise ApiError(e.code, err.get("code") or f"HTTP_{e.code}", err.get("message") or str(e.reason), wait) from None
    raise AssertionError("unreachable")


def is_solana(chain_id) -> bool:
    return str(chain_id) == "solana"


def _params(chain_id, sell: str, buy: str, amount: int, **extra) -> str:
    names = ("inputMint", "outputMint") if is_solana(chain_id) else ("inputToken", "outputToken")
    p = {"chainId": chain_id, names[0]: sell, names[1]: buy, "amount": str(amount)}
    p.update({k: v for k, v in extra.items() if v is not None})
    return urllib.parse.urlencode(p)


def quote(chain_id, sell: str, buy: str, amount: int, **extra) -> dict:
    """An exact-input quote with every route compared. chain_id is a number, or "solana" with base58 mints."""
    return rh("/v1/quote?" + _params(chain_id, sell, buy, amount, **extra))


def order(chain_id, sell: str, buy: str, amount: int, taker: str, **extra) -> dict:
    """The quote plus the transaction for `taker` to sign in their own wallet (EVM: approvals first when needed)."""
    return rh("/v1/order?" + _params(chain_id, sell, buy, amount, taker=taker, **extra))


def routes_after_fee(q: dict) -> list:
    """Every route the router compared, most output after its network fee first: (name, netOutAmount, chosen)."""
    rows = [(v.get("name") or v.get("venue"), int(v.get("netOutAmount") or v["outAmount"]), bool(v.get("chosen"))) for v in q.get("venues", [])]
    return sorted(rows, key=lambda r: -r[1])


def min_out(q: dict) -> int:
    """The least you get: minOutAmount on EVM chains, otherAmountThreshold on Solana."""
    return int(q.get("minOutAmount") or q.get("otherAmountThreshold") or 0)


def share_link(chain_id, buy: str) -> str:
    """A link that unfurls as a card in chat apps and opens the swap for that coin (EVM chains)."""
    return f"{API}/s/swap?" + urllib.parse.urlencode({"chain": chain_id, "buy": buy})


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


def show(name: str, taker=None) -> bool:
    chain_id, sell, buy, amount, label, sym, dec = CHAINS[name]
    try:
        q = quote(chain_id, sell, buy, amount)
    except ApiError as e:
        wait = f" (retry after {e.retry_after:g} s)" if e.retry_after else ""
        print(f"{name}: no quote: {e.code} {e.message}{wait}")
        return False
    out = int(q["outAmount"]) / 10**dec
    if is_solana(chain_id):
        legs = " + ".join(str(l.get("venue") or l.get("label") or "?") for l in q.get("routePlan", []))
        print(f"{name}: {label} -> {out:.4f} {sym} via {legs or '?'} (at least {min_out(q) / 10**dec:.4f})")
    else:
        print(f"{name}: {label} -> {out:.4f} {sym} via {q['route']['venue']} (at least {min_out(q) / 10**dec:.4f})")
        # Routes are ranked on netOutAmount: amount out minus that route's network fee (q["ranking"]["text"] says so).
        for vname, net, chosen in routes_after_fee(q)[:5]:
            print(f"  {'*' if chosen else ' '} {vname}: {net / 10**dec:.4f} {sym} after network fee")
        if q.get("ranking"):
            print("  " + q["ranking"]["text"])
        fp, sf = q.get("fairPrice") or {}, q.get("safety") or {}
        print(f"  fair price: {fp.get('verdict')} ({fp.get('text', '')[:110]})")
        print(f"  checks: {sf.get('summary')} ({sf.get('summaryText', '')[:110]})")
        if q.get("tradable") is False:
            print(f"  not tradable: {q.get('tradableReason')}")
        print(f"  share: {share_link(chain_id, buy)}")
    if taker:
        try:
            o = order(chain_id, sell, buy, amount, taker)
        except ApiError as e:
            print(f"  no order: {e.code} {e.message}")
            return True
        if is_solana(chain_id):
            tx = o.get("transaction")
            print(f"  unsigned transaction for {taker}: {len(tx or '')} base64 characters" if tx else "  no transaction was built")
        elif o.get("transaction"):
            tx = o["transaction"]
            print(f"  unsigned transaction for {taker}: to {tx['to']}, value {tx['value']}, {len(tx['data']) // 2 - 1} bytes of data")
        else:
            print(f"  {len(o.get('approvals', []))} approval step(s) first, then ask for the order again")
    return True


if __name__ == "__main__":
    argv, args, taker = sys.argv[1:], [], None
    while argv:
        a = argv.pop(0)
        if a == "--taker" and argv:
            taker = argv.pop(0)
        elif not a.startswith("--"):
            args.append(a)
    which = args[0] if args else "base"
    if which != "all" and which not in CHAINS:
        sys.exit(f"unknown chain {which}: use {', '.join(CHAINS)} or all")
    names = list(CHAINS) if which == "all" else [which]
    sys.exit(0 if all([show(n, taker) for n in names]) else 1)
