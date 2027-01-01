// The flow map: every note as a card on a floor, the line that joins them, and the light that runs along it. Then the cards of a step become its code.
import { CatmullRomCurve3, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TubeGeometry, Vector3 } from "three";
import { APPROVE, FIND, SIGN_IN } from "./code.js";
import { card, shadow, sheet, signIn, words } from "./paint.js";
import { flat, solid } from "./shapes.js";
import { between } from "./track.js";

const CARDS = [
  ["open", "Opened /", 0], ["type", 'Typed into|"User name"', 0], ["type", 'Typed into|"Password"', 0], ["click", 'Clicked|"Sign in"', 0],
  ["type", 'Typed into|"Order number"', 1], ["click", 'Clicked|"Search"', 1], ["click", 'Clicked "Open", the|row by its "Order #"', 1],
  ["read", 'Read|"Ready to ship"', 2], ["click", 'Clicked|"Approve"', 2], ["wait", 'Waited for|"Approved"', 2],
];
const SIZE = { w: 1.72, h: 0.645 };
const ROWS = [[0, 1, 2, 3], [4, 5, 6], [7, 8, 9]];
const FILES = [["t01_step_1.py", SIGN_IN], ["t02_step_2.py", FIND], ["t03_step_3.py", APPROVE]];

function spot(n) {
  const row = ROWS.findIndex((r) => r.includes(n));
  return new Vector3((ROWS[row].indexOf(n) - 1.5) * 2.2, 1.55 - row * 1.55, 0);
}

// the screens that stand behind the first card of each step, and the box that was used there
const SCREENS = [[0, [90, 236, 320, 50]], [4, [90, 236, 320, 48]], [7, [320, 170, 170, 60]]];

