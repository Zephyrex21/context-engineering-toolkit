import unittest
from unittest.mock import patch
from context_studio import ContextStudioClient
class TestClient(unittest.TestCase):
    def test_urls(self):
        for url in ("http://example.org", "https://user:pass@example.org", "file:///tmp/a"):
            with self.assertRaises(ValueError):
                ContextStudioClient(url)
    def test_request(self):
        client = ContextStudioClient()
        with patch.object(client, "_request", return_value={"ok": True}) as call:
            self.assertEqual(client.optimize(query="q", sources=[{"text":"s"}]), {"ok":True})
            call.assert_called_once_with("optimize", {"query":"q","sources":[{"text":"s"}]})
    def test_tokens(self):
        client = ContextStudioClient()
        with patch.object(client,"_request") as call:
            client.count_tokens("hello")
            call.assert_called_once_with("tokens", {"text":"hello","model":"gpt-4"})
