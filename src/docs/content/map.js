// The flow map: looking around, the buttons at the top, and changing the order of the cards.
import { icon } from "../../shared/icons.js";

const [W, H] = [144, 48];
const HOME = { user: [40, 132], pass: [208, 132], sign: [376, 132], order: [40, 304], search: [208, 304], open: [376, 304], clear: [544, 304] };
const CARDS = [["user", "type", 'Typed into "User name"'], ["pass", "type", 'Typed into "Password"'], ["sign", "click", 'Clicked "Sign in"'],
  ["order", "type", 'Typed into "Order number"'], ["search", "click", 'Clicked "Search"'], ["open", "click", 'Clicked "Open"<em>by Order #</em>'], ["clear", "click", 'Clicked "Clear"']];
const ARROWS = ["user-pass", "pass-sign", "sign-order", "order-search", "search-open", "open-clear"];
const without = (...names) => ARROWS.filter((name) => !names.includes(name));

/** An arrow from one card to the next: straight in a row, bent when the next one is higher or lower, around the left when it is on the next line. */
function arrow([ax, ay], [bx, by]) {
  const [x1, y1, x2, y2] = [ax + W, ay + H / 2, bx - 3, by + H / 2];
  if (Math.abs(y1 - y2) < 3 && x2 > x1) return `M${x1} ${y1}H${x2}`;
  if (x2 > x1 + 12) return `M${x1} ${y1}C${x1 + 40} ${y1} ${x2 - 40} ${y2} ${x2} ${y2}`;
  const [right, left, between] = [x1 + 16, x2 - 18, y2 > y1 ? ay + H + 26 : ay - 26];
  return `M${x1} ${y1}H${right - 8}Q${right} ${y1} ${right} ${y1 + 8}V${between - 8}Q${right} ${between} ${right - 8} ${between}H${left + 8}Q${left} ${between} ${left} ${between + 8}V${y2 - 8}Q${left} ${y2} ${left + 8} ${y2}H${x2}`;
}
const wires = (names, at = HOME) => names.map((name) => {
  const d = arrow(...name.split("-").map((id) => at[id]));
  return `<path class="wire" data-e="${name}" d="${d}"/><path class="light" d="${d}"/>`;
}).join("");
const amber = '<path class="wire amber" d="M280 352C280 392 616 392 616 356"/>';

const drawing = (kind) => `<div class="scr" data-scr="${kind}"><small>${kind === "in" ? "Sign in" : "Orders"}</small><div>${kind === "in" ? '<u class="t"></u><u class="b hit"></u><u class="b"></u><u class="k"></u>' : '<u class="t"></u><u class="b hit"></u><u class="k"></u><u class="g"></u>'}</div></div>`;

function flow({ at = HOME, arrows = ARROWS, dirty = false, view = "", more = "", names = "" } = {}) {
  const cards = CARDS.map(([id, kind, words], n) => `<div class="card" data-card="${id}" style="left:${at[id][0]}px;top:${at[id][1]}px">${id === "user" ? drawing("in") : ""}${id === "order" ? drawing("list") : ""}
    <span>${icon(kind)}</span><b>${words}</b><small>${n + 1}</small><i class="blue"></i><i class="amber"></i></div>`).join("");
  return `<div class="flow ${dirty ? "dirty" : ""} ${names}" data-p="flow"><div class="plane" data-p="plane" style="${view}"><div class="ground" data-p="ground"></div>
      <div class="zone" style="left:24px;top:112px;width:506px;height:86px"><b>Sign in<small>3</small></b></div><div class="zone" data-p="zone" style="left:24px;top:284px;width:674px;height:88px"><b>Look up an order<small>4</small></b></div>
      <svg class="wires" viewBox="0 0 720 460"><defs><marker id="tip" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path d="M3 2l6 4-6 4"/></marker><marker id="tipAmber" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path d="M3 2l6 4-6 4"/></marker><marker id="tipLoop" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path d="M3 2l6 4-6 4"/></marker></defs><g data-p="wires">${wires(arrows, at)}</g></svg>${cards}</div>
    <div class="flow-top"><b>Look up orders</b><small>7 cards · 2 steps</small><em></em><small class="unsaved">Unsaved</small>
      <i data-p="mtour">${icon("help")}</i><i data-p="mclock">${icon("clock")}</i><i data-p="mundo" class="needs">${icon("back")}</i><i data-p="mcode">${icon("build")}</i><i data-p="msave" class="needs">${icon("disk")}</i></div>
    <div class="dock"><i data-p="fly">${icon("fly")}</i><i data-p="screens" class="on">${icon("desktop")}</i><em></em><i data-p="tilt">${icon("tilt")}</i><i data-p="fit">${icon("fit")}</i><i data-p="less">${icon("minus")}</i><i data-p="moreb">${icon("plus")}</i></div>${more}</div>`;
}

