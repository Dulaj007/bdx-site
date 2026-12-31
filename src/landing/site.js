// The website that gets recorded: a browser window with its page, the parts that are clicked, the mouse, and the notes that fly into BDX's list.
import { ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, Vector3 } from "three";
import { CLICKS } from "./moments.js";
import { addressBar, card } from "./paint.js";
import { flat, solid } from "./shapes.js";
import { between, clamp, mix } from "./track.js";

const PAGE = { w: 1080, h: 760, bar: 52 };
const UNIT = 5.4 / PAGE.w;
const SLAB = { w: 5.4, h: (PAGE.h + PAGE.bar) * UNIT };
const DEEP = 0.05;

// each part: which page it is on, its box there, and the note BDX makes of it
const PARTS = [
  { page: 0, box: [90, 236, 320, 48], icon: "type", note: 'Typed into|"Order number"' },
  { page: 0, box: [424, 236, 99, 48], icon: "click", note: 'Clicked|"Search"' },
  { page: 0, box: [817, 542, 78, 40], icon: "click", note: 'Clicked "Open", the|row by its "Order #"' },
  { page: 1, box: [90, 342, 114, 48], icon: "click", note: 'Clicked|"Approve"' },
];

const printed = (geometry, map) => new Mesh(geometry, new MeshBasicMaterial({ map, toneMapped: false }));

export function theMouse() {
  const shape = new Shape();
  [[0, 0], [0, -0.42], [0.1, -0.33], [0.165, -0.475], [0.235, -0.445], [0.17, -0.305], [0.3, -0.3]].forEach(([x, y], n) => (n ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  const cast = (depth, edge) => new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: edge, bevelThickness: 0.012, bevelSegments: 3 });
  const body = new Mesh(cast(0.05, 0.004), new MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const edge = new Mesh(cast(0.03, 0.034), new MeshStandardMaterial({ color: 0x15161b, roughness: 0.5 }));
  edge.position.z = -0.02;
  const mouse = new Group();
  mouse.add(edge, body);
  return mouse;
}

export function makeSite(pages) {
  const whole = new Group();
  const body = new Mesh(solid(SLAB.w + 0.014, SLAB.h + 0.014, DEEP, 0.05, 0.007), new MeshStandardMaterial({ color: 0xc9ccd6, metalness: 0.3, roughness: 0.4 }));
  const top = printed(flat(SLAB.w, PAGE.bar * UNIT, 0.05), addressBar("orders.example"));
  top.position.set(0, (SLAB.h - PAGE.bar * UNIT) / 2, DEEP / 2 + 0.001);
  whole.add(body, top);
  const sheets = pages.map((picture, n) => {
    const sheet = new Mesh(flat(SLAB.w, PAGE.h * UNIT, 0.045), new MeshBasicMaterial({ map: picture, toneMapped: false, transparent: n > 0 }));
    sheet.position.set(0, (-PAGE.bar * UNIT) / 2, DEEP / 2 + 0.002 + n * 0.002);
    whole.add(sheet);
    return sheet;
  });

  const parts = PARTS.map((part, n) => {
    const [x, y, w, h] = part.box;
    const middle = new Vector3((x + w / 2) * UNIT - SLAB.w / 2, SLAB.h / 2 - (PAGE.bar + y + h / 2) * UNIT, DEEP / 2 + 0.008);
    const lifted = new Group();
    const block = new Mesh(solid(w * UNIT + 0.012, h * UNIT + 0.012, 0.06, 0.035, 0.01), new MeshStandardMaterial({ color: 0xd8d6cd, roughness: 0.6 }));
    block.position.z = -0.032;
    const face = printed(flat(w * UNIT, h * UNIT, 0.035, part.box, [PAGE.w, PAGE.h]), pages[part.page]);
    const ring = new Mesh(solid(w * UNIT + 0.12, h * UNIT + 0.12, 0.03, 0.07, 0.008, { w: w * UNIT + 0.05, h: h * UNIT + 0.05, r: 0.045, y: 0 }),
      new MeshBasicMaterial({ color: 0xf0314a, toneMapped: false }));
    lifted.add(block, face, ring);
    lifted.position.copy(middle);
    const note = new Mesh(flat(1.7, 0.6375, 0.12), new MeshBasicMaterial({ map: card(n + 1, part.icon, part.note), toneMapped: false }));
    whole.add(lifted, note);
    return { ...part, middle, lifted, ring, note };
  });
  const mouse = theMouse();
  whole.add(mouse);
  const start = new Vector3(SLAB.w * 0.2, -SLAB.h * 0.62, 0.5);
  const target = new Vector3();

  return {
    whole,
    /** Put everything where it is at this moment. `door` is where BDX's list is, seen from the website. Returns how many notes have arrived. */
    at(p, door) {
      let arrived = 0;
      const turned = between(p, CLICKS[2] + 0.075, CLICKS[2] + 0.12);
      sheets[1].material.opacity = turned;
      sheets[1].visible = turned > 0;
      parts.forEach((part, n) => {
        const when = CLICKS[n];
        const here = part.page === (turned > 0.5 ? 1 : 0);
        const up = between(p, when - 0.012, when + 0.02) * (1 - between(p, when + 0.06, when + 0.09));
        part.lifted.visible = here && up > 0.001;
        part.lifted.position.z = part.middle.z + up * 0.3;
        part.ring.scale.setScalar(1 + (1 - up) * 0.25);
        const out = between(p, when + 0.012, when + 0.05);
        const go = between(p, when + 0.05, when + 0.12);
        part.note.visible = out > 0.001 && go < 0.999;
        target.copy(part.middle);
        target.y += 0.62 * out;
        target.z += 0.75 * out;
        part.note.position.lerpVectors(target, door, go);
        part.note.position.z += Math.sin(go * Math.PI) * 0.9;
        part.note.scale.setScalar(mix(0.35 + out * 0.65, 0.5, go));
        part.note.rotation.z = -0.12 * Math.sin(go * Math.PI);
        if (go > 0.94) arrived = n + 1;
      });
      // the mouse goes from part to part, and gives a little when it presses
      let from = start;
      let to = start;
      let along = 0;
      let push = 0;
      CLICKS.forEach((when, n) => {
        if (p > when - 0.1) {
          from = n ? parts[n - 1].middle : start;
          to = parts[n].middle;
          along = between(p, when - 0.1, when - 0.015);
        }
        push = Math.max(push, 1 - clamp(Math.abs(p - when) / 0.014));
      });
      mouse.position.lerpVectors(from, to, along);
      mouse.position.y += Math.sin(along * Math.PI) * 0.18;
      mouse.position.z = DEEP / 2 + 0.42 - push * 0.16 + Math.sin(along * Math.PI) * 0.2;
      mouse.visible = p > 0.005 && p < 0.985;
      return arrived;
    },
  };
}
