// The seven ways to capture. Each demo has two halves: what you show BDX, and how the bot finds it again when the screen has changed.
import { cap, mini, player, program, search, site, table } from "./parts.js";

const YOU = "You, while recording";
const BOT = "The bot, another day";

/** You choose the way and press Snip: the screen stands still. */
async function snip(t, way) {
  t.say(YOU);
  await t.wait(500);
  await t.click(`[data-way="${way}"]`);
  t.put(`[data-way="${way}"]`, "on");
  t.off('[data-way="click"]', "on");
  t.set('[data-p="miniway"]', `<b>${way[0].toUpperCase() + way.slice(1)}</b><s data-p="snip">Snip</s>`);
  await t.wait(250);
  await t.click('[data-p="snip"]');
  t.put(".show-scene", "frozen");
  await t.wait(350);
}

async function kept(t, kind, words) {
  t.clear();
  t.off(".show-scene", "frozen");
  t.add('[data-p="list"]', cap(kind, words));
  await t.wait(1300);
}

/** Another day: the same window, but not the same. */
async function later(t, html, doing, done = 1) {
  t.clear();
  t.hand(false);
  t.put(".show-scene", "gone");
  await t.wait(380);
  t.set(".show-scene", html + player(doing, done));
  t.off(".show-scene", "gone");
  t.say(BOT);
  await t.wait(800);
}

const scene = (inside) => `<div class="show-scene">${inside}</div>`;
const paint = (order) => `<div class="menuline"><span>File</span><span>View</span></div><div class="painted">${order.map((n) => `<span class="art art-${n}" data-art="${n}"></span>`).join("")}</div><div class="grey"><u></u><u></u><u></u><u></u></div>`;

const STAGES = {
  click: site(`<h5>Orders</h5>${search}${table()}`) + mini(),
  picture: program(paint([1, 2, 3])) + mini(),
  words: program(`<div class="remote"><p>Main menu</p><p>1  Stock list</p><p data-p="line">2  <b data-p="words">Open orders</b></p><p>3  Reports</p></div>`, "Remote desktop") + mini(),
  beside: program(`<div class="rows"><p><span>Name</span><i></i></p><p><span data-p="label">Reference</span><i data-p="place"></i></p><p><span>Note</span><i></i></p></div>`) + mini(),
  screen: program(`<h5 data-p="title">Release orders</h5><div class="grey"><u></u><u></u><u></u></div><span class="btn" data-p="go">Release</span>`) + mini(),
  change: site(`<h5>Reports</h5><span class="btn" data-p="make">Make report</span><div class="result" data-p="result"><span class="spin"></span></div>`) + mini(),
  colour: program(`<h5>Loading dock</h5><div class="lamp-line"><span class="lamp green" data-p="lamp"></span><span>Gate 4</span></div><span class="btn" data-p="go">Release</span>`) + mini(),
};

