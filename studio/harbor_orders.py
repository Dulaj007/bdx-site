"""Harbor Orders: a made-up website to record and to run the bot against. Nothing in it is real, and it only answers on this computer.

    python harbor_orders.py        then open http://localhost:8137/
"""

from __future__ import annotations

import json
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

PORT = 8137
ORDERS = [("QX-1001", "Mill", "Packed", "36.00"), ("QX-1002", "Quarry", "Waiting", "49.00"), ("QX-1003", "Harbor", "Packed", "62.00"),
          ("QX-1004", "Harbor", "Ready to ship", "75.00"), ("QX-1005", "Mill", "Waiting", "88.00"), ("QX-1006", "Quarry", "Packed", "24.00")]
STYLE = """*{box-sizing:border-box}body{margin:0;font:17px/1.5 "Segoe UI",sans-serif;color:#1c2430;background:#f2f0ea}
header{display:flex;align-items:center;gap:14px;height:68px;padding:0 40px;background:#fff;border-bottom:1px solid #dcd8cd}header b{font-size:20px}
header i{width:26px;height:26px;border-radius:50%;background:#0e6e62;box-shadow:inset 0 -9px 0 #0a4f47}main{max-width:980px;margin:0 auto;padding:44px 40px}
h1{margin:0 0 6px;font-size:32px;line-height:1.2}p{margin:0 0 26px;color:#5b6472}label{display:block;margin:0 0 6px;font-size:15px;font-weight:600}
input{width:320px;height:48px;padding:0 14px;border:1px solid #b9b4a6;border-radius:8px;font:inherit;background:#fff}input:focus{outline:3px solid #0e6e6233;border-color:#0e6e62}
button{height:48px;padding:0 24px;border:0;border-radius:8px;font:inherit;font-weight:600;color:#fff;background:#0e6e62;cursor:pointer}button:hover{background:#0b5b51}
button.plain{height:40px;padding:0 18px;color:#0e6e62;background:#e3eeeb}form{display:grid;gap:20px;width:320px}.find{display:flex;gap:14px;align-items:end;margin-bottom:28px}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #dcd8cd;border-radius:10px;overflow:hidden}th,td{height:58px;padding:0 20px;text-align:left;border-bottom:1px solid #ece9e0}
th{height:46px;font-size:14px;color:#5b6472;background:#faf9f5}tr:last-child td{border:0}.card{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-bottom:28px;padding:26px 28px;background:#fff;border:1px solid #dcd8cd;border-radius:10px}
.card span{display:block;font-size:14px;color:#5b6472}.card strong{font-size:21px}.done{display:inline-block;margin-left:18px;padding:11px 18px;border-radius:8px;font-weight:600;color:#0b5b51;background:#d3ebe2}.row{display:flex;align-items:center}"""
SCRIPT = """const $ = (id) => document.getElementById(id);
const tell = () => { const at = {}; document.querySelectorAll('[data-at]').forEach((e) => { const b = e.getBoundingClientRect(); if (b.width) at[e.dataset.at] = [b.left, b.top, b.width, b.height]; });
  fetch('/where', { method: 'POST', body: JSON.stringify({ page: document.title, scale: devicePixelRatio, size: [innerWidth, innerHeight], at }) }).catch(() => {}); };"""
