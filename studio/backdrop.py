"""One quiet colour behind everything that is filmed, and nothing of GitHub's own computer on it: python backdrop.py <width> <height> <#colour>."""

import sys
import tkinter

from hands import tidy, user32

BOTTOM, KEEP = 1, 0x13  # behind all other windows; its size, its place and what is in front stay as they are


def main() -> None:
    """Show the backdrop until this program is ended."""
    width, height, colour = sys.argv[1:]
    window = tkinter.Tk()
    window.title("Desktop")
    window.overrideredirect(True)
    window.geometry(f"{width}x{height}+0+0")
    window.configure(background=colour)
    window.update()
    handle = user32.GetAncestor(window.winfo_id(), 2)

    def again() -> None:
        user32.SetWindowPos(handle, BOTTOM, 0, 0, 0, 0, KEEP)
        tidy()
        window.after(250, again)

    again()
    window.mainloop()


if __name__ == "__main__":
    main()
