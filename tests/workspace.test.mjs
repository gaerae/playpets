// Agent workspaces (docs/design/2026-11-11-agent-workspaces.md): stations a friend goes to for its
// agent's state, furniture that strolls keep off and that is drawn in front of a seated friend,
// a place's own depth, and pots wherever the floor has no soil.
import assert from 'node:assert/strict';
import test from 'node:test';
import { worlds as shipped } from './support/content.mjs';
import { element, installDom } from './support/dom.mjs';

globalThis.playPets = { updatePet: async () => ({ ok: true, data: null }) };
const { reduced } = await import('../src/core/sprites.js');
const { setData, views } = await import('../src/core/state.js');
const { FADE_MS } = await import('../src/core/status.js');
const { DEPTH_FAR, depthScale, EDGE, field, footOf, footTarget, geometry, measureYard, propZoom, sizeOf, yardZoom } =
  await import('../src/yard/field.js');
const { moveFriends } = await import('../src/yard/motion.js');
const { scene } = await import('../src/yard/world.js');
const { useWorlds, worldHasSoil, worlds } = await import('../src/yard/worlds.js');
const { blocked, crossesFurniture, frontsIn, stationAt, wayAround } = await import('../src/yard/workspace.js');
const { loungeTarget, sitOut } = await import('../src/yard/lounge.js');
const { forPerson, release, rest, sendTo } = await import('../src/yard/trips.js');
const { dutyAfresh, station } = await import('../src/yard/duty.js');

// A picture of 1536 by 1024 in a yard of the same size: its fractions are the yard's.
const room = {
  id: 'test-room',
  fit: 'cover-bottom',
  geometry: {
    fieldTop: 0.4,
    depthFar: 0.6,
    stations: {
      desks: [
        { x: 0.3, y: 0.55 },
        { x: 0.6, y: 0.55 },
      ],
      approval: { x: 0.5, y: 0.85 },
      rest: { x: 0.15, y: 0.6 },
    },
    blocks: [{ x: 0.3, y: 0.58, rx: 0.06, ry: 0.03 }],
    fronts: [
      {
        x: 0.24,
        y: 0.5,
        width: 0.12,
        height: 0.1,
        foot: 0.6,
        shape: [
          [0, 0.2],
          [1, 0.2],
          [1, 1],
          [0, 1],
        ],
      },
    ],
  },
  capabilities: {
    sky: true,
    weather: true,
    soil: false,
    wildlife: false,
    fishing: false,
    seasonalEffects: false,
    ambient: false,
  },
};

function inRoom(t) {
  installDom(t, { anyId: true, props: { rect: { width: 1536, height: 1024 } } });
  globalThis.document.querySelector = () => null;
  const before = { list: [...worlds], world: scene.world, reduced: reduced.matches };
  useWorlds([...shipped, room]);
  scene.world = room.id;
  reduced.matches = false;
  measureYard();
  views.clear();
  t.after(() => {
    useWorlds(before.list);
    scene.world = before.world;
    reduced.matches = before.reduced;
    // A friend sitting down may say a line (lounge.js), whose bubble hides on a timer of a few
    // seconds; left running, it kept the whole file waiting for it after the tests had finished.
    for (const v of views.values()) clearTimeout(v.bubbleTimer);
    views.clear();
  });
}
const friend = (id, more = {}) => {
  const v = { pet: { id, size: 96, x: 0.5, y: 0.3 }, x: 0.5, y: 0.3, nextWander: Infinity, ...more };
  Object.assign(v, { button: element(), label: element() });
  const { w, h, top } = geometry(v.pet);
  v.px = EDGE + v.x * w;
  v.py = top + v.y * h;
  views.set(id, v);
  return v;
};
const agent = states =>
  setData({
    statuses: Object.fromEntries(
      Object.entries(states).map(([id, state]) => [id, { state, source: 'agent', at: Date.now() }]),
    ),
  });
const at = (v, x, y) => footTarget(v, 1536 * x, 1024 * y, 0);

test('a floor without soil is told apart from a place without a sky', () => {
  const cellar = { id: 'cellar', capabilities: { sky: false } };
  useWorlds([...shipped, room, cellar]);
  try {
    assert.equal(worldHasSoil('woodland'), true);
    assert.equal(worldHasSoil(cellar.id), false, 'no sky and no soil said: none');
    assert.equal(worldHasSoil(room.id), false, 'a sky through the glass, a paved floor');
  } finally {
    useWorlds(shipped);
  }
});

test('a place may say how small friends at the back look', t => {
  inRoom(t);
  assert.equal(depthScale(0), 0.6);
  assert.equal(depthScale(1), 1);
  scene.world = 'woodland';
  assert.equal(depthScale(0), DEPTH_FAR);
});

// A wider window shows the picture larger from its foot: the front stays, the back is cut off.
const wide = (width, height) => {
  globalThis.document.getElementById = () => ({ dataset: {}, getBoundingClientRect: () => ({ width, height }) });
  measureYard();
};

