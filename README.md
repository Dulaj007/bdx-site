# BDX website

The landing page and the documentation of [BDX](https://github.com/Dulaj007/bdx-app), the Browser & Desktop eXtractor: it records how a job is done
on a website or in a Windows program, plays it back and builds a Python bot that does it again.

**See it:** [bdx.ydulaj.com](https://bdx.ydulaj.com) and [bdx.ydulaj.com/documentation](https://bdx.ydulaj.com/documentation). Until that domain is
set up, the same pages are at [dulaj007.github.io/bdx-site](https://dulaj007.github.io/bdx-site/).

![A scroll through the page: BDX takes the press on its red button, notes what happens on a website, lifts off its parts, and turns the job into a map and into code](docs/film.webp)

## What is on it

- **The landing page:** one 3D scene that the scroll drives. BDX's own window takes the press on its red button, takes notes on a website, lets its
  parts lift off, lays the job out as a map and turns it into code. Without 3D, or with less motion asked for, words and pictures tell the same story.
- **The documentation:** every way to capture and every button, each with a small demo that plays while you read it. Getting started with a website
  and with a Windows program, both filmed for real, and the two bots those films end with.

## Work on it

You need Node 24.

```
npm ci
npm run dev        the site, at http://localhost:5173
npm run build      the finished site, in dist
npm run lint       tidy code
npm run check      no dead links, no picture without words, nothing private (after a build)
npm test           every page in a real browser, on three sizes (after a build)
```

| Folder | What is in it |
|---|---|
| `index.html`, `src/landing` | The landing page: the scene, its models, what is painted on them, and when each thing happens. |
| `documentation`, `src/docs` | The documentation page. `src/docs/content` has the demos: what each says, and the script that plays. |
| `src/shared` | The player of the demos, the films, the icons, and `release.json`: the version that can be downloaded. |
| `public/demos` | Both films, and the bots to download. |
| `studio` | What makes the films. |
| `tools` | The check of the built site, and what makes the picture for shared links. |

## A new version of BDX

1. Put its number, date, sizes and links in `src/shared/release.json`. What a page says about a version that is not out yet
   (`since` in the demos, `data-since` in the HTML) shows from then on.
2. Film it: run the **Film** workflow with the new version. It downloads the released BDX and lets it record, play and build both jobs on GitHub's
   Windows computers.
3. Unpack what the workflow gives back and put it in place: `python studio/keep.py <folder>`.

## Publishing

Every change on `main` is published by the **Publish** workflow with GitHub Pages. For a domain of its own: point it at `dulaj007.github.io` with a
CNAME record, and name it under *Settings, Pages, Custom domain*. Nothing in the code needs to change.

Developed by [Yasitha Dulaj](https://ydulaj.com).
