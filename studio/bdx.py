"""BDX.exe as a person uses it: every press is the real mouse on the real window. Its pages are only looked at, to know where to press."""

from __future__ import annotations

import contextlib
import json
import os
import socket
import subprocess
import time
import winreg
from pathlib import Path
from typing import Any

from hands import Point, Win, click, keys, middle, move, under, until, windows, write

TITLES = {"index.html": "BDX", "flow.html": "BDX flow map", "snip.html": "BDX snip", "player.html": "BDX player"}
SEEN = {"tours_seen": ["welcome", "play", "recording", "image", "snip", "map"], "light": True}


class Bdx:
    """The released program."""

    def __init__(self, playwright: Any, exe: Path, home: Path) -> None:
        self.playwright, self.exe, self.home = playwright, exe, home
        self.process: subprocess.Popen[bytes] | None = None
        self.browser: Any = None

    def start(self) -> Any:
        """Open it and wait for its window."""
        self.home.mkdir(parents=True, exist_ok=True)
        (self.home / "bdx_settings.json").write_text(json.dumps(SEEN), encoding="utf-8")
        with socket.socket() as free:
            free.bind(("127.0.0.1", 0))
            port = int(free.getsockname()[1])
        look = f"--remote-debugging-port={port}"
        for root in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):  # GitHub's computers run everything as administrator: then it is read from here
            with winreg.CreateKey(root, r"Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments") as key:
                winreg.SetValueEx(key, "*", 0, winreg.REG_SZ, look)
        self.process = subprocess.Popen([str(self.exe)], env={**os.environ, "BDX_HOME": str(self.home), "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS": look})
        until(lambda: self._join(port), 90, "BDX's window opened")
        page = self.wait_for("index.html")
        page.wait_for_selector("#rec")
        time.sleep(1.5)
        return page

    def _join(self, port: int) -> bool:
        with contextlib.suppress(Exception):
            self.browser = self.playwright.chromium.connect_over_cdp(f"http://127.0.0.1:{port}")
            if self.page("index.html"):
                return True
            self.browser.close()
        time.sleep(0.5)
        return False

    def page(self, name: str) -> Any:
        return next((p for c in self.browser.contexts for p in c.pages if name in p.url and not p.is_closed()), None)

    def wait_for(self, name: str, seconds: float = 40) -> Any:
        end = time.monotonic() + seconds
        while time.monotonic() < end:
            page = self.page(name)
            if page is not None:
                return page
            self.page("index.html").wait_for_timeout(100)
        raise AssertionError(f"{name} did not open")

    @staticmethod
    def window(name: str = "index.html") -> Win | None:
        return next((w for w in windows(TITLES[name]) if w.title == TITLES[name]), None)

    def spot(self, page: Any, what: Any) -> Point:
        """Where a part of one of its pages is on the screen."""
        name = next(n for n in TITLES if n in page.url)
        found = page.locator(what).first if isinstance(what, str) else what
        found.wait_for(state="visible", timeout=15000)
        with contextlib.suppress(Exception):
            found.scroll_into_view_if_needed(timeout=2000)
        box, before, scale = None, 0, page.evaluate("devicePixelRatio")
        while box != before:
            before = box
            page.wait_for_timeout(160)
            box = found.bounding_box()
        window = until(lambda: self.window(name), 10, f"{TITLES[name]} is on the screen")
        left, top = window.inside
        x, y = middle((box["x"] * scale, box["y"] * scale, box["width"] * scale, box["height"] * scale))
        at = (left + x, top + y)
        hit = under(at)
        if hit.handle.value != window.handle.value:
            raise AssertionError(f"{what} of {TITLES[name]} is covered by {hit.title!r}")
        return at

    def press(self, page: Any, what: Any) -> None:
        click(self.spot(page, what))

    def point_at(self, page: Any, what: Any) -> None:
        move(self.spot(page, what))

    def fill(self, page: Any, what: str, text: str, pause: float = 0.055) -> None:
        self.press(page, what)
        keys("ctrl", "a")
        write(text, pause)

    def shown(self, page: Any) -> list[str]:
        """The captures in the list, in words."""
        return page.eval_on_selector_all(".item .label", "els => els.map(e => e.textContent)")

    def close(self) -> None:
        with contextlib.suppress(Exception):
            self.browser.close()
        if self.process is not None:
            subprocess.run(["taskkill", "/PID", str(self.process.pid), "/T", "/F"], capture_output=True, check=False)