test('in a room, friends grow with the picture past the size it was drawn for, and keep their size in a small window', t => {
  inRoom(t);
  const close = (a, b) => Math.abs(a - b) < 0.001;
  // The picture fills a window 850px tall at 850/1024: the size its furniture was drawn for.
  wide(1180, 850);
  assert.equal(yardZoom(), 1);
  // Larger, the picture and the friends grow alike, so a desk stays as tall next to a friend.
  wide(1920, 1080);
  assert.ok(close(yardZoom(), 1920 / 1536 / (850 / 1024)), `${yardZoom()}`);
  wide(2560, 1440);
  assert.equal(yardZoom(), 2, 'up to twice the friend size');
  scene.world = 'workshop';
  wide(1920, 1080);
  assert.ok(close(yardZoom(), 1920 / 1536 / (850 / 1024)), 'the garden workshop is a room too');
  // Wider than 16:9, the workshop shows its safe rect's height and leaves its sides to its mirrored
  // edge: friends stay as big next to a desk as the picture shown is.
  const [, top, , bottom] = shipped.find(w => w.id === 'workshop').geometry.safe;
  wide(2560, 1080);
  assert.ok(close(yardZoom(), 1080 / ((bottom - top) * 1024) / (850 / 1024)), `a very wide workshop ${yardZoom()}`);
  // Small, friends keep the size that reads, larger than the picture shrinks them to.
  scene.world = room.id;
  wide(300, 210);
  assert.equal(yardZoom(), 0.375);
  // A strip shows a slice of the picture: friends, and gifts with them, grow no taller than its
  // height allows, as outdoors, though the painted furniture is larger.
  wide(900, 260);
  assert.ok(close(yardZoom(), 260 / 380), `a strip ${yardZoom()}`);
  wide(2400, 300);
  assert.ok(close(yardZoom(), 300 / 380), `a long strip ${yardZoom()}`);
  assert.ok(close(propZoom(), 300 / 380), 'a gift too');
  // Outdoors too, friends grow with the painting, so they stay as big next to the house.
  scene.world = 'woodland';
  wide(1180, 850);
  assert.equal(yardZoom(), 1);
  wide(1920, 1080);
  assert.ok(close(yardZoom(), 1920 / 1536 / (850 / 1024)), `outdoors ${yardZoom()}`);
  assert.equal(propZoom(), yardZoom(), 'and what stands on the grass with them');
  wide(2560, 1440);
  assert.equal(yardZoom(), 2);
  wide(300, 210);
  assert.equal(yardZoom(), 0.375, 'small, as before');
  // A strip along the screen's edge shows a slice of a wide picture: friends still fit its height.
  wide(2400, 300);
  assert.ok(yardZoom() <= 300 / 380 + 1e-9, `strip ${yardZoom()}`);
});

test("in a window wider than the picture, the floor begins where the picture's floor shows, and the back desks are seats", t => {
  inRoom(t);
  // 1920 by 1080: the picture is 1920 by 1280 from its foot, so its top 200px are cut off.
  wide(1920, 1080);
  assert.ok(Math.abs(field().top - stationAt({ x: 0.5, y: room.geometry.fieldTop }).y) < 1e-6);
  const a = friend('a'),
    b = friend('b');
  agent({ a: 'working', b: 'working' });
  moveFriends(1000, 50);
  const seat = footTarget(a, 1920 * 0.3, 1080 - 1280 * 0.45, 0);
  assert.ok(Math.abs(a.target.x - seat.x) < 1e-6 && Math.abs(a.target.y - seat.y) < 1e-6, 'a desk at the back');
  assert.ok(b.target, 'the second desk too');
  // A friend at a desk is as deep, and so as large next to it, as in a window of the picture's shape.
  const deep = depthScale(a.target.y);
  wide(1536, 1024);
  assert.ok(Math.abs(depthScale(footTarget(a, 1536 * 0.3, 1024 * 0.55, 0).y) - deep) < 0.01);
});

// Outdoors the picture is placed to keep its safe rect in view (environment.js environmentFrame),
// so the field's top is where the picture's own line falls in the window, at any shape.
test("outdoors the field begins at the picture's own line, wherever the window puts the picture", t => {
  inRoom(t);
  scene.world = 'woodland';
  const line = shipped.find(w => w.id === 'woodland').geometry.fieldTop;
  for (const [width, height] of [
    [1180, 850],
    [2560, 1080],
    [1920, 1080],
    [820, 1000],
  ]) {
    wide(width, height);
    const want = stationAt({ x: 0.5, y: line }).y;
    assert.ok(Math.abs(field().top - want) < 1e-6, `${width}x${height}: ${field().top} against ${want}`);
  }
});

