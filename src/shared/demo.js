// Plays the demos: a pretend window, a pretend mouse, and a short script for each thing that is explained.
// The one that plays is the one being read. Nothing plays off the screen, and with less motion asked for each shows its end at once.
import { icon } from "./icons.js";
import { has } from "./release.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 60rem)");
const START = [0.5, 0.92];
class Stopped extends Error {}
const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });

const released = (part) => part.querySelectorAll("[data-since]").forEach((e) => has(e.dataset.since) || e.remove());

function toolkit(stage, [width, height], say, held) {
  let mine = 0;
  let fast = false;
  let inside;
  let mouse;

  const find = (what) => {
    if (typeof what !== "string") return what;
    const found = inside.querySelector(what);
    if (!found) throw new Error(`Nothing is ${what}`);
    return found;
  };
  const boxOf = (what) => {
    const [a, b] = [find(what).getBoundingClientRect(), inside.getBoundingClientRect()];
    const scale = b.width / width || 1;
    return { x: (a.left - b.left) / scale, y: (a.top - b.top) / scale, w: a.width / scale, h: a.height / scale };
  };

  function script(now) {
    const check = () => { if (now !== mine) throw new Stopped(); };
    const t = {
      find,
      async wait(ms) {
        for (let left = fast ? 0 : ms; left > 0; left -= 80) {
          await sleep(Math.min(80, left));
          check();
          while (held()) { await sleep(160); check(); }
        }
        check();
      },
      say(text) { say(text); },
      /** The mouse goes to the middle of a part, or to a place in it (0 to 1 each way). */
      async to(what, x = 0.5, y = 0.5) {
        const box = boxOf(what);
        const from = mouse.at ?? [0, 0];
        const to = [box.x + box.w * x, box.y + box.h * y];
        const time = Math.min(900, 280 + Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.5);
        mouse.at = to;
        mouse.style.transitionDuration = `${fast ? 0 : time}ms`;
        mouse.style.transform = `translate(${to[0]}px, ${to[1]}px)`;
        await t.wait(time + 60);
      },
      async click(what, x, y) {
        await t.to(what, x, y);
        mouse.classList.add("down");
        const ring = document.createElement("i");
        ring.className = "tap";
        ring.style.left = `${mouse.at[0]}px`;
        ring.style.top = `${mouse.at[1]}px`;
        inside.append(ring);
        await t.wait(130);
        mouse.classList.remove("down");
        await t.wait(180);
      },
      put(what, ...names) { find(what).classList.add(...names); },
      off(what, ...names) { find(what).classList.remove(...names); },
      hide(what, yes = true) { find(what).hidden = yes; },
      set(what, html) { find(what).innerHTML = html; },
      add(what, html) {
        find(what).insertAdjacentHTML("beforeend", html);
        const made = find(what).lastElementChild;
        released(made);
        made.classList.add("came");
        made.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "instant", container: "nearest" });
        return made;
      },
      async type(what, text, pace = 55) {
        const box = find(what);
        for (let n = 1; n <= text.length; n += 1) {
          box.textContent = text.slice(0, n);
          await t.wait(pace);
        }
        await t.wait(160);
      },
      async keys(...names) {
        const caps = document.createElement("div");
        caps.className = "caps came";
        caps.innerHTML = names.map((n) => `<kbd>${n}</kbd>`).join("");
        inside.append(caps);
        await t.wait(950);
        caps.remove();
      },
      /** A frame that is drawn from one corner of a part to the other. */
      async frame(what, name = "mark", pad = 5) {
        const box = boxOf(what);
        const frame = document.createElement("i");
        frame.className = `frame ${name}`;
        Object.assign(frame.style, { left: `${box.x - pad}px`, top: `${box.y - pad}px`, width: "0", height: "0" });
        inside.append(frame);
        if (name === "mark") {
          await t.to(what, -pad / box.w, -pad / box.h);
          mouse.style.transitionDuration = `${fast ? 0 : 520}ms`;
          mouse.at = [box.x + box.w + pad, box.y + box.h + pad];
          mouse.style.transform = `translate(${mouse.at[0]}px, ${mouse.at[1]}px)`;
        }
        void frame.offsetWidth;
        Object.assign(frame.style, { width: `${box.w + pad * 2}px`, height: `${box.h + pad * 2}px` });
        await t.wait(560);
        return frame;
      },
      /** The bot looks over a window until it has the thing. */
      async look(area, what, pad = 5) {
        const from = boxOf(area);
        const to = boxOf(what);
        const eye = document.createElement("i");
        eye.className = "frame eye";
        const place = (b, p) => Object.assign(eye.style, { left: `${b.x - p}px`, top: `${b.y - p}px`, width: `${b.w + p * 2}px`, height: `${b.h + p * 2}px` });
        place(from, -8);
        inside.append(eye);
        void eye.offsetWidth;
        await t.wait(500);
        place(to, pad);
        await t.wait(760);
        eye.classList.add("found");
        await t.wait(420);
        return eye;
      },
      /** The bot presses: no hand, only the ring where it pressed. */
      async press(what, x = 0.5, y = 0.5) {
        const box = boxOf(what);
        const ring = document.createElement("i");
        ring.className = "tap bot";
        ring.style.left = `${box.x + box.w * x}px`;
        ring.style.top = `${box.y + box.h * y}px`;
        inside.append(ring);
        await t.wait(420);
      },
      clear() { inside.querySelectorAll(".frame, .tap").forEach((e) => e.remove()); },
      hand(shown) { mouse.toggleAttribute("hidden", !shown); },
      /** Takes hold of a place in a part and moves by so much; `move` gets how far it is, 0 to 1. */
      async drag(what, x, y, [dx, dy], move) {
        await t.to(what, x, y);
        mouse.classList.add("down");
        mouse.style.transitionDuration = "0ms";
        const [ax, ay] = mouse.at;
        for (let n = 1; n <= 24; n += 1) {
          const k = (1 - Math.cos((Math.PI * n) / 24)) / 2;
          mouse.at = [ax + dx * k, ay + dy * k];
          mouse.style.transform = `translate(${mouse.at[0]}px, ${mouse.at[1]}px)`;
          move(k);
          await t.wait(33);
        }
        mouse.classList.remove("down");
        await t.wait(200);
      },
      /** A line from one part to where the mouse goes. */
      async pull(from, to, name) {
        await t.to(from);
        mouse.classList.add("down");
        const [a, b] = [boxOf(from), boxOf(to)];
        const [x, y] = [a.x + a.w / 2, a.y + a.h / 2];
        const [dx, dy] = [b.x + b.w / 2 - x, b.y + b.h / 2 - y];
        const line = document.createElement("i");
        line.className = `pull ${name}`;
        Object.assign(line.style, { left: `${x}px`, top: `${y}px`, width: "0", transform: `rotate(${Math.atan2(dy, dx)}rad)` });
        inside.append(line);
        void line.offsetWidth;
        line.style.width = `${Math.hypot(dx, dy)}px`;
        mouse.style.transitionDuration = `${fast ? 0 : 700}ms`;
        mouse.at = [x + dx, y + dy];
        mouse.style.transform = `translate(${mouse.at[0]}px, ${mouse.at[1]}px)`;
        await t.wait(780);
        mouse.classList.remove("down");
        line.remove();
      },
    };
    return t;
  }

  return {
    stop() { mine += 1; },
    /** Play one script from a fresh stage. Returns false when it was stopped. */
    async play(html, run, quick) {
      mine += 1;
      fast = quick;
      stage.classList.toggle("quick", quick);
      stage.innerHTML = `<div class="show-in" style="width:${width}px;height:${height}px">${html}<svg class="mouse" viewBox="0 0 24 24"><path d="M3 2l.02 17 4.600-4.300 3 6.900 3.600-1.600-3-6.700 6.300-.400L3 2Z"/></svg></div>`;
      inside = stage.firstElementChild;
      released(inside);
      mouse = inside.querySelector(".mouse");
      mouse.at = [width * START[0], height * START[1]];
      mouse.style.transform = `translate(${mouse.at[0]}px, ${mouse.at[1]}px)`;
      say("");
      try {
        await run(script(mine));
        return true;
      } catch (error) {
        if (error instanceof Stopped) return false;
        throw error;
      }
    },
  };
}

