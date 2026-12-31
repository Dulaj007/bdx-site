// Every button of BDX's window, from top to bottom.
import { icon } from "../../shared/icons.js";
import { app, cap, player, program, search, site, step, table } from "./parts.js";

const page = () => site(`<h5>Orders</h5>${search}${table()}`);
const LIST = step(1, "Step 1", 3) + cap("type", 'Typed into "Order number"') + cap("click", 'Clicked "Search"') + cap("click", 'Clicked "Open", the row where "Order #" matches');
const LONG = step(1, "Step 1", 2) + cap("type", 'Typed into "User name"') + cap("click", 'Clicked "Sign in"') + step(2, "Step 2", 2) + cap("type", 'Typed into "Order number"') + cap("click", 'Clicked "Search"');
const full = { list: LIST, count: 3 };
const live = { state: "recording", ...full };

const pop = (inside, name = "") => `<div class="pop ${name}">${inside}</div>`;
const sheet = (inside) => `<div class="sheet"><div>${inside}</div></div>`;
const folder = (title, files) => `<div class="files"><div class="prog-bar"><b>${title}</b><span>&#x2715;</span></div><ul>${files.map(([kind, name]) => `<li data-file="${name}">${icon(kind)}${name}</li>`).join("")}</ul></div>`;
const toast = (t, words) => t.add('[data-p="app"]', `<div class="toast">${words}</div>`);

/** A click in the page, and the line it makes in the list. */
async function work(t, where, words, kind = "click") {
  await t.click(where);
  t.add('[data-p="list"]', cap(kind, words));
  await t.wait(650);
}

function record(t, on) {
  t.find('[data-p="app"]').classList.toggle("live", on);
  t.set('[data-p="state"]', on ? "Recording" : "Start recording");
  t.set('[data-p="sub"]', on ? "Do the job as usual." : "Every element you click is captured.");
}

const START = {
  name: () => page() + app({ name: "Recording 1", ...full }),
  address: () => app({ name: "Recording 1" }),
  web: () => page() + app({ name: "Recording 1" }),
  browse: () => app({ name: "Recording 1" }),
  rec: () => page() + app({ name: "Recording 1" }),
  pause: () => page() + app(live),
  steps: () => page() + app({ list: LONG, count: 4, step: "Step 2" }),
  weak: () => page() + app({ list: LIST + cap("click", "Clicked a place on the screen", `<em class="bad">${icon("weak")}</em>`), count: 4, weak: 1 }),
  step: () => page() + app({ state: "recording", list: LONG, count: 4, step: "Step 2" }),
  plus: () => page() + app(live),
  report: () => page() + app({ ...full, report: true }),
  open: () => page() + app({ name: "Recording 2" }),
};