test('a station is where the picture puts it, and cropped away it lies outside the window', t => {
  inRoom(t);
  assert.deepEqual(stationAt({ x: 0.5, y: 0.85 }), { x: 768, y: 1024 * 0.85 });
  wide(3072, 1024);
  assert.deepEqual(stationAt({ x: 0.5, y: 0.85 }), { x: 1536, y: 1024 - 2048 * 0.15 });
  assert.ok(stationAt({ x: 0.5, y: 0.3 }).y < 0, 'a desk at the back is out of the window');
});

test('with its station cropped away, a friend is not sent behind the furniture in front of it', t => {
  inRoom(t);
  // 3072 by 300: the picture is 3072 by 2048 from its foot, so only its lowest 15% shows.
  wide(3072, 300);
  const a = friend('a'),
    b = friend('b'),
    c = friend('c');
  agent({ a: 'waiting', b: 'working', c: 'done' });
  moveFriends(1000, 50);
  assert.equal(a.target?.y, 1, 'waiting, it comes to the front of the yard instead');
  assert.equal(b.target, null, 'working, it stays where it stands');
  assert.equal(c.target, null, 'done, it rests where it stands');
});

// The shipped workshop, not the test room: its stations stand on its floor, clear of its furniture,
// and a small window keeps the approval spot and two desks in view (the design's "Small windows").
test("the garden workshop's stations stand on its floor, off its furniture, and in view down to 300 by 210", t => {
  inRoom(t);
  scene.world = 'workshop';
  const { geometry: shape } = shipped.find(w => w.id === 'workshop'),
    { desks, approval, rest } = shape.stations;
  for (const s of [...desks, approval, rest]) {
    assert.ok(s.y > shape.fieldTop && s.y <= 1 && s.x >= 0 && s.x <= 1, `${s.x},${s.y} is on the floor`);
  }
  const seen = (width, height) => {
    wide(width, height);
    const v = friend('seen');
    return { approval: station(v, approval), desks: desks.filter(d => station(v, d)).length };
  };
  for (const [width, height] of [
    [1180, 850],
    [800, 560],
    [300, 210],
  ]) {
    wide(width, height);
    for (const s of [approval, rest]) {
      const at = stationAt(s);
      assert.equal(blocked(at.x, at.y), false, `at ${width} by ${height}, ${s.x},${s.y} is clear of furniture`);
    }
    const { approval: spot, desks: shown } = seen(width, height);
    assert.ok(spot, `at ${width} by ${height}, the approval spot shows`);
    assert.ok(shown >= 2, `at ${width} by ${height}, ${shown} desks show`);
  }
  assert.ok(seen(900, 260).approval, 'in a strip, the approval spot still shows');
});

test('working friends sit at desks in turn, keep theirs, and the extra one stands beside one', t => {
  inRoom(t);
  const a = friend('a'),
    b = friend('b'),
    c = friend('c');
  agent({ a: 'working', b: 'working', c: 'working' });
  moveFriends(1000, 50);
  assert.deepEqual(a.target, at(a, 0.3, 0.55));
  assert.deepEqual(b.target, at(b, 0.6, 0.55));
  assert.equal(c.target.y, at(c, 0.3, 0.55).y, 'beside a desk');
  assert.ok(Math.abs(c.target.x - a.target.x) > 0.01);
  assert.equal(a.trip.save, false);
  // Back at work after a break, each has its own desk again.
  agent({ a: 'idle', b: 'idle', c: 'idle' });
  moveFriends(1050, 50);
  agent({ b: 'working', a: 'working' });
  moveFriends(1100, 50);
  assert.deepEqual(a.target, at(a, 0.3, 0.55));
  assert.deepEqual(b.target, at(b, 0.6, 0.55));
});

test('past two beside each desk, a working friend works where it stands', t => {
  inRoom(t);
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    all = ids.map(id => friend(id));
  agent(Object.fromEntries(ids.map(id => [id, 'working'])));
  moveFriends(1000, 50);
  const [a, b, ...rest] = all,
    body = sizeOf(a.pet);
  assert.deepEqual(a.target, at(a, 0.3, 0.55));
  assert.deepEqual(b.target, at(b, 0.6, 0.55));
  // Beside a desk: a body to the right of each desk in turn, then a body to the left.
  const beside = [1, -1].flatMap(side => [0.3, 0.6].map(x => footTarget(a, 1536 * x + side * body, 1024 * 0.55, 0)));
  rest.slice(0, 4).forEach((v, i) => assert.deepEqual(v.target, beside[i], `${v.pet.id} stands beside a desk`));
  assert.equal(rest[4].target, null, 'the seventh works where it stands');
});

