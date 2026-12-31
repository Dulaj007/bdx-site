// Play: the values it needs, the small player, and the report. Then saving.
import { icon } from "../../shared/icons.js";
import { player, search, site, table } from "./parts.js";

const page = site(`<h5>Orders</h5>${search}${table()}`);
const VALUES = [["User name", "USER_NAME"], ["Password", "PASSWORD"], ["Order number", "ORDER_NUMBER"]];
const ask = (filled) => `<div class="app card-app" data-p="app"><div class="sheet"><div><b>Fill in the values</b><p>What you typed was never recorded. Type each value in the file that just opened, save it, then press Play.</p>
  <ul class="values">${VALUES.map(([name, id]) => `<li><span>${name}<small>STEP1_${id}</small></span><em class="${filled ? "ok" : ""}">${filled ? "Filled in" : "Blank"}</em></li>`).join("")}</ul>
  <p class="row"><s class="link" data-p="openfile">Open the file</s><s class="quiet">Cancel</s><s class="${filled ? "main" : "quiet"}" data-p="go">${filled ? "Play" : "Play without them"}</s></p></div></div></div>`;
const notepad = '<div class="notepad" data-p="pad"><div class="prog-bar"><b>.env - Notepad</b><span>&#x2715;</span></div><pre># User name\nSTEP1_USER_NAME=<i data-p="v0"></i>\n# Password\nSTEP1_PASSWORD=<i data-p="v1"></i>\n# Order number\nSTEP1_ORDER_NUMBER=<i data-p="v2"></i></pre></div>';
const report = `<div class="app card-app" data-p="app"><div class="sheet"><div><header class="rephead"><b class="wrong">Stopped at step 3 of 4</b><em></em><i data-p="repcopy">${icon("copy")}</i><i data-p="repclose">${icon("close")}</i></header>
  <p><s class="quiet full" data-p="openfile">Open the .env</s></p>
  <p class="done">${icon("tick")}Typed into "Order number"<small>0.4 s</small></p><p class="done">${icon("tick")}Clicked "Search"<small>0.4 s</small></p><p class="done bad-line">${icon("close")}Clicked "Open"</p>
  <p class="why">No row has this "Order #". tasks/t01_step_1.py, line 20</p><p class="done later-line">Not reached: Clicked "Approve"</p></div></div></div>`;
const bars = (t, done, all = 5) => { t.find(".bars").innerHTML = Array.from({ length: all }, (_x, n) => `<u class="${n < done ? "done" : n === done ? "now" : ""}"></u>`).join(""); };

const START = {
  values: () => ask(false), without: () => page + ask(false), report: () => page + player("Finished", 5), copy: () => report, env: () => report,
};

export const play = {
  id: "play",
  size: [640, 440],
  stage: (item) => `<div class="show-scene playscene">${(START[item.id] ?? (() => page + player('Clicking "Search"', 2)))()}</div>`,
  items: [
    { id: "values", icon: "type", name: "Fill in the values", text: "<p>BDX never kept what you typed, so Play asks you for it: in a small file called <b>.env</b> that opens in Notepad. Type each value after its =, save, and press <b>Play</b>. The window only says filled in or blank, never the value. You do this once for each recording.</p>",
      async run(t) {
        t.add(".show-scene", notepad);
        await t.wait(500);
        await t.click('[data-p="v0"]');
        await t.type('[data-p="v0"]', "demo.clerk", 40);
        await t.type('[data-p="v1"]', "Paper-Boat-77", 40);
        await t.type('[data-p="v2"]', "QX-1004", 40);
        await t.keys("Ctrl", "S");
        t.find('[data-p="pad"]').remove();
        t.find(".sheet").parentElement.outerHTML = ask(true);
        await t.wait(500);
        await t.click('[data-p="go"]');
        await t.wait(500);
      } },
    { id: "without", icon: "skip", name: "Play without them", text: "<p>Leaves out the boxes that are blank and does the rest.</p>",
      async run(t) {
        await t.click('[data-p="go"]');
        t.find('[data-p="app"]').remove();
        t.add(".show-scene", player('Left out: "Order number"', 1));
        t.hand(false);
        await t.wait(900);
        t.set('[data-p="doing"]', 'Clicking "Search"');
        bars(t, 2);
        await t.press('[data-p="search"]');
        await t.wait(900);
      } },
    { id: "player", icon: "play", name: "The small player", text: "<p>BDX’s window hides while the bot works. The player says what is being done, with one bar for each step: green when it is done, red where it failed. Drag it by its top if it is in your way.</p>",
      async run(t) {
        await t.wait(500);
        t.set('[data-p="doing"]', 'Clicking "Open"');
        bars(t, 3);
        await t.to('[data-p="doing"]');
        t.put('[data-p="player"]', "dragged");
        await t.to('[data-p="site"]', 0.8, 0.28);
        await t.wait(1200);
      } },
    { id: "stop", icon: "stop", name: "Stop, and play again", text: "<p>Stops the bot where it is. The same button then plays from the start.</p>",
      async run(t) {
        await t.click('[data-p="pstop"]');
        t.set('[data-p="doing"]', "Stopped");
        t.put('[data-p="pstop"]', "ready");
        t.set('[data-p="pstop"]', icon("play"));
        await t.wait(1000);
        await t.click('[data-p="pstop"]');
        t.off('[data-p="pstop"]', "ready");
        t.set('[data-p="pstop"]', icon("stop"));
        t.set('[data-p="doing"]', "Opening the page");
        bars(t, 0);
        await t.wait(1000);
      } },
    { id: "again", icon: "again", name: "Start again", text: "<p>Begins again from the first step, also while it is playing.</p>",
      async run(t) {
        await t.click('[data-p="pagain"]');
        t.set('[data-p="doing"]', "Opening the page");
        bars(t, 0);
        await t.wait(700);
        t.set('[data-p="doing"]', 'Typing into "Order number"');
        bars(t, 1);
        await t.wait(1000);
      } },
    { id: "speed", icon: "speed", name: "Speed", text: "<p>From a quarter to four times. It works while the bot plays, and BDX remembers it.</p>",
      async run(t) {
        await t.click('[data-p="pspeed"]');
        await t.to('[data-p="pspeed"]', 1);
        t.find('[data-p="pspeed"] u').style.left = "96%";
        t.set('[data-p="ptimes"]', "4&times;");
        for (let n = 3; n <= 5; n += 1) { await t.wait(260); bars(t, n); }
        await t.wait(1000);
      } },
    { id: "report", icon: "report", name: "Report", text: "<p>Shows when the bot has ended: every step with how long it took. When something could not be found, the bot stops there, and the report says which step, why, and the line in the code.</p>",
      async run(t) {
        t.hide('[data-p="preport"]', false);
        await t.click('[data-p="preport"]');
        t.find('[data-p="player"]').remove();
        t.add(".show-scene", report);
        await t.wait(2300);
      } },
    { id: "copy", icon: "copy", name: "Copy the report", text: "<p>Copies it as text, for a message or an AI chat.</p>",
      async run(t) {
        await t.click('[data-p="repcopy"]');
        t.add(".show-scene", '<div class="toast mid">Copied</div>');
        await t.wait(1200);
      } },
    { id: "env", icon: "folder", name: "Open the .env", text: "<p>Opens the file with the values again: change one, save it, and play once more.</p>",
      async run(t) {
        await t.click('[data-p="openfile"]');
        t.add(".show-scene", notepad);
        t.set('[data-p="v0"]', "demo.clerk");
        t.set('[data-p="v1"]', "Paper-Boat-77");
        t.set('[data-p="v2"]', "QX-1004");
        await t.wait(1700);
      } },
    { id: "back", icon: "close", name: "Back to BDX", text: "<p>Closes the player and brings BDX’s window back. If the bot is still working, it stops.</p>",
      async run(t) {
        await t.click('[data-p="pback"]');
        t.find('[data-p="player"]').remove();
        t.add(".show-scene", `<div class="app card-app small"><div class="app-rec"><div class="rec"><u></u></div><div><b>Start recording</b><small>Every element you click is captured.</small></div></div></div>`);
        await t.wait(1300);
      } },
  ],
};

