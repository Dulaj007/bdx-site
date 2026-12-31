// The recorder: BDX as a thing you can hold. A frame with the big button, the screen with the real window, and the layers behind it.
import {
  CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  Path, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, Vector2,
} from "three";
import { FIND } from "./code.js";
import { board, filter, mapPlate, sheet, words } from "./paint.js";
import { between } from "./track.js";

export const WIDTH = 2.5;
export const HEIGHT = 4.62;
const SCREEN = { w: 2.24, h: 2.24 * (1540 / 1012), y: 0.47 };
export const BUTTON = { x: 0, y: -1.79, r: 0.34 };

/** A rectangle with round corners, around the middle. */
function round(shape, w, h, r) {
  const [x, y] = [-w / 2, -h / 2];
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  shape.lineTo(x + w, y + h - r);
  shape.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  shape.lineTo(x + r, y + h);
  shape.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return shape;
}

/** A flat piece with round corners, to print a picture on. */
export function flat(w, h, r) {
  const geometry = new ShapeGeometry(round(new Shape(), w, h, r), 12);
  const place = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let n = 0; n < place.count; n += 1) uv.setXY(n, place.getX(n) / w + 0.5, place.getY(n) / h + 0.5);
  return geometry;
}

/** A piece with some thickness, a soft edge and round corners; its middle is where it is. */
export function solid(w, h, d, r, edge = 0.02, hole = null) {
  const shape = round(new Shape(), w - edge * 2, h - edge * 2, r);
  if (hole) {
    const gap = round(new Path(), hole.w + edge * 2, hole.h + edge * 2, hole.r);
    gap.curves.forEach((c) => ["v0", "v1", "v2"].forEach((v) => c[v] && c[v].add(new Vector2(0, hole.y))));
    gap.curves.filter((c) => c.aY !== undefined).forEach((c) => { c.aY += hole.y; });
    shape.holes.push(gap);
  }
  const geometry = new ExtrudeGeometry(shape, { depth: Math.max(0.001, d - edge * 2), bevelEnabled: true, bevelSize: edge, bevelThickness: edge, bevelSegments: 4, curveSegments: 14 });
  geometry.translate(0, 0, -d / 2 + edge);
  return geometry;
}

const shell = () => new MeshPhysicalMaterial({ color: 0xd4d6dc, metalness: 0.15, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });

function printed(w, h, r, picture, lit = true) {
  const material = lit ? new MeshBasicMaterial({ map: picture, toneMapped: false }) : new MeshStandardMaterial({ map: picture, roughness: 0.5, metalness: 0.1 });
  return new Mesh(flat(w, h, r), material);
}

function theButton() {
  const group = new Group();
  const steel = new MeshStandardMaterial({ color: 0xc9ccd4, metalness: 1, roughness: 0.2 });
  const ring = new Mesh(new TorusGeometry(BUTTON.r + 0.055, 0.035, 20, 96), steel);
  const well = new Mesh(new CylinderGeometry(BUTTON.r + 0.05, BUTTON.r + 0.05, 0.02, 64).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.9 }));
  // a cap that is a little hollow, as a finger likes it
  const side = [[BUTTON.r, 0], [BUTTON.r, 0.09], [0.333, 0.125], [0.31, 0.142], [0.27, 0.142], [0.18, 0.13], [0, 0.125]].map(([x, y]) => new Vector2(x, y));
  const cap = new Mesh(new LatheGeometry(side, 96).rotateX(Math.PI / 2),
    new MeshPhysicalMaterial({ color: 0xf0213c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.16, emissive: 0xff1030, emissiveIntensity: 0 }));
  const press = new Group();
  press.add(cap);
  group.add(well, ring, press);
  return { group, press, cap };
}

