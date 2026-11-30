// What an agent workspace adds to its picture (geometry in worlds.json; docs/design/2026-11-11-agent-workspaces.md):
// the stations a friend goes to for its agent's state, the furniture friends keep off and walk
// around, and the furniture fronts drawn over a friend seated behind them. All are fractions of the picture,
// framed with it as it is cropped (environment.js environmentFrame).
import { environmentFrame } from './environment.js';
import { depthAt, field } from './field.js';
import { scene } from './world.js';
import { worldFor } from './worlds.js';

const shape = () => worldFor(scene.world).geometry ?? {};
const frame = () => {
  const { width, height } = field();
  return environmentFrame(width, height, scene);
};

/** The place's stations ({ desks: [points], approval: point, rest: point }), or null. */
export const stations = () => shape().stations ?? null;

/** Where a point of the picture is in the yard now, in pixels; a point cropped away lies outside
 * the window, and a friend sent there stops at the floor's edge (field.js footTarget). */
export function stationAt(point) {
  const f = frame();
  return { x: f.x + point.x * f.width, y: f.y + point.y * f.height };
}

// The furniture of the yard now, in pixels: an outline (`shape`, the picture's points around it) or
// an ellipse. Either has its box's middle (`x`, `y`) and half its width and height (`rx`, `ry`).
function blocksNow() {
  const blocks = shape().blocks;
  if (!blocks?.length) return [];
  const f = frame();
  return blocks.map(b => {
    if (!b.shape) return { x: f.x + b.x * f.width, y: f.y + b.y * f.height, rx: b.rx * f.width, ry: b.ry * f.height };
    const poly = b.shape.map(([x, y]) => ({ x: f.x + x * f.width, y: f.y + y * f.height })),
      xs = poly.map(p => p.x),
      ys = poly.map(p => p.y),
      [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { poly, x: (x0 + x1) / 2, y: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 };
  });
}
// Whether a point is inside an outline: a ray to its right crosses the outline an odd number of times.
function inPolygon(p, poly) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) * (b.x - a.x)) / (b.y - a.y)) odd = !odd;
  }
  return odd;
}
const inside = (p, e) => (e.poly ? inPolygon(p, e.poly) : ((p.x - e.x) / e.rx) ** 2 + ((p.y - e.y) / e.ry) ** 2 <= 1);
// Whether segments ab and cd cross.
const side = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

// In a window wider than the picture, its sides are the picture's edge out of focus
// (environment.js paintSides), not floor: the field's own sides (field.js across), which a painted
// stand-in for a picture that did not load does not have.
function offPicture(px) {
  const { left, right, width } = field();
  return (left > 0 || right < width) && (px < left || px > right);
}
/** Whether a point of the yard (a friend's feet) is on furniture, or off the picture at its sides,
 * where a stroll does not end. */
export const blocked = (px, py) => offPicture(px) || blocksNow().some(e => inside({ x: px, y: py }, e));

// Pixels between two points looked at along a walk past an ellipse: less than the thinnest is deep.
const STEP_PX = 8;
// Whether the walk from `a` to `b` passes over any of `blocks` but one either end is on: a friend
// set down on furniture walks off it, and one going to a seat there walks onto it. An outline is
// crossed where the walk crosses one of its sides; an ellipse is looked at along the walk.
function crossesIn(blocks, a, b) {
  const open = blocks.filter(
    e =>
      Math.max(a.x, b.x) >= e.x - e.rx &&
      Math.min(a.x, b.x) <= e.x + e.rx &&
      Math.max(a.y, b.y) >= e.y - e.ry &&
      Math.min(a.y, b.y) <= e.y + e.ry &&
      !inside(a, e) &&
      !inside(b, e),
  );
  if (!open.length) return false;
  if (open.some(e => e.poly?.some((c, i, poly) => cross(a, b, c, poly[(i + 1) % poly.length])))) return true;
  // A walk exactly through two corners crosses no side, but its middle is on the piece.
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  if (open.some(e => e.poly && inPolygon(mid, e.poly))) return true;
  const round = open.filter(e => !e.poly);
  if (!round.length) return false;
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / STEP_PX);
  for (let i = 1; i < steps; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps };
    if (round.some(e => inside(p, e))) return true;
  }
  return false;
}
/** Whether a walk between two feet (yard pixels) passes over furniture. */
export const crossesFurniture = (a, b) => crossesIn(blocksNow(), a, b);

// How far a friend's feet keep from furniture it walks around, in pixels: about half its body.
const ROOM = 28;
/** The points (yard pixels) a friend's feet pass on the way from `a` to `b` so it walks around the
 * furniture instead of over it: none where the way is clear, and none where no way round is found
 * (it walks straight, as before). A seat on furniture's back half (a desk's, under its front) is
 * reached and left from behind it, never over the front. `room` is how far the feet keep off. */
