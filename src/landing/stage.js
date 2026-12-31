// The stage: one picture for every position of the page. Everything on it follows the scroll; nothing plays by itself except the light on the map.
import {
  Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene,
  SRGBColorSpace, Texture, Vector3, WebGLRenderer,
} from "three";
import { makeFlow } from "./flow.js";
import { BUILD_STAYS, INSIDE, INSIDE_STAYS, STEP } from "./moments.js";
import { shadow } from "./paint.js";
import { makeSite, theMouse } from "./site.js";
import { at, between, clamp, mix } from "./track.js";
import { BUTTON, DOOR, HEIGHT, makeWindow, WIDTH } from "./window.js";

const FAR = 15;
const LEAN = 0.66;  // how far the window leans back when it comes up at the start and at the end

/** Light as in a photo studio: a big soft box above, one at each side, and a floor that gives a little back. */
function studio(renderer) {
  const room = new Scene();
  room.background = new Color(0x1b1c22);
  const box = (power, w, h, x, y, z) => {
    const light = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(power, power, power), side: 2 }));
    light.position.set(x, y, z);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  box(9, 8, 3.2, 0, 8, 3);
  box(5, 2.2, 9, -9, 1, 3);
  box(7, 1.4, 9, 9, 2, 1);
  box(1.4, 9, 5, 0, -8, 4);
  const maker = new PMREMGenerator(renderer);
  const made = maker.fromScene(room, 0.035).texture;
  maker.dispose();
  return made;
}

const rest = () => new Promise((done) => { if (window.requestIdleCallback) requestIdleCallback(done, { timeout: 400 }); else setTimeout(done, 40); });