# for the studio: when the bot lights a part up, and when it presses it
WATCH = """setInterval(tell, 200); let lit = '';
const used = (what, b) => navigator.sendBeacon('/used', JSON.stringify([what, b.left + b.width / 2, b.top + b.height / 2]));
const look = () => { const e = $('__bot_box'); const now = e ? e.style.left + e.style.top + e.style.width : ''; if (now && now !== lit) {
  const [x, y, w, h] = ['left', 'top', 'width', 'height'].map((k) => parseFloat(e.style[k])); used('lit', { left: x, top: y, width: w, height: h }); } lit = now; requestAnimationFrame(look); };
look(); ['focusin', 'pointerdown'].forEach((kind) => addEventListener(kind, (e) => used('pressed', e.target.getBoundingClientRect()), true));"""
SIGN_IN = """<h1>Sign in</h1><p>Your orders are behind this door.</p><form id="f"><div><label for="user">User name</label><input id="user" data-at="user" autocomplete="off"></div>
<div><label for="password">Password</label><input id="password" type="password" data-at="password" autocomplete="off"></div><button data-at="sign in">Sign in</button></form>
<script>$('f').onsubmit = (e) => { e.preventDefault(); if ($('user').value && $('password').value) location = '/orders'; };</script>"""
LIST = """<h1>Orders</h1><p>Look up an order by its number.</p><div class="find"><div><label for="order">Order number</label><input id="order" data-at="order" autocomplete="off"></div>
<button id="search" data-at="search">Search</button></div><table id="orders"><thead><tr><th>Order #</th><th>Site</th><th>Status</th><th>Amount</th><th>Action</th></tr></thead><tbody></tbody></table>
<script>const ORDERS = %s;
const show = (asked) => { document.querySelector('#orders tbody').innerHTML = ORDERS.filter((o) => !asked || o[0].slice(0, 6) === asked.slice(0, 6)).map((o) =>
  `<tr><td>${o[0]}</td><td>${o[1]}</td><td>${o[2]}</td><td>${o[3]}</td><td><button class="plain" data-at="open ${o[0]}" onclick="location='/order?' + '${o[0]}'">Open</button></td></tr>`).join(''); };
$('search').onclick = () => show($('order').value.trim()); show('');</script>"""
ONE = """<h1>Order</h1><p>Check it, then approve it.</p><div class="card"><div><span>Order #</span><strong>%s</strong></div><div><span>Status</span><strong id="status" data-at="status">%s</strong></div>
<div><span>Amount</span><strong>%s</strong></div></div><div class="row"><button id="approve" data-at="approve">Approve</button><span id="said"></span></div>
<script>$('approve').onclick = () => { fetch('/did', { method: 'POST', body: 'approve %s' }); setTimeout(() => { $('said').innerHTML = '<span class="done" id="approved" data-at="approved">Approved</span>'; }, 900); };</script>"""


class Site:
    """The website: `did` is what was done in it; `where` is where the parts of its page are and `used` what the bot touched, for the studio's mouse."""

    def __init__(self, tells: bool = False) -> None:
        self.did: list[str] = []
        self.where: dict[str, Any] = {}
        self.seen_at = 0.0
        self.used: list[tuple[float, str, float, float]] = []
        site = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self) -> None:
                path, _, asked = self.path.partition("?")
                order = next((o for o in ORDERS if o[0] == asked), ORDERS[3])
                title, body = {"/": ("Sign in", SIGN_IN), "/orders": ("Orders", LIST % json.dumps(ORDERS)),
                               "/order": ("Order", ONE % (order[0], order[2], order[3], order[0]))}.get(path, ("", ""))
                if not title:
                    self.send_error(404)
                    return
                watch = WATCH if tells else ""
                self._send("text/html", f"<!doctype html><html lang=en><head><meta charset=utf-8><title>{title} - Harbor Orders</title><style>{STYLE}</style><script>{SCRIPT}{watch}</script></head>"
                                        f"<body><header><i></i><b>Harbor Orders</b></header><main>{body}</main></body></html>")

            def do_POST(self) -> None:
                body = self.rfile.read(int(self.headers.get("Content-Length") or 0)).decode("utf-8")
                if self.path == "/did":
                    site.did.append(body)
                elif self.path == "/used":
                    site.used.append((time.monotonic(), *json.loads(body)))
                else:
                    site.where, site.seen_at = json.loads(body), time.monotonic()
                self._send("text/plain", "")

            def _send(self, kind: str, body: str) -> None:
                data = body.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", f"{kind}; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def log_message(self, *_args: object) -> None:
                return

        self._server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
        self.address = f"http://127.0.0.1:{PORT}/"

    def start(self) -> Site:
        threading.Thread(target=self._server.serve_forever, daemon=True).start()
        return self

    def wait(self) -> None:
        self._server.serve_forever()


if __name__ == "__main__":
    here = Site()
    sys.stdout.write(f"Harbor Orders is open at {here.address} (Ctrl+C closes it)\n")
    here.wait()