// A finished or failed agent fades (status.js FADE_MS): the friend leaves its station with no word.
test('a done or failed friend leaves its station when the state fades, without a new word', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  inRoom(t);
  const a = friend('a'),
    b = friend('b');
  agent({ a: 'done', b: 'error' });
  moveFriends(1000, 50);
  assert.deepEqual(a.target, at(a, 0.15, 0.6), 'done, it rests in the corner');
  assert.deepEqual(b.target, at(b, 0.3, 0.55), 'failed, it stays at a desk');
  // Each has reached its station, away from its own place.
  for (const v of [a, b]) {
    Object.assign(v, v.target);
    v.target = null;
    v.trip = null;
  }
  t.mock.timers.tick(FADE_MS + 1000);
  moveFriends(1050, 50);
  for (const v of [a, b]) {
    assert.deepEqual(v.target, { x: 0.5, y: 0.3 }, `${v.pet.id} walks back to its own place`);
    assert.equal(v.spot, null);
  }
});

test('an error stays at the desk; waiting goes to the approval spot; done rests in the corner and stays', t => {
  inRoom(t);
  const a = friend('a');
  agent({ a: 'error' });
  moveFriends(1000, 50);
  assert.deepEqual(a.target, at(a, 0.3, 0.55));
  agent({ a: 'waiting' });
  moveFriends(1050, 50);
  assert.deepEqual(a.target, at(a, 0.5, 0.85));
  agent({ a: 'done' });
  moveFriends(1100, 50);
  assert.deepEqual(a.target, at(a, 0.15, 0.6));
  // It has reached the corner: a walk sets off slowly (core/physics.js), so three frames leave it
  // all but at home.
  Object.assign(a, a.target);
  a.target = null;
  a.trip = null;
  a.nextWander = 0;
  moveFriends(60000, 50);
  assert.equal(a.target, null, 'it does not wander off the rest corner');
  agent({ a: 'idle' });
  moveFriends(60050, 50);
  assert.deepEqual(a.target, { x: 0.5, y: 0.3 }, 'idle again, it walks back to its own place');
});

// A new place is a new look at the friends: one whose agent already works sits down in the room,
// and leaving the room lets go of the desk, so the friend stands at its own place again.
test('entering a workspace seats each friend for the state its agent already reported, and leaving lets go of the station', t => {
  inRoom(t);
  scene.world = 'woodland';
  measureYard();
  const a = friend('a');
  agent({ a: 'working' });
  moveFriends(1000, 50);
  assert.equal(a.target, null, 'outdoors, it works where it stands');
  // The place changes as app.js worldChanged does it: trips end, the scene moves, each friend afresh.
  const go = world => {
    release(a);
    scene.world = world;
    measureYard();
    dutyAfresh(a);
  };
  go(room.id);
  moveFriends(1050, 50);
  assert.deepEqual(a.target, at(a, 0.3, 0.55), 'in the room, it sits at a desk');
  assert.equal(a.spot?.kind, 'desk');
  go('woodland');
  assert.equal(a.spot, null, 'the desk stays in the room');
  moveFriends(1100, 50);
  assert.equal(a.target, null, 'outdoors again, it works where it stands');
});

test('two waiting friends stand side by side at the approval spot', t => {
  inRoom(t);
  const a = friend('a'),
    b = friend('b');
  agent({ a: 'waiting', b: 'waiting' });
  moveFriends(1000, 50);
  assert.equal(a.target.y, b.target.y);
  assert.notEqual(a.target.x, b.target.x);
});

test('furniture blocks the end of a stroll, as a tree does', t => {
  inRoom(t);
  assert.equal(blocked(1536 * 0.3, 1024 * 0.58), true);
  assert.equal(blocked(1536 * 0.3 + 1536 * 0.059, 1024 * 0.58), true);
  assert.equal(blocked(1536 * 0.5, 1024 * 0.58), false);
  assert.equal(blocked(1536 * 0.3, 1024 * 0.62), false);
});

// Feedback: in the garden workshop friends walked over the tables, as only a stroll's end kept off
// them. A walk across furniture goes around it, and into or out of a seat behind it from behind.
const P = (x, y) => ({ x: 1536 * x, y: 1024 * y });
const clearAll = path => path.slice(1).every((p, i) => !crossesFurniture(path[i], p));
test('a walk across furniture goes around it; one clear of it goes straight', t => {
  inRoom(t);
  assert.equal(crossesFurniture(P(0.3, 0.7), P(0.3, 0.5)), true);
  assert.equal(crossesFurniture(P(0.5, 0.7), P(0.5, 0.5)), false);
  // Set down on it, a friend walks off it.
  assert.equal(crossesFurniture(P(0.3, 0.6), P(0.3, 0.7)), false);
  assert.deepEqual(wayAround(P(0.5, 0.7), P(0.5, 0.5)), []);
  const way = wayAround(P(0.3, 0.7), P(0.3, 0.5));
  assert.ok(way.length >= 2, 'by a front corner and a back one');
  assert.ok(clearAll([P(0.3, 0.7), ...way, P(0.3, 0.5)]));
  for (const p of way) assert.equal(blocked(p.x, p.y), false);
});

