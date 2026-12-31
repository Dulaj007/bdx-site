"""The two jobs the studio films: one on a website, one in a Windows program. Each is recorded, looked at on the map, played and built."""

from __future__ import annotations

import subprocess
import time
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from bdx import Bdx
from film import Film
from hands import Point, click, drag, keys, middle, move, until, user32, where_is_the_mouse, windows, write
from harbor_orders import Site

HERE = Path(__file__).resolve().parent
BROWSER, CONTENT = "Chrome_WidgetWin_1", "Chrome_RenderWidgetHostHWND"
BDX_AT = (1118, 18, 464, 834)  # below the windows there is room for the shortcuts and the name of the site
STAGE_AT = (18, 18, 1084, 834)
MAP_AT = (18, 18, 1564, 834)
WEB = {"user": "demo.clerk", "password": "Paper-Boat-77", "order": "QX-1004"}
DESK = {"order": "QX-2004", "quantity": "48"}


# ---- the website -------------------------------------------------------------------------------------------------------------------------

class Browser:
    """The browser window with the website, worked in with the real mouse."""

    def __init__(self, site: Site) -> None:
        self.site = site

    @property
    def window(self) -> Any:
        return until(lambda: next(iter(windows("Harbor Orders", BROWSER)), None), 60, "the browser shows the website")

    def on(self, page: str) -> None:
        until(lambda: self.site.where.get("page", "").startswith(page) and time.monotonic() - self.site.seen_at < 1, 25, f"the page {page}")
        time.sleep(0.4)

    def spot(self, part: str) -> Point:
        self.site.where = {}
        until(lambda: part in self.site.where.get("at", {}), 15, f"{part} is on the page")
        return self.on_screen(*middle(self.site.where["at"][part]))

    def on_screen(self, x: float, y: float) -> Point:
        """Where a point of the page is on the screen."""
        scale = self.site.where["scale"]
        size = self.site.where["size"]
        shown = [w for w in self.window.children() if w.kind == CONTENT and w.shown]
        content = max(shown, key=lambda w: (all(abs(have - says * scale) <= 2 for have, says in zip(w.box[2:], size, strict=True)), w.inside[1]))
        left, top = content.inside
        return left + round(x * scale), top + round(y * scale)

    def used_by_the_bot(self, film: Film) -> None:
        """The bot works in the page without the mouse: the arrow of the film goes to what it lights up, and presses when it presses."""
        while self.site.used:
            at, what, x, y = self.site.used.pop(0)
            if not windows("Harbor Orders", BROWSER):  # it closed
                return
            if what == "lit":
                film.trail.go(at + 0.12, *self.on_screen(x, y))
            else:
                film.trail.press(max(at, film.trail.places[-1][0] + 0.02))

    def press(self, part: str) -> None:
        click(self.spot(part))

    def fill(self, part: str, text: str) -> None:
        self.press(part)
        write(text)


def web(app: Bdx, page: Any, film: Film) -> None:
    """Look up an order on a website and approve it."""
    site = Site(tells=True).start()
    browser = Browser(site)
    film.chapter("Say where it starts", "Web is already chosen. Type the website's address and press the big button.")
    app.fill(page, "#recName", "Approve an order")
    keys("enter")
    app.fill(page, "#target", site.address, 0.035)
    app.press(page, "#rec")
    browser.window.place(*STAGE_AT)
    browser.on("Sign in")
    film.chapter("Step 1: sign in", "BDX opens a browser of its own. Every box and button you use lands in the list. What you type does not.")
    browser.fill("user", WEB["user"])
    browser.fill("password", WEB["password"])
    browser.press("sign in")
    browser.on("Orders")
    film.chapter("Step 2: find the order", "The + starts a new step. In a table, BDX remembers the row by its Order #, not by its place.")
    app.press(page, "#newStep")
    browser.fill("order", WEB["order"])
    browser.press("search")
    time.sleep(0.6)
    browser.press(f"open {WEB['order']}")
    browser.on("Order")
    film.chapter("Step 3: approve it", "Approve, then point at the answer and press Ctrl+Alt+W: the bot will wait for it.")
    app.press(page, "#newStep")
    browser.press("status")
    browser.press("approve")
    until(lambda: "approved" in site.where.get("at", {}), 10, "it says Approved")
    move(browser.spot("approved"))
    time.sleep(0.5)
    shortcut(film, "Ctrl", "Alt", "W")
    page.wait_for_timeout(1300)
    stop(app, page, film)
    until(lambda: not windows("Harbor Orders", BROWSER), 20, "the browser closed")
    look_at_the_map(app, page, film)
    site.did.clear()
    site.used.clear()
    values = {"user": WEB["user"], "password": WEB["password"], "order": WEB["order"]}
    play(app, page, film, values, Stage("Harbor Orders", BROWSER, STAGE_AT, lambda: browser.used_by_the_bot(film)))
    if site.did != [f"approve {WEB['order']}"]:
        raise AssertionError(f"The bot did something else: {site.did}")


