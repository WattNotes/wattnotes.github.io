"""Saves files posted by the signed-in OneDrive page into downloads/.

Only accepts files that are in the source list, at the listed size.
    python tools/receive.py "Level 1 Term 1"
"""
import http.server, json, sys, time, urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = "https://mistedu-my.sharepoint.com"
term = sys.argv[1]
want = {f"{p}/{n}": s for p, n, s in json.loads((ROOT / "source/mahi-files.json").read_text(encoding="utf-8"))
        if p.startswith(term + "/") and not p.endswith("/Books")}
base = (ROOT / "downloads").resolve()


class Handler(http.server.BaseHTTPRequestHandler):
    def reply(self, code):
        self.send_response(code)
        self.send_header("Access-Control-Allow-Origin", ORIGIN)
        self.send_header("Access-Control-Allow-Headers", "content-type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.end_headers()

    def do_OPTIONS(self):
        self.reply(204)

    def do_POST(self):
        name = urllib.parse.unquote(self.path[1:])
        data = self.rfile.read(int(self.headers["Content-Length"]))
        target = (base / name).resolve()
        if self.headers.get("Origin") != ORIGIN or name not in want or base not in target.parents:
            return self.reply(403)
        if len(data) != want[name]:
            print("size mismatch", name, len(data), want[name], flush=True)
            return self.reply(422)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        self.server.saved.add(name)
        self.reply(200)

    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 5199), Handler)
server.saved, server.timeout, start = set(), 5, time.time()
while len(server.saved) < len(want) and time.time() - start < 1800:
    server.handle_request()
time.sleep(1)
print(f"saved {len(server.saved)} of {len(want)}")
print("missing:", sorted(set(want) - server.saved))
