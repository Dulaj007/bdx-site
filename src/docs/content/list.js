// What a capture in the list offers, and what can be done to a step.
import { icon } from "../../shared/icons.js";
import { cap, program, search, site, step, table } from "./parts.js";

const tools = `<span class="captools"><i data-p="ccopy">${icon("copy")}</i><i data-p="cnote">${icon("pencil")}</i><i data-p="cdrop">${icon("close")}</i></span>`;
const line = (id, kind, words, under = "", sign = "") => cap(kind, words, `${sign}${under}`).replace("<li ", `<li data-c="${id}" `).replace("</li>", `${tools}</li>`);
const rule = (words) => `<em class="pick-one" data-p="rule">${words}</em>`;
const LIST = (over = {}) => step(1, over.step, over.more ? 4 : 3)
  + line("type", "type", 'Typed into "Order number"', `<em class="ask" data-p="ask">+ What goes here?</em>`)
  + line("search", "click", 'Clicked "Search"')
  + line("open", "click", 'Clicked "Open" in "Orders"', rule('the row by its "Order #"'))
  + (over.more ?? "");

const stage = (more = {}, left = site(`<h5>Orders</h5>${search}${table()}`)) => `<div class="show-scene beside">${left}
  <div class="app has big-list" data-p="app"><div class="app-list"><header>Captured <span data-p="count">3</span><em></em><s data-p="step">Step 1</s><i data-p="plus">${icon("plus")}</i><i data-p="copy">${icon("copy")}</i></header><ol data-p="list">${LIST(more)}</ol></div></div></div>`;

const pop = (inside, name) => `<div class="pop ${name}">${inside}</div>`;
const weakOne = line("weak", "click", "Clicked a place on the screen", "", `<em class="bad" data-p="sign">${icon("weak")}</em>`);
const waitOne = line("wait", "wait", 'Waited for "Saved" to show', `<em class="pick-one" data-p="until">Wait until it shows</em>`);