# ---- the program -------------------------------------------------------------------------------------------------------------------------

class Desk:
    """The made-up program, built here."""

    def __init__(self, folder: Path) -> None:
        folder.mkdir(parents=True, exist_ok=True)
        self.folder, self.path = folder, folder / "DockDesk.exe"
        for name in ("DockDesk.cs", "build_dock_desk.bat"):
            (folder / name).write_bytes((HERE / name).read_bytes())
        subprocess.run([str(folder / "build_dock_desk.bat")], check=True, capture_output=True, timeout=60)
        (folder / "studio").touch()
        self._typed = 0

    @property
    def did(self) -> list[str]:
        told = self.folder / "did.txt"
        return told.read_text(encoding="utf-8").splitlines() if told.is_file() else []

    def box(self, part: str) -> tuple[int, ...]:
        told = self.folder / "where.txt"

        def look() -> tuple[int, ...] | None:
            lines = told.read_text(encoding="utf-8").splitlines()
            if not lines or lines[-1] != "end":
                return None
            return {name: tuple(int(n) for n in numbers) for name, *numbers in (line.split("\t") for line in lines[:-1])}.get(part)

        time.sleep(0.35)
        return until(look, 20, f"{part} is in the program")

    def typed_by_the_bot(self, film: Film) -> None:
        """The bot presses with the real mouse, but it types without it: then the arrow of the film goes to the box."""
        told = self.folder / "typed.txt"
        for part in told.read_text(encoding="utf-8").splitlines()[self._typed:] if told.is_file() else []:
            self._typed += 1
            film.trail.go(time.monotonic() - 0.15, *middle(self.box(part)))

    def press(self, part: str) -> None:
        at = middle(self.box(part))
        if part.startswith("item "):
            move((where_is_the_mouse()[0], at[1]), 0.25)
        click(at)

    def fill(self, part: str, text: str) -> None:
        self.press(part)
        write(text)

    def close(self) -> None:
        subprocess.run(["taskkill", "/IM", self.path.name, "/F"], capture_output=True, timeout=20, check=False)
        until(lambda: not windows("Dock Desk"), 10, "the program closed")


