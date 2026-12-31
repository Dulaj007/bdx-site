// The snip tool: the bar that leads through it, the panel that saves it, and the editor that blacks out.
import { icon } from "../../shared/icons.js";
import { program } from "./parts.js";

const desk = program(`<div class="menuline"><span>File</span><span>View</span></div><div class="painted"><span class="art art-1"></span><span class="art art-2" data-art="2"></span><span class="art art-3"></span></div><div class="grey"><u></u><u></u><u></u></div>`);
const bar = (head, line, side) => `<div class="snipbar" data-p="bar"><div class="snipways">${["picture", "words", "beside", "screen", "change", "colour"].map((n) => `<span class="${n === "picture" ? "on" : ""}">${icon(n)}</span>`).join("")}<em></em><i data-p="sclose">${icon("close")}</i></div>
  <div class="snipask"><div><b data-p="head">${head}</b><small data-p="line">${line}</small></div><i data-p="sback">${icon("back")}</i>${side}</div></div>`;
const WINDOW = bar("Click the window it is in", "The bot finds it there again.", '<s data-p="whole">Whole screen</s>');
const BOX = bar("Draw a box around it", "Keep it tight.", "");
const POINT = bar("Click where the bot should click", "Usually its middle.", '<s data-p="middle">Use the middle</s>');
const AREA = bar("Where should the bot look?", "Near where it was, or drag another area.", '<s class="main" data-p="next">Next</s>');
const panel = (more = "") => `<div class="snippanel" data-p="panel"><b>Name it and save</b><div class="thumb"><span class="art art-2"></span></div>
  <label>Then the bot</label><div class="acts"><s class="on" data-p="a1">Click</s><s data-p="a2">Double-click</s><s data-p="a3">Right-click</s><s data-p="a4">Type</s></div>
  <label>Name</label><span class="field" data-p="sname"></span><p class="tickline" data-p="looked"><u></u>I looked at the picture: nothing personal in it</p>
  <p class="moreline" data-p="moreopt">${icon("more")}More options</p>${more}<p class="row"><s class="quiet">Back</s><s class="main" data-p="ssave">Save</s></p></div>`;
const black = `<div class="blackout" data-p="panel"><header><b>Black out what is personal</b><em></em><i data-p="rundo">${icon("back")}</i><i data-p="rclear">${icon("bin")}</i></header>
  <div class="area" data-p="area"><span class="art art-2"></span><p><u></u><u></u></p><p class="who" data-p="who">A. Someone</p><p data-p="num" class="who two">Ref 0000-00</p></div>
  <p class="tickline" data-p="looked"><u></u>I looked: every personal detail is black</p><p class="row"><s class="quiet">Back</s><s class="main" data-p="both">Save both</s></p></div>`;

const boxed = '<i class="frame fixed" style="left:123px;top:184px;width:70px;height:70px"></i>';
const START = {
  start: () => desk,
  window: () => desk + WINDOW,
  whole: () => desk + WINDOW,
  box: () => desk + BOX,
  undo: () => desk + boxed + POINT,
  middle: () => desk + boxed + POINT,
  next: () => desk + boxed + AREA,
  close: () => desk + WINDOW,
  black: () => black,
  blackundo: () => black,
};
const head = (t, words, line) => { t.set('[data-p="head"]', words); t.set('[data-p="line"]', line); };

