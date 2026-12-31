// BDX's own window, as it is on the screen: its title bar and what it shows, on a thin plate. Its panels can lift off it.
import { AdditiveBlending, CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from "three";
import { gleam } from "./paint.js";
import { flat, solid } from "./shapes.js";
import { mix } from "./track.js";

const SHOT = [460, 770];  // the size of its pictures, in the pixels of the screen
export const WIDTH = 2.5;
const UNIT = WIDTH / SHOT[0];
export const HEIGHT = SHOT[1] * UNIT;
const THICK = 0.05;
const ROUND = 9 * UNIT;
const PANEL_ROUND = 12 * UNIT;
const RECORD = { x: 55, y: 127, r: 19.4 };  // the red button of the window
export const PANELS = { rec: [16, 88, 428, 78], ways: [16, 178, 428, 200], list: [16, 390, 428, 276], bar: [16, 678, 428, 60] };
const DIM = new Color(0x6d707b);
const FULL = new Color(0xffffff);

/** Where a point of the picture is on the window. */
const place = (x, y) => [(x - SHOT[0] / 2) * UNIT, (SHOT[1] / 2 - y) * UNIT];
const [buttonX, buttonY] = place(RECORD.x, RECORD.y);
export const BUTTON = { x: buttonX, y: buttonY };
const [doorX, doorY] = place(230, 500);
export const DOOR = { x: doorX, y: doorY };  // where a note goes in: the list

const printed = (geometry, map) => new Mesh(geometry, new MeshBasicMaterial({ map, toneMapped: false }));

/** `screens`: the window before a recording, then while recording with 0 to 4 notes. `bare`: the window without its panels. */
export function makeWindow(screens, bare) {
  const whole = new Group();
  const plate = new Mesh(solid(WIDTH + 0.012, HEIGHT + 0.012, THICK, ROUND, 0.007), new MeshStandardMaterial({ color: 0xa6abb9, metalness: 0.5, roughness: 0.36 }));
  const face = printed(flat(WIDTH, HEIGHT, ROUND), screens[0]);
  face.position.z = THICK / 2 + 0.001;
  // a band of light on the glass: it moves as the window turns
  const light = gleam();
  const shine = new Mesh(flat(WIDTH, HEIGHT, ROUND), new MeshBasicMaterial({ map: light, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
  shine.position.z = THICK / 2 + 0.006;

  const cap = new Group();  // the red button gives when it is pressed
  const well = new Mesh(new CircleGeometry(RECORD.r * UNIT * 1.03, 48), new MeshBasicMaterial({ color: 0x1b1c21, toneMapped: false }));
  const red = new Mesh(new CircleGeometry(RECORD.r * UNIT, 48), new MeshBasicMaterial({ color: 0xf04a62, toneMapped: false }));
  red.position.z = 0.001;
  cap.add(well, red);
  cap.position.set(BUTTON.x, BUTTON.y, THICK / 2 + 0.003);
  whole.add(plate, face, shine, cap);

  const edge = new MeshStandardMaterial({ color: 0x9aa0b0, metalness: 0.4, roughness: 0.4 });
  const panels = Object.values(PANELS).map((box) => {
    const [x, y] = place(box[0] + box[2] / 2, box[1] + box[3] / 2);
    const [w, h] = [box[2] * UNIT, box[3] * UNIT];
    const panel = new Group();
    const body = new Mesh(solid(w + 0.01, h + 0.01, 0.045, PANEL_ROUND, 0.006), edge);
    const front = printed(flat(w, h, PANEL_ROUND, box, SHOT), screens.at(-1));
    front.position.z = 0.0235;
    panel.add(body, front);
    panel.position.set(x, y, 0);
    panel.visible = false;
    whole.add(panel);
    return { panel, front, home: { x, y } };
  });

  let shown = screens[0];
  return {
    whole,
    show(n) { shown = screens[n]; cap.visible = n === 0; },
    turn(yaw) { light.offset.x = 0.12 - yaw * 0.75; },
    press(p) { red.scale.setScalar(1 - 0.16 * p); },
    /** Lift the panels off (0 to 1); `looks` says for each how far it is the one that is spoken about. */
    apart(e, looks) {
      const off = e > 0.004;
      const now = off ? bare : shown;
      if (face.material.map !== now) face.material.map = now;
      shine.visible = !off;
      face.material.color.lerpColors(FULL, DIM, e * 0.75);
      panels.forEach(({ panel, front, home }, n) => {
        const look = looks[n];
        panel.visible = off;
        panel.position.set(home.x + look * 0.16 * e, home.y, THICK / 2 + e * (0.62 + n * 0.1 + look * 0.95));
        panel.scale.setScalar(1 + 0.07 * look);
        front.material.color.lerpColors(FULL, DIM, e * mix(0.8, 0, look));
      });
    },
  };
}