export const list = {
  id: "list",
  size: [640, 440],
  stage: (item) => {
    if (item.id === "weak") return stage({ more: weakOne }).replace('data-p="count">3', 'data-p="count">4');
    if (item.id === "wait") return stage({}, site(`<h5>Order QX-1004</h5><div class="grey"><u></u><u></u><u></u></div><div class="line"><span class="btn">Save</span><b class="said" data-p="said">Saved</b></div>`));
    if (item.id === "table") return stage({}, program(`<h5>Orders</h5><pre class="drawn-table">Order #  Site    Status\nQX-1001  Mill    Packed\nQX-1002  Quarry  Waiting\nQX-1003  Harbor  Ready\nQX-1004  Harbor  Ready</pre>`));
    return stage();
  },
  items: [
    { id: "open", icon: "more", name: "Open a capture", text: "<p>Shows a drawing of the screen with the spot BDX detected lit up, how it was found, and every field that was saved. It is a drawing of the controls, never a photo of your screen.</p>",
      async run(t) {
        await t.click('[data-c="search"] svg');
        t.put('[data-c="search"]', "opened");
        t.find('[data-c="search"]').insertAdjacentHTML("afterend", '<li class="detail came"><div class="drawn"><u></u><u class="hit"></u><u></u><u></u></div><p><b>Found by</b> its name on the page</p><p><b>Inside</b> Orders, the search form</p></li>');
        await t.wait(2200);
      } },
    { id: "weak", icon: "weak", name: "The warning sign", text: "<p>Amber: several things looked like it, or it could not be checked. Red: nothing gave it a name, only its place on the screen is known. Capture it again, or use an image way. Most captures have no sign, and need nothing from you.</p>",
      async run(t) {
        await t.click('[data-p="sign"]');
        t.add('[data-p="app"]', pop("<b>Only its place is known</b><p>The program gave this button no name. Use Picture, and the bot finds it by how it looks.</p>", "wide at-low"));
        await t.wait(2200);
      } },
    { id: "ask", icon: "type", name: "What goes here?", text: "<p>For a box you typed into: say what kind of value belongs in it, never the value itself. Play and the bot show your words when they ask for it.</p>",
      async run(t) {
        await t.click('[data-p="ask"]');
        t.put('[data-p="ask"]', "editing");
        await t.type('[data-p="ask"]', "order number, QX and 4 digits", 40);
        await t.keys("Enter");
        t.off('[data-p="ask"]', "editing");
        await t.wait(900);
      } },
    { id: "row", icon: "row", name: "Which row", text: "<p>For a click in a table. The bot can take the row where a column has the value you give, the first row, the last one, or the one at the same place. When no row fits, or more than one, it stops and does not guess.</p>",
      async run(t) {
        await t.click('[data-p="rule"]');
        t.add('[data-p="app"]', pop('<li>the row by its "Order #"</li><li>the first row</li><li data-p="last">the last row</li><li>the row at the same place</li>', "at-rule"));
        await t.wait(600);
        await t.click('[data-p="last"]');
        t.find(".pop").remove();
        t.set('[data-p="rule"]', "the last row");
        t.put('[data-row="QX-1004"]', "lit");
        await t.wait(1400);
      } },
    { id: "table", icon: "copy", name: "A table it cannot see into", key: "Ctrl+C", text: "<p>Some programs draw their own tables, and a click there says nothing about rows or columns. Select the table and copy it while you record: BDX keeps the headings and how many rows there were, and no cell.</p>",
      async run(t) {
        await t.click(".drawn-table", 0.4, 0.5);
        t.put(".drawn-table", "chosen");
        await t.keys("Ctrl", "C");
        t.add('[data-p="list"]', line("table", "row", "A table: 3 columns, 4 rows", '<em class="pick-one">Order #, Site, Status</em>'));
        t.set('[data-p="count"]', "4");
        await t.wait(1500);
      } },
    { id: "wait", icon: "wait", name: "Wait for something", key: "Ctrl+Alt+W", text: "<p>Point at a message or a spinner, do not click it, and press the keys. Then choose: wait until it shows, wait until it goes away, or check that it is there now.</p>",
      async run(t) {
        await t.to('[data-p="said"]');
        await t.keys("Ctrl", "Alt", "W");
        t.add('[data-p="list"]', waitOne);
        t.set('[data-p="count"]', "4");
        await t.wait(600);
        await t.click('[data-p="until"]');
        t.add('[data-p="app"]', pop('<li>Wait until it shows</li><li data-p="gone">Wait until it goes away</li><li>Check it is showing now</li>', "at-low"));
        await t.wait(1500);
      } },
    { id: "note", icon: "pencil", name: "A note", text: "<p>Says why you did it, for whoever reads the bot later. It becomes a comment in the code. Notes are checked like everything else: one that looks like it holds a name or a number is refused.</p>",
      async run(t) {
        t.put('[data-c="open"]', "over");
        await t.click('[data-c="open"] [data-p="cnote"]');
        const note = t.find('[data-c="open"] > span');
        note.insertAdjacentHTML("beforeend", '<em class="ask editing" data-p="note"></em>');
        await t.type('[data-p="note"]', "Opens the page of the order", 38);
        await t.keys("Enter");
        t.off('[data-p="note"]', "editing");
        await t.wait(900);
      } },
    { id: "copy", icon: "copy", name: "Copy one capture", text: "<p>Copies just this one in plain words, with how it is found.</p>",
      async run(t) {
        t.put('[data-c="search"]', "over");
        await t.click('[data-c="search"] [data-p="ccopy"]');
        t.add('[data-p="app"]', '<div class="toast low">Copied</div>');
        await t.wait(1300);
      } },
    { id: "drop", icon: "close", name: "Remove one capture", text: "<p>Takes it out of the list, and out of what the bot will do.</p>",
      async run(t) {
        t.put('[data-c="search"]', "over");
        await t.click('[data-c="search"] [data-p="cdrop"]');
        t.put('[data-c="search"]', "leaving");
        await t.wait(400);
        t.find('[data-c="search"]').remove();
        t.set('[data-p="count"]', "2");
        await t.wait(1100);
      } },
    { id: "about", icon: "steps", name: "About a step", text: "<p>The pencil on a step’s line says what that part of the job is for. The words go into the bot too.</p>",
      async run(t) {
        t.put(".step", "over");
        await t.click('[data-p="stepnote"]');
        t.find(".step").insertAdjacentHTML("beforeend", '<em class="ask editing" data-p="note"></em>');
        await t.type('[data-p="note"]', "Find the order and open it", 42);
        await t.keys("Enter");
        t.off('[data-p="note"]', "editing");
        await t.wait(900);
      } },
    { id: "nostep", icon: "bin", name: "Delete a step", text: "<p>Press the bin on the step’s line, and once more to be sure. Its captures go with it; a copy stays in the recording’s removed.json.</p>",
      async run(t) {
        t.put(".step", "over");
        await t.click('[data-p="stepbin"]');
        t.put('[data-p="stepbin"]', "sure");
        await t.wait(700);
        await t.click('[data-p="stepbin"]');
        t.set('[data-p="list"]', "");
        t.set('[data-p="count"]', "0");
        await t.wait(1100);
      } },
  ],
};
