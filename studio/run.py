"""The studio: films BDX.exe recording a job, playing it and building its bot.

    python studio/run.py web --exe BDX.exe --out made/web

It takes over the mouse and the keyboard, so it only runs on GitHub's computers. Everything in the films is made up.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import traceback
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from bdx import Bdx
from film import Film
from hands import set_the_stage
from playwright.sync_api import sync_playwright

import jobs

SIZE = (1600, 900)
GROUND = "#2a2e3a"  # the colour behind the windows
HERE = Path(__file__).resolve().parent
KEPT_OUT = {".env", "__pycache__", "runs", "logs", "output"}
WITH_THE_BOT = {"web": ("harbor_orders.py",), "desktop": ("DockDesk.cs", "build_dock_desk.bat")}


def keep_the_bot(home: Path, out: Path, job: str) -> None:
    """The recording and the bot BDX made, without the values that were typed, and what the bot needs to be tried."""
    made = next(home.glob("autosave/*/bot"))
    folder = out / "bot"
    shutil.copytree(made, folder, ignore=lambda _where, names: [n for n in names if n in KEPT_OUT])
    if any(path.name == ".env" for path in folder.rglob("*")):
        raise AssertionError("A .env was kept")
    tried = folder / "try_it"
    tried.mkdir()
    for name in WITH_THE_BOT[job]:
        shutil.copyfile(HERE / name, tried / name)
    recording = out / "recording"
    recording.mkdir()
    for path in made.parent.iterdir():
        if path.is_file() and path.suffix in {".txt", ".json", ".md"} and path.name != "removed.json":
            shutil.copyfile(path, recording / path.name)


def main() -> int:
    """Film one job.

    Returns:
        0 when it was filmed to the end.
    """
    asked = argparse.ArgumentParser(description=__doc__)
    asked.add_argument("job", choices=["web", "desktop"])
    asked.add_argument("--exe", type=Path, required=True)
    asked.add_argument("--out", type=Path, required=True)
    asked.add_argument("--version", default="")
    args = asked.parse_args()
    if not os.environ.get("CI"):
        sys.exit("The studio takes over the mouse and the keyboard: it only runs on GitHub's computers.")
    size = set_the_stage(*SIZE)
    print("screen:", size, flush=True)
    backdrop = subprocess.Popen([sys.executable, str(HERE / "backdrop.py"), *map(str, size), GROUND])
    with tempfile.TemporaryDirectory(prefix="studio_", ignore_cleanup_errors=True) as scratch, sync_playwright() as playwright:
        home = Path(scratch).resolve() / "home"
        app = Bdx(playwright, args.exe.resolve(), home)
        film = None
        try:
            page = app.start()
            app.window().place(*jobs.BDX_AT)
            page.wait_for_timeout(800)
            film = Film(args.out.resolve(), size)
            if args.job == "web":
                jobs.web(app, page, film)
            else:
                jobs.desktop(app, page, film)
            film.cut()
            keep_the_bot(home, args.out, args.job)
            film.finish({"job": args.job, "version": args.version, "captures": app.shown(page)})
        except Exception:
            traceback.print_exc()
            if film is not None and not film.ended:
                film.cut()
                film.finish({"job": args.job, "version": args.version, "stopped": traceback.format_exc()[-1500:]})
            log = home / "autosave" / "bdx.log"
            if log.is_file():
                shutil.copyfile(log, args.out / "bdx.log")
            return 1
        finally:
            app.close()
            backdrop.kill()
    print(json.dumps(json.loads((args.out / "film.json").read_text(encoding="utf-8")), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