def desktop(app: Bdx, page: Any, film: Film) -> None:
    """Add an order in a Windows program, and press a button only a picture can find."""
    desk = Desk(Path("C:/Dock Desk"))
    film.chapter("Say where it starts", "Choose Desktop, and point BDX at the program's .exe.")
    app.press(page, '#modeSeg [data-v="desktop"]')
    app.fill(page, "#recName", "Add an order")
    keys("enter")
    app.fill(page, "#target", str(desk.path), 0.03)
    app.press(page, "#rec")
    desk.box("window")
    page.wait_for_timeout(2200)
    film.chapter("Step 1: fill in the order", "A menu, two boxes, a list, a tick and a button. BDX asks Windows for the real name of each one.")
    desk.press("menu File")
    desk.press("item New order")
    desk.fill("txtOrder", DESK["order"])
    desk.fill("txtQuantity", DESK["quantity"])
    desk.press("cboSite")
    desk.press("site Harbor")
    desk.press("chkUrgent")
    desk.press("btnAdd")
    film.chapter("Step 2: save it", "A shortcut is a step too: Ctrl+S is captured as it is.")
    app.press(page, "#newStep")
    until(lambda: next(iter(windows("Dock Desk")), None), 10, "the program is there").front()
    page.wait_for_timeout(500)
    shortcut(film, "Ctrl", "S")
    page.wait_for_timeout(700)
    film.chapter("Step 3: a button nothing can name", "This area is painted by the program: it has no names. So choose Picture, press Snip, and show BDX the button.")
    app.press(page, "#newStep")
    snip_a_picture(app, page, desk)
    desk.press("release")
    page.wait_for_timeout(1000)
    stop(app, page, film)
    desk.close()
    for name in ("did.txt", "typed.txt"):
        (desk.folder / name).unlink(missing_ok=True)
    look_at_the_map(app, page, film)
    play(app, page, film, {"order": DESK["order"], "quantity": DESK["quantity"]}, Stage("Dock Desk", "", None, lambda: desk.typed_by_the_bot(film)))
    wanted = ["new order", "add QX-2004 x 48 for Harbor, urgent", "save", "release"]
    if desk.did != wanted:
        raise AssertionError(f"The bot did something else: {desk.did}")
    desk.close()


def snip_a_picture(app: Bdx, page: Any, desk: Desk) -> None:
    """Picture: the window, a box around the button, where to press, where to look, and a name."""
    button, window = desk.box("release"), desk.box("window")
    app.press(page, '#methodGrid [data-m="template"]')
    page.wait_for_timeout(900)
    app.press(page, "#snipBtn")
    snip = app.wait_for("snip.html")
    snip.wait_for_function("!document.body.classList.contains('loading')", timeout=20000)

    def step(name: str) -> None:
        snip.wait_for_function("name => window.bdxSnip.step() === name", arg=name, timeout=20000)
        snip.wait_for_timeout(700)

    step("window")
    click((window[0] + 620, window[1] + 500))
    step("box")
    drag((button[0] - 6, button[1] - 6), (button[0] + button[2] + 6, button[1] + button[3] + 6))
    step("point")
    click(middle(button))
    step("region")
    app.press(snip, "#next")
    step("details")
    snip.wait_for_timeout(500)
    app.fill(snip, "#name", "Release button")
    if snip.is_visible("#fChecked"):
        app.press(snip, "#checked")
    app.press(snip, "#save")
    until(lambda: app.page("snip.html") is None or app.window("snip.html") is None, 25, "the snip was kept")
    page.wait_for_timeout(900)


# ---- what both do ------------------------------------------------------------------------------------------------------------------------

@dataclass
class Stage:
    """The window the bot works in: its title and its class, where it goes, and what follows the bot there."""

    title: str
    kind: str
    place: tuple[int, int, int, int] | None
    follow: Callable[[], None]


def shortcut(film: Film, *names: str) -> None:
    """Press keys together, and show them in the film."""
    film.trail.shortcuts.append((time.monotonic(), names))
    keys(*(name.lower() for name in names))


def stop(app: Bdx, page: Any, film: Film) -> None:
    film.chapter("Stop", "Press the big button again. The recording is already kept; the name is only for you.")
    app.press(page, "#rec")
    page.wait_for_selector("#sheet:not([hidden])", timeout=20000)
    page.wait_for_timeout(1100)
    app.press(page, "#sheetCancel")
    page.wait_for_timeout(700)


def look_at_the_map(app: Bdx, page: Any, film: Film) -> None:
    film.chapter("See it on the map", "Every capture is a card. The screens stand on the cards, with the spot BDX detected lit.")
    app.press(page, "#mapBtn")
    flow = app.wait_for("flow.html")
    flow.wait_for_selector(".node", timeout=15000)
    window = until(lambda: app.window("flow.html"), 10, "the map opened")
    app.window().place(1700, 18, *BDX_AT[2:])
    window.place(*MAP_AT)
    window.front()
    flow.wait_for_timeout(900)
    app.press(flow, "#fitBtn")
    flow.wait_for_timeout(1600)
    app.press(flow, "#flyBtn")
    flow.wait_for_timeout(5200)
    keys("esc")
    flow.wait_for_timeout(300)
    app.press(flow, "#fitBtn")
    flow.wait_for_timeout(900)
    window.shut()
    until(lambda: app.window("flow.html") is None, 15, "the map closed")
    app.window().place(*BDX_AT)
    app.window().front()
    page.wait_for_timeout(500)