const saver = `<div class="app card-app" data-p="app"><div class="sheet"><div><b>Save the recording</b><label>Name</label><span class="field" data-p="svname">Recording 1</span><label>Description</label><span class="field" data-p="svabout"></span>
  <label>Where</label><span class="field" data-p="svwhere">Documents\\BDX\\saved<s data-p="svchange">Change...</s></span><p class="tickline" data-p="svzip"><u></u>Also make a zip to send</p>
  <p class="row"><s class="quiet" data-p="svno">Not now</s><s class="main" data-p="svyes">Save</s></p></div></div></div>`;
const files = (list) => `<div class="files right" data-p="files"><div class="prog-bar"><b>Approve an order</b><span>&#x2715;</span></div><ul>${list.map(([kind, name]) => `<li>${icon(kind)}${name}</li>`).join("")}</ul></div>`;

export const save = {
  id: "save",
  size: [640, 440],
  stage: () => `<div class="show-scene playscene">${saver}</div>`,
  items: [
    { id: "name", icon: "name", name: "Name and description", text: "<p>BDX asks for them when you stop recording, and when you press <b>Save</b>. The description says what the whole job is for.</p>",
      async run(t) {
        await t.click('[data-p="svname"]');
        await t.type('[data-p="svname"]', "Approve an order");
        await t.click('[data-p="svabout"]');
        await t.type('[data-p="svabout"]', "Finds an order and approves it", 38);
        await t.wait(800);
      } },
    { id: "where", icon: "folder", name: "Where", text: "<p>A place is picked already: Documents\\BDX\\saved. <b>Change...</b> takes another folder, also one on a network.</p>",
      async run(t) {
        await t.click('[data-p="svchange"]');
        t.add(".show-scene", files([["folder", "Documents"], ["folder", "Team"], ["folder", "Desktop"]]).replace("Approve an order", "Choose a folder"));
        await t.wait(500);
        await t.click('[data-p="files"] li:nth-child(2)');
        t.find('[data-p="files"]').remove();
        t.set('[data-p="svwhere"]', "S:\\Team<s>Change...</s>");
        await t.wait(1000);
      } },
    { id: "zip", icon: "zip", name: "A zip to send", text: "<p>Puts everything in one file as well. The values you typed for Play are never in it.</p>",
      async run(t) {
        await t.click('[data-p="svzip"]');
        t.put('[data-p="svzip"]', "ticked");
        await t.click('[data-p="svyes"]');
        t.add(".show-scene", files([["zip", "Approve an order.zip"], ["folder", "Approve an order"]]));
        await t.wait(1600);
      } },
    { id: "save", icon: "save", name: "Save", text: "<p>One tidy folder: the recording, a report in plain words, the pictures you snipped, and the bot. <b>Not now</b> closes the question; the recording is kept anyway.</p>",
      async run(t) {
        await t.click('[data-p="svyes"]');
        t.add(".show-scene", files([["report", "recording.txt"], ["report", "step_01.json"], ["picture", "snippets"], ["folder", "bot"]]));
        await t.wait(1900);
      } },
  ],
};