test('a friend goes to a seat behind furniture from behind it, and leaves it the same way', t => {
  inRoom(t);
  const seat = P(0.3, 0.57),
    back = 1024 * (0.58 - 0.03);
  assert.equal(blocked(seat.x, seat.y), true, 'the seat is on the furniture, under its front');
  const into = wayAround(P(0.3, 0.75), seat);
  assert.ok(into.at(-1).y < back, 'the last step in comes from behind');
  assert.ok(clearAll([P(0.3, 0.75), ...into]));
  const out = wayAround(seat, P(0.3, 0.75));
  assert.ok(out[0].y < back, 'the first step out goes behind');
  assert.ok(clearAll([...out, P(0.3, 0.75)]));
  // Already behind it, a friend sits straight down.
  assert.deepEqual(wayAround(P(0.3, 0.45), seat), []);
});

test('a friend sent across furniture walks around it and arrives', t => {
  inRoom(t);
  const a = friend('a');
  Object.assign(a, at(a, 0.3, 0.72));
  const { w, h, top } = geometry(a.pet, a.x);
  a.px = EDGE + a.x * w;
  a.py = top + a.y * h;
  let arrived = 0;
  sendTo(a, at(a, 0.3, 0.46), { save: false, arrive: () => arrived++ });
  a.leftAt = 0;
  let now = 1000;
  for (let i = 0; i < 2000 && !arrived; i++) {
    moveFriends((now += 16), 16);
    const feet = footOf(a);
    assert.equal(blocked(feet.x, feet.y), false, `step ${i} at ${Math.round(feet.x)},${Math.round(feet.y)}`);
  }
  assert.equal(arrived, 1);
});

// Feedback: an ellipse round a desk left its corners open, and friends walked across a desk's legs
// and the bench's ends. Furniture may be an outline (`shape`, picture fractions), as the workshop's is.
test('furniture drawn as an outline blocks its corners, and a walk past them goes round', t => {
  inRoom(t);
  room.geometry.blocks.push({
    shape: [
      [0.5, 0.7],
      [0.7, 0.7],
      [0.7, 0.8],
      [0.5, 0.8],
    ],
  });
  t.after(() => room.geometry.blocks.pop());
  // Its corners, which an ellipse in the same box leaves open, are on it; just outside is not.
  for (const [x, y] of [
    [0.505, 0.705],
    [0.695, 0.795],
    [0.6, 0.75],
  ])
    assert.equal(blocked(...Object.values(P(x, y))), true, `${x},${y}`);
  for (const [x, y] of [
    [0.49, 0.75],
    [0.6, 0.81],
    [0.71, 0.69],
  ])
    assert.equal(blocked(...Object.values(P(x, y))), false, `${x},${y}`);
  // Across a corner is across it.
  assert.equal(crossesFurniture(P(0.48, 0.72), P(0.52, 0.68)), true);
  const way = wayAround(P(0.6, 0.85), P(0.6, 0.65));
  assert.ok(way.length >= 2, 'by two corners');
  assert.ok(clearAll([P(0.6, 0.85), ...way, P(0.6, 0.65)]));
  for (const p of way) assert.equal(blocked(p.x, p.y), false);
});

// Review: a walk exactly through two opposite corners crosses no side, yet goes over the piece.
// These corners land on whole pixels, so the walk meets them exactly.
test('a walk from corner to corner of an outline is over it', t => {
  inRoom(t);
  room.geometry.blocks.push({
    shape: [
      [0.5, 0.5],
      [0.75, 0.5],
      [0.75, 0.75],
      [0.5, 0.75],
    ],
  });
  t.after(() => room.geometry.blocks.pop());
  assert.equal(crossesFurniture(P(0.375, 0.375), P(0.875, 0.875)), true);
  assert.equal(crossesFurniture(P(0.375, 0.375), P(0.875, 0.3)), false, 'a walk past it is clear');
});

