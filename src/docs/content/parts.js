// The pretend windows of the demos: BDX's own, a website and a Windows program. Drawn for this site; nothing here is BDX's code.
import { icon } from "../../shared/icons.js";

export const cap = (kind, words, more = "") => `<li data-kind="${kind}">${icon("more")}${icon(kind)}<span>${words}${more}</span></li>`;
export const step = (number, name, count) => `<li class="step">${icon("more")}<b>${name ?? `Step ${number}`}</b><small>${count ?? ""}</small><span class="tools"><i data-p="stepnote">${icon("pencil")}</i><i data-p="stepbin">${icon("bin")}</i></span></li>`;

const WAYS = [["click", "Click"], ["picture", "Picture"], ["words", "Words"], ["beside", "Beside"], ["screen", "Screen"], ["change", "Change"], ["colour", "Colour"]];
export const waysRow = (on = "click") => `<div class="ways">${WAYS.map(([id, name]) => `<span data-way="${id}"${id === on ? ' class="on"' : ""}>${icon(id)}${name}</span>`).join("")}</div>`;

/** BDX's window. `state`: ready or recording; `list`: what is captured. */
export function app({ state = "ready", name = "Approve an order", list = "", count = "", step: into = "Step 1", weak = "", report = false, extra = "", has = Boolean(list) } = {}) {
  const live = state === "recording";
  return `<div class="app ${live ? "live" : ""} ${has ? "has" : ""}" data-p="app">
    <div class="app-top"><b data-p="name">${name}</b><i data-p="bin">${icon("bin")}</i><em></em>
      <i data-p="help">${icon("help")}</i><i data-p="book" data-since="0.2.14">${icon("book")}</i><i data-p="blur" class="on">${icon("drop")}</i><i data-p="pin" class="on">${icon("pin")}</i></div>
    <div class="app-rec"><div class="rec" data-p="rec"><u></u><i data-p="pause">${icon("pause")}</i></div>
      <div><b data-p="state">${live ? "Recording" : "Start recording"}</b><small data-p="sub">${live ? "Do the job as usual." : "Every element you click is captured."}</small></div><time data-p="time">${live ? "0:12" : ""}</time></div>
    <div class="app-set" data-p="set"><div class="seg" data-p="where"><s class="on" data-p="web">Web</s><s data-p="desktop">Desktop</s></div><div class="seg" data-p="how"><s class="on" data-p="steps">Steps</s><s data-p="free">Free</s></div>
      <div class="field" data-p="address">${icon("globe")}<span data-p="target">orders.example</span><s data-p="browse" hidden>Browse</s></div></div>
    ${live ? `<div class="app-ways" data-p="ways">${waysRow()}<div class="way" data-p="way"><b>Click</b><small>Always on. Work as usual.</small></div></div>` : ""}
    <div class="app-list"><header>Captured <span data-p="count">${count}</span>${weak ? `<span class="weak" data-p="weak">${icon("weak")}${weak}</span>` : ""}<em></em><s data-p="step">${into}</s><i data-p="plus">${icon("plus")}</i>${report ? `<i data-p="report">${icon("report")}</i>` : ""}<i data-p="copy">${icon("copy")}</i></header>
      <ol data-p="list">${list}</ol><p class="none">Nothing captured yet.</p></div>
    <div class="app-bar">${[["open", "Open"], ["map", "Map"], ["build", "Build"], ["play", "Play"], ["save", "Save"]].map(([id, words]) => `<span data-p="${id === "open" ? "openb" : id}">${icon(id === "open" ? "folder" : id)}${words}</span>`).join("")}</div>
    <div class="app-foot"><span data-p="saved">Auto-saved just now</span><span>Developed by Yasitha Dulaj</span></div>${extra}
  </div>`;
}

/** The website everything is shown on. */
export const site = (inside, address = "orders.example") => `<div class="site" data-p="site"><div class="site-bar"><u></u><u></u><u></u><span>${address}</span></div><div class="site-in" data-p="page">${inside}</div></div>`;
export const program = (inside, title = "Dock Desk") => `<div class="prog" data-p="prog"><div class="prog-bar"><b>${title}</b><span>&#x2013;</span><span>&#x25A1;</span><span>&#x2715;</span></div><div class="prog-in" data-p="page">${inside}</div></div>`;

export const ROWS = [["QX-1001", "Mill", "Packed"], ["QX-1002", "Quarry", "Waiting"], ["QX-1003", "Harbor", "Ready"], ["QX-1004", "Harbor", "Ready"]];
export const table = (rows = ROWS) => `<table><tr><th>Order #</th><th>Site</th><th>Status</th><th></th></tr>${rows.map(([a, b, c]) => `<tr data-row="${a}"><td>${a}</td><td>${b}</td><td>${c}</td><td><span class="btn soft">Open</span></td></tr>`).join("")}</table>`;
export const search = `<label>Order number</label><div class="line"><span class="input" data-p="number"></span><span class="btn" data-p="search">Search</span></div>`;

/** BDX, small, beside what is recorded. */
export const mini = (way = "click", list = "") => `<div class="mini" data-p="mini"><div class="mini-rec"><u></u><b>Recording</b></div>
  <div class="mini-ways">${WAYS.map(([id]) => `<span data-way="${id}"${id === way ? ' class="on"' : ""}>${icon(id)}</span>`).join("")}</div>
  <div class="mini-way" data-p="miniway"><b>${WAYS.find(([id]) => id === way)[1]}</b>${way === "click" ? "<small>Always on</small>" : '<s data-p="snip">Snip</s>'}</div>
  <small>Captured</small><ol data-p="list">${list}</ol></div>`;

/** The small player that is there while the bot works. */
export const player = (words, done = 2, all = 5) => `<div class="player" data-p="player"><div>${icon("play")}<b data-p="doing">${words}</b><i data-p="pback">${icon("close")}</i></div>
  <div class="bars">${Array.from({ length: all }, (_x, n) => `<u class="${n < done ? "done" : n === done ? "now" : ""}"></u>`).join("")}</div>
  <div><i class="round" data-p="pstop">${icon("stop")}</i><i data-p="pagain">${icon("again")}</i><small>Speed</small><span class="slide" data-p="pspeed"><u></u></span><small data-p="ptimes">1&times;</small><s data-p="preport" hidden>Report</s></div></div>`;
