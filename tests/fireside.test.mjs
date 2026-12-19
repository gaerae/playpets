// Evening by the campfire (yard/fireside.js): from evening on, an idle friend now and then goes to
// sit by a campfire the yard shows, longer than a sit anywhere else. Up to four sit at once, two
// beside it and two behind; one that comes to the fire with another there says a word and is
// answered. By day, without a fire, or just after a sit, it strolls as before.
import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { setData, views } from '../src/core/state.js';
import { FIRE_AGAIN, FIRE_SIT, fireSeats, fireTarget } from '../src/yard/fireside.js';
import { scene } from '../src/yard/world.js';
import { element, installDom } from './support/dom.mjs';

const friend = (id, x, px, extra = {}) => ({
  pet: { id, size: 112 },
  asset: { id, version: 2 },
  x,
  y: 0.6,
  px,
  py: 400,
  button: element(),
  label: element(),
  bubble: element(),
  ...extra,
});
// A campfire's foot and size in yard pixels, as decor.js shownDecor gives it.
const fire = { at: { x: 500, y: 520, w: 80, h: 86 } };
const yes = () => 0;
function yard(t, period = 'night') {
  installDom(t, { anyId: true, props: { rect: { width: 1000, height: 700 } } });
  setData({ statuses: {}, pets: [] });
  const before = { ...scene };
  Object.assign(scene, { world: 'woodland', period });
  views.clear();
  t.after(() => {
    Object.assign(scene, before);
    views.clear();
  });
}

test('the seats are two beside the fire and two behind it, clear of its flames', () => {
  const seats = fireSeats(fire.at, 60);
  assert.equal(seats.length, 4);
  const [left, right, backLeft, backRight] = seats;
  assert.ok(left.x < 500 - 40 && right.x > 500 + 40, 'beside it, past its edges');
  assert.equal(left.y, right.y);
  assert.ok(backLeft.y < left.y && backRight.y < right.y, 'behind is further up the yard');
  assert.ok(backLeft.x < 500 && backRight.x > 500);
  // Bodies about half their box wide: none overlaps the fire beside it, or the friend in front.
  const body = 30;
  assert.ok(500 - 40 - (left.x + body / 2) >= 6 && right.x - body / 2 - (500 + 40) >= 6, 'room to the flames');
  assert.ok(500 - backLeft.x >= body / 2 + 10, 'a friend behind shows past the flames');
  assert.ok(Math.abs(backLeft.x - left.x) >= body, 'its face clear of the friend in front');
  assert.ok(left.y - backLeft.y >= 60 * 0.3, 'far enough up the yard to sit behind');
});

test('by day, with no fire or soon after a sit, a friend does not go to the fire', t => {
  yard(t, 'day');
  const v = friend('a', 0.3, 300);
  views.set('a', v);
  let drawn = 0;
  const rng = () => {
    drawn++;
    return 0;
  };
  assert.equal(fireTarget(v, 0, { rng, fire }), null);
  scene.period = 'evening';
  assert.equal(fireTarget(v, 0, { rng, fire: null }), null);
  assert.equal(drawn, 0, 'the turn goes on to its pastimes untouched');
  v.fireAgain = 5000;
  assert.equal(fireTarget(v, 1000, { rng, fire }), null);
});

test('in the evening an idle friend walks to the free seat nearest it', t => {
  yard(t, 'evening');
  const v = friend('a', 0.2, 200),
    o = friend('b', 0.8, 800);
  views.set('a', v);
  views.set('b', o);
  assert.ok(fireTarget(v, 1000, { rng: yes, fire }));
  assert.equal(v.fire.seat, 0, 'the left one, nearest');
  assert.equal(v.fireAgain, 1000 + FIRE_AGAIN);
  assert.equal(v.trip.save, false, 'a sit by the fire is not where it lives');
  assert.ok(fireTarget(o, 1000, { rng: yes, fire }));
  assert.equal(o.fire.seat, 1, 'the right one');
  // A seat the ground refuses (water, a wall) is passed over: here both behind the fire.
  const w = friend('c', 0.2, 200);
  views.set('c', w);
  const behind = new Set(
    fireSeats(fire.at, 112)
      .slice(2)
      .map(p => p.y),
  );
  assert.equal(behind.size, 1);
  assert.equal(fireTarget(w, 1000, { rng: yes, fire, clear: () => (_, to) => to.y >= v.target.y }), null);
  assert.equal(w.fire ?? null, null, 'no seat kept for a trip it did not take');
  assert.ok(fireTarget(w, 1000, { rng: yes, fire }));
  assert.ok([2, 3].includes(w.fire.seat), 'a seat behind');
  // Four at most.
  const x = friend('d', 0.5, 500),
    y = friend('e', 0.5, 500);
  views.set('d', x);
  views.set('e', y);
  assert.ok(fireTarget(x, 1000, { rng: yes, fire }));
  assert.equal(fireTarget(y, 1000, { rng: yes, fire }), null, 'no seat left');
});

test('arrived, it stays a long while looking at the fire, and its seat is free again once it goes', t => {
  yard(t, 'night');
  const v = friend('a', 0.2, 200);
  views.set('a', v);
  fireTarget(v, 1000, { rng: yes, fire });
  v.trip.arrive(v, 2000);
  const stay = v.doing.until - 2000;
  assert.ok(stay >= FIRE_SIT[0] && stay <= FIRE_SIT[1], `${stay}`);
  assert.ok(v.look.x > 0, 'it faces the fire on its right');
  v.doing.end(v);
  assert.equal(v.fire, null);
});

test('one that comes to a fire with a friend there says a word, and that friend answers', t => {
  yard(t, 'night');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const said = [];
  const speaking = id => {
    const b = element();
    Object.defineProperty(b, 'textContent', {
      set: text => {
        said.push([id, text]);
      },
      get: () => '',
    });
    return b;
  };
  const sitter = friend('a', 0.2, 200, { bubble: speaking('a') }),
    comer = friend('b', 0.8, 800, { bubble: speaking('b') });
  views.set('a', sitter);
  views.set('b', comer);
  fireTarget(sitter, 0, { rng: yes, fire });
  sitter.trip.arrive(sitter, 100);
  said.length = 0;
  fireTarget(comer, 200, { rng: yes, fire });
  comer.trip.arrive(comer, 300);
  assert.ok(comer.look.x < 0 && sitter.look.x > 0, 'they look at each other');
  t.mock.timers.tick(10_000);
  assert.deepEqual(
    said.map(([id]) => id),
    ['b', 'a'],
    'the one who came speaks first, and is answered',
  );
  assert.ok(said.every(([, text]) => typeof text === 'string' && text.length > 0));
});
