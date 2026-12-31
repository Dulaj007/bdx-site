// The landing page: reads how far down the page is, and tells the stage, the ground and the words.
import "../styles/base.css";
import "../styles/demo.css";
import "../styles/film.css";
import "../styles/landing.css";
import { ways } from "../docs/content/ways.js";
import { watchBar } from "../shared/bar.js";
import { mount } from "../shared/demo.js";
import { mountFilm } from "../shared/film.js";
import { fillIn, has } from "../shared/release.js";
import { CLICKS, INSIDE, STEP } from "./moments.js";
import { askForPictures } from "./pictures.js";
import { clamp } from "./track.js";

fillIn();
mount(document.querySelector('[data-show="ways"]'), ways);
const screen = document.querySelector(".film");
const LABELS = { web: screen.dataset.label, desktop: "BDX records a job in a Windows program, plays it back and builds its bot" };
const picks = [...document.querySelectorAll(".pick button")];
picks.forEach((pick) => pick.addEventListener("click", () => {
  picks.forEach((other) => other.setAttribute("aria-pressed", String(other === pick)));
  screen.dataset.label = LABELS[pick.dataset.film];
  mountFilm(screen, pick.dataset.film);
}));
mountFilm(screen, "web");

const root = document.documentElement;
const canvas = document.getElementById("stage");
const ground = document.getElementById("ground");
const flood = document.getElementById("flood");
const scenes = [...document.querySelectorAll(".scene")];
const end = document.querySelector(".end");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const low = matchMedia("(max-height: 29rem) and (min-aspect-ratio: 1/1)");  // a phone on its side has no room for the words and the stage

let edges = [];
let tall = 1;
function measure() {
  tall = window.innerHeight;
  edges = scenes.map((scene) => [scene.offsetTop, scene.offsetHeight]);
}

/** Where the page is: the number of the scene, and how far through it. After the scenes it is 6, and 7 when the end is there. */
function position() {
  const y = window.scrollY;
  for (let n = 0; n < edges.length; n += 1) {
    const [top, height] = edges[n];
    if (y < top + height) return n + clamp((y - top) / height);
  }
  return edges.length + clamp((y + tall - end.offsetTop) / Math.min(tall, end.offsetHeight));
}

function turnLines(s) {
  const open = [
    [".capture", CLICKS.findLastIndex((when) => (s - 2) / 0.9 >= when - 0.09)],
    [".inside", Math.min(3, Math.floor((s - INSIDE + 0.02) / STEP))],
  ];
  for (const [scene, now] of open) document.querySelectorAll(`${scene} .turns li`).forEach((line, n) => line.classList.toggle("on", n === Math.max(0, now)));
}

async function start() {
  const pictures = askForPictures();
  const [{ makeStage }, { default: Lenis }] = await Promise.all([import("./stage.js"), import("lenis"), document.fonts.load('600 40px "Archivo Variable"'), document.fonts.load('500 20px "JetBrains Mono Variable"')]);
  const stage = await makeStage(canvas, pictures, { loops: has("0.2.14") });
  let last = -1;
  const smooth = new Lenis({ lerp: 0.11, anchors: { offset: -90 } });
  const [hero, build] = [document.querySelector(".hero"), document.querySelector(".build")];
  const title = hero.querySelector("h1");
  const endOf = (words) => words.offsetTop + words.offsetHeight;
  const fit = () => {
    root.classList.toggle("live", !low.matches);
    if (low.matches) ground.classList.remove("dark");
    measure();
    hero.style.setProperty("--title", "0px");
    const line = document.createRange();
    line.selectNodeContents(title);
    hero.style.setProperty("--title", `${Math.round(line.getBoundingClientRect().height)}px`);
    stage.room({ start: endOf(hero.querySelector(".hold")), map: endOf(document.querySelector(".map .say")), build: endOf(build.querySelector(".say")), end: endOf(end.querySelector(".hold")) });
    lookAtBar();
    last = -1;
  };
  fit();
  addEventListener("resize", () => { stage.resize(); fit(); });
  new ResizeObserver(fit).observe(document.querySelector("main"));

  const aim = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => { aim.x = (e.clientX / innerWidth) * 2 - 1; aim.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  const frame = (now) => {
    smooth.raf(now);
    requestAnimationFrame(frame);
    if (low.matches) return;
    const s = position();
    const moving = Math.abs(aim.x - tilt.x) + Math.abs(aim.y - tilt.y) > 0.002;
    tilt.x += (aim.x - tilt.x) * 0.06;
    tilt.y += (aim.y - tilt.y) * 0.06;
    const shown = s < 6 || s > 6.001;
    canvas.style.visibility = shown ? "visible" : "hidden";
    if (shown && (s !== last || moving || (s > 4.3 && s < 4.9))) {
      stage.draw(s, tilt, now / 1000);
      const grown = clamp((s - 0.53) / 0.42);
      if (s < 1.02) {
        const from = stage.button();
        flood.style.clipPath = `circle(${grown * grown * Math.hypot(innerWidth, innerHeight) * 1.05}px at ${from.x}px ${from.y}px)`;
      }
      flood.style.visibility = s > 0.52 && s < 1.02 ? "visible" : "hidden";
    }
    if (s !== last) {
      ground.classList.toggle("dark", s >= 1);
      if (s < 1) {
        hero.style.setProperty("--gone", clamp((s - 0.02) / 0.16).toFixed(3));
        hero.style.setProperty("--away", clamp((s - 0.1) / 0.14).toFixed(3));  // the big words leave before the window is there
      }
      build.style.setProperty("--come", clamp((s - 4.93) / 0.06).toFixed(3));  // its words wait until the cards have made room
      turnLines(s);
    }
    last = s;
  };
  requestAnimationFrame(frame);
  canvas.classList.add("ready");
  root.dataset.stage = "ready";
  stage.warm();
}

/** Without 3D, or when less motion is asked for, the page is what it is in the HTML: words and pictures. */
function able() {
  if (calm.matches) return false;
  const test = document.createElement("canvas").getContext("webgl2");
  test?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(test);
}

/** The page without the stage: words and pictures. */
function plain() {
  root.classList.remove("live");
  root.dataset.stage = "none";
}

const lookAtBar = watchBar(() => root.classList.contains("live") && position() > 0.8 && position() < 1);
const begin = () => start().catch((error) => { plain(); console.error(error); });
if (!able()) plain();
else if (low.matches) { plain(); low.addEventListener("change", begin, { once: true }); }
else begin();