export function makeFlow([orders, order], loops) {
  const whole = new Group();
  const floor = new Group();
  whole.add(floor);
  const side = new MeshStandardMaterial({ color: 0x41444f, roughness: 0.45, metalness: 0.3 });
  const dark = new MeshBasicMaterial({ map: shadow(), transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false });
  const under = new PlaneGeometry(SIZE.w * 1.5, SIZE.h * 2.4);
  const cards = CARDS.map(([icon, text, step], n) => {
    const block = new Group();
    const body = new Mesh(solid(SIZE.w, SIZE.h, 0.09, 0.1, 0.014), side);
    const face = new Mesh(flat(SIZE.w - 0.03, SIZE.h - 0.03, 0.09), new MeshBasicMaterial({ map: card(n + 1, icon, text), toneMapped: false }));
    face.position.z = 0.0465;
    const fall = new Mesh(under, dark);
    fall.position.set(0.05, -0.12, -0.06);
    block.add(fall, body, face);
    floor.add(block);
    return { block, step, home: spot(n) };
  });

  const pages = [signIn(), orders, order];
  const screens = SCREENS.map(([n, [x, y, w, h]], page) => {
    const stand = new Group();
    const unit = 1.72 / 1080;
    const slab = new Mesh(solid(1.78, 1.27, 0.06, 0.07, 0.014), side);
    const face = new Mesh(flat(1.72, 1.21, 0.05), new MeshBasicMaterial({ map: pages[page], toneMapped: false }));
    face.position.z = 0.032;
    const ring = new Mesh(solid(w * unit + 0.075, h * unit + 0.075, 0.02, 0.03, 0.003, { w: w * unit + 0.036, h: h * unit + 0.036, r: 0.02, y: 0 }), new MeshBasicMaterial({ color: 0xf0314a, toneMapped: false }));
    ring.position.set((x + w / 2 - 540) * unit, (380 - y - h / 2) * unit, 0.08);
    slab.position.y = face.position.y = 0.66;
    ring.position.y += 0.66;
    stand.add(slab, face, ring);
    stand.position.copy(cards[n].home).add(new Vector3(0, 0.36, 0.04));
    floor.add(stand);
    return stand;
  });

  // one line through all of them: along the row, then around to the start of the next
  const points = [];
  ROWS.forEach((row, r) => {
    row.forEach((n) => points.push(cards[n].home.clone().setZ(-0.02)));
    if (r === ROWS.length - 1) return;
    const [last, next] = [cards[row.at(-1)].home, cards[ROWS[r + 1][0]].home];
    const middle = (last.y + next.y) / 2;
    points.push(new Vector3(last.x + 1.2, last.y - 0.12, -0.02), new Vector3(last.x + 1.1, middle, -0.02), new Vector3(next.x - 1.1, middle, -0.02), new Vector3(next.x - 1.2, next.y + 0.12, -0.02));
  });
  const path = new CatmullRomCurve3(points, false, "centripetal");
  const lineOf = new TubeGeometry(path, 420, 0.022, 8);
  const line = new Mesh(lineOf, new MeshBasicMaterial({ color: 0xa9adb9, toneMapped: false }));
  floor.add(line);
  const sparks = new InstancedMesh(new SphereGeometry(0.075, 16, 12), new MeshBasicMaterial({ color: 0xf0213c, toneMapped: false }), 14);
  floor.add(sparks);

  // a part that is done again: a band from the last card back to the first of step 2
  const band = new Group();
  if (loops) {
    const [a, b] = [cards[6].home, cards[4].home];
    const [from, to] = [new Vector3(a.x, a.y + 0.34, 0.06), new Vector3(b.x + 0.66, b.y + 0.3, 0.06)]; // at the cards' far edges, clear of their words
    const curve = new CatmullRomCurve3([from, new Vector3(from.x - 0.4, from.y, 0.62), new Vector3(to.x + 0.4, to.y, 0.62), to]);
    const arc = new Mesh(new TubeGeometry(curve, 90, 0.045, 12), new MeshStandardMaterial({ color: 0x7a5cf0, roughness: 0.4 }));
    const badge = new Mesh(solid(0.86, 0.44, 0.08, 0.2, 0.014), new MeshStandardMaterial({ color: 0x7a5cf0, roughness: 0.4 }));
    const times = new Mesh(flat(0.84, 0.42, 0.01), new MeshBasicMaterial({ map: words("3 times", "#ffffff", 104), transparent: true, toneMapped: false }));
    times.position.z = 0.045;
    badge.add(times);
    const top = curve.getPoint(0.5);
    badge.position.set(top.x, top.y, top.z + 0.12); // it lies on the band, which passes under it
    band.add(arc, badge);
    floor.add(band);
  }

  // the code: one sheet for each step
  const files = FILES.map(([name, code]) => {
    const page = new Group();
    const back = new Mesh(solid(2.694, 2.66, 0.05, 0.08, 0.007), side);
    const fall = new Mesh(new PlaneGeometry(4.1, 4.1), dark);
    fall.position.set(0.1, -0.35, -0.3);
    const front = new Mesh(flat(2.68, 2.646, 0.08), new MeshBasicMaterial({ map: sheet(name, code), toneMapped: false }));
    front.position.z = 0.027;
    page.add(fall, back, front);
    whole.add(page);
    return page;
  });

  const place = new Matrix4();
  const dot = new Vector3();
  return {
    whole,
    floor,
    /** The cards come up one after the other (0 to 1), the band after them. */
    lay(come, ring) {
      cards.forEach(({ block, home }, n) => {
        const t = between(come, n * 0.055, n * 0.055 + 0.42);
        block.position.set(home.x, home.y, home.z + (1 - t) * -2.4);
        block.rotation.x = (1 - t) * 1.5;
        block.scale.setScalar(0.3 + 0.7 * t);
        block.visible = t > 0.01;
      });
      screens.forEach((stand, n) => {
        const t = between(come, 0.45 + n * 0.12, 0.72 + n * 0.12);
        stand.visible = t > 0.01;
        stand.rotation.x = 1.5 * t;
        stand.scale.setScalar(0.2 + 0.8 * t);
      });
      lineOf.setDrawRange(0, Math.floor(between(come, 0.28, 1) * 420) * 8 * 6);
      band.visible = ring > 0.01;
      band.scale.set(1, 1, Math.max(0.01, ring));
    },
    run(clock, strength) {
      sparks.visible = strength > 0.02;
      for (let n = 0; n < sparks.count; n += 1) {
        const t = (clock * 0.09 - Math.floor(n / 7) * 0.5 - (n % 7) * 0.0045 + 10) % 1;
        path.getPointAt(t, dot);
        const size = strength * (1 - (n % 7) * 0.12);
        place.makeScale(size, size, size * 0.5); // flat enough to pass under the cards, as the line does
        place.setPosition(dot.x, dot.y, 0.0);
        sparks.setMatrixAt(n, place);
      }
      sparks.instanceMatrix.needsUpdate = true;
    },
    /** The floor goes, and each step stands up as a page of code. */
    write(t, narrow) {
      floor.visible = t < 0.6;
      if (t > 0) lineOf.setDrawRange(0, Math.floor((1 - between(t, 0, 0.22)) * 420) * 8 * 6);
      screens.forEach((stand, n) => {
        const go = between(t, n * 0.04, 0.16 + n * 0.04);
        stand.scale.multiplyScalar(1 - go * 0.999);
        if (go >= 1) stand.visible = false;
      });
      cards.forEach(({ block, step }) => {
        const go = between(t, step * 0.06, 0.4 + step * 0.06);
        block.position.lerp(dot.set(-3 + step * 3, 0, 0.2), go);
        block.position.z += Math.sin(go * Math.PI) * 0.6;
        block.scale.multiplyScalar(1 - go * 0.999);
        if (go >= 1) block.visible = false;
      });
      const wide = narrow ? 0.62 : 2.84;
      files.forEach((page, n) => {
        const up = between(t, 0.1 + n * 0.12, 0.56 + n * 0.12);
        page.visible = up > 0.01;
        page.position.set((n - 1) * wide, (1 - up) * -3.4 + (n - 1) * -0.12, (1 - up) * -1 + n * 0.5);
        page.rotation.set((1 - up) * -1.2, 0.3 - n * 0.04, 0.03 - n * 0.025);
        page.scale.setScalar(0.4 + 0.6 * up);
      });
    },
  };
}