def play(app: Bdx, page: Any, film: Film, known: dict[str, str], stage: Stage) -> None:
    film.chapter("Fill in the values", "BDX never kept what was typed, so Play asks for it: in a file of your own, by name. These are made up.")
    app.press(page, "#playBtn")
    page.wait_for_selector("#envSheet:not([hidden])", timeout=60000)
    listed = page.eval_on_selector_all("#envVars li", "els => els.map(e => [e.querySelector('code').textContent, e.querySelector('span').textContent])")
    print("asked for:", listed, flush=True)
    values = {name: next((value for word, value in known.items() if word in label.lower() or word in name.lower()), "") for name, label in listed}
    if not all(values.values()):
        raise AssertionError(f"Nothing to fill in for {[n for n, v in values.items() if not v]}")
    in_notepad(app, film, values)
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    page.wait_for_timeout(900)
    film.chapter("Watch it play", "BDX hides, builds the bot and runs its own code. The small player says what is being done.")
    app.press(page, "#envPlay")
    began = time.monotonic()
    move((620, 420))
    player = app.wait_for("player.html", 60)
    placed, ended, end = stage.place is None, 0.0, time.monotonic() + 180
    while time.monotonic() < end:
        film.look_at(player, app.window("player.html"))
        if not placed and (found := windows(stage.title, stage.kind)):
            found[0].place(*stage.place)
            placed = True
        stage.follow()
        over = player.evaluate("document.body.className.includes('over') && document.getElementById('text').textContent !== 'Starting…'")
        if over and not ended:
            ended = time.monotonic()
            film.trail.bot = (began, ended + 0.8)
            user32.SetCursorPos(*film.trail.places[-1][1:])  # the hand takes over where the bot stopped
        if ended and time.monotonic() - ended > 2.2:
            break
        page.wait_for_timeout(60)
    said = player.inner_text("#text")
    if said != "Finished":
        raise AssertionError(f"The bot did not finish: {said}")
    film.chapter("Read the report", "Every step, how long it took, and the reason when something fails.")
    app.press(player, "#report")
    page.wait_for_selector("#reportSheet:not([hidden])", timeout=15000)
    page.wait_for_timeout(2600)
    app.press(page, "#reportClose")
    page.wait_for_timeout(500)
    film.chapter("Build the bot", "One press more, and the bot is a folder of plain Python: one file for each step.")
    app.press(page, "#buildBtn")
    page.wait_for_selector("#toast.show", timeout=30000)
    page.wait_for_timeout(2600)


def in_notepad(app: Bdx, film: Film, values: dict[str, str]) -> None:
    """Type the values in the .env BDX opened, save it and close Notepad."""
    env = next(app.home.rglob("bot/.env"))
    lines = env.read_text(encoding="utf-8").splitlines()
    paper = until(lambda: next(iter(windows(".env", "Notepad")), None), 25, "Notepad opened the .env")
    paper.place(90, 60, 960, 730)
    left, top, width, _height = paper.box
    click((left + width // 2, top + 420))
    keys("ctrl", "home")
    for line in lines:
        name = line.split("=")[0]
        if name in values and not line.startswith("#"):
            keys("end")
            write(values[name])
            time.sleep(0.15)
        keys_down()
    shortcut(film, "Ctrl", "S")
    time.sleep(0.6)
    keys("alt", "f4")
    until(lambda: not windows(".env", "Notepad"), 10, "Notepad closed")
    app.window().front()


def keys_down() -> None:
    """One line down, quickly."""
    from hands import UP

    user32.keybd_event(0x28, user32.MapVirtualKeyW(0x28, 0), 0x1, 0)
    user32.keybd_event(0x28, user32.MapVirtualKeyW(0x28, 0), 0x1 | UP, 0)
    time.sleep(0.09)
