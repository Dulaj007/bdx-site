"""Films the whole screen, writes down when each part begins, and puts the small player and the mouse in the picture.

The player leaves itself out of every picture of the screen (so BDX never looks at itself), so its own page is pictured while it plays and laid over the film.
"""

from __future__ import annotations

import json
import re
import subprocess
import time
from pathlib import Path
from typing import Any

import imageio_ffmpeg
from pointer import Painter, Trail, Watch, paint_film

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
RATE = 30


class Film:
    """One film with its chapters."""

    def __init__(self, folder: Path, size: tuple[int, int]) -> None:
        folder.mkdir(parents=True, exist_ok=True)
        self.folder, self.size = folder, size
        self.chapters: list[tuple[float, str, str]] = []
        self.player: list[tuple[float, Path, tuple[int, int, int, int]]] = []
        self.player_gone = 0.0
        self.trail = Trail()
        self.watch = Watch(self.trail)
        self.raw = folder / "raw.mkv"
        self._run = subprocess.Popen(
            [FFMPEG, "-hide_banner", "-nostats", "-y", "-f", "gdigrab", "-framerate", str(RATE), "-draw_mouse", "0", "-offset_x", "0", "-offset_y", "0",
             "-video_size", f"{size[0]}x{size[1]}", "-i", "desktop", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "12", "-pix_fmt", "yuv420p", str(self.raw)],
            stdin=subprocess.PIPE, stderr=subprocess.PIPE)
        time.sleep(2.5)
        self.watch.start()
        self.began = self.ended = 0.0

    def chapter(self, name: str, says: str) -> None:
        """A new part of the film begins now."""
        self.chapters.append((time.monotonic(), name, says))
        print(f"-- {name}", flush=True)

    def look_at(self, player: Any, window: Any) -> None:
        """Keep how the small player looks now, and where it is."""
        if window is None:
            return
        path = self.folder / f"player_{len(self.player):04d}.png"
        try:
            player.screenshot(path=str(path), timeout=4000)
        except Exception:  # it is closing
            return
        self.player.append((time.monotonic(), path, window.box))
        self.player_gone = time.monotonic()

    def cut(self) -> None:
        """Stop filming. What ffmpeg says of its input has the moment of the first picture, on the clock of the wall."""
        self.ended = time.monotonic()
        self.watch.over = True
        said = self._run.communicate(b"q", timeout=60)[1].decode("utf-8", "replace")
        self.began = float(re.search(r"start: (\d+\.\d+)", said).group(1)) - time.time() + time.monotonic()
        print(f"filming began {self.ended - self.began:.2f} s before the end; the film is {self._length(self.raw):.2f} s", flush=True)

    def _length(self, path: Path) -> float:
        told = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], capture_output=True, text=True, check=False).stderr
        hours, minutes, seconds = re.search(r"Duration: (\d+):(\d+):([\d.]+)", told).groups()
        return int(hours) * 3600 + int(minutes) * 60 + float(seconds)

    def finish(self, about: dict[str, Any]) -> None:
        """The film a browser can play, its first picture and its chapters."""
        began = self.began
        chapters = [{"at": max(0, round(at - began, 2)), "name": name, "says": says} for at, name, says in self.chapters]
        start = chapters[0]["at"]
        inputs, steps, last = ["-ss", f"{start}", "-i", str(self.raw)], [], "0:v"
        if self.player:
            listed = self.folder / "player.txt"
            lines = []
            for n, (at, path, _box) in enumerate(self.player):
                until = self.player[n + 1][0] if n + 1 < len(self.player) else self.player_gone + 0.6
                lines += [f"file '{path.name}'", f"duration {max(0.03, until - at):.3f}"]
            listed.write_text("\n".join([*lines, f"file '{self.player[-1][1].name}'"]) + "\n", encoding="utf-8")
            first = self.player[0][0] - began - start
            inputs += ["-f", "concat", "-safe", "0", "-i", str(listed)]
            width, height = self.player[0][2][2:]
            moves = self._moves(began + start)
            steps.append(f"[1:v]scale={width}:{height},setpts=PTS+{first:.3f}/TB[p]")
            steps.append(f"[0:v][p]overlay=x='{moves[0]}':y='{moves[1]}':eof_action=pass:enable='between(t,{first:.2f},{self.player_gone - began - start + 0.5:.2f})'[v]")
            last = "[v]"
        film, plain = self.folder / "film.mp4", self.folder / "plain.mkv"
        command = [FFMPEG, "-hide_banner", "-loglevel", "error", "-y", *inputs]
        if steps:
            command += ["-filter_complex", ";".join(steps)]
        command += ["-map", last, "-an", "-r", str(RATE), "-c:v", "libx264", "-preset", "ultrafast", "-crf", "10", "-pix_fmt", "yuv420p", str(plain)]
        subprocess.run(command, check=True, timeout=900)
        paint_film(FFMPEG, plain, film, self.size, RATE, Painter(self.size, self.trail, began + start))
        plain.unlink()
        for chapter in chapters:
            chapter["at"] = round(chapter["at"] - start, 2)
        for chapter in chapters:
            picture = self.folder / f"at_{chapters.index(chapter):02d}.jpg"
            subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{chapter['at'] + 0.8}", "-i", str(film), "-frames:v", "1", "-q:v", "3", str(picture)], check=False, timeout=60)
        told = {**about, "seconds": round(self._length(film), 1), "size": list(self.size), "chapters": chapters}
        (self.folder / "film.json").write_text(json.dumps(told, indent=1), encoding="utf-8")
        for _at, path, _box in self.player:
            path.unlink(missing_ok=True)
        (self.folder / "player.txt").unlink(missing_ok=True)
        self.raw.unlink(missing_ok=True)

    def _moves(self, zero: float) -> tuple[str, str]:
        """Where the player is at every moment, as ffmpeg asks for it: it only changes when the player was moved."""
        spots: list[tuple[float, int, int]] = []
        for at, _path, box in self.player:
            if not spots or spots[-1][1:] != box[:2]:
                spots.append((at - zero, box[0], box[1]))
        found = []
        for n in (1, 2):
            words = str(spots[-1][n])
            for index in range(len(spots) - 2, -1, -1):
                words = f"if(lt(t,{spots[index + 1][0]:.2f}),{spots[index][n]},{words})"
            found.append(words)
        return found[0], found[1]
