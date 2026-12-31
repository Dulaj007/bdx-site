// The words of a show as HTML. It is written into the pages when they are built, so they can be read, searched and linked without any script.
import { icon } from "./icons.js";

export function listOf(show, level = 3) {
  const lines = show.items.map((item) => `<li id="${show.id}-${item.id}"${item.since ? ` data-since="${item.since}"` : ""}>
        <h${level}><button type="button">${icon(item.icon)}<span>${item.name}</span></button>${item.key ? ` ${item.key.split("+").map((k) => `<kbd>${k}</kbd>`).join("")}` : ""}</h${level}>
        <div>${item.text}</div>
      </li>`);
  return `<div class="show" data-show="${show.id}">
      <div class="show-side"><div class="show-stage" aria-hidden="true"></div><div class="show-foot"><p class="show-say"></p><button type="button" class="show-hold">Pause</button></div></div>
      <ol class="show-list">${lines.join("")}</ol>
    </div>`;
}