export async function makeStage(canvas, pictures, { loops }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0, 0);
  await rest();  // built in parts, so the page can be read and scrolled meanwhile
  const scene = new Scene();
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.95;
  await rest();
  const key = new DirectionalLight(0xffffff, 1.5);
  key.position.set(-4, 7, 9);
  scene.add(key);
  const camera = new PerspectiveCamera(28, 1, 0.5, 60);

  const [ready, s0, s1, s2, s3, s4, bare, orders, order] = (await pictures).map((picture) => {
    const texture = new Texture(picture);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 16;
    texture.needsUpdate = true;
    return texture;
  });
  const bdx = makeWindow([ready, s0, s1, s2, s3, s4], bare);
  await rest();
  const site = makeSite([orders, order]);
  await rest();
  const flow = makeFlow([orders, order], loops);
  const soft = (ink) => new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shadow(ink), transparent: true, depthWrite: false, toneMapped: false }));
  const fall = soft("20,22,32");  // on a light ground: what the window keeps from the light
  const back = soft("150,160,190");  // on a dark one: a little light behind it, so its edge can be seen
  const hand = new Group();  // turns a little with the mouse
  hand.add(bdx.whole);
  const mouse = theMouse();  // the one that presses record
  scene.add(fall, back, hand, mouse, site.whole, flow.whole);

  const bar = document.querySelector(".bar");
  const half = { w: 5, h: 3.7 };  // from the middle to the side and to the top of what is laid out here
  let narrow = false;
  let size = { w: 1, h: 1 };
  let letter = 16;  // one rem, which grows with the page
  const words = { start: 1, map: 1, build: 1, end: 1 };  // where the words of these scenes end, in pixels from the top
  const resize = () => {
    size = { w: window.innerWidth, h: canvas.clientHeight || window.innerHeight };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, size.w < 700 ? 2 : 1.75));
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
    narrow = size.w / size.h < 0.95;
    letter = parseFloat(getComputedStyle(document.documentElement).fontSize);
    half.h = Math.tan((camera.fov * Math.PI) / 360) * FAR;
    // the words stand in a column in the middle of the page, so what stands beside them keeps to that column too, and a little past it
    const column = size.w - 2 * parseFloat(getComputedStyle(bar).paddingLeft);
    half.w = (half.h * Math.min(size.w, column * 1.125)) / size.h;
  };
  resize();
  for (const part of [hand, fall, mouse, site.whole, flow.whole]) {
    await rest();
    await renderer.compileAsync(part, camera, scene);
  }

  const door = new Vector3();
  const seen = new Vector3();
  const from = new Vector3();

  /** The place under the words that end at `from`: in the middle of what is free there, and small enough for it. `up` and `down` are how far a thing of size 1 reaches from its middle. */
  function below(from, wide, up, down) {
    const unit = (2 * half.h) / size.h;
    const [top, low] = [from + 1.4 * letter, size.h - 2 * letter];
    const scale = Math.min(wide, ((low - top) * unit) / (up + down));
    const spare = (low - top) * unit - (up + down) * scale;
    return { scale, y: half.h - top * unit - spare / 2 - up * scale };
  }

  /** Draw the page at a position. `tilt` is how far the mouse is from the middle, -1 to 1. */
  function draw(s, tilt, clock) {
    const unit = (2 * half.h) / size.h;  // one pixel of the page
    const all = Math.min(((size.h - 130) * unit) / HEIGHT, (half.w * 1.74) / WIDTH);  // as big as it goes with all of it on the page
    const beside = narrow ? Math.min((size.h * 0.5 * unit) / HEIGHT, (half.w * 1.5) / WIDTH) : Math.min(all, half.w / 3.5);

    // BDX's window: where, how big, and how it is turned
    const where = at([[0.42, [0, -0.06, 0]], [0.55, [0, -0.06, 0]], [1, [0.4, -0.05, 0.4]], [1.75, [0.38, -0.05, 0.4]], [2.05, [0.755, -0.05, 0]], [2.85, [0.755, -0.05, 0]],
      [3.12, [0.36, -0.05, 0]], [6, [0, 0, 0]]], s);
    const turn = at([[0, [0, 0, 0]], [0.42, [0, 0, 0]], [0.55, [0, 0, 0]], [0.95, [0.05, -0.62, 0.05]], [1.8, [-0.04, 0.42, -0.03]], [2.05, [0, -0.3, 0]], [2.85, [0, -0.24, 0]],
      [3.12, [0.16, -0.72, 0.07]], [3.9, [0.12, -0.6, 0.05]], [6, [0, 0, 0]]], s);
    let scale = beside * at([[0, 1], [1, 0.92], [1.75, 0.92], [2.05, narrow ? 0.62 : 0.63], [2.85, narrow ? 0.62 : 0.63], [3.12, narrow ? 0.9 : 0.78], [3.86, narrow ? 0.92 : 0.8]], s);
    const z = where[2];
    let [x, y] = [where[0] * (narrow ? 0 : half.w), where[1] * half.h];
    let lean = 0;

    // at the start and at the end it leans back and only its top looks out from below
    const ending = s > 5.9;
    const out = ending ? 1 : 1 - between(s, 0.04, 0.42);
    if (narrow && !ending) {
      y += half.h * 0.38 * between(s, 0.6, 1);
      const site2 = between(s, 1.8, 2.05) * (1 - between(s, 2.85, 3.02));  // on a phone it stands at the website's lower corner
      x += half.w * 0.6 * site2;
      y -= half.h * 0.28 * site2;
    }
    if (s < 1) scale = mix(all, scale, between(s, 0.55, 1));
    if (out > 0) {
      lean = -LEAN * out;
      const wide = (clamp(size.w * 0.4, Math.min(size.w * 0.84, 340), 38.75 * letter) * unit) / WIDTH;
      const deep = (HEIGHT / 2) * wide * Math.sin(LEAN);
      const top = (1 - (2 * ((ending ? words.end : words.start) + (narrow ? 26 : 44))) / size.h) * half.h;
      const low = (top * (FAR + deep)) / FAR - (HEIGHT / 2) * wide * Math.cos(LEAN) - (ending ? (7 - s) * 2.3 * half.h : 0);  // at the end it comes up with the page, a little behind the words
      y = mix(y, low, out);
      scale = mix(scale, wide, out);
    }
    if (s > 3 && s < 5) y += (clamp((s - 3 - INSIDE_STAYS) / (1 - INSIDE_STAYS)) * 2) * half.h * 1.02;  // it leaves with its words
    hand.visible = s < 4 || s > 6.02;
    hand.position.set(x, y, z);
    hand.rotation.set(turn[0] + lean + tilt.y * 0.05, turn[1] + tilt.x * 0.09, turn[2]);
    hand.scale.setScalar(scale);
    bdx.turn(turn[1] + tilt.x * 0.09);
    hand.updateMatrixWorld();

    // the mouse that presses the red button
    const press = between(s, 0.485, 0.51) * (1 - between(s, 0.53, 0.56));
    bdx.press(ending ? 0 : press);
    mouse.visible = s > 0.16 && s < 0.9;
    if (mouse.visible) {
      seen.set(BUTTON.x + 0.03, BUTTON.y - 0.02, 0.32 - press * 0.2);
      hand.localToWorld(seen);
      from.set(half.w * (narrow ? 0.9 : 0.62), -half.h * 1.15, 1.5);
      mouse.position.lerpVectors(from, seen, between(s, 0.18, 0.47));
      const gone = between(s, 0.6, 0.88);
      mouse.position.x += gone * half.w * 0.5;
      mouse.position.y -= gone * half.h * 2.2;
      mouse.scale.setScalar(scale * 0.85);
    }

    // the website beside it
    const p = clamp((s - 2) / 0.9);
    const come = between(s, 1.78, 2.06) * (1 - between(s, 2.88, 3.06));
    site.whole.visible = come > 0.001;
    let notes = 0;
    if (site.whole.visible) {
      const fit = narrow ? (half.w * 1.66) / 5.4 : clamp((half.w * 0.86) / 5.4, 0.6, 1.2);
      site.whole.scale.setScalar(fit);
      site.whole.position.set(narrow ? -half.w * 0.08 : half.w * 0.1, (narrow ? half.h * 0.42 : 0) - (1 - come) * half.h * 2.1, narrow ? -0.9 : 0);
      site.whole.rotation.set(-0.12 + tilt.y * 0.03, 0.3 + tilt.x * 0.04, 0.02);
      site.whole.updateMatrixWorld();
      door.set(DOOR.x, DOOR.y, 0.25);
      hand.localToWorld(door);
      site.whole.worldToLocal(door);
      notes = site.at(p, door);
    } else if (s > 2.5) notes = 4;

    bdx.show(s < 0.53 || ending ? 0 : 1 + notes);
    const apart = ending ? 0 : between(s, 2.96, 3.14);
    bdx.apart(apart, [0, 1, 2, 3].map((n) => {
      const mine = INSIDE + n * STEP;
      return between(s, mine - 0.03, mine + 0.02) * (1 - (n < 3 ? between(s, mine + STEP - 0.03, mine + STEP + 0.01) : 0));
    }));

    // the map and the code
    const lay = between(s, 3.92, 4.4);
    const wrote = clamp((s - 4.86) / 0.62);
    flow.whole.visible = s > 3.93 && s < 6.1;
    if (flow.whole.visible) {
      flow.lay(lay, loops ? between(s, 4.45, 4.65) : 0);
      flow.write(wrote, narrow);
      flow.run(clock, between(s, 4.3, 4.45) * (1 - between(s, 4.82, 4.9)));
      const flatten = at([[4, 1], [4.8, 0.72], [5, 0]], s);
      const cards = below(words.map, half.w / (narrow ? 4.9 : 5.8), 2.65, 1.85);
      const files = below(words.build, half.w / (narrow ? 2.2 : 4.72), 1.48, 1.7);
      const turned = between(s, 4.62, 5);
      flow.whole.scale.setScalar(mix(cards.scale, files.scale, turned));
      flow.whole.position.set(half.w * 0.05 * flatten, mix(cards.y, files.y, turned), 0);
      flow.whole.position.y += clamp((s - 5 - BUILD_STAYS) / (1 - BUILD_STAYS)) * half.h * 2;
      flow.floor.rotation.set(-0.86 * flatten, 0, -0.14 * flatten + (s - 4.4) * 0.14);
      flow.whole.rotation.y = tilt.x * 0.05;
    }

    // what is behind the window: its shadow on a light ground, a little light on a dark one
    const light = !ending && s < 1;
    fall.visible = light;
    fall.material.opacity = mix(0.5, 0.72, out);
    fall.position.set(x + 0.1 * scale, y - 0.5 * scale, -1.6 - 1.2 * out);
    fall.scale.set(4.3 * scale, (HEIGHT + 1.9) * scale * mix(1, 0.86, out), 1);
    back.visible = hand.visible && !light;
    back.material.opacity = 0.46 * (ending ? between(s, 6.2, 7) : 1);
    back.position.set(x, y + 0.3, -3);
    back.scale.set(9.5 * scale, 8.5 * scale, 1);

    camera.position.set(tilt.x * 0.25, tilt.y * -0.18, FAR);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  return {
    draw,
    resize,
    room(ends) { Object.assign(words, ends); },
    /** Where the red button is on the page now, in pixels. */
    button() {
      seen.set(BUTTON.x, BUTTON.y, 0.03);
      hand.localToWorld(seen).project(camera);
      return { x: ((seen.x + 1) / 2) * size.w, y: ((1 - seen.y) / 2) * size.h };
    },
    /** Give the graphics card everything that comes later, a piece at a time, so nothing stops the page when it is scrolled to. */
    async warm() {
      const maps = new Set([ready, s0, s1, s2, s3, s4, bare]);
      scene.traverse((part) => [part.material].flat().forEach((look) => look && Object.values(look).forEach((value) => value?.isTexture && maps.add(value))));
      for (const map of maps) {
        await rest();
        renderer.initTexture(map);
      }
    },
  };
}