export const ways = {
  id: "ways",
  size: [600, 420],
  stage: (item) => scene(STAGES[item.id]),
  items: [
    {
      id: "click", icon: "click", name: "Click",
      text: "<p>Always on, and there is nothing to press. Work as usual: clicks, double-clicks, right-clicks, drags, lists, ticks, menus and shortcuts are captured. The bot finds a thing by its name first, then by the words on it, then by where it belongs, such as its row in a table.</p>",
      async run(t) {
        t.say(YOU);
        await t.wait(500);
        await t.click('[data-p="number"]');
        t.put('[data-p="number"]', "focus");
        await t.type('[data-p="number"]', "QX-1004");
        t.add('[data-p="list"]', cap("type", 'Typed into "Order number"'));
        await t.wait(500);
        await t.click('[data-p="search"]');
        t.off('[data-p="number"]', "focus");
        t.add('[data-p="list"]', cap("click", 'Clicked "Search"'));
        await t.wait(1100);
        await later(t, site(`<div class="news">New: the winter prices are here</div><h5>All orders</h5><div class="split"><span class="btn" data-p="search">Search</span><div><label>Order number</label><span class="input" data-p="number"></span></div></div>${table([])}`), 'Typing into "Order number"');
        await t.look('[data-p="site"]', '[data-p="number"]');
        await t.press('[data-p="number"]');
        await t.type('[data-p="number"]', "QX-1004", 25);
        t.clear();
        t.set('[data-p="doing"]', 'Clicking "Search"');
        await t.look('[data-p="site"]', '[data-p="search"]');
        await t.press('[data-p="search"]');
        t.say("The button moved. Its name did not.");
        await t.wait(900);
      },
    },
    {
      id: "picture", icon: "picture", name: "Picture",
      text: "<p>Finds a button or an icon by how it looks. Use it when a click got a ⚠, or when a program draws its own buttons.</p><p>Click the window, draw a tight box around the button, and say where to click. Usually that is its middle.</p>",
      async run(t) {
        await snip(t, "picture");
        await t.frame('[data-art="2"]');
        await t.wait(300);
        await t.click('[data-art="2"]');
        await t.wait(400);
        await kept(t, "picture", 'Clicked the picture "Truck"');
        await later(t, program(paint([3, 1, 4, 2])).replace('class="prog"', 'class="prog moved"'), 'Looking for the picture "Truck"');
        await t.look('[data-p="prog"]', '[data-art="2"]');
        await t.press('[data-art="2"]');
        t.say("Another window size, another order: the same picture.");
        await t.wait(900);
      },
    },
    {
      id: "words", icon: "words", name: "Words",
      text: "<p>Reads the screen, finds the words you choose and clicks them. Use it when the thing to click is only text, as in a menu on a remote desktop.</p><p>Draw a box around the words. BDX reads them, and you click the ones to look for.</p>",
      async run(t) {
        await snip(t, "words");
        await t.frame('[data-p="line"]');
        await t.wait(200);
        await t.click('[data-p="words"]');
        t.put('[data-p="words"]', "chosen");
        await t.wait(600);
        await kept(t, "words", 'Clicked the words "Open orders"');
        await later(t, program('<div class="remote"><p>Main menu</p><p>1  Stock list</p><p>2  Suppliers</p><p>3  Reports</p><p>4  <b data-p="words">Open orders</b></p></div>', "Remote desktop"), 'Reading the screen for "Open orders"');
        await t.look('[data-p="prog"]', '[data-p="words"]');
        await t.press('[data-p="words"]');
        t.say("It reads the menu, so a new line in it does not matter.");
        await t.wait(900);
      },
    },
    {
      id: "beside", icon: "beside", name: "Beside",
      text: "<p>Finds a label, then works in the place next to it. Use it when a box has no name of its own, but always has the same label beside it.</p><p>Draw a box around the label, then click the place next to it. The bot keeps that distance.</p>",
      async run(t) {
        await snip(t, "beside");
        await t.frame('[data-p="label"]');
        await t.wait(200);
        await t.click('[data-p="place"]', 0.3);
        await t.wait(500);
        await kept(t, "beside", 'Typed beside "Reference"');
        await later(t, program('<div class="rows"><p><span>Name</span><i></i></p><p><span>Branch</span><i></i></p><p><span>Phone</span><i></i></p><p><span data-p="label">Reference</span><i data-p="place"></i></p></div>'), 'Looking for "Reference"');
        await t.look('[data-p="prog"]', '[data-p="label"]');
        await t.press('[data-p="place"]', 0.3);
        await t.type('[data-p="place"]', "A-52", 60);
        t.say("Two boxes were added. The label still leads to the right one.");
        await t.wait(900);
      },
    },
    {
      id: "screen", icon: "screen", name: "Screen",
      text: "<p>Checks that the right screen is open before the bot goes on. Use it when the next step must never happen on the wrong screen.</p><p>Click the window, then draw a box around something on it that never changes. Its title works best.</p>",
      async run(t) {
        await snip(t, "screen");
        await t.frame('[data-p="title"]');
        await t.wait(600);
        await kept(t, "screen", 'Checked the screen "Release orders"');
        await later(t, program('<h5 data-p="title">Cancel orders</h5><div class="grey"><u></u><u></u><u></u></div><span class="btn red" data-p="go">Cancel all</span>'), 'Checking the screen "Release orders"');
        const eye = await t.look('[data-p="prog"]', '[data-p="title"]');
        eye.classList.add("wrong");
        t.put('[data-p="player"]', "failed");
        t.set('[data-p="doing"]', "Stopped: another screen is open");
        t.say("Not that screen, so it stops before it presses anything.");
        await t.wait(1600);
      },
    },
    {
      id: "change", icon: "change", name: "Change",
      text: "<p>Waits until a part of the screen changes, or until it stops changing. Use it when a result takes a while, or when a spinner has to finish.</p><p>Draw a box around the part to watch: where the result or the spinner shows.</p>",
      async run(t) {
        await snip(t, "change");
        await t.frame('[data-p="result"]', "mark", 2);
        await t.wait(600);
        await kept(t, "change", "Waited until the result stops changing");
        await later(t, site('<h5>Reports</h5><span class="btn" data-p="make">Make report</span><div class="result" data-p="result"><span class="spin"></span></div>'), "Waiting: it is still changing");
        const eye = await t.look('[data-p="site"]', '[data-p="result"]', 2);
        eye.classList.remove("found");
        await t.wait(1700);
        t.set('[data-p="result"]', '<b>Report is ready</b><span class="btn soft" data-p="get">Open</span>');
        await t.wait(500);
        eye.classList.add("found");
        t.set('[data-p="doing"]', 'Clicking "Open"');
        await t.wait(300);
        await t.press('[data-p="get"]');
        t.say("However long it takes, it goes on when the result stands still.");
        await t.wait(900);
      },
    },
    {
      id: "colour", icon: "colour", name: "Colour",
      text: "<p>Checks for a colour, like a green light that means ready. Use it when a status is shown only by its colour.</p><p>Draw a box inside the colour: only the colour, not what is around it.</p>",
      async run(t) {
        await snip(t, "colour");
        await t.frame('[data-p="lamp"]', "mark", -5);
        await t.wait(600);
        await kept(t, "colour", 'Checked the colour of "Gate 4"');
        await later(t, program('<h5>Loading dock</h5><div class="lamp-line"><span class="lamp green" data-p="lamp"></span><span>Gate 4</span></div><span class="btn" data-p="go">Release</span>'), 'Checking the colour of "Gate 4"');
        await t.look('[data-p="prog"]', '[data-p="lamp"]', 3);
        t.set('[data-p="doing"]', 'Clicking "Release"');
        t.say("Green, so it goes on. Any other colour, and it would stop here.");
        await t.press('[data-p="go"]');
        await t.wait(1200);
      },
    },
  ],
};