export function mount(element, show) {
  const stage = element.querySelector(".show-stage");
  const said = element.querySelector(".show-say");
  const hold = element.querySelector(".show-hold");
  const lines = [...element.querySelectorAll(".show-list > li")];
  const items = lines.map((line) => show.items.find((item) => line.id === `${show.id}-${item.id}`));
  const [width, height] = show.size;
  let seen = false;
  let held = false;
  let now = -1;
  let turn = 0;
  const kit = toolkit(stage, show.size, (text) => { said.textContent = text; }, () => held || !seen || document.hidden);
  stage.style.aspectRatio = `${width} / ${height}`;
  new ResizeObserver(() => {
    const scale = Math.min(stage.clientWidth / width, stage.clientHeight / height);
    stage.style.setProperty("--scale", scale);
    stage.style.setProperty("--left", `${(stage.clientWidth - width * scale) / 2}px`);
  }).observe(stage);

  const stageOf = (item) => (typeof show.stage === "function" ? show.stage(item) : show.stage);
  async function play(n) {
    if (n === now) return;
    now = n;
    turn += 1;
    const mine = turn;
    lines.forEach((line, i) => line.classList.toggle("on", i === n));
    if (calm.matches) { await kit.play(stageOf(items[n]), items[n].run, true); return; }
    while (mine === turn) {
      if (!(await kit.play(stageOf(items[n]), items[n].run, false))) return;
      await sleep(2400);
      while (mine === turn && (held || !seen)) await sleep(200);
    }
  }

  hold.innerHTML = `${icon("pause")}<span>Pause</span>`;
  hold.addEventListener("click", () => {
    held = !held;
    element.classList.toggle("held", held);
    hold.innerHTML = held ? `${icon("play")}<span>Go on</span>` : `${icon("pause")}<span>Pause</span>`;
  });
  if (calm.matches) hold.hidden = true;
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen && now < 0) play(0); }, { rootMargin: "80px" }).observe(stage);

  // the line that is being read is the one that plays
  let chosen = 0;
  const reading = new IntersectionObserver((entries) => {
    if (performance.now() < chosen) return;
    for (const entry of entries) if (entry.isIntersecting && seen) play(lines.indexOf(entry.target));
  }, { rootMargin: narrow.matches ? "-64% 0px -35% 0px" : "-42% 0px -57% 0px" });
  const again = (n) => {
    chosen = performance.now() + 900;
    seen = true;
    now = -1;
    play(n);
  };
  lines.forEach((line, n) => {
    reading.observe(line);
    line.querySelector("button").addEventListener("click", () => again(n));
  });

  element.show = {
    /** For the tests: run every script to its end at once. */
    async all() {
      turn += 1;
      for (const item of items) await kit.play(stageOf(item), item.run, true).catch((error) => { throw new Error(`${show.id} › ${item.name}: ${error.message}`); });
      now = -1;
    },
    /** Go to a line and play it, for a link that leads to it. */
    open(line) {
      line.scrollIntoView({ block: narrow.matches ? "start" : "center", behavior: "instant" });
      again(lines.indexOf(line));
    },
  };
}
