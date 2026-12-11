"""Local stand-in for the Vercel Python function during `next dev`.

Run: npm run dev:py   (needs Python 3.12+ and `pip install yt-dlp`)
next.config.ts rewrites /api/resolve to this server in development.
"""
import importlib.util
import pathlib
from http.server import ThreadingHTTPServer

path = pathlib.Path(__file__).resolve().parents[1] / "api" / "resolve.py"
spec = importlib.util.spec_from_file_location("resolve", path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

PORT = 5328
print(f"resolve dev server on http://127.0.0.1:{PORT}/api/resolve")
ThreadingHTTPServer(("127.0.0.1", PORT), module.handler).serve_forever()