// The shipped workshop: every piece is an outline, each desk's legs and the bench's ends are on it,
// the floor between them is not, and a friend reaches each seat and crosses the room without its
// feet ever on a piece.
test("the garden workshop's furniture is outlined to its legs, and friends walk round all of it", t => {
  inRoom(t);
  scene.world = 'workshop';
  const { geometry: shape } = shipped.find(w => w.id === 'workshop');
  for (const b of shape.blocks) assert.ok(b.shape?.length >= 4, `${JSON.stringify(b).slice(0, 40)} is an outline`);
  const on = (x, y) => blocked(1536 * x, 1024 * y);
  // Desks' legs, front and back, at both ends; the bench's legs and its plants; the lamp post;
  // the tea table and its cushions.
  for (const [x, y] of [
    [0.165, 0.65],
    [0.375, 0.65],
    [0.16, 0.62],
    [0.49, 0.65],
    [0.7, 0.65],
    [0.155, 0.92],
    [0.29, 0.92],
    [0.13, 0.9],
    [0.335, 0.91],
    [0.855, 0.6],
    [0.78, 0.61],
    [0.94, 0.56],
    [0.06, 0.58],
  ])
    assert.ok(on(x, y), `${x},${y} is furniture`);
  // The floor between the desks, in front of them, before the bench and on the tea rug's edge.
  for (const [x, y] of [
    [0.43, 0.6],
    [0.3, 0.7],
    [0.6, 0.7],
    [0.22, 0.96],
    [0.42, 0.885],
    [0.855, 0.655],
    [0.74, 0.6],
  ])
    assert.ok(!on(x, y), `${x},${y} is floor`);
  for (const desk of shape.stations.desks) {
    const seat = stationAt(desk),
      front = P(desk.x, 0.75),
      into = wayAround(front, seat);
    assert.ok(into.length, `${desk.x}: a way to the seat`);
    assert.ok(clearAll([front, ...into]), `${desk.x}: the way in is clear`);
  }
  const a = friend('a');
  Object.assign(a, at(a, 0.27, 0.75));
  const { w, h, top } = geometry(a.pet, a.x);
  a.px = EDGE + a.x * w;
  a.py = top + a.y * h;
  let arrived = 0;
  sendTo(a, at(a, 0.6, 0.47), { save: false, arrive: () => arrived++ });
  a.leftAt = 0;
  let now = 1000;
  for (let i = 0; i < 3000 && !arrived; i++) {
    moveFriends((now += 16), 16);
    const feet = footOf(a);
    assert.equal(blocked(feet.x, feet.y), false, `step ${i} at ${Math.round(feet.x)},${Math.round(feet.y)}`);
  }
  assert.equal(arrived, 1);
});

test("a desk's front is drawn over a friend whose feet are behind its foot line", async t => {
  inRoom(t);
  const [front] = frontsIn(1536, 1024);
  assert.deepEqual(
    { shape: front.shape, x: front.x, y: front.y, width: front.width, height: front.height },
    {
      shape: [
        [0, 0.2],
        [1, 0.2],
        [1, 1],
        [0, 1],
      ],
      x: 1536 * 0.24,
      y: 1024 * 0.5,
      width: 1536 * 0.12,
      height: 1024 * 0.1,
    },
  );
  // Friends are layered by where their feet are (views.js place, depthAt): a friend seated at the
  // desk, its feet 10px behind the front's foot line, is under it; 10px in front, over it.
  const { place } = await import('../src/yard/views.js');
  const foot = 1024 * 0.6;
  for (const [gap, over] of [
    [-10, false],
    [10, true],
  ]) {
    const a = friend('a');
    Object.assign(a, at(a, 0.3, (foot + gap) / 1024));
    place(a);
    assert.equal(a.z > front.z, over, `${gap}px from the foot line`);
  }
});

test("a friend wears its tag at its feet, standing or seated at a desk, so a desk's front never puts it over the face", async t => {
  inRoom(t);
  const { place } = await import('../src/yard/views.js');
  const { petHeight } = await import('../src/yard/field.js');
  const a = friend('a', { y: 0.2 });
  a.body = element();
  // Where the tag starts: the label's top plus the body's room in it.
  const tagTop = () => Number(/,([-\d.]+)px\)/.exec(a.label.style.transform)[1]) + parseFloat(a.body.style.height);
  for (const spot of [null, { kind: 'desk', x: 0.5, y: 0.2 }]) {
    a.spot = spot;
    place(a);
    assert.ok(Math.abs(tagTop() - (a.py + petHeight(a.pet))) < 1e-6, spot ? 'seated' : 'standing');
  }
});

test('a workspace takes the outdoor light, and its glass is not washed over as a painted window is', async () => {
  const { environmentLook, paintEnvironment } = await import('../src/yard/environment.js');
  // The room and the view through its glass share one light: a darker view alone would need its
  // own mask, and a pane's rectangle also covers frames, walls and plants.
  for (const period of ['morning', 'day', 'evening', 'night'])
    for (const weather of ['clear', 'rain']) {
      const at = { season: 'summer', period, weather };
      const { art, ...light } = environmentLook({ ...at, world: 'workshop' });
      const { art: _, ...outdoors } = environmentLook({ ...at, world: 'woodland' });
      assert.equal(art, 'workshop');
      assert.deepEqual(light, outdoors);
    }
  // Rain over the yard's own sky already greys what the glass shows.
  let fills = 0;
  const ctx = {
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip() {},
    drawImage() {},
    fillRect() {
      fills++;
    },
  };
  paintEnvironment(ctx, { width: 1536, height: 1024 }, 1180, 850, {
    world: 'workshop',
    season: 'summer',
    period: 'day',
    weather: 'rain',
  });
  assert.equal(fills, 1, 'the outdoor rain tint only');
});

