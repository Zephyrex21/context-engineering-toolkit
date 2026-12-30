"""Dependency-free client; context is sent only to the explicitly configured server."""
import json
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError

class ContextStudioError(RuntimeError):
    def __init__(self, message, status):
        super().__init__(message)
        self.status = status

class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

class ContextStudioClient:
    def __init__(self, base_url="http://localhost:3001", timeout=65):
        u = urlsplit(base_url)
        if not u.hostname or u.username or u.password or u.query or u.fragment or not (u.scheme == "https" or (u.scheme == "http" and u.hostname in ("localhost", "127.0.0.1", "::1"))):
            raise ValueError("Use HTTPS or local HTTP")
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self._opener = build_opener(_NoRedirect())
    def _request(self, path, data=None):
        encoded = None if data is None else json.dumps(data).encode("utf-8")
        req = Request(self.base_url + "/api/v2/" + path, data=encoded, headers={"Content-Type": "application/json"} if encoded is not None else {})
        try:
            with self._opener.open(req, timeout=self.timeout) as response:
                return json.load(response)
        except HTTPError as e:
            try:
                message = json.load(e).get("error", "HTTP " + str(e.code))
            except (ValueError, AttributeError):
                message = "HTTP " + str(e.code)
            raise ContextStudioError(message, e.code) from None
    def optimize(self, **kwargs):
        return self._request("optimize", kwargs)
    def count_tokens(self, text, model="gpt-4"):
        return self._request("tokens", {"text": text, "model": model})
    def status(self):
        return self._request("status")