const near = ([x, y], scale) => `transform:translate(${360 - (x + W / 2) * scale}px,${236 - (y + H / 2) * scale}px) scale(${scale})`;
const look = (t, style) => { t.find('[data-p="plane"]').style.cssText = style; };
const toast = (t, words) => { t.find('[data-p="flow"]').querySelectorAll(".toast").forEach((e) => e.remove()); return t.add('[data-p="flow"]', `<div class="toast high">${words}</div>`); };
const dirty = (t, yes = true) => t.find('[data-p="flow"]').classList.toggle("dirty", yes);
const box = (inside) => `<div class="ask-box" data-p="box"><div>${inside}</div></div>`;
const pick = (words, id = "") => `<span class="picker"${id ? ` data-p="${id}"` : ""}>${words}</span>`;

const panel = (skipped = false) => `<div class="panel" data-p="panel"><header><small>6 · Look up an order</small><em></em><i data-p="ploop" data-since="0.2.14">${icon("loop")}</i><i data-p="pbranch">${icon("branch")}</i><i data-p="punlink">${icon("unlink")}</i><i data-p="pskip" class="${skipped ? "on" : ""}">${icon("skip")}</i><i data-p="pclose">${icon("close")}</i></header>
  <b>Clicked "Open"</b><div class="big-scr">${drawing("list")}</div><label>How Play finds this row</label>${pick("Order # is the value you give", "rowrule")}</div>`;
const SELECTED = '[data-card="open"]';

const MOVED = { ...HOME, search: [376, 304], open: [208, 304] };
const MOVED_ARROWS = ["user-pass", "pass-sign", "sign-order", "order-open", "open-search", "search-clear"];
const START = {
  fit: () => flow({ view: near(HOME.open, 2.1) }),
  clock: () => flow({ at: MOVED, arrows: MOVED_ARROWS }),
  undo: () => flow({ arrows: without("search-open", "open-clear"), dirty: true }),
  save: () => flow({ dirty: true }),
  problem: () => flow({ arrows: without("search-open"), dirty: true }),
  join: () => flow({ arrows: without("open-clear"), dirty: true }),
  skip: () => flow({ more: panel(), names: "chosen" }),
  unlink: () => flow({ more: panel(), names: "chosen" }),
};