// An rng giving these numbers in turn, then 0.99.
const draws =
  (...values) =>
  () =>
    values.length ? values.shift() : 0.99;
const SEAT = 0.1,
  TEA = 0.6,
  BENCH = 0.9;
// Walks a friend the rest of its way, as a frame at the end of a trip does.
function arrive(v, now) {
  v.x = v.target.x;
  v.y = v.target.y;
  moveFriends(now, 50);
}

test('with no agent, an idle friend now and then sits at a free seat, has tea or sits by the bench, then strolls on', t => {
  inRoom(t);
  agent({});
  const a = friend('a', { bubble: element() }),
    b = friend('b', { bubble: element() }),
    c = friend('c', { bubble: element() });
  // A first frame reads each friend's agent state.
  moveFriends(900, 50);
  assert.equal(loungeTarget(a, 1000, draws(0.9)), null, 'most of the time it strolls instead');
  assert.deepEqual(loungeTarget(a, 1000, draws(0, SEAT)), at(a, 0.3, 0.55));
  assert.equal(a.trip.save, false, 'its own place stays where it lives');
  assert.equal(a.own, true, 'its own trip');
  assert.deepEqual(loungeTarget(b, 1000, draws(0, SEAT)), at(b, 0.6, 0.55), 'the next free seat');
  assert.deepEqual(loungeTarget(c, 1000, draws(0, TEA)), at(c, 0.15, 0.6));
  arrive(a, 1100);
  assert.equal(a.target, null);
  assert.ok(a.doing, 'seated a while');
  moveFriends(1100 + 20000, 50);
  assert.ok(a.doing, 'still seated after 20 seconds');
  // Sitting costs one comparison a frame; when the time is up it gets up and strolls on.
  sitOut(a, 1100 + 120000);
  assert.equal(a.doing, null);
  assert.equal(a.spot, null);
  assert.equal(loungeTarget(a, 1100 + 121000, draws(0, SEAT)), null, 'not straight back to a seat');
  const d = friend('d', { bubble: element() });
  moveFriends(122200, 50);
  assert.deepEqual(loungeTarget(d, 1000, draws(0, BENCH)), at(d, 0.5, 0.85));
  // Another place: a friend sitting there gets up at once.
  arrive(d, 122300);
  assert.ok(d.doing);
  scene.world = shipped.find(w => !w.geometry?.stations).id;
  sitOut(d, 122400);
  assert.equal(d.doing, null);
});

test('no two friends share a seat, and one that is only sitting gives way to an agent and to the person', t => {
  inRoom(t);
  agent({});
  const a = friend('a', { bubble: element() }),
    b = friend('b', { bubble: element() }),
    c = friend('c', { bubble: element() });
  moveFriends(900, 50);
  loungeTarget(a, 1000, draws(0, SEAT));
  loungeTarget(b, 1000, draws(0, SEAT));
  assert.equal(loungeTarget(c, 1000, draws(0, SEAT)), null, 'both seats taken: it strolls');
  arrive(a, 1100);
  // Its friend's agent starts work: the seat goes to it, and the one sitting there walks home.
  agent({ c: 'working' });
  moveFriends(1200, 50);
  assert.deepEqual(c.target, at(c, 0.3, 0.55));
  assert.equal(a.doing, null);
  assert.equal(a.spot, null);
  assert.deepEqual(a.target, { x: 0.5, y: 0.3 });
  // A seat a working friend holds is not offered.
  a.target = null;
  a.trip = null;
  a.sitAgain = 0;
  assert.equal(loungeTarget(a, 5000, draws(0, SEAT)), null);
  // Its own agent's state takes a sitting friend at once.
  agent({ c: 'working', b: 'waiting' });
  moveFriends(1300, 50);
  assert.deepEqual(b.target, at(b, 0.5, 0.85));
  // The person asks for a friend: a free one first, else one only sitting.
  const e = friend('e', { bubble: element() });
  moveFriends(1350, 50);
  loungeTarget(e, 1000, draws(0, TEA));
  arrive(e, 1400);
  assert.equal(
    forPerson(0, 0, null, v => v === e),
    e,
  );
});

test('a friend picked up from its seat does not walk straight back to one', t => {
  inRoom(t);
  agent({});
  const a = friend('a', { bubble: element() });
  moveFriends(900, 50);
  loungeTarget(a, 1000, draws(0, TEA));
  arrive(a, 1100);
  assert.ok(a.doing);
  // What a press on the friend does (views.js): the trip and the sitting end.
  release(a);
  rest(a);
  assert.equal(a.spot, null);
  assert.equal(loungeTarget(a, 9000, draws(0, SEAT)), null, 'a while of strolling first');
  assert.ok(loungeTarget(a, 1000 + 61000, draws(0, SEAT)));
});

