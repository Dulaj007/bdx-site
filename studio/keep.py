"""Puts what the studio made into the site: the two films with their first pictures and chapters, and the two bots as zips.

    python studio/keep.py <folder with film-web and film-desktop, as downloaded from the Film run>

It needs ffmpeg (from requirements.txt) and nothing else, and it can run on any computer.
"""

from __future__ import annotations

import json
import subprocess
import sys
import zipfile
from pathlib import Path

import imageio_ffmpeg

SITE = Path(__file__).resolve().parent.parent
FILES = SITE / "public" / "demos"
FIRST = {"web": 26.0, "desktop": 26.3}  # the moment of a film that shows best what it is about
BOTS = {"web": "approve-an-order-bot", "desktop": "add-an-order-bot"}
TRY = {
    "web": """Try this bot
============

BDX built it from the recording in the film: it signs in on a small made-up website, finds an order and approves it.
You need Windows and Python 3.12 or newer. Open a command window in this folder, then:

1. Start the website. It runs on this computer only, and it stays open in its own window:

       start python try_it\\harbor_orders.py

2. Give the bot what it needs, once:

       python -m venv .venv
       .venv\\Scripts\\pip install -r requirements.txt

3. Copy .env.example to .env, open .env and fill it in. These values are made up, for this website only:

       PORTAL_URL=http://127.0.0.1:8137/
       STEP1_USER_NAME=demo.clerk
       STEP1_PASSWORD=Paper-Boat-77
       STEP2_ORDER_NUMBER=QX-1004
       STEP2_ORDER_OF_THE_ROW_IN_TABLE_ORDERS=QX-1004

4. Run it:

       .venv\\Scripts\\python main.py

README.md says what each file is for.
""",
    "desktop": """Try this bot
============

BDX built it from the recording in the film: it adds an order in a small made-up Windows program, saves it, and presses
a button that only a picture can find. You need Windows and Python 3.12 or newer. Open a command window in this folder, then:

1. Make the program. It is built from the source in try_it with the compiler Windows already has, and it belongs in C:\\Dock Desk:

       mkdir "C:\\Dock Desk"
       copy try_it\\* "C:\\Dock Desk"
       "C:\\Dock Desk\\build_dock_desk.bat"

2. Give the bot what it needs, once:

       python -m venv .venv
       .venv\\Scripts\\pip install -r requirements.txt

3. Copy .env.example to .env, open .env and fill it in, for example:

       APP_PATH=C:\\Dock Desk\\DockDesk.exe
       STEP1_ORDER_NUMBER=QX-2004
       STEP1_QUANTITY=48

4. Run it, and leave the mouse alone while it works:

       .venv\\Scripts\\python main.py

README.md says what each file is for.
""",
}


def main() -> None:
    """Copy both jobs."""
    made = Path(sys.argv[1])
    told = {}
    for job, name in BOTS.items():
        found = made / f"film-{job}" / job
        there = FILES / job
        there.mkdir(parents=True, exist_ok=True)
        (there / "film.mp4").write_bytes((found / "film.mp4").read_bytes())
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y", "-ss", str(FIRST[job]), "-i", str(found / "film.mp4"),
                        "-frames:v", "1", "-quality", "82", str(there / "film.webp")], check=True)
        about = json.loads((found / "film.json").read_text(encoding="utf-8"))
        told[job] = {key: about[key] for key in ("version", "seconds", "captures", "chapters")}
        with zipfile.ZipFile(there / f"{name}.zip", "w", zipfile.ZIP_DEFLATED) as box:
            box.writestr(f"{name}/TRY_IT.txt", TRY[job].replace("\n", "\r\n"))
            for path in sorted((found / "bot").rglob("*")):
                if path.name == ".env":
                    raise SystemExit("There is a .env in the bot")
                if path.is_file():
                    box.write(path, f"{name}/{path.relative_to(found / 'bot').as_posix()}")
        told[job]["bot"] = f"{name}.zip"
        told[job]["files"] = {path.name: path.read_text(encoding="utf-8") for path in sorted((found / "bot" / "tasks").glob("t*.py"))}
        told[job]["files"] |= {name: (found / "bot" / name).read_text(encoding="utf-8") for name in ("locators.toml", ".env.example")}
    (SITE / "src" / "shared" / "films.json").write_text(json.dumps(told, indent=1) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