export const map = {
  id: "map",
  size: [720, 460],
  stage: (item) => `<div class="show-scene">${(START[item.id] ?? flow)()}</div>`,
  items: [
    { id: "around", icon: "hand", name: "Move, zoom and turn", text: "<p>Drag the floor to move the map, and use the wheel to zoom. Drag with the right mouse button to turn it.</p>",
      async run(t) {
        await t.drag('[data-p="ground"]', 0.82, 0.28, [-90, 60], (k) => look(t, `transition:none;transform:translate(${-90 * k}px,${60 * k}px)`));
        t.say("The wheel zooms.");
        look(t, "transform:translate(-190px,-60px) scale(1.45)");
        await t.wait(1000);
        t.say("The right button turns.");
        look(t, "transform:perspective(1100px) rotateX(38deg) rotateZ(-14deg)");
        t.put('[data-p="flow"]', "tilted");
        await t.wait(1500);
      } },
    { id: "fly", icon: "fly", name: "Fly through", text: "<p>Travels along the cards in the order the bot will follow. A quick way to check that it reads right.</p>",
      async run(t) {
        await t.click('[data-p="fly"]');
        t.put('[data-p="fly"]', "on");
        t.hand(false);
        for (const [id] of CARDS) {
          look(t, near(HOME[id], 1.9));
          t.put(`[data-card="${id}"]`, "lit");
          await t.wait(760);
          t.off(`[data-card="${id}"]`, "lit");
        }
        look(t, "");
        t.off('[data-p="fly"]', "on");
        await t.wait(600);
      } },
    { id: "screens", icon: "desktop", name: "Screens", text: "<p>Hides the drawings of the screens, and shows them again. Each stands on the card where the job came to that screen, with the spot you clicked in amber.</p>",
      async run(t) {
        await t.click('[data-p="screens"]');
        t.put('[data-p="flow"]', "bare");
        t.off('[data-p="screens"]', "on");
        await t.wait(1300);
        await t.click('[data-p="screens"]');
        t.off('[data-p="flow"]', "bare");
        t.put('[data-p="screens"]', "on");
        await t.wait(900);
      } },
    { id: "tilt", icon: "tilt", name: "Tilt", key: "T", text: "<p>Looks at the map from the side, and back.</p>",
      async run(t) {
        await t.click('[data-p="tilt"]');
        t.put('[data-p="tilt"]', "on");
        t.put('[data-p="flow"]', "tilted");
        look(t, "transform:perspective(1100px) rotateX(46deg) rotateZ(-9deg)");
        await t.wait(1900);
        await t.keys("T");
        look(t, "");
        t.off('[data-p="flow"]', "tilted");
        t.off('[data-p="tilt"]', "on");
        await t.wait(500);
      } },
    { id: "fit", icon: "fit", name: "Show all", key: "F", text: "<p>Brings every card back into view.</p>",
      async run(t) {
        await t.click('[data-p="fit"]');
        look(t, "");
        await t.wait(1300);
      } },
    { id: "zoom", icon: "zoom", name: "Zoom out and in", text: "<p>The minus and the plus do what the wheel does.</p>",
      async run(t) {
        await t.click('[data-p="moreb"]');
        look(t, "transform:translate(-130px,-85px) scale(1.36)");
        await t.click('[data-p="moreb"]');
        look(t, "transform:translate(-290px,-190px) scale(1.8)");
        await t.wait(600);
        await t.click('[data-p="less"]');
        look(t, "transform:translate(-130px,-85px) scale(1.36)");
        await t.click('[data-p="less"]');
        look(t, "");
        await t.wait(600);
      } },
    { id: "tour", icon: "help", name: "Tour", text: "<p>Shows you around the map in a few short cards.</p>",
      async run(t) {
        await t.click('[data-p="mtour"]');
        t.add('[data-p="flow"]', '<div class="bubble on-map"><b>The flow map</b><p>Each card is something you did. A bot follows the arrows.</p><p class="row"><small>1 of 6</small><s>Next</s></p></div>');
        await t.wait(1900);
      } },
    { id: "clock", icon: "clock", name: "Back to the recorded order", text: "<p>Puts every card and arrow back as you recorded them. Press Save to keep it.</p>",
      async run(t) {
        await t.click('[data-p="mclock"]');
        t.set('[data-p="wires"]', "");
        for (const id of ["search", "open"]) t.find(`[data-card="${id}"]`).style.left = `${HOME[id][0]}px`;
        await t.wait(500);
        t.set('[data-p="wires"]', wires(ARROWS));
        dirty(t);
        toast(t, "Back to the recorded order. Save to keep it.");
        await t.wait(1400);
      } },
    { id: "undo", icon: "back", name: "Undo", text: "<p>Forgets what you changed since the last save.</p>",
      async run(t) {
        await t.click('[data-p="mundo"]');
        t.set('[data-p="wires"]', wires(ARROWS));
        dirty(t, false);
        toast(t, "Back to the last save.");
        await t.wait(1400);
      } },
    { id: "code", icon: "build", name: "Build the bot", text: "<p>The same as Build in BDX’s window: writes the Python for this flow.</p>",
      async run(t) {
        await t.click('[data-p="mcode"]');
        t.add('[data-p="flow"]', `<div class="files"><div class="prog-bar"><b>bot</b><span>&#x2715;</span></div><ul><li>${icon("report")}main.py</li><li>${icon("folder")}tasks</li><li>${icon("report")}locators.toml</li></ul></div>`);
        await t.wait(1800);
      } },
    { id: "save", icon: "save", name: "Save", key: "Ctrl+S", text: "<p>Keeps the flow. It lights up when there is something to save; until then nothing changes for Play or the bot.</p>",
      async run(t) {
        await t.click('[data-p="msave"]');
        dirty(t, false);
        toast(t, "Saved. Play follows this order now.");
        await t.wait(1500);
      } },
    { id: "problem", icon: "weak", name: "Not saved yet", text: "<p>BDX checks the flow before it saves. A card that nothing leads to turns red, and a note says how to put it right.</p>",
      async run(t) {
        await t.click('[data-p="msave"]');
        t.put('[data-card="open"]', "wrong");
        t.add('[data-p="flow"]', `<div class="problems" data-p="problems"><b>${icon("weak")}Not saved yet</b><p>Nothing leads to card 6. Join it to the card before it, or skip it.</p></div>`);
        await t.wait(1500);
        await t.pull('[data-card="search"] .blue', '[data-card="open"]', "");
        t.set('[data-p="wires"]', wires(ARROWS));
        t.off('[data-card="open"]', "wrong");
        t.find('[data-p="problems"]').remove();
        await t.click('[data-p="msave"]');
        dirty(t, false);
        toast(t, "Saved. Play follows this order now.");
        await t.wait(1000);
      } },
    { id: "move", icon: "fit", name: "Move a card", text: "<p>Drag it where you like. This only changes how the map looks; the arrows decide the order.</p>",
      async run(t) {
        const card = t.find('[data-card="sign"]');
        card.classList.add("held");
        await t.drag('[data-card="sign"]', 0.5, 0.5, [150, 18], (k) => {
          const at = [HOME.sign[0] + 150 * k, HOME.sign[1] + 18 * k];
          [card.style.left, card.style.top] = [`${at[0]}px`, `${at[1]}px`];
          t.set('[data-p="wires"]', wires(ARROWS, { ...HOME, sign: at }));
        });
        card.classList.remove("held");
        dirty(t);
        await t.wait(1000);
      } },
    { id: "join", icon: "dot", name: "Join two cards", text: "<p>Drag from the blue dot of a card to the card that comes next.</p>",
      async run(t) {
        await t.pull('[data-card="open"] .blue', '[data-card="clear"]', "");
        t.set('[data-p="wires"]', wires(ARROWS));
        dirty(t);
        await t.wait(1300);
      } },
    { id: "cut", icon: "unlink", name: "Remove an arrow", text: "<p>Click the arrow. Changed your mind? Press Undo, or join the cards again.</p>",
      async run(t) {
        await t.to('[data-e="search-open"]');
        t.put('[data-e="search-open"]', "hot");
        await t.wait(400);
        await t.click('[data-e="search-open"]');
        t.set('[data-p="wires"]', wires(without("search-open")));
        dirty(t);
        toast(t, "Arrow removed.");
        await t.wait(1300);
      } },
    { id: "loop", icon: "loop", name: "Do a part again", key: "L", since: "0.2.14", text: "<p>For work that comes in rows: sign in once, then look up one order after another. Drag the blue dot of the part’s last card back to its first card, and say how many times. The bot gets a real loop, with comments that say where your own list goes.</p><p class=\"show-list-more\">Let the part end where it began, for example with Clear or Back, so the next round can start.</p>",
      async run(t) {
        const PART = ["order", "search", "open", "clear"];
        PART.forEach((id) => t.put(`[data-card="${id}"]`, "again"));
        await t.pull('[data-card="clear"] .blue', '[data-card="order"]', "violet");
        t.add('[data-p="flow"]', box(`<b>Do a part again</b><p>One part is done several times, the rest once.</p><p class="ask-line">From ${pick('4. Typed into "Order number"')}</p><p class="ask-line">To ${pick('7. Clicked "Clear"')}</p><p class="ask-line">Do it <span class="count"><i>−</i><b data-p="times">2</b><i data-p="again">+</i></span> times, once for each <span class="picker plain" data-p="each"></span></p><p class="row"><s class="quiet">Cancel</s><s class="main" data-p="add">Add</s></p>`));
        await t.click('[data-p="again"]');
        t.set('[data-p="times"]', "3");
        await t.click('[data-p="each"]');
        await t.type('[data-p="each"]', "order");
        await t.click('[data-p="add"]');
        t.find('[data-p="box"]').remove();
        PART.forEach((id) => t.off(`[data-card="${id}"]`, "again"));
        t.find('[data-p="zone"]').insertAdjacentHTML("afterend", '<div class="band came"></div>');
        t.set('[data-p="wires"]', `${wires(ARROWS)}<path class="wire violet" d="M652 353V370Q650 378 642 378H78Q70 378 70 370V357"/>`);
        t.add('[data-p="plane"]', `<div class="often">${icon("loop")}3 times</div>`);
        dirty(t);
        await t.wait(1700);
      } },
    { id: "branch", icon: "branch", name: "If something shows up", key: "B", text: "<p>For surprises, such as a message that only shows sometimes. Drag the amber dot under a card to the card to go to then, and fill in the sentence. When it does not show up, the bot goes on as usual.</p>",
      async run(t) {
        t.put('[data-card="search"]', "chosen-card");
        await t.pull('[data-card="search"] .amber', '[data-card="clear"]', "amber");
        t.add('[data-p="flow"]', box(`<b>If something shows up</b><p>After Clicked "Search"</p><p class="ask-line">Look for ${pick('the words "No orders found"', "for")}</p><p class="ask-line">If it ${pick("shows up")} within ${pick("5", "")} s</p><p class="ask-line">Go to ${pick('7. Clicked "Clear"')}</p><p class="ask-line">At most ${pick("3")} times</p><p class="says"><b>It shows up</b> goes to Clear<br><b>It does not</b> goes on to Open</p><p class="row"><s class="quiet">Cancel</s><s class="main" data-p="add">Add</s></p>`));
        await t.wait(1900);
        await t.click('[data-p="add"]');
        t.find('[data-p="box"]').remove();
        t.set('[data-p="wires"]', wires(ARROWS) + amber);
        t.off('[data-card="search"]', "chosen-card");
        dirty(t);
        toast(t, "Added. If it does not happen, the bot goes on as usual.");
        await t.wait(1700);
      } },
    { id: "panel", icon: "zoom", name: "Click a card", key: "Esc", text: "<p>Opens its panel, with the screen it was on drawn larger. For a table row this is also where you change how the row is found. Esc, or the cross, closes it.</p>",
      async run(t) {
        await t.click(SELECTED);
        t.put('[data-p="flow"]', "chosen");
        t.add('[data-p="flow"]', panel());
        await t.wait(900);
        await t.click('[data-p="rowrule"]');
        t.add('[data-p="panel"]', '<div class="pop on-panel"><li>Order # is the value you give</li><li data-p="first">The first row</li><li>The last row</li></div>');
        await t.wait(400);
        await t.click('[data-p="first"]');
        t.find(".pop").remove();
        t.set('[data-p="rowrule"]', "The first row");
        toast(t, "Changed how Play finds this row.");
        await t.wait(1300);
      } },
    { id: "skip", icon: "skip", name: "Skip a card", key: "S", text: "<p>The card stays on the map, and Play and the bot leave it out. Press it again to keep the card.</p>",
      async run(t) {
        await t.click('[data-p="pskip"]');
        t.put('[data-p="pskip"]', "on");
        t.put(SELECTED, "skipped");
        dirty(t);
        toast(t, "Skipped. A bot leaves it out.");
        await t.wait(1500);
      } },
    { id: "unlink", icon: "unlink", name: "Remove its arrows", text: "<p>Takes the card out of the flow, so you can join it somewhere else.</p>",
      async run(t) {
        await t.click('[data-p="punlink"]');
        t.set('[data-p="wires"]', wires(without("search-open", "open-clear")));
        dirty(t);
        toast(t, "Its arrows are gone.");
        await t.wait(1500);
      } },
    { id: "menu", icon: "more", name: "Right-click a card", text: "<p>The same choices in one menu, and two more: go closer to the card, or move it to another step.</p>",
      async run(t) {
        await t.click(SELECTED);
        t.add('[data-p="flow"]', `<div class="pop on-card"><li>If something shows up</li><li>Skip</li><li>Remove its arrows</li><li>Go closer</li><li data-p="moveto">Move to Sign in</li></div>`);
        await t.wait(900);
        await t.to('[data-p="moveto"]');
        await t.wait(1200);
      } },
  ],
};
