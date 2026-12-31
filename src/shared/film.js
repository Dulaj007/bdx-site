// A film with its parts beside it: press a part to go there. What each part says is under the picture, and on it when the film fills the screen.
import films from "./films.json" with { type: "json" };

const FILES = `${document.documentElement.dataset.root}demos/`;
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export function mountFilm(element, name) {
  const { chapters, seconds } = films[name];
  element.innerHTML = `<div class="film-seen"><video controls playsinline muted preload="none" poster="${FILES}${name}/film.webp" src="${FILES}${name}/film.mp4" width="1600" height="900" aria-label="${element.dataset.label}"></video>
      <p class="film-says" aria-live="off"></p></div>
    <ol class="film-parts">${chapters.map((part, n) => `<li><button type="button" data-n="${n}"><span>${part.name}</span><time>${clock(part.at)}</time><i></i></button></li>`).join("")}</ol>`;
  const video = element.querySelector("video");
  const says = element.querySelector(".film-says");
  const parts = [...element.querySelectorAll(".film-parts button")];
  const captions = video.addTextTrack("captions", "English", "en");
  chapters.forEach((part, n) => captions.addCue(new VTTCue(part.at, chapters[n + 1]?.at ?? seconds, part.says)));
  captions.mode = "hidden";
  let now = -1;
  let asked = -1;  // the part that was pressed, until the film is there
  const follow = () => {
    const at = asked >= 0 ? asked : Math.max(0, chapters.findLastIndex((part) => video.currentTime >= part.at - 0.05));
    if (at !== now) {
      now = at;
      says.textContent = chapters[at].says;
      parts.forEach((part, n) => { part.classList.toggle("on", n === at); part.toggleAttribute("aria-current", n === at); });
    }
    const end = chapters[at + 1]?.at ?? seconds;
    parts[at].style.setProperty("--done", Math.min(1, Math.max(0, (video.currentTime - chapters[at].at) / (end - chapters[at].at))));
  };
  video.addEventListener("timeupdate", follow);
  video.addEventListener("seeked", () => { asked = -1; follow(); });
  document.addEventListener("fullscreenchange", () => { captions.mode = document.fullscreenElement === video ? "showing" : "hidden"; });
  const go = (n) => {
    asked = n;
    follow();
    const there = () => { video.currentTime = chapters[n].at; };
    if (video.readyState) there();
    else { video.addEventListener("loadedmetadata", there, { once: true }); video.load(); }
    video.play().catch(() => {});
  };
  parts.forEach((part, n) => part.addEventListener("click", () => go(n)));
  follow();
  return { go };
}
