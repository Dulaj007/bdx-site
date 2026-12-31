// The shapes everything on the stage is made of: flat pieces to print a picture on, and thin solid ones.
import { ExtrudeGeometry, Path, Shape, ShapeGeometry, Vector2 } from "three";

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

/** A flat piece with round corners, to print a picture on: the whole picture, or the part of it in `box` ([x, y, w, h] of a picture of `of` = [w, h]). */
export function flat(w, h, r, box = null, of = null) {
  const geometry = new ShapeGeometry(round(new Shape(), w, h, r), 12);
  const place = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let n = 0; n < place.count; n += 1) {
    const [u, v] = [place.getX(n) / w + 0.5, place.getY(n) / h + 0.5];
    if (box) uv.setXY(n, (box[0] + u * box[2]) / of[0], 1 - (box[1] + (1 - v) * box[3]) / of[1]);
    else uv.setXY(n, u, v);
  }
  return geometry;
}

/** A piece with some thickness, a soft edge and round corners, and a hole when one is asked for; its middle is where it is. */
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
