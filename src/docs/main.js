// The documentation page: its demos and films, the contents that follow you, the search, and the files of the two bots.
import "../styles/base.css";
import "../styles/demo.css";
import "../styles/film.css";
import "../styles/docs.css";
import { mount } from "../shared/demo.js";
import { mountFilm } from "../shared/film.js";
import films from "../shared/films.json" with { type: "json" };
import { icon } from "../shared/icons.js";
import { fillIn } from "../shared/release.js";
import { shows } from "./content/index.js";

fillIn();
document.querySelectorAll("[data-show]").forEach((element) => mount(element, shows[element.dataset.show]));

/* the films, and the steps beside them that lead into them */
for (const element of document.querySelectorAll(".film")) {
  const film = mountFilm(element, element.dataset.film);
  element.closest("section").querySelectorAll("[data-at]").forEach((step) => {
    const part = films[element.dataset.film].chapters[step.dataset.at];
    const see = document.createElement("button");
    see.type = "button";
    see.className = "see";
    see.innerHTML = `${icon("play")}See it in the film<span class="hidden-words">: ${part.name}</span>`;
    see.addEventListener("click", () => {
      element.scrollIntoView({ block: "center" });
      film.go(Number(step.dataset.at));
    });
    step.append(see);
  });
}

/* a link to a button plays its demo */
function follow() {
  const line = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  line?.closest(".show-list") && line.closest(".show").show.open(line);
}
addEventListener("hashchange", follow);
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) follow();
});
follow();

/* the contents */
const contents = document.getElementById("contents");
const opener = document.querySelector(".open-contents");
const show = (yes) => { contents.classList.toggle("open", yes); opener.setAttribute("aria-expanded", String(yes)); };
opener.addEventListener("click", () => show(!contents.classList.contains("open")));
contents.addEventListener("click", (event) => event.target.closest("a") && show(false));
document.addEventListener("click", (event) => { if (!event.target.closest(".contents, .open-contents")) show(false); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") show(false); });
const links = new Map([...contents.querySelectorAll("a")].map((a) => [a.hash.slice(1), a]));
const here = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    links.forEach((a) => a.removeAttribute("aria-current"));
    links.get(entry.target.id).setAttribute("aria-current", "true");
  }
}, { rootMargin: "-32% 0px -67% 0px" });
document.querySelectorAll("main > section").forEach((section) => here.observe(section));

/* the search */
const find = document.getElementById("find");
const found = document.getElementById("found");
const words = (element) => element?.textContent.replace(/\s+/g, " ").trim() ?? "";
const keysOf = (element) => [...element.querySelectorAll("kbd")].map(words).join(" ");
const index = [...document.querySelectorAll("main > section")].flatMap((section) => {
  const part = words(section.querySelector("h2"));
  const lines = [...section.querySelectorAll(".show-list > li")].map((line) => ({ hash: line.id, name: words(line.querySelector("button")), part, keys: keysOf(line.querySelector("h3")), more: words(line.querySelector("div")) }));
  const rest = [...section.querySelectorAll("tbody tr, dt, .walk h3")].map((line) => ({ hash: section.id, name: words(line.cells?.[1] ?? line), part, keys: keysOf(line), more: words(line.closest("tr, div, li")) }));
  return [{ hash: section.id, name: part, part: "", keys: "", more: words(section.querySelector(".lead")) }, ...lines, ...rest];
});
const split = (text) => text.toLowerCase().split(/[^\p{L}\p{N}.#]+/u).filter(Boolean);
for (const one of index) {
  one.top = split(`${one.name} ${one.keys}`);
  one.all = [...one.top, ...split(`${one.part} ${one.more}`)];
}
function search() {
  const asked = split(find.value);
  // a word of the name or a key counts most, the start of one less, and a word of the text least
  const score = (one) => asked.reduce((sum, word) => {
    const good = one.top.includes(word) ? 6 : one.top.some((other) => other.startsWith(word)) ? 3 : one.all.some((other) => other.startsWith(word)) ? 1 : 0;
    return good && sum ? sum + good : 0;
  }, 1);
  const hits = asked.length ? index.map((one) => [score(one), one]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 7) : [];
  found.innerHTML = hits.map(([, one]) => `<li><a href="#${one.hash}">${one.name}${one.part ? `<small>${one.part}</small>` : ""}</a></li>`).join("") || "<li><p>Nothing has these words. Try another one.</p></li>";
  found.hidden = !asked.length;
}
find.addEventListener("input", search);
find.addEventListener("focus", search);
find.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { found.querySelector("a")?.click(); find.blur(); }
  if (event.key === "Escape") { find.value = ""; search(); }
});
found.addEventListener("click", (event) => { if (event.target.closest("a")) found.hidden = true; });
document.addEventListener("click", (event) => { if (!event.target.closest(".finder")) found.hidden = true; });

/* the bots' files */
const plain = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const paint = (text) => plain(text).replace(/("""[\s\S]*?"""|"[^"\n]*")|(#.*)|\b(from|import|def|None)\b/g, (all, quote, note) => `<i class="${quote ? "q" : note ? "n" : "w"}">${all}</i>`);
const box = document.querySelector(".code");
const code = box.querySelector("code");
const which = [...document.querySelectorAll("[data-bot]")];
function openBot(name) {
  which.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.bot === name)));
  const files = films[name].files;
  const list = box.querySelector(".code-files");
  list.innerHTML = Object.keys(files).map((file) => `<button type="button" data-file="${file}">${icon(file.endsWith(".py") ? "build" : "report")}${file.endsWith(".py") ? `<small>tasks/</small>${file}` : file}</button>`).join("");
  const openFile = (file) => {
    code.innerHTML = paint(files[file]);
    box.querySelector("pre").scrollTo(0, 0);
    list.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.file === file)));
  };
  list.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => openFile(button.dataset.file)));
  openFile(Object.keys(files)[0]);
}
which.forEach((button) => button.addEventListener("click", () => openBot(button.dataset.bot)));
openBot("web");