export function wayAround(a, b, room = ROOM) {
  const blocks = blocksNow();
  if (!blocks.length) return [];
  const { left, right, top, bottom } = field();
  const onFloor = p => p.x >= left + room / 2 && p.x <= right - room / 2 && p.y >= top && p.y <= bottom;
  const free = p => onFloor(p) && !blocks.some(e => inside(p, e));
  // Behind the furniture whose back half `p` is on, or null.
  const behind = p => {
    const e = blocks.find(e => inside(p, e));
    if (!e || p.y >= e.y) return null;
    const back = { x: p.x, y: Math.max(top, e.y - e.ry - room / 2) };
    return free(back) ? back : null;
  };
  const out = behind(a),
    into = behind(b),
    start = out ?? a,
    goal = into ?? b;
  // On the same furniture, or behind it already, a friend sits straight down or gets straight up.
  const near = (p, back) => !back || p.y <= back.y + room / 2,
    same = blocks.find(e => inside(a, e) && inside(b, e));
  if ((same || (near(a, into) && near(b, out))) && !crossesIn(blocks, a, b)) return [];
  const route = crossesIn(blocks, start, goal) ? shortestWay(blocks, start, goal, room, free) : [];
  if (!route) return [];
  return [...(out ? [out] : []), ...route, ...(into ? [into] : [])];
}
// An ellipse's way round: the corners of its box, `room` off it (half that up and down).
const boxCorners = (e, room) =>
  [-1, 1].flatMap(sx => [-1, 1].map(sy => ({ x: e.x + sx * (e.rx + room), y: e.y + sy * (e.ry + room / 2) })));
// An outline's way round: each corner moved out along both its sides' outward normals (a square
// corner `room` out each way, half that up and down; a straight run of sides `room` straight out).
// A corner that turns inward moves into the furniture, and the way leaves it out (free).
function outerCorners(e, room) {
  const poly = e.poly,
    n = poly.length;
  const normals = poly.map((a, i) => {
    const b = poly[(i + 1) % n],
      len = Math.hypot(b.x - a.x, b.y - a.y) || 1,
      out = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len },
      mid = { x: (a.x + b.x) / 2 + out.x, y: (a.y + b.y) / 2 + out.y };
    return inside(mid, e) ? { x: -out.x, y: -out.y } : out;
  });
  return poly.map((p, i) => {
    const m = normals[(i + n - 1) % n],
      k = normals[i],
      bend = Math.max(0.5, 1 + m.x * k.x + m.y * k.y);
    return { x: p.x + ((m.x + k.x) / bend) * room, y: p.y + ((m.y + k.y) / bend) * (room / 2) };
  });
}
// The shortest way from `a` to `b` by the corners of the furniture, each `room` off it (half that
// up and down, as the floor is seen at a slant): the corners passed, or null when none leads there.
function shortestWay(blocks, a, b, room, free) {
  const corners = blocks.flatMap(e => (e.poly ? outerCorners(e, room) : boxCorners(e, room)));
  const nodes = [a, ...corners.filter(free), b],
    last = nodes.length - 1,
    far = nodes.map(() => Infinity),
    from = nodes.map(() => -1),
    done = nodes.map(() => false);
  far[0] = 0;
  for (;;) {
    let i = -1;
    for (let j = 0; j <= last; j++) if (!done[j] && far[j] < Infinity && (i < 0 || far[j] < far[i])) i = j;
    if (i < 0) return null;
    if (i === last) break;
    done[i] = true;
    for (let j = 1; j <= last; j++) {
      if (done[j]) continue;
      const d = far[i] + Math.hypot(nodes[j].x - nodes[i].x, nodes[j].y - nodes[i].y);
      if (d < far[j] && !crossesIn(blocks, nodes[i], nodes[j])) [far[j], from[j]] = [d, i];
    }
  }
  const way = [];
  for (let i = from[last]; i > 0; i = from[i]) way.unshift(nodes[i]);
  return way;
}

/** The furniture fronts of a yard `w` by `h` with a picture of `sourceWidth` by `sourceHeight`: each
 * one's box in yard pixels, its `shape` (the outline cut from that box, as [x, y] fractions of it;
 * the whole box when it has none), and `z`, the layer of a friend whose feet are on its foot line
 * (views.js place, depthAt), so a friend standing behind it is drawn under it. */
export function frontsIn(w, h, sourceWidth, sourceHeight) {
  const fronts = shape().fronts;
  if (!fronts?.length) return [];
  const f = environmentFrame(w, h, scene, sourceWidth, sourceHeight);
  return fronts.map(front => ({
    shape: front.shape ?? null,
    x: f.x + front.x * f.width,
    y: f.y + front.y * f.height,
    width: front.width * f.width,
    height: front.height * f.height,
    z: depthAt(f.y + front.foot * f.height),
  }));
}
