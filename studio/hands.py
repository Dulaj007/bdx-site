"""A pair of hands: the real mouse, the real keyboard and the windows on the screen.

It takes over the mouse, so it only runs on a computer nobody is using: GitHub's.
"""

from __future__ import annotations

import contextlib
import ctypes
import time
from collections.abc import Callable
from ctypes import wintypes
from typing import Any

VK = {"ctrl": 0x11, "alt": 0x12, "shift": 0x10, "tab": 0x09, "enter": 0x0D, "esc": 0x1B, "down": 0x28, "home": 0x24, "end": 0x23, "f4": 0x73}
UP, LEFT_DOWN, LEFT_UP = 0x2, 0x2, 0x4
Point = tuple[int, int]
Box = tuple[int, int, int, int]
user32 = ctypes.WinDLL("user32", use_last_error=True)
user32.WindowFromPoint.argtypes, user32.WindowFromPoint.restype = (wintypes.POINT,), wintypes.HWND
user32.GetAncestor.argtypes, user32.GetAncestor.restype = (wintypes.HWND, wintypes.UINT), wintypes.HWND
user32.SetWindowPos.argtypes = (wintypes.HWND, wintypes.HWND, *(ctypes.c_int,) * 4, wintypes.UINT)


def until(check: Callable[[], Any], seconds: float, what: str) -> Any:
    """Look until something is there."""
    end = time.monotonic() + seconds
    while True:
        with contextlib.suppress(FileNotFoundError, PermissionError):
            found = check()
            if found:
                return found
        if time.monotonic() > end:
            raise AssertionError(f"Not within {seconds:g} s: {what}")
        time.sleep(0.08)


class Win:
    """A window on the screen."""

    def __init__(self, handle: int) -> None:
        self.handle = wintypes.HWND(handle)

    def _words(self, ask: Any) -> str:
        text = ctypes.create_unicode_buffer(300)
        ask(self.handle, text, 300)
        return text.value

    @property
    def title(self) -> str:
        return self._words(user32.GetWindowTextW)

    @property
    def kind(self) -> str:
        return self._words(user32.GetClassNameW)

    @property
    def shown(self) -> bool:
        return bool(user32.IsWindowVisible(self.handle))

    @property
    def box(self) -> Box:
        rect = wintypes.RECT()
        user32.GetWindowRect(self.handle, ctypes.byref(rect))
        return rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top

    @property
    def inside(self) -> Point:
        """Where its content begins on the screen."""
        at = wintypes.POINT(0, 0)
        user32.ClientToScreen(self.handle, ctypes.byref(at))
        return at.x, at.y

    def place(self, x: int, y: int, width: int, height: int) -> None:
        user32.SetWindowPos(self.handle, None, x, y, width, height, 0x14)
        time.sleep(0.4)

    def front(self) -> None:
        user32.SetForegroundWindow(self.handle)

    def put_away(self) -> None:
        user32.ShowWindow(self.handle, 6)

    def shut(self) -> None:
        user32.PostMessageW(self.handle, 0x10, 0, 0)

    def children(self) -> list[Win]:
        return _listed(lambda each: user32.EnumChildWindows(self.handle, each, 0))


def _listed(ask: Callable[[Any], Any]) -> list[Win]:
    found: list[Win] = []

    @ctypes.WINFUNCTYPE(ctypes.c_bool, wintypes.HWND, wintypes.LPARAM)
    def each(handle: int, _more: int) -> bool:
        found.append(Win(handle))
        return True

    ask(each)
    return found


def windows(title: str = "", kind: str = "") -> list[Win]:
    """The windows that show, with these words in their title and this class."""
    return [w for w in _listed(lambda each: user32.EnumWindows(each, 0)) if w.shown and title in w.title and w.kind.startswith(kind)]


class _Mode(ctypes.Structure):
    """DEVMODEW, as far as the screen's size goes."""

    _fields_ = (("name", ctypes.c_wchar * 32), ("versions", wintypes.WORD * 2), ("size", wintypes.WORD), ("extra", wintypes.WORD), ("fields", wintypes.DWORD),
                ("place", ctypes.c_byte * 16), ("ink", ctypes.c_short * 5), ("form", ctypes.c_wchar * 32), ("dots", wintypes.WORD), ("bits", wintypes.DWORD),
                ("width", wintypes.DWORD), ("height", wintypes.DWORD), ("rest", ctypes.c_byte * 40))


