import json, os, pathlib, unittest
from quote import verify_webhook, quote

FX = json.loads((pathlib.Path(__file__).parent.parent / "fixtures" / "webhook.json").read_text())


class T(unittest.TestCase):
    def test_vector(self):
        self.assertTrue(verify_webhook(FX["body"].encode(), FX["header"], FX["secret"], now_s=FX["t"] + 10))
        self.assertFalse(verify_webhook((FX["body"] + " ").encode(), FX["header"], FX["secret"], now_s=FX["t"] + 10))
        self.assertFalse(verify_webhook(FX["body"].encode(), FX["header"], FX["secret"], now_s=FX["t"] + 301))

    @unittest.skipUnless(os.environ.get("LIVE"), "set LIVE=1")
    def test_live(self):
        q = quote(8453, "0x0000000000000000000000000000000000000000", "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 10**15)
        self.assertTrue(q["venues"])


if __name__ == "__main__":
    unittest.main()
