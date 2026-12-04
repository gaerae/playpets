// A window changing size frames the picture anew while friends keep their places on the field
// (yard/resettle.js): once the size settles, a seat follows its furniture, a friend left on the
// furniture comes back on free floor beside it, and a walk measures its way again.
import assert from 'node:assert/strict';
import test from 'node:test';
import { worlds as shipped } from './support/content.mjs';
import { element, installDom } from './support/dom.mjs';

const saved = [];
globalThis.playPets = {
  updatePet: async (id, place) => {
    saved.push([id, place]);
    return { ok: true, data: null };
  },
};
const { reduced } = await import('../src/core/sprites.js');
const { setGame, views } = await import('../src/core/state.js');
const { feetAt, geometry, measureYard, EDGE } = await import('../src/yard/field.js');
const { scene } = await import('../src/yard/world.js');
const { useWorlds, worlds } = await import('../src/yard/worlds.js');
const { blocked, stations } = await import('../src/yard/workspace.js');

const { station, spotNow } = await import('../src/yard/duty.js');
const { resettle, settleSoon, SETTLE_MS } = await import('../src/yard/resettle.js');

let size = { width: 1400, height: 900 };
function workshop(t) {
  installDom(t, { anyId: true, props: { rect: { width: size.width, height: size.height } } });
  globalThis.document.querySelector = () => null;
  const before = { list: [...worlds], world: scene.world, reduced: reduced.matches };
  useWorlds(shipped);
  scene.world = 'workshop';
  reduced.matches = false;
  resize(1400, 900);
  views.clear();
  saved.length = 0;
  t.after(() => {
    useWorlds(before.list);
    scene.world = before.world;
    reduced.matches = before.reduced;
    setGame(null);
    views.clear();
  });
}
function resize(width, height) {
  size = { width, height };
  globalThis.document.getElementById = () => ({
    dataset: {},
    getBoundingClientRect: () => ({ width, height }),
    classList: element().classList,
  });
  measureYard();
}
const friend = (id, at, more = {}) => {
  const v = { pet: { id, size: 96, x: at.x, y: at.y }, x: at.x, y: at.y, nextWander: Infinity, ...more };
  Object.assign(v, { button: element(), label: element() });
  const { w, h, top } = geometry(v.pet, v.x);
  v.px = EDGE + v.x * w;
  v.py = top + v.y * h;
  views.set(id, v);
  return v;
};
const onFurniture = (v, at = v) => {
  const feet = feetAt(v.pet, at);
  return blocked(feet.x, feet.y);
};
// A place on the floor that is free at 1400 by 900 and on the furniture at `width` by `height`.
function freeThenBlocked(width, height) {
  const probe = { pet: { id: 'probe', size: 96 } };
  for (let y = 0.05; y <= 1; y += 0.05)
    for (let x = 0.05; x <= 0.95; x += 0.05) {
      const at = { x: +x.toFixed(2), y: +y.toFixed(2) };
      resize(1400, 900);
      if (onFurniture(probe, at)) continue;
      resize(width, height);
      const on = onFurniture(probe, at);
      resize(1400, 900);
      if (on) return at;
    }
  return null;
}

test('a friend the furniture moved under steps off it, beside where it stood, and shows itself there', t => {
  workshop(t);
  const at = freeThenBlocked(640, 480);
  assert.ok(at, 'some free floor at 1400 by 900 is furniture at 640 by 480');
  const v = friend('a', at);
  resize(640, 480);
  const before = feetAt(v.pet, v);
  assert.equal(onFurniture(v), true, 'the resize alone leaves it on the furniture');
  resettle();
  assert.equal(onFurniture(v), false);
  const after = feetAt(v.pet, v);
  assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < 260, 'on the floor beside it');
  assert.ok(v.button.classList.contains('resettled'), 'it fades in where it now stands');
  // The backend keeps where it now stands: the next state pushed (views.js syncViews) would
  // otherwise put it back on the furniture.
  assert.deepEqual([v.pet.x, v.pet.y], [v.x, v.y]);
  assert.deepEqual(saved, [['a', { x: v.x, y: v.y }]]);
});

test('a friend away at a seat whose own place the furniture moved over gets a place beside it', t => {
  workshop(t);
  const at = freeThenBlocked(640, 480),
    desk = stations().desks[0],
    v = friend('a', at);
  Object.assign(v, station(v, desk));
  v.desk = 0;
  v.spot = { kind: 'desk', x: v.x, y: v.y };
  resize(640, 480);
  resettle();
  // It walks back there once its agent is done (duty.js) or a game ends (play.js goHome).
  assert.equal(onFurniture(v, v.pet), false);
  assert.deepEqual(saved, [['a', { x: v.pet.x, y: v.pet.y }]]);
  assert.deepEqual([v.x, v.y], [station(v, desk).x, station(v, desk).y], 'still at its seat');
});

