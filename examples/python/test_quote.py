import email.message, io, json, os, pathlib, unittest, urllib.error
import quote as m
from quote import verify_webhook, quote, order, routes_after_fee, min_out, share_link, rh, ApiError, CHAINS

FX = json.loads((pathlib.Path(__file__).parent.parent / "fixtures" / "webhook.json").read_text())


class FakeResponse(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def http_error(status, body, retry_after=None):
    h = email.message.Message()
    if retry_after is not None:
        h["retry-after"] = str(retry_after)
    return urllib.error.HTTPError("http://x", status, "x", h, io.BytesIO(json.dumps(body).encode()))


class T(unittest.TestCase):
    def test_vector(self):
        self.assertTrue(verify_webhook(FX["body"].encode(), FX["header"], FX["secret"], now_s=FX["t"] + 10))
        self.assertFalse(verify_webhook((FX["body"] + " ").encode(), FX["header"], FX["secret"], now_s=FX["t"] + 10))
        self.assertFalse(verify_webhook(FX["body"].encode(), FX["header"], FX["secret"], now_s=FX["t"] + 301))

    def test_routes_sorted_after_network_fee(self):
        q = {"venues": [{"name": "B", "outAmount": "11", "netOutAmount": "7"}, {"name": "A", "outAmount": "10", "netOutAmount": "9", "chosen": True}]}
        self.assertEqual(routes_after_fee(q), [("A", 9, True), ("B", 7, False)])

    def test_solana_uses_mints_and_evm_uses_tokens(self):
        seen = []
        real = m.rh
        m.rh = lambda path, **k: seen.append(path) or {}
        try:
            quote("solana", m.SOL, "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", 10**7)
            order(8453, m.NATIVE, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 5, "0x" + "a" * 40)
        finally:
            m.rh = real
        self.assertIn("chainId=solana&inputMint=So1111", seen[0])
        self.assertIn("outputMint=EPjF", seen[0])
        self.assertIn("/v1/order?chainId=8453&inputToken=0x0000", seen[1])
        self.assertIn("taker=0x" + "a" * 40, seen[1])
        self.assertEqual(min_out({"otherAmountThreshold": "5"}), 5)
        self.assertEqual(min_out({"minOutAmount": "6"}), 6)
        self.assertTrue(share_link(8453, "0xabc").endswith("/s/swap?chain=8453&buy=0xabc"))

    def test_busy_is_retried_after_retry_after_and_errors_carry_the_code(self):
        calls, slept = [], []

        def opener(req, timeout=0):
            calls.append(req.full_url)
            if len(calls) == 1:
                raise http_error(503, {"error": {"code": "BUSY", "message": "busy"}}, retry_after=3)
            return FakeResponse(b'{"ok": true}')

        self.assertEqual(rh("/v1/quote?x=1", opener=opener, sleep=slept.append), {"ok": True})
        self.assertEqual(slept, [3.0])

        def refuse(req, timeout=0):
            raise http_error(422, {"error": {"code": "SLIPPAGE_TOO_HIGH", "message": "at most 1000"}})

        with self.assertRaises(ApiError) as c:
            rh("/v1/quote?x=1", opener=refuse, sleep=slept.append)
        self.assertEqual((c.exception.status, c.exception.code), (422, "SLIPPAGE_TOO_HIGH"))

    @unittest.skipUnless(os.environ.get("LIVE"), "set LIVE=1")
    def test_live(self):
        chain_id, sell, buy, amount, *_ = CHAINS["base"]
        q = quote(chain_id, sell, buy, amount)
        self.assertTrue(q["venues"])
        self.assertTrue(all("netOutAmount" in v for v in q["venues"]))

    @unittest.skipUnless(os.environ.get("LIVE"), "set LIVE=1")
    def test_live_solana(self):
        chain_id, sell, buy, amount, *_ = CHAINS["solana"]
        self.assertGreater(int(quote(chain_id, sell, buy, amount)["outAmount"]), 0)


if __name__ == "__main__":
    unittest.main()
