"""The mouse of the films: where it was at every moment, and the arrow that is painted there afterwards.

GitHub's computers have no mouse of their own, so Windows hides the arrow while it is filmed. The place of the mouse is written down instead, and the
arrow, a ring for each press and the keys of a shortcut are painted on the finished film. While the bot works the arrow is blue: in a browser the
bot presses without the mouse, and there the arrow goes to what it lights up.
"""

from __future__ import annotations

import bisect
import subprocess
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFilter, ImageFont

STRIP = 48  # the bottom of the film, where no window stands: the shortcuts and the name of the site are there
LEAP, GLIDE = 90, 0.5  # further than this many pixels at once is a leap; the arrow is shown gliding there in this many seconds
RING, KEYS = 0.55, 1.6  # how long a ring and the keys of a shortcut stay, in seconds
ARROW = ((0, 0), (0, 16.6), (3.9, 13.1), (6.4, 18.8), (9.1, 17.6), (6.6, 12.1), (11.9, 11.9))
PERSON, BOT = ("#ffffff", "#14161c", "#f0213c"), ("#3b9eff", "#ffffff", "#3b9eff")  # the arrow, its edge and the ring
SITE = "ydulaj.com"


@dataclass
class Trail:
    """Where the mouse was: a place counts until the next one. Times are those of time.monotonic()."""

    places: list[tuple[float, int, int]] = field(default_factory=list)
    presses: list[float] = field(default_factory=list)
    shortcuts: list[tuple[float, tuple[str, ...]]] = field(default_factory=list)
    bot: tuple[float, float] = (0.0, 0.0)  # from when to when the bot worked

    def go(self, at: float, x: int, y: int) -> None:
        """The mouse, or what stands for it, is here from now on."""
        self.places.append((at, x, y))

    def press(self, at: float) -> None:
        self.presses.append(at)


class Watch(threading.Thread):
    """Follows the real mouse while the film runs."""

    def __init__(self, trail: Trail) -> None:
        super().__init__(daemon=True)
        self.trail, self.over = trail, False

    def run(self) -> None:
        from hands import user32, where_is_the_mouse

        before, was_down = None, False
        while not self.over:
            now, at = time.monotonic(), where_is_the_mouse()
            told = user32.GetAsyncKeyState(0x01)  # held now, and (the lowest bit) pressed since the last look: a bot's press can be shorter than that
            down = bool(told & 0x8000)
            pressed = bool(told & 1 or down) and not was_down
            if at != before or pressed:
                self.trail.go(now, *at)
            if pressed:
                self.trail.press(now)
            before, was_down = at, down
            time.sleep(0.007)


class Road:
    """The way of the arrow, in the film's own seconds. Where the mouse leaps, the arrow leaves earlier and glides, so it is there in time."""

    def __init__(self, trail: Trail, began: float) -> None:
        self.places = sorted((at - began, x, y) for at, x, y in trail.places)
        self.times = [at for at, _x, _y in self.places]
        self.presses = sorted(at - began for at in trail.presses)
        self.bot = (trail.bot[0] - began, trail.bot[1] - began)
        self.glides: list[tuple[float, float, tuple[int, int], tuple[int, int]]] = []
        for (then, x, y), (at, to_x, to_y) in zip(self.places, self.places[1:], strict=False):
            if abs(to_x - x) + abs(to_y - y) > LEAP:
                pressed = bisect.bisect_left(self.presses, at)
                free = max(then + 0.05, self.presses[pressed - 1] + 0.18 if pressed else 0.0)
                self.glides.append((min(max(at - GLIDE, free), at - 0.05), at, (x, y), (to_x, to_y)))

    def at(self, t: float) -> tuple[int, int]:
        """Where the arrow is."""
        for start, end, a, b in self.glides:
            if start <= t < end:
                far = (t - start) / (end - start)
                far = far * far * (3 - 2 * far)
                return round(a[0] + (b[0] - a[0]) * far), round(a[1] + (b[1] - a[1]) * far)
        found = self.places[max(0, bisect.bisect_right(self.times, t) - 1)]
        return found[1], found[2]


def _font(size: int, bold: bool = True) -> Any:
    for name in ("seguisb.ttf", "segoeui.ttf") if bold else ("segoeui.ttf",):
        path = Path("C:/Windows/Fonts") / name
        if path.is_file():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default(size)