test('a friend whose agent waits takes the bench from a friend only sitting by it', t => {
  inRoom(t);
  agent({});
  const a = friend('a', { bubble: element() }),
    b = friend('b', { bubble: element() });
  moveFriends(900, 50);
  loungeTarget(a, 1000, draws(0, BENCH));
  arrive(a, 1100);
  agent({ b: 'waiting' });
  moveFriends(1200, 50);
  assert.deepEqual(b.target, at(b, 0.5, 0.85));
  assert.equal(a.spot, null);
});

test('outdoors and in rooms without stations, an idle friend strolls as before', t => {
  inRoom(t);
  agent({});
  scene.world = shipped.find(w => !w.geometry?.stations).id;
  const a = friend('a', { bubble: element() });
  assert.equal(
    loungeTarget(a, 1000, () => {
      throw new Error('no draw outdoors');
    }),
    null,
  );
});

// The workshop's sides in a very wide window are its edge out of focus (environment.js
// environmentFrame, paintSides), not floor: friends keep to the picture.
test('the blurred sides of a very wide workshop are not floor', t => {
  inRoom(t);
  scene.world = 'workshop';
  wide(2560, 1080);
  const side = stationAt({ x: -0.03, y: 0.8 }),
    floor = stationAt({ x: 0.03, y: 0.8 });
  assert.ok(side.x > 0, 'the side is in the window');
  assert.equal(blocked(side.x, side.y), true);
  assert.equal(blocked(floor.x, floor.y), false);
  wide(1920, 1080);
  const edge = stationAt({ x: 0.01, y: 0.8 });
  assert.equal(blocked(Math.max(edge.x, 2), edge.y), false, 'a window the picture covers has no sides');
});

// Nor is a way round the furniture by the picture's edge: its corners stay on the picture.
test('a way round furniture by the edge of a very wide workshop keeps to the picture', t => {
  inRoom(t);
  scene.world = 'workshop';
  wide(2560, 1080);
  const { left, right } = field();
  assert.ok(left > 0, 'the window has sides');
  let routes = 0;
  for (const [ax, ay, bx, by] of [
    // past the left shelf's front and the right crate's planter, from open floor to open floor
    [0.005, 0.68, 0.17, 0.455],
    [0.12, 0.62, 0.005, 0.68],
    [0.985, 0.56, 0.93, 0.49],
    [0.9, 0.52, 0.99, 0.6],
  ]) {
    const way = wayAround(stationAt({ x: ax, y: ay }), stationAt({ x: bx, y: by }));
    routes += way.length ? 1 : 0;
    for (const p of way)
      assert.ok(p.x >= left && p.x <= right, `${ax},${ay} to ${bx},${by}: ${Math.round(p.x)} off the picture`);
  }
  assert.ok(routes > 0, 'some walk goes round');
});

// Friends and gifts are sized by the picture and the window's height (field.js zoomFor): dragged
// wider into a strip, they ease to a strip's size with the picture instead of jumping at 3:1.
test('friends dragged from a wide window into a strip change size a little at a time', t => {
  inRoom(t);
  for (const world of ['woodland', 'workshop'])
    for (const h of [260, 500, 800]) {
      scene.world = world;
      let last = null;
      for (let w = Math.round(h * 2.2); w <= h * 3.3; w += 2) {
        wide(w, h);
        const now = [yardZoom(), propZoom()];
        if (last)
          now.forEach((z, i) => assert.ok(Math.abs(z / last[i] - 1) < 0.02, `${world} ${w}x${h}: ${last[i]} -> ${z}`));
        last = now;
      }
    }
});

// Narrower than 4:3, an outdoor picture shrinks to the part always seen across, with sky above
// (environment.js environmentFrame): friends shrink as much as it does from a 4:3 window as tall,
// so they stay as big next to the cottage, though never below a size that reads. A room covers
// its height there and keeps its friends.
test('in a tall, narrow window outdoors friends shrink with the picture, down to a size that reads', async t => {
  const { environmentFrame } = await import('../src/yard/environment.js');
  inRoom(t);
  scene.world = 'woodland';
  const picture = (w, h) => environmentFrame(w, h, { world: 'woodland' }).width;
  wide(1334, 1000);
  const square = yardZoom();
  wide(820, 1000);
  const close = (a, b) => Math.abs(a - b) < 0.01;
  assert.ok(close(yardZoom(), (square * picture(820, 1000)) / picture(1334, 1000)), `${yardZoom()} ${square}`);
  assert.ok(close(propZoom(), yardZoom()), 'what stands on the grass with them');
  wide(400, 1000);
  assert.ok(yardZoom() >= 0.6 - 1e-9, `a very narrow window ${yardZoom()}`);
  wide(1180, 850);
  assert.equal(yardZoom(), 1, 'a usual window is as before');
  scene.world = 'workshop';
  wide(820, 1000);
  const narrowRoom = yardZoom();
  wide(1334, 1000);
  assert.ok(close(narrowRoom, yardZoom()), 'a room keeps its friends');
});