def set_the_stage(width: int, height: int, colour: int) -> Point:
    """A screen of this size, one quiet colour, no icons, no bar, and nothing of GitHub's own on it."""
    mode = _Mode(size=ctypes.sizeof(_Mode))
    user32.EnumDisplaySettingsW(None, -1, ctypes.byref(mode))
    mode.width, mode.height, mode.fields = width, height, 0x80000 | 0x100000
    user32.ChangeDisplaySettingsW(ctypes.byref(mode), 0)
    time.sleep(1)
    user32.SystemParametersInfoW(20, 0, ctypes.c_wchar_p(""), 3)
    user32.SetSysColors(1, ctypes.byref(ctypes.c_int(1)), ctypes.byref(wintypes.DWORD(colour)))
    for window in _listed(lambda each: user32.EnumWindows(each, 0)):
        if window.kind in ("Progman", "WorkerW"):
            for icons in (w for w in window.children() if w.kind == "SysListView32"):
                user32.ShowWindow(icons.handle, 0)
        elif window.kind == "Shell_TrayWnd":
            user32.ShowWindow(window.handle, 0)
    for window in windows(kind="CASCADIA_HOSTING_WINDOW_CLASS") + windows(kind="ConsoleWindowClass"):
        window.put_away()
    tidy()
    return user32.GetSystemMetrics(0), user32.GetSystemMetrics(1)


def tidy() -> None:
    """Close what GitHub's computer opens about itself."""
    for title in ("System Properties", "Performance Options"):
        for window in windows(title, "#32770"):
            window.shut()


# ---- the mouse and the keyboard, at the pace of a person -----------------------------------------------------------------------------------

def where_is_the_mouse() -> Point:
    at = wintypes.POINT()
    user32.GetCursorPos(ctypes.byref(at))
    return at.x, at.y


def move(to: Point, seconds: float = 0.0) -> None:
    """Glide there: slow at both ends, as a hand does."""
    start = where_is_the_mouse()
    far = ((to[0] - start[0]) ** 2 + (to[1] - start[1]) ** 2) ** 0.5
    steps = max(8, round((seconds or min(0.35 + far / 1600, 0.95)) / 0.012))
    for n in range(1, steps + 1):
        t = n / steps
        t = t * t * (3 - 2 * t)
        user32.SetCursorPos(round(start[0] + (to[0] - start[0]) * t), round(start[1] + (to[1] - start[1]) * t))
        user32.mouse_event(0x1, 0, 0, 0, 0)
        time.sleep(0.012)
    time.sleep(0.16)


def click(at: Point) -> None:
    move(at)
    user32.mouse_event(LEFT_DOWN, 0, 0, 0, 0)
    time.sleep(0.07)
    user32.mouse_event(LEFT_UP, 0, 0, 0, 0)
    time.sleep(0.45)


def drag(start: Point, end: Point) -> None:
    move(start)
    user32.mouse_event(LEFT_DOWN, 0, 0, 0, 0)
    time.sleep(0.2)
    move(end, 0.8)
    user32.mouse_event(LEFT_UP, 0, 0, 0, 0)
    time.sleep(0.5)


def keys(*held: str) -> None:
    """Press keys together: keys("ctrl", "alt", "w")."""
    codes = [VK.get(k) or user32.VkKeyScanW(ctypes.c_wchar(k)) & 0xFF for k in held]
    for code in codes:
        user32.keybd_event(code, user32.MapVirtualKeyW(code, 0), 0, 0)
        time.sleep(0.04)
    for code in reversed(codes):
        user32.keybd_event(code, user32.MapVirtualKeyW(code, 0), UP, 0)
        time.sleep(0.04)
    time.sleep(0.3)


def write(text: str, pause: float = 0.055) -> None:
    """Type words, one key at a time."""
    for letter in text:
        found = user32.VkKeyScanW(ctypes.c_wchar(letter))
        code, shift = found & 0xFF, bool(found & 0x100)
        if shift:
            user32.keybd_event(VK["shift"], 0, 0, 0)
        user32.keybd_event(code, user32.MapVirtualKeyW(code, 0), 0, 0)
        user32.keybd_event(code, user32.MapVirtualKeyW(code, 0), UP, 0)
        if shift:
            user32.keybd_event(VK["shift"], 0, UP, 0)
        time.sleep(pause)
    time.sleep(0.25)


def middle(box: tuple[float, ...]) -> Point:
    return round(box[0] + box[2] / 2), round(box[1] + box[3] / 2)


def under(at: Point) -> Win:
    """The window that would get a click there."""
    return Win(user32.GetAncestor(user32.WindowFromPoint(wintypes.POINT(*at)), 2) or 0)