test('a friend at a seat sent on an errand keeps to the errand', t => {
  workshop(t);
  const desk = stations().desks[0],
    v = friend('a', { x: 0.6, y: 0.9 }),
    errand = { x: 0.5, y: 0.9 };
  v.desk = 0;
  v.spot = { kind: 'desk', ...station(v, desk) };
  v.target = { ...errand };
  resize(900, 600);
  resettle();
  assert.deepEqual(v.target, errand);
});

test('a friend standing beside a desk, the desks all taken, stands beside it at the new size', t => {
  workshop(t);
  const desks = stations().desks,
    working = desks.map((desk, i) => {
      const o = friend(`w${i}`, { x: 0.5, y: 0.9 });
      Object.assign(o, station(o, desk));
      o.desk = i;
      o.spot = { kind: 'desk', x: o.x, y: o.y };
      return o;
    }),
    v = friend('beside', { x: 0.5, y: 0.9 });
  v.desk = -1;
  v.spot = { kind: 'desk', x: 0.5, y: 0.9 };
  resize(640, 480);
  const seat = spotNow(v);
  assert.ok(seat, 'measured again');
  const by = station(working[0], desks[0]);
  assert.ok(Math.abs(seat.y - by.y) < 0.15, JSON.stringify([seat, by]));
});

test('with reduced motion the friend is only put there', t => {
  workshop(t);
  const at = freeThenBlocked(640, 480);
  const v = friend('a', at);
  reduced.matches = true;
  resize(640, 480);
  resettle();
  assert.equal(onFurniture(v), false);
  assert.equal(v.button.classList.contains('resettled'), false);
});

test('a friend on free floor stays where it is', t => {
  workshop(t);
  const v = friend('a', { x: 0.5, y: 0.9 });
  resize(900, 600);
  assert.equal(onFurniture(v), false);
  resettle();
  assert.deepEqual([v.x, v.y], [0.5, 0.9]);
  assert.equal(v.button.classList.contains('resettled'), false);
});

test("a friend at a desk sits at the desk's new place", t => {
  workshop(t);
  const desk = stations().desks[0],
    v = friend('a', { x: 0.5, y: 0.5 });
  Object.assign(v, station(v, desk));
  v.desk = 0;
  v.spot = { kind: 'desk', x: v.x, y: v.y, idle: true };
  resize(640, 480);
  const seat = station(v, desk);
  assert.notDeepEqual([v.x, v.y], [seat.x, seat.y], 'the resize moved the desk from under it');
  resettle();
  assert.deepEqual([v.x, v.y], [seat.x, seat.y]);
  assert.equal(v.spot.idle, true, 'still only sitting there (lounge.js)');
});

test('a friend on its way to the approval spot heads for where it is now', t => {
  workshop(t);
  const v = friend('a', { x: 0.5, y: 0.9 }),
    approval = station(v, stations().approval);
  v.target = { ...approval };
  v.spot = { kind: 'waiting', ...approval };
  resize(900, 600);
  resettle();
  const now = station(v, stations().approval);
  assert.ok(Math.abs(v.target.x - now.x) < 0.2 && v.target.y === now.y, JSON.stringify([v.target, now]));
  assert.deepEqual([v.spot.x, v.spot.y], [v.target.x, v.target.y]);
});

test('a walk measures its way round the furniture again, and one that would end on it ends beside it', t => {
  workshop(t);
  const at = freeThenBlocked(640, 480),
    v = friend('a', { x: 0.5, y: 0.95 });
  v.target = { ...at };
  v.around = { for: v.target, points: [{ x: 0.1, y: 0.1 }] };
  v.arcGround = { target: v.target, allows: () => true };
  resize(640, 480);
  resettle();
  assert.equal(v.around, null);
  assert.equal(v.arcGround, null);
  assert.equal(onFurniture(v, v.target), false);
});

test('a friend in the hand or in a game is left to it', t => {
  workshop(t);
  const at = freeThenBlocked(640, 480),
    held = friend('held', at, { drag: {} });
  resize(640, 480);
  resettle();
  assert.deepEqual([held.x, held.y], [at.x, at.y]);
  views.delete('held');
  const playing = friend('playing', at);
  setGame({ kind: 'tag' });
  resettle();
  assert.deepEqual([playing.x, playing.y], [at.x, at.y]);
});

test('a resize settles once, a moment after the last change of size', t => {
  workshop(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const at = freeThenBlocked(640, 480),
    v = friend('a', at);
  resize(900, 600);
  settleSoon();
  resize(640, 480);
  settleSoon();
  t.mock.timers.tick(SETTLE_MS - 1);
  assert.equal(onFurniture(v), true, 'not while the window is still changing');
  t.mock.timers.tick(1);
  assert.equal(onFurniture(v), false);
});

test('the yard settles its friends after a new size, a land drawn anew and another place', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile('src/app.js', 'utf8');
  // Each of them runs the whole refit (tests/reframe.test.mjs), which ends by settling them.
  const from = app.indexOf('function refit()');
  assert.ok(app.slice(from, app.indexOf('\n}\n', from)).includes('settleSoon();'));
});