def arrow(colours: tuple[str, str, str], tall: float = 40, tag: str = "") -> tuple[Image.Image, tuple[int, int]]:
    """The arrow with a soft shadow, and where in the picture its tip is."""
    big, room = 4, 14
    unit = tall / 18.8 * big
    picture = Image.new("RGBA", (120 * big, 100 * big))
    points = [(room * big + x * unit, room * big + y * unit) for x, y in ARROW]
    shade = Image.new("RGBA", picture.size)
    ImageDraw.Draw(shade).polygon([(x + 2 * big, y + 4 * big) for x, y in points], fill=(0, 0, 0, 130))
    picture.alpha_composite(shade.filter(ImageFilter.GaussianBlur(4 * big)))
    draw = ImageDraw.Draw(picture)
    draw.line([*points, points[0], points[1]], fill=colours[1], width=round(5.5 * big), joint="curve")
    draw.polygon(points, fill=colours[0])
    if tag:
        font = _font(17 * big)
        wide = draw.textlength(tag, font=font)
        left, top = (room + tall * 0.62) * big, (room + tall * 0.8) * big
        draw.rounded_rectangle((left, top, left + wide + 18 * big, top + 26 * big), 13 * big, fill=colours[0])
        draw.text((left + 9 * big, top + 13 * big), tag, font=font, fill="#ffffff", anchor="lm")
    return picture.resize((picture.width // big, picture.height // big), Image.Resampling.LANCZOS), (room, room)


def ring(colour: str, far: float) -> Image.Image:
    """The ring of a press: it grows and goes (0 to 1)."""
    big, size = 3, 96
    picture = Image.new("RGBA", (size * big, size * big))
    radius = (9 + 33 * (1 - (1 - far) ** 2)) * big
    middle = size * big / 2
    edge = Image.new("RGB", (1, 1), colour).getpixel((0, 0))
    ImageDraw.Draw(picture).ellipse((middle - radius, middle - radius, middle + radius, middle + radius), outline=(*edge, round(255 * (1 - far) ** 0.7)), width=5 * big)
    return picture.resize((size, size), Image.Resampling.LANCZOS)


def keycaps(keys: tuple[str, ...]) -> Image.Image:
    """The keys of a shortcut, side by side."""
    big, high = 3, 34
    font = _font(17 * big)
    widths = [max(high * big, font.getlength(key) + 24 * big) for key in keys]
    picture = Image.new("RGBA", (round(sum(widths) + 8 * big * (len(keys) - 1)), high * big))
    draw = ImageDraw.Draw(picture)
    left = 0.0
    for key, wide in zip(keys, widths, strict=True):
        draw.rounded_rectangle((left, 0, left + wide - 1, high * big - 1), 8 * big, fill="#ffffff")
        draw.text((left + wide / 2, high * big / 2), key, font=font, fill="#14161c", anchor="mm")
        left += wide + 8 * big
    return picture.resize((picture.width // big, picture.height // big), Image.Resampling.LANCZOS)


def name_of_the_site() -> Image.Image:
    """The address in the corner."""
    font = _font(20)
    picture = Image.new("RGBA", (round(font.getlength(SITE)) + 4, 30))
    ImageDraw.Draw(picture).text((2, 15), SITE, font=font, fill=(255, 255, 255, 175), anchor="lm")
    return picture


class Painter:
    """Paints one picture of the film after the other."""

    def __init__(self, size: tuple[int, int], trail: Trail, began: float) -> None:
        self.size, self.road = size, Road(trail, began)
        self.shortcuts = [(at - began, keycaps(keys)) for at, keys in trail.shortcuts]
        self.arrows = {who: (arrow(colours, 46, tag), arrow(colours, 40, tag)) for who, colours, tag in (("person", PERSON, ""), ("bot", BOT, "bot"))}
        self.rings = {who: [ring(colours[2], n / 16) for n in range(17)] for who, colours in (("person", PERSON), ("bot", BOT))}
        self.name = name_of_the_site()

    def paint(self, picture: Image.Image, t: float) -> None:
        """Paint what belongs on the film at this second."""
        width, height = self.size
        picture.paste(self.name, (width - self.name.width - 20, height - STRIP // 2 - self.name.height // 2), self.name)
        for at, keys in self.shortcuts:
            if -0.1 <= t - at < KEYS:
                picture.paste(keys, ((width - keys.width) // 2, height - STRIP // 2 - keys.height // 2), keys)
        who = "bot" if self.road.bot[0] <= t < self.road.bot[1] else "person"
        x, y = self.road.at(t)
        since = min((t - at for at in self.road.presses if at <= t), default=9.0)
        if since < RING:
            made = self.rings[who][round(since / RING * 16)]
            picture.paste(made, (x - made.width // 2, y - made.height // 2), made)
        made, tip = self.arrows[who][since < 0.14]
        picture.paste(made, (x - tip[0], y - tip[1]), made)


def paint_film(ffmpeg: str, film: Path, painted: Path, size: tuple[int, int], rate: int, painter: Painter) -> None:
    """Read the film, paint every picture of it and write it as a browser plays it."""
    quiet = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y"]
    shape = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{size[0]}x{size[1]}", "-r", str(rate)]
    whole = size[0] * size[1] * 3
    with subprocess.Popen([*quiet, "-i", str(film), "-r", str(rate), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE) as source, \
            subprocess.Popen([*quiet, *shape, "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-tune", "animation", "-pix_fmt", "yuv420p",
                              "-g", "60", "-movflags", "+faststart", str(painted)], stdin=subprocess.PIPE) as target:
        n = 0
        while len(data := source.stdout.read(whole)) == whole:
            picture = Image.frombytes("RGB", size, data)
            painter.paint(picture, n / rate)
            target.stdin.write(picture.tobytes())
            n += 1
        target.stdin.close()
        if target.wait(timeout=600) or source.wait(timeout=60):
            raise RuntimeError("ffmpeg could not write the painted film")