export const theWindow = {
  id: "window",
  size: [600, 560],
  stage: (item) => `<div class="show-scene tall">${(START[item.id] ?? (() => page() + app(full)))()}</div>`,
  items: [
    { id: "name", icon: "name", name: "The name", text: "<p>What the recording is called. BDX starts with Recording 1; click it and type your own.</p>",
      async run(t) {
        await t.click('[data-p="name"]');
        t.put('[data-p="name"]', "editing");
        await t.wait(300);
        await t.type('[data-p="name"]', "Approve an order");
        await t.keys("Enter");
        t.off('[data-p="name"]', "editing");
        await t.wait(700);
      } },
    { id: "bin", icon: "bin", name: "Delete the recording", text: "<p>BDX asks first. <b>Delete</b> moves the recording to the Recycle Bin; <b>Keep it, start a new one</b> leaves it where it is and gives you an empty list.</p>",
      async run(t) {
        await t.click('[data-p="bin"]');
        t.add('[data-p="app"]', sheet('<b>Delete this recording?</b><p>Its folder goes to the Recycle Bin.</p><p class="row"><s class="quiet">Keep it, start a new one</s><s class="danger" data-p="yes">Delete</s></p>'));
        await t.wait(900);
        await t.click('[data-p="yes"]');
        t.find(".sheet").remove();
        t.set('[data-p="list"]', "");
        t.set('[data-p="count"]', "");
        t.off('[data-p="app"]', "has");
        t.set('[data-p="name"]', "Recording 1");
        toast(t, "Moved to the Recycle Bin");
        await t.wait(1100);
      } },
    { id: "help", icon: "help", name: "Tours", text: "<p>Short guided tours of each part of BDX. They open by themselves the first time; here you can see any of them again.</p>",
      async run(t) {
        await t.click('[data-p="help"]');
        t.add('[data-p="app"]', pop("<li>The first look</li><li data-p='pick'>Recording</li><li>The image ways</li><li>The flow map</li><li>Play</li>", "at-help"));
        await t.wait(500);
        await t.click('[data-p="pick"]');
        t.find(".pop").remove();
        t.put('[data-p="rec"]', "lit");
        t.add('[data-p="app"]', '<div class="bubble"><b>The big button</b><p>It starts the recording, and it stops it.</p><p class="row"><small>1 of 5</small><s>Next</s></p></div>');
        await t.wait(1700);
      } },
    { id: "book", icon: "book", name: "Documentation", since: "0.2.14", text: "<p>Opens this page in your browser.</p>",
      async run(t) {
        await t.click('[data-p="book"]');
        t.add(".show-scene", site('<h5>Documentation</h5><div class="grey"><u></u><u></u><u></u><u></u></div>', "bdx.ydulaj.com/documentation").replace('class="site"', 'class="site over"'));
        await t.wait(1600);
      } },
    { id: "blur", icon: "drop", name: "Blur", text: "<p>On Windows 11 the windows behind BDX show through, softly blurred. Off means solid, and nothing moves by itself. It starts off on remote desktops and slow computers.</p>",
      async run(t) {
        t.put('[data-p="app"]', "glass");
        await t.wait(1000);
        await t.click('[data-p="blur"]');
        t.off('[data-p="blur"]', "on");
        t.off('[data-p="app"]', "glass");
        await t.wait(1200);
        await t.click('[data-p="blur"]');
        t.put('[data-p="blur"]', "on");
        t.put('[data-p="app"]', "glass");
        await t.wait(900);
      } },
    { id: "pin", icon: "pin", name: "Keep on top", text: "<p>While the pin is on, BDX stays in front of the window you work in. Take it out, and BDX goes behind like any other window.</p>",
      async run(t) {
        await t.click('[data-p="pin"]');
        t.off('[data-p="pin"]', "on");
        await t.wait(300);
        await t.click('[data-p="site"]', 0.2, 0.7);
        t.put('[data-p="site"]', "front");
        await t.wait(1300);
        t.off('[data-p="site"]', "front");
        await t.wait(300);
        await t.click('[data-p="pin"]');
        t.put('[data-p="pin"]', "on");
        await t.click('[data-p="site"]', 0.2, 0.7);
        await t.wait(900);
      } },
    { id: "rec", icon: "record", name: "Record and stop", text: "<p>The big button starts the recording, and the same button stops it. While it records it blinks slowly, with the time beside it.</p>",
      async run(t) {
        await t.click('[data-p="rec"]');
        record(t, true);
        t.set('[data-p="time"]', "0:01");
        await t.wait(400);
        t.put('[data-p="app"]', "has");
        await work(t, '[data-p="number"]', 'Typed into "Order number"', "type");
        t.set('[data-p="time"]', "0:03");
        await work(t, '[data-row="QX-1002"] .btn', 'Clicked "Open", the row where "Order #" matches');
        t.set('[data-p="time"]', "0:05");
        await t.click('[data-p="rec"]');
        record(t, false);
        t.set('[data-p="time"]', "");
        await t.wait(900);
      } },
    { id: "pause", icon: "pause", name: "Pause", key: "Ctrl+Alt+P", text: "<p>For anything that should not be recorded, such as reading a message. Nothing is captured until you press it again. The keys work from any window.</p>",
      async run(t) {
        await t.click('[data-p="pause"]');
        t.put('[data-p="app"]', "paused");
        t.set('[data-p="state"]', "Paused");
        t.set('[data-p="sub"]', "Nothing is captured now.");
        await t.click('[data-row="QX-1001"] .btn');
        t.say("This click is not captured.");
        await t.wait(1200);
        t.say("");
        await t.keys("Ctrl", "Alt", "P");
        t.off('[data-p="app"]', "paused");
        record(t, true);
        await work(t, '[data-p="search"]', 'Clicked "Search"');
      } },
    { id: "web", icon: "globe", name: "Web or Desktop", text: "<p>What you are going to record: a website, or a program on this computer. The box below asks for an address or for a program.</p>",
      async run(t) {
        await t.click('[data-p="desktop"]');
        t.off('[data-p="web"]', "on");
        t.put('[data-p="desktop"]', "on");
        t.set('[data-p="target"]', "Program (empty if open)");
        t.hide('[data-p="browse"]', false);
        await t.wait(1300);
        await t.click('[data-p="web"]');
        t.off('[data-p="desktop"]', "on");
        t.put('[data-p="web"]', "on");
        t.set('[data-p="target"]', "orders.example");
        t.hide('[data-p="browse"]');
        await t.wait(800);
      } },
    { id: "steps", icon: "steps", name: "Steps or Free", text: "<p><b>Steps</b> puts what you do into parts, like Sign in and Find the order. The bot gets one file for each. <b>Free</b> keeps one plain list, for a quick look. On the web, Free also leaves the browser open between recordings.</p>",
      async run(t) {
        await t.click('[data-p="free"]');
        t.off('[data-p="steps"]', "on");
        t.put('[data-p="free"]', "on");
        t.put('[data-p="app"]', "flat");
        await t.wait(1400);
        await t.click('[data-p="steps"]');
        t.off('[data-p="free"]', "on");
        t.put('[data-p="steps"]', "on");
        t.off('[data-p="app"]', "flat");
        await t.wait(800);
      } },
    { id: "address", icon: "type", name: "The address", text: "<p>Where the job starts. BDX opens a browser of its own there when you press record.</p>",
      async run(t) {
        await t.click('[data-p="address"]');
        await t.type('[data-p="target"]', "orders.example/today");
        await t.click('[data-p="rec"]');
        record(t, true);
        t.add(".show-scene", page().replace("orders.example", "orders.example/today"));
        t.hand(true);
        await t.wait(1300);
      } },
    { id: "browse", icon: "folder", name: "Browse", text: "<p>With Desktop chosen, it finds the program’s .exe, and BDX starts it for you. A path copied from Explorer works too. Is the program open already? Leave the box empty.</p>",
      async run(t) {
        t.off('[data-p="web"]', "on");
        t.put('[data-p="desktop"]', "on");
        t.set('[data-p="target"]', "Program (empty if open)");
        t.hide('[data-p="browse"]', false);
        await t.wait(400);
        await t.click('[data-p="browse"]');
        t.add(".show-scene", folder("Dock Desk", [["desktop", "DockDesk.exe"], ["report", "Read me.txt"]]));
        await t.wait(400);
        await t.click('[data-file="DockDesk.exe"]');
        t.find(".files").remove();
        t.set('[data-p="target"]', "C:\\Dock Desk\\DockDesk.exe");
        await t.click('[data-p="rec"]');
        record(t, true);
        t.add(".show-scene", program('<h5>Orders</h5><div class="grey"><u></u><u></u><u></u></div>'));
        await t.wait(1200);
      } },
    { id: "weak", icon: "weak", name: "Weak captures", text: "<p>How many captures a bot may not find again. Press it to read why. Capture those once more, or use one of the image ways.</p>",
      async run(t) {
        await t.click('[data-p="weak"]');
        t.add('[data-p="app"]', pop("<b>1 weak capture</b><p>Clicked a place on the screen: nothing gave it a name, so only its place is known. Use Picture for it.</p>", "at-weak wide"));
        await t.wait(1900);
      } },
    { id: "step", icon: "list", name: "Which step", text: "<p>New captures go into the step that shows here. Pick an earlier one to add something to it.</p>",
      async run(t) {
        await t.click('[data-p="step"]');
        t.add('[data-p="app"]', pop("<li data-p='one'>Step 1</li><li>Step 2</li>", "at-step"));
        await t.wait(400);
        await t.click('[data-p="one"]');
        t.find(".pop").remove();
        t.set('[data-p="step"]', "Step 1");
        await t.click('[data-row="QX-1003"] .btn');
        t.find('[data-p="list"] .step:nth-of-type(4), [data-p="list"] li:nth-child(4)').insertAdjacentHTML("beforebegin", cap("click", 'Clicked "Open", the row where "Order #" matches').replace("<li", '<li class="came new"'));
        await t.wait(1300);
      } },
    { id: "plus", icon: "plus", name: "New step", text: "<p>Press it when the next part of the job begins. What you do from here goes into the new step.</p>",
      async run(t) {
        await t.click('[data-p="plus"]');
        t.set('[data-p="step"]', "Step 2");
        t.add('[data-p="list"]', step(2, "Step 2"));
        await t.wait(500);
        await work(t, '[data-p="search"]', 'Clicked "Search"');
        await t.wait(400);
      } },
    { id: "report", icon: "report", name: "The last report", text: "<p>Shows after a play: what was done, what failed and why. A red dot on it means the last play failed.</p>",
      async run(t) {
        await t.click('[data-p="report"]');
        t.add('[data-p="app"]', sheet(`<b class="good">All 3 steps were played.</b><p class="done">${icon("tick")}Typed into "Order number"</p><p class="done">${icon("tick")}Clicked "Search"</p><p class="done">${icon("tick")}Clicked "Open"</p>`));
        await t.wait(1900);
      } },
    { id: "copy", icon: "copy", name: "Copy every step", text: "<p>Copies the whole recording in plain words, ready to paste into a message or an AI chat.</p>",
      async run(t) {
        await t.click('[data-p="copy"]');
        toast(t, "Copied: 3 steps");
        await t.wait(600);
        t.add(".show-scene", '<div class="note"><b>New message</b><p>Step 1</p><p>1. Typed into "Order number"</p><p>2. Clicked "Search"</p><p>3. Clicked "Open", in the row where "Order #" is the value given</p></div>');
        await t.wait(1800);
      } },
    { id: "saved", icon: "tick", name: "Auto-saved", text: "<p>BDX saves after every click, so there is nothing to lose. Press the line to open the folder it saves in.</p>",
      async run(t) {
        await t.click('[data-p="saved"]');
        t.add(".show-scene", folder("Approve an order", [["report", "recording.txt"], ["report", "step_01.json"], ["folder", "bot"]]));
        await t.wait(1800);
      } },
    { id: "open", icon: "folder", name: "Open", text: "<p>Brings back an earlier recording, to add to it, change it or play it. Pick the recording.txt in its folder.</p>",
      async run(t) {
        await t.click('[data-p="openb"]');
        t.add(".show-scene", folder("Approve an order", [["report", "recording.txt"], ["folder", "bot"]]));
        await t.wait(400);
        await t.click('[data-file="recording.txt"]');
        t.find(".files").remove();
        t.put('[data-p="app"]', "has");
        t.set('[data-p="name"]', "Approve an order");
        t.set('[data-p="list"]', LIST);
        t.set('[data-p="count"]', "3");
        await t.wait(1300);
      } },
    { id: "map", icon: "map", name: "Map", text: '<p>Shows the recording as cards, joined in the order the bot will follow. <a href="#map">The map has buttons of its own.</a></p>',
      async run(t) {
        await t.click('[data-p="map"]');
        t.add(".show-scene", `<div class="mapwin"><div class="prog-bar dark"><b>BDX flow map</b><span>&#x2715;</span></div><div><p>${icon("type")}Order number</p><i></i><p>${icon("click")}Search</p><i></i><p>${icon("click")}Open</p></div></div>`);
        await t.wait(1900);
      } },
    { id: "build", icon: "build", name: "Build", text: "<p>Writes the bot: a folder of plain Python, with one file for each step. Built it before and changed a file? Yours is kept, and the new one is put beside it.</p>",
      async run(t) {
        await t.click('[data-p="build"]');
        toast(t, "Built: 1 task, in the recording’s “bot” folder");
        await t.wait(500);
        t.add(".show-scene", folder("bot", [["report", "main.py"], ["folder", "tasks"], ["report", "locators.toml"], ["report", ".env"], ["report", "README.md"]]));
        await t.wait(1900);
      } },
    { id: "play", icon: "play", name: "Play", text: '<p>Builds the bot and runs it, so you can watch it do the job. BDX steps aside and <a href="#play">a small player</a> shows what is being done.</p>',
      async run(t) {
        await t.click('[data-p="play"]');
        t.put('[data-p="app"]', "away");
        t.hand(false);
        t.add(".show-scene", player('Typing into "Order number"', 0, 3));
        await t.wait(500);
        await t.press('[data-p="number"]');
        await t.type('[data-p="number"]', "QX-1002", 40);
        t.set('[data-p="doing"]', 'Clicking "Search"');
        t.find(".bars").innerHTML = '<u class="done"></u><u class="now"></u><u></u>';
        await t.press('[data-p="search"]');
        t.set('[data-p="doing"]', 'Clicking "Open"');
        t.find(".bars").innerHTML = '<u class="done"></u><u class="done"></u><u class="now"></u>';
        t.put('[data-row="QX-1002"]', "lit");
        await t.press('[data-row="QX-1002"] .btn');
        t.set('[data-p="doing"]', "Finished");
        t.find(".bars").innerHTML = '<u class="done"></u><u class="done"></u><u class="done"></u>';
        await t.wait(900);
      } },
    { id: "save", icon: "save", name: "Save", text: '<p>Puts the recording, its pictures and the bot in one folder, under a name of your choice. <a href="#save">What it asks</a> is below.</p>',
      async run(t) {
        await t.click('[data-p="save"]');
        t.add('[data-p="app"]', sheet('<b>Save</b><label>Name</label><span class="field">Approve an order</span><label>Description</label><span class="field"></span><p class="row"><s class="quiet">Not now</s><s class="main" data-p="yes">Save</s></p>'));
        await t.wait(900);
        await t.click('[data-p="yes"]');
        t.find(".sheet").remove();
        toast(t, "Saved in Documents\\BDX\\saved");
        await t.wait(1300);
      } },
  ],
};