export const snip = {
  id: "snip",
  size: [640, 440],
  stage: (item) => `<div class="show-scene snipscene ${item.id === "start" ? "" : "frozen"}">${(START[item.id] ?? (() => desk + boxed + panel()))()}</div>`,
  items: [
    { id: "start", icon: "picture", name: "Snip", key: "Ctrl+Alt+S", text: "<p>Pick one of the image ways while you record, then press <b>Snip</b>. BDX hides, and the screen stands still so you can mark things calmly.</p>",
      async run(t) {
        await t.keys("Ctrl", "Alt", "S");
        t.put(".show-scene", "frozen");
        t.add(".show-scene", WINDOW);
        await t.wait(1500);
      } },
    { id: "window", icon: "desktop", name: "The window", text: "<p>Click the window the thing is in. The bot looks there, wherever that window stands on another day.</p>",
      async run(t) {
        await t.to('[data-p="prog"]', 0.7, 0.8);
        const frame = await t.frame('[data-p="prog"]', "hover", 0);
        await t.click('[data-p="prog"]', 0.7, 0.8);
        frame.classList.add("taken");
        head(t, "Draw a box around it", "Keep it tight.");
        t.find('[data-p="whole"]').remove();
        await t.wait(1200);
      } },
    { id: "whole", icon: "fit", name: "Whole screen", text: "<p>For something that is in no window of its own. The bot then looks over the whole screen, which takes a little longer.</p>",
      async run(t) {
        await t.click('[data-p="whole"]');
        t.find('[data-p="whole"]').remove();
        await t.frame(".show-scene", "hover taken", -5);
        head(t, "Draw a box around it", "Keep it tight.");
        await t.wait(1100);
      } },
    { id: "box", icon: "picture", name: "The box", text: "<p>Drag a box around what the bot should look for. Small and tight works best: the button, not what is around it.</p>",
      async run(t) {
        await t.frame('[data-art="2"]');
        head(t, "Click where the bot should click", "Usually its middle.");
        await t.wait(500);
        await t.click('[data-art="2"]');
        await t.wait(900);
      } },
    { id: "undo", icon: "back", name: "Undo a mark", key: "Backspace", text: "<p>Takes back the last thing you marked, one at a time.</p>",
      async run(t) {
        await t.click('[data-p="sback"]');
        t.find(".fixed").remove();
        head(t, "Draw a box around it", "Keep it tight.");
        t.find('[data-p="middle"]').remove();
        await t.wait(1300);
      } },
    { id: "middle", icon: "dot", name: "Use the middle", text: "<p>Saves you a click when the middle of the box is where to press.</p>",
      async run(t) {
        await t.click('[data-p="middle"]');
        await t.press('[data-art="2"]');
        head(t, "Where should the bot look?", "Near where it was, or drag another area.");
        await t.wait(1100);
      } },
    { id: "next", icon: "open", name: "Where to look, and Next", text: "<p>BDX suggests the area around the box. Drag another one if the thing moves about, then press <b>Next</b>.</p>",
      async run(t) {
        await t.frame(".painted", "eye", 4);
        await t.wait(500);
        await t.click('[data-p="next"]');
        t.find('[data-p="bar"]').remove();
        t.clear();
        t.add(".show-scene", panel());
        await t.wait(1200);
      } },
    { id: "action", icon: "click", name: "What the bot does", text: "<p>Click, double-click, right-click, or type into it. For something that only has to be there: check that it shows, or wait for it.</p>",
      async run(t) {
        for (const [on, off] of [["a2", "a1"], ["a3", "a2"], ["a4", "a3"], ["a1", "a4"]]) {
          await t.click(`[data-p="${on}"]`);
          t.off(`[data-p="${off}"]`, "on");
          t.put(`[data-p="${on}"]`, "on");
          await t.wait(260);
        }
      } },
    { id: "name", icon: "name", name: "Name, look, save", text: "<p>Give it a name you will know again. Windows reads the picture first, and BDX refuses one with something private in it. You tick that you looked at it too, then press <b>Save</b>.</p>",
      async run(t) {
        await t.click('[data-p="sname"]');
        await t.type('[data-p="sname"]', "Truck button");
        await t.click('[data-p="looked"]');
        t.put('[data-p="looked"]', "ticked");
        await t.click('[data-p="ssave"]');
        t.find('[data-p="panel"]').remove();
        t.off(".show-scene", "frozen");
        t.clear();
        t.add(".show-scene", '<div class="toast mid">Kept: Clicked the picture “Truck button”</div>');
        await t.wait(1400);
      } },
    { id: "more", icon: "more", name: "More options", text: "<p>What you rarely need: how alike a thing must be to count, a comment, and a picture of the area around it for people who read the recording later.</p>",
      async run(t) {
        await t.click('[data-p="moreopt"]');
        t.find('[data-p="moreopt"]').insertAdjacentHTML("afterend", '<div class="came"><label>How alike</label><span class="slide wide" data-p="alike"><u></u></span><p class="tickline" data-p="around"><u></u>Also keep a picture of the area around it</p></div>');
        t.put('[data-p="panel"]', "long");
        await t.wait(700);
        await t.click('[data-p="around"]');
        t.put('[data-p="around"]', "ticked");
        t.set('[data-p="ssave"]', "Next: black out");
        await t.wait(1200);
      } },
    { id: "black", icon: "stop", name: "Black out", text: "<p>Only when you keep a picture of the area. Lines that look personal are black already. Drag to add a black box, click a box to take it away.</p>",
      async run(t) {
        t.put('[data-p="num"]', "inked");
        await t.wait(700);
        t.say("One line was blacked out by BDX. You add the other.");
        await t.frame('[data-p="who"]', "mark", 2);
        t.clear();
        t.put('[data-p="who"]', "inked");
        await t.click('[data-p="looked"]');
        t.put('[data-p="looked"]', "ticked");
        await t.click('[data-p="both"]');
        await t.wait(900);
      } },
    { id: "blackundo", icon: "back", name: "Undo and clear the boxes", key: "Ctrl+Z", text: "<p>The arrow takes back the last box you drew, and the bin takes all of them away. Before anything is saved, BDX reads the picture again, and blacks out what it can still read as personal.</p>",
      async run(t) {
        t.put('[data-p="num"]', "inked");
        t.put('[data-p="who"]', "inked");
        await t.wait(500);
        await t.click('[data-p="rundo"]');
        t.off('[data-p="who"]', "inked");
        await t.wait(800);
        await t.click('[data-p="rclear"]');
        t.off('[data-p="num"]', "inked");
        await t.wait(1100);
      } },
    { id: "close", icon: "close", name: "Close", key: "Esc", text: "<p>Leaves the snip tool and keeps nothing.</p>",
      async run(t) {
        await t.click('[data-p="sclose"]');
        t.find('[data-p="bar"]').remove();
        t.off(".show-scene", "frozen");
        await t.wait(1200);
      } },
  ],
};