function theDial() {
  const group = new Group();
  const knob = new Mesh(new CylinderGeometry(0.2, 0.215, 0.13, 64).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: 0x2b2d36, metalness: 0.5, roughness: 0.35 }));
  knob.position.z = 0.065;
  const mark = new Mesh(solid(0.026, 0.11, 0.02, 0.012, 0.004), new MeshBasicMaterial({ color: 0xffffff }));
  mark.position.set(0, 0.11, 0.135);
  group.add(knob, mark);
  for (let n = 0; n < 9; n += 1) {
    const dot = new Mesh(new CylinderGeometry(0.011, 0.011, 0.004, 12).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: n === 4 ? 0xf0213c : 0x4a4d59 }));
    const turn = Math.PI * (1.25 - n * 0.1875);
    dot.position.set(Math.cos(turn) * 0.285, Math.sin(turn) * 0.285, 0.003);
    group.add(dot);
  }
  return group;
}

/** The recorder, with what the stage moves: its layers, its button, its screen. */
export function makeRecorder(screens) {
  const whole = new Group();
  const layers = {};
  const add = (name, ...things) => {
    layers[name] = new Group();
    layers[name].add(...things);
    whole.add(layers[name]);
  };

  // the front: a frame around the screen, and under it the button, the pause key and the dial
  const frame = new Mesh(solid(WIDTH, HEIGHT, 0.14, 0.2, 0.026, { w: SCREEN.w, h: SCREEN.h, r: 0.1, y: SCREEN.y }), shell());
  const { group: button, press, cap } = theButton();
  button.position.set(BUTTON.x, BUTTON.y, 0.07);
  const pause = new Mesh(new CylinderGeometry(0.125, 0.13, 0.06, 48).rotateX(Math.PI / 2), new MeshPhysicalMaterial({ color: 0x3a3c47, roughness: 0.35, clearcoat: 0.8 }));
  pause.position.set(-0.8, BUTTON.y, 0.09);
  const bars = [-0.028, 0.028].map((x) => {
    const bar = new Mesh(solid(0.022, 0.085, 0.012, 0.005, 0.003), new MeshBasicMaterial({ color: 0xe9ebf2 }));
    bar.position.set(-0.8 + x, BUTTON.y, 0.124);
    return bar;
  });
  const dial = theDial();
  dial.position.set(0.8, BUTTON.y, 0.07);
  const brand = new Mesh(flat(0.42, 0.21, 0.01), new MeshBasicMaterial({ map: words("BDX", "#4a4d59"), transparent: true, toneMapped: false }));
  brand.position.set(-0.86, HEIGHT / 2 - 0.075, 0.0715);
  brand.scale.setScalar(0.55);
  add("front", frame, button, pause, ...bars, dial, brand);

  const screen = printed(SCREEN.w + 0.03, SCREEN.h + 0.03, 0.1, screens[0]);
  screen.position.set(0, SCREEN.y, 0.026);
  const under = new Mesh(solid(WIDTH - 0.1, HEIGHT - 0.1, 0.05, 0.17, 0.012), new MeshStandardMaterial({ color: 0x101116, roughness: 0.7 }));
  add("screen", under, screen);

  const amber = new Mesh(solid(WIDTH - 0.12, HEIGHT - 0.12, 0.05, 0.17, 0.012), new MeshPhysicalMaterial({ color: 0xf4b04f, roughness: 0.35, metalness: 0.25 }));
  const holes = printed(WIDTH - 0.16, HEIGHT - 0.16, 0.15, filter(), false);
  holes.position.z = 0.027;
  add("privacy", amber, holes);

  const circuit = new Mesh(solid(WIDTH - 0.12, HEIGHT - 0.12, 0.05, 0.17, 0.012), new MeshStandardMaterial({ color: 0x2f55e0, roughness: 0.5, metalness: 0.1 }));
  const tracks = printed(WIDTH - 0.16, HEIGHT - 0.16, 0.15, board(), false);
  tracks.position.z = 0.027;
  const eye = new Group();
  const steel = new MeshStandardMaterial({ color: 0xaeb3c2, metalness: 1, roughness: 0.22 });
  const barrel = new Mesh(new CylinderGeometry(0.5, 0.55, 0.12, 72, 1).rotateX(Math.PI / 2), steel);
  const inner = new Mesh(new CylinderGeometry(0.4, 0.4, 0.13, 72).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: 0x07080d, roughness: 0.4 }));
  const lens = new Mesh(new SphereGeometry(0.42, 48, 24, 0, Math.PI * 2, 0, Math.PI / 3.1).rotateX(Math.PI / 2),
    new MeshPhysicalMaterial({ color: 0x2b3d8f, roughness: 0.05, clearcoat: 1, metalness: 0.3, iridescence: 0.8, iridescenceIOR: 1.6 }));
  lens.position.z = -0.16;
  eye.add(barrel, inner, lens);
  eye.position.set(0, 0.6, 0.08);
  const chips = [[-0.62, -0.75, 0.52, 0.34], [0.55, -0.95, 0.6, 0.6], [-0.55, -1.5, 0.66, 0.42], [0.62, 1.72, 0.5, 0.3]].map(([x, y, w, h]) => {
    const chip = new Mesh(solid(w, h, 0.07, 0.02, 0.01), new MeshPhysicalMaterial({ color: 0x0d0e14, roughness: 0.45, clearcoat: 0.4 }));
    chip.position.set(x, y, 0.06);
    return chip;
  });
  add("capture", circuit, tracks, eye, ...chips);

  const floor = new Mesh(solid(WIDTH - 0.12, HEIGHT - 0.12, 0.05, 0.17, 0.012), new MeshStandardMaterial({ color: 0x6b3df0, roughness: 0.5 }));
  const dots = printed(WIDTH - 0.16, HEIGHT - 0.16, 0.15, mapPlate(), false);
  dots.position.z = 0.027;
  const spots = [[-0.62, 1.55], [0.5, 1.55], [-0.62, 0.72], [0.5, 0.72], [-0.62, -0.11], [0.5, -0.11], [-0.62, -0.94], [0.5, -0.94]];
  const tiles = spots.map(([x, y], n) => {
    const tile = new Mesh(solid(0.86, 0.42, 0.06, 0.06, 0.012), new MeshStandardMaterial({ color: n === 5 ? 0xf4a62a : 0xf4f2ff, roughness: 0.5 }));
    tile.position.set(x, y, 0.065);
    return tile;
  });
  const line = new MeshBasicMaterial({ color: 0xffffff });
  const joins = spots.slice(1).map(([x, y], n) => {
    const [a, b] = spots[n];
    const along = Math.hypot(x - a, y - b);
    const join = new Mesh(new CylinderGeometry(0.014, 0.014, along, 8), line);
    join.position.set((x + a) / 2, (y + b) / 2, 0.045);
    join.rotation.z = Math.atan2(y - b, x - a) + Math.PI / 2;
    return join;
  });
  add("map", floor, dots, ...joins, ...tiles);

  const paper = new Mesh(solid(WIDTH - 0.2, HEIGHT - 0.5, 0.14, 0.08, 0.012), new MeshStandardMaterial({ color: 0xeceef4, roughness: 0.6 }));
  const code = printed(WIDTH - 0.24, HEIGHT - 0.54, 0.06, sheet("t02_step_2.py", FIND, 900, 1625));
  code.position.z = 0.072;
  add("bot", paper, code);

  const back = new Mesh(solid(WIDTH, HEIGHT, 0.2, 0.2, 0.05), shell());
  add("back", back);

  const rest = { front: 0.17, screen: 0.1, privacy: 0.06, capture: 0.02, map: -0.02, bot: -0.06, back: -0.12 };
  const apart = { front: 2.75, screen: 2.0, privacy: 1.05, capture: 0.1, map: -0.85, bot: -1.7, back: -2.55 };
  const inside = ["privacy", "capture", "map", "bot"];

  return {
    whole,
    layers,
    apart(e) {
      for (const [name, layer] of Object.entries(layers)) {
        layer.position.z = rest[name] + (apart[name] - rest[name]) * e;
        if (inside.includes(name)) layer.visible = e > 0.004;
      }
    },
    show(n) {
      if (screen.material.map !== screens[n]) screen.material.map = screens[n];
    },
    press(p) {
      press.position.z = -0.075 * p;
      cap.material.emissiveIntensity = 0.55 * p;
    },
    turn(speed) { dial.children[1].parent.rotation.z = -speed * 2.2; },
    /** One layer comes forward out of the others. */
    look(name, how) {
      const layer = layers[name];
      layer.position.y = 0.78 * between(how, 0, 1);
    },
  };
}
