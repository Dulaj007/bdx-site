// The stage: one picture for every position of the page. Everything on it follows the scroll; nothing plays by itself except the light on the map.
import {
  Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene,
  SRGBColorSpace, Texture, Vector3, WebGLRenderer,
} from "three";
import { makeFlow } from "./flow.js";
import { BUILD_STAYS, INSIDE, STEP } from "./moments.js";
import { shadow } from "./paint.js";
import { BUTTON, HEIGHT, makeRecorder } from "./recorder.js";
import { makeSite } from "./site.js";
import { at, between, clamp, mix } from "./track.js";

const FAR = 15;
const LAYERS = ["privacy", "capture", "map", "bot"];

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
  box(2.2, 4, 4, 3, 3, 10);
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

  const [ready, s0, s1, s2, s3, s4, orders, order] = (await pictures).map((picture) => {
    const texture = new Texture(picture);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
  });
  const recorder = makeRecorder([ready, s0, s1, s2, s3, s4]);
  await rest();
  const site = makeSite([orders, order]);
  await rest();
  const flow = makeFlow([orders, order], loops);
  const fall = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shadow(), transparent: true, depthWrite: false, toneMapped: false }));
  const hand = new Group();  // turns a little with the mouse
  hand.add(recorder.whole);
  scene.add(fall, hand, site.whole, flow.whole);

  const half = { w: 5, h: 3.7 };
  let narrow = false;
  let size = { w: 1, h: 1 };
  let gap = { top: 0, bottom: 1 };  // on a phone: the room between the title and the words of the first scene, in pixels
  const resize = () => {
    size = { w: window.innerWidth, h: canvas.clientHeight || window.innerHeight };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, size.w < 700 ? 2 : 1.75));
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
    narrow = size.w / size.h < 0.95;
    half.h = Math.tan((camera.fov * Math.PI) / 360) * FAR;
    half.w = half.h * camera.aspect;
  };
  resize();
  for (const part of [hand, fall, site.whole, flow.whole]) {
    await rest();
    await renderer.compileAsync(part, camera, scene);
  }

  const door = new Vector3();
  const seen = new Vector3();

  /** Draw the page at a position. `tilt` is how far the mouse is from the middle, -1 to 1. */
  function draw(s, tilt, clock) {
    const big = narrow ? clamp(half.w / 2.5, 0.5, 0.9) * 0.74 : clamp(half.w / 5.6, 0.72, 1.16);
    const X = narrow ? 0 : half.w;
    const top = narrow ? half.h * 0.36 : 0;

    // the recorder: where, how big, and how it is turned
    const where = at([
      [0, [0.55, -0.03, 0]], [0.55, [0.42, -0.03, 0]], [1, [0.38, 0, 0.6]], [1.75, [0.38, 0, 0.6]], [2.05, [0.77, 0, 0]], [2.85, [0.77, 0, 0]],
      [3.12, [0.36, 0, 0]], [3.86, [0.36, 0, 0]], [4.12, [0.36, -2.6, -4]], [6.4, [0.44, -2.6, 0]], [7, [0.44, 0, 0]],
    ], s);
    const turn = at([
      [0, [0.1, -0.42, 0.06]], [0.5, [0.04, -0.2, 0.02]], [1, [-0.32, 0.12, 0]], [1.75, [-0.26, 0.16, 0]], [2.05, [0, -0.3, 0]], [2.85, [0, -0.26, 0]],
      [3.12, [0.3, 0.9, -0.16]], [3.86, [0.3, 1.0, -0.16]], [4.12, [-0.4, 0.4, 0]], [6.4, [0.5, 0.7, 0.1]], [7, [0.06, -0.38, 0.05]],
    ], s);
    const usual = big * at([[0, 1], [1, 1.06], [1.75, 1.06], [2.05, narrow ? 0.6 : 0.78], [2.85, narrow ? 0.6 : 0.78], [3.12, narrow ? 0.72 : 0.8], [3.86, 0.8], [6.4, 1], [7, 1]], s);
    hand.visible = s < 4.12 || s > 6.35;
    hand.position.set(where[0] * X, top + where[1] * half.h, where[2]);
    let first = 0;
    if (narrow && s > 6.3) hand.position.y += half.h * 0.12;
    if (narrow) {  // a phone: the words are below, so it stands between the title and them, and beside the website's lower corner
      const beside = between(s, 1.8, 2.05) * (1 - between(s, 2.85, 3.02));
      hand.position.x = half.w * 0.62 * beside;
      hand.position.y -= half.h * 0.3 * beside;
      first = 1 - between(s, 0.4, 0.95);
      hand.position.y = mix(hand.position.y, (1 - (gap.top + gap.bottom) / size.h) * half.h, first);
    }
    hand.rotation.set(turn[0] + tilt.y * 0.06, turn[1] + tilt.x * 0.1, turn[2]);
    const scale = mix(usual, Math.min(1.1, (((gap.bottom - gap.top) / size.h) * 2 * half.h * 1.02) / HEIGHT), first);
    hand.scale.setScalar(scale);
    const apart = between(s, 2.96, 3.14) * (1 - between(s, 3.84, 4.02));
    recorder.apart(apart);
    LAYERS.forEach((name, n) => {
      const mine = INSIDE + n * STEP;
      recorder.look(name, apart * between(s, mine - 0.03, mine + 0.02) * (1 - (n < 3 ? between(s, mine + STEP - 0.03, mine + STEP + 0.01) : 0)));
    });
    recorder.press(s > 6 ? 0 : between(s, 0.4, 0.52) * (1 - between(s, 0.62, 0.74)));
    recorder.turn(between(s, 1.2, 1.7) * 0.6);

    // the website beside it
    const p = clamp((s - 2) / 0.9);
    const come = between(s, 1.78, 2.06) * (1 - between(s, 2.88, 3.06));
    site.whole.visible = come > 0.001;
    let notes = 0;
    if (site.whole.visible) {
      const fit = narrow ? (half.w * 1.62) / 5.5 : clamp((half.w * 0.86) / 5.5, 0.6, 1.16);
      site.whole.scale.setScalar(fit);
      site.whole.position.set(narrow ? -half.w * 0.1 : half.w * 0.11, (narrow ? half.h * 0.42 : 0.1) - (1 - come) * half.h * 2.1, narrow ? -0.9 : 0);
      site.whole.rotation.set(-0.16 + tilt.y * 0.03, 0.3 + tilt.x * 0.04, 0.03);
      site.whole.updateMatrixWorld();
      hand.updateMatrixWorld();
      door.set(0, -0.55, 0.25);
      hand.localToWorld(door);
      site.whole.worldToLocal(door);
      notes = site.at(p, door);
    } else if (s > 2.5) notes = 4;
    recorder.show(s < 0.5 || s > 6.2 ? 0 : 1 + notes);

    // the map and the code
    const lay = between(s, 3.92, 4.4);
    const wrote = clamp((s - 4.86) / 0.62);
    flow.whole.visible = s > 3.93 && s < 6.1;
    if (flow.whole.visible) {
      flow.lay(lay, loops ? between(s, 4.45, 4.65) : 0);
      flow.write(wrote, narrow);
      flow.run(clock, between(s, 4.3, 4.45) * (1 - between(s, 4.82, 4.9)));
      const flatten = at([[4, 1], [4.8, 0.72], [5, 0]], s);
      const fit = narrow ? mix(half.w / 6.2, half.w / 2.3, 1 - flatten) : mix(clamp(half.w / 6.3, 0.7, 1.3), clamp(half.w / 6.1, 0.66, 1.2), 1 - flatten);
      flow.whole.scale.setScalar(fit);
      flow.whole.position.set(narrow ? half.w * 0.1 * flatten : half.w * mix(0.36, 0.22, flatten), mix(narrow ? half.h * 0.36 : 0, narrow ? half.h * 0.4 : -half.h * 0.33, flatten), 0);
      flow.whole.position.y += clamp((s - 5 - BUILD_STAYS) / (1 - BUILD_STAYS)) * half.h * 2;
      flow.floor.rotation.set(-0.86 * flatten, 0, -0.2 * flatten + (s - 4.4) * 0.12);
      flow.whole.rotation.y = tilt.x * 0.05;
    }

    // what falls on the wall behind it
    fall.visible = hand.visible && apart < 0.9;
    fall.material.opacity = (s < 0.75 || s > 6 ? 0.75 : 0.9) * (1 - apart);
    fall.position.set(hand.position.x + 0.5 * scale, hand.position.y - 0.62 * scale, -2.2);
    fall.scale.set(5.2 * scale, (HEIGHT + 3) * scale, 1);

    camera.position.set(tilt.x * 0.25, tilt.y * -0.18, FAR);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  return {
    draw,
    resize,
    room(top, bottom) { gap = { top, bottom }; },
    /** Where the big button is on the page now, in pixels, and how big. */
    button() {
      seen.set(BUTTON.x, BUTTON.y, 0.3);
      hand.updateMatrixWorld();
      hand.localToWorld(seen).project(camera);
      return { x: ((seen.x + 1) / 2) * size.w, y: ((1 - seen.y) / 2) * size.h };
    },
    /** Give the graphics card everything that comes later, a piece at a time, so nothing stops the page when it is scrolled to. */
    async warm() {
      const maps = new Set();
      scene.traverse((part) => [part.material].flat().forEach((look) => look && Object.values(look).forEach((value) => value?.isTexture && maps.add(value))));
      for (const map of maps) {
        await rest();
        renderer.initTexture(map);
      }
    },
  };
}
