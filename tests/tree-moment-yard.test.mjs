// Tree moments in the yard: a red plum's visits (src/yard/tree-moments.js), and the fruit a fruit
// tree drops and friends pick up (src/yard/fallen-fruit.js). The rules are tested in tree-moments.test.mjs; here the page runs them with
// the clock, the random draws and the scene the test holds.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import './support/content.mjs';

// The backend, as the tests answer it (state.js reads the bridge when it first loads).
globalThis.playPets = {
  markViewed: async () => ({ ok: true, data: null }),
  updatePet: async () => ({ ok: true, data: null }),
};
const state = await import('../src/core/state.js');
const { list, t: translate } = await import('../src/core/i18n.js');
const { reduced } = await import('../src/core/sprites.js');
const { element, installDom, keepGlobals } = await import('./support/dom.mjs');
const { artHref } = await import('../src/yard/art.js');
const { fieldToYard, measureYard } = await import('../src/yard/field.js');
const { scene } = await import('../src/yard/world.js');
const { forPerson, release, sendTo } = await import('../src/yard/trips.js');
const { bubble, place, syncViews } = await import('../src/yard/views.js');
const { cancelTreeVisit, setupTreeMoments, syncTreeMoments, treeMomentTick } =
  await import('../src/yard/tree-moments.js');
const { FRUIT_FIRST, FRUIT_STAYS_MS, crownOf, fruitFall, harvestOf } = await import('../src/yard/tree-moment-rules.js');
const { treeBox } = await import('../src/yard/planted-trees.js');
const { drawYard } = await import('./support/yard.mjs');
const { FRUIT_LIFT_MS, cancelFruitPicks, fruitPicking, fruitMinute, pickFruit, renderFruit, setupFruit } =
  await import('../src/yard/fallen-fruit.js');

const spring = { world: 'woodland', season: 'spring', period: 'day', weather: 'clear', event: null };
const grown = (id, kind, x, y) => ({ id, kind, world: 'woodland', x, y, planted: 0, stage: 2 });

// A yard of 1000 x 700 on April 20, 2027 at 10:00 local time, with friends drawn the way the page
// draws them (views.js), and a clock the test holds.
function yard(t, { garden = {}, pets = 2, values = spring } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(2027, 3, 20, 10).getTime() });
  let clock = 1000;
  t.mock.method(performance, 'now', () => clock);
  t.mock.method(Math, 'random', () => 0);
  installDom(t, { anyId: true });
  keepGlobals(t, 'MutationObserver');
  globalThis.MutationObserver = class {
    observe() {}
    disconnect() {}
  };
  document.getElementById('yard').getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 700 });
  measureYard();
  const was = Object.fromEntries(Object.keys(spring).map(key => [key, scene[key]]));
  Object.assign(scene, values);
  const motion = reduced.matches;
  reduced.matches = false;
  const previous = state.data;
  state.setData({
    pets: Array.from({ length: pets }, (_, i) => ({ id: `p${i}`, name: `p${i}`, size: 100, x: 0.2 + i * 0.5, y: 0.6 })),
    assets: [],
    statuses: {},
    busy: [],
    garden: { viewed: '', wished: '', decor: [], plants: [], trees: [], ...garden },
  });
  state.views.clear();
  state.setGame(null);
  syncViews();
  setupTreeMoments();
  syncTreeMoments();
  t.after(() => {
    for (const v of state.views.values()) release(v);
    state.views.clear();
    state.setData(previous);
    Object.assign(scene, was);
    reduced.matches = motion;
  });
  return {
    views: () => [...state.views.values()],
    clock: () => clock,
    // Runs the yard's ticks a second at a time for `ms`.
    run(ms) {
      for (let at = 0; at < ms; at += 1000) {
        clock += 1000;
        t.mock.timers.tick(1000);
        treeMomentTick(clock);
      }
    },
  };
}

test('now and then a free friend walks to a red plum in winter, looks up at it and says a line', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter', weather: 'snow' } }),
    [v] = y.views();
  y.run(3 * 60_000 + 2000);
  assert.ok(v.target, 'it sets off');
  assert.ok(v.trip.slow, 'at a stroll');
  // It gets there, as moveFriends brings it.
  const { trip, target } = v;
  v.x = target.x;
  v.y = target.y;
  v.target = null;
  v.trip = null;
  place(v);
  trip.arrive(v, performance.now());
  assert.ok(v.doing, 'it stands there');
  assert.ok(v.button.classList.contains('looking-up'));
  assert.ok(['left', 'right'].includes(v.button.dataset.tilt));
  assert.ok(v.look, 'looking at the blossom');
  y.run(1000);
  assert.ok(list('moment.plum_smell').includes(v.bubble.textContent), v.bubble.textContent);
  y.run(5000);
  assert.equal(v.doing, null, 'then it goes on with its day');
  assert.equal(v.button.classList.contains('looking-up'), false);
  assert.equal(v.button.dataset.tilt, undefined);
});

test('a friend still speaking when it reaches the plum says its line once that one is done', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
    [v] = y.views();
  y.run(3 * 60_000 + 2000);
  const { trip } = v;
  v.target = null;
  v.trip = null;
  trip.arrive(v, performance.now());
  // A line shows at least three seconds (readingTime).
  bubble(v, 'Something else', 3000);
  y.run(1000);
  assert.equal(v.bubble.textContent, 'Something else', 'never over its own words');
  y.run(2500);
  assert.ok(list('moment.plum_smell').includes(v.bubble.textContent), v.bubble.textContent);
});

test('a friend out for a stroll turns aside to the plum, but not one on an errand', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
    [v] = y.views();
  const away = { x: 0.9, y: 0.9 };
  sendTo(v, away, { arrive: () => {} });
  y.run(8 * 60_000);
  assert.equal(v.target, away, 'an errand goes on');
  release(v);
  sendTo(v, away, { slow: true });
  y.run(8 * 60_000);
  assert.notEqual(v.target, away, 'a stroll gives way');
  assert.ok(v.trip?.arrive, 'to the tree');
});

test('a visit ends whenever the friend is taken, and none starts in a game', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
    [v] = y.views();
  state.setGame({ kind: 'tag' });
  y.run(8 * 60_000);
  assert.equal(v.target, null, 'no visit in a game');
  state.setGame(null);
  y.run(8 * 60_000);
  const { trip } = v;
  v.target = null;
  v.trip = null;
  trip.arrive(v, performance.now());
  assert.ok(v.button.classList.contains('looking-up'));
  release(v);
  assert.equal(v.button.classList.contains('looking-up'), false, 'a press or a call takes the look away');
  y.run(10_000);
  assert.equal(v.bubble.hidden, true, 'and nothing is said afterwards');
});

// Whether a friend is on a visit, walking there or standing at the tree: its trip or its doing yields
// to what the person asks (trips.js forPerson).
const visiting = v => !!v.trip?.yields || !!v.doing?.yields;

// Brings a friend on its way to the tree there, as moveFriends does.
function arrive(v) {
  const { trip } = v;
  v.target = null;
  v.trip = null;
  trip.arrive(v, performance.now());
}

test('while one friend walks to the plum no other is sent, and none is left looking up', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, values: { ...spring, season: 'winter' } }),
    [a, b] = y.views();
  y.run(3 * 60_000 + 2000);
  assert.ok(a.trip?.arrive, 'one sets off');
  // It is still walking when the next visit comes due (the window hidden on the way, say).
  y.run(8 * 60_000);
  assert.equal(b.target, null, 'the walk is the visit: no second friend is sent');
  arrive(a);
  assert.ok(a.button.classList.contains('looking-up'));
  y.run(6000);
  for (const v of [a, b]) {
    assert.equal(v.doing, null);
    assert.equal(v.button.classList.contains('looking-up'), false);
    assert.equal(v.button.dataset.tilt, undefined);
  }
});

test('a friend taken on its way to the plum frees the visit for another time', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
    [v] = y.views();
  y.run(3 * 60_000 + 2000);
  assert.ok(v.trip?.arrive);
  release(v);
  assert.equal(visiting(v), false, 'no longer on a visit');
  y.run(8 * 60_000);
  assert.ok(v.trip?.arrive, 'a later visit goes ahead');
  arrive(v);
  assert.ok(v.button.classList.contains('looking-up'));
});

test('a plum moved or pulled up while a friend walks to it or looks up at it lets the friend go', async t => {
  for (const [name, change] of [
    ['moved on the way', { arrived: false, trees: plum => [{ ...plum, x: plum.x + 0.1 }] }],
    ['moved while it looks up', { arrived: true, trees: plum => [{ ...plum, y: plum.y + 0.05 }] }],
    ['pulled up', { arrived: true, trees: () => [] }],
  ])
    await t.test(name, s => {
      const plum = grown('r', 'red_plum', 0.5, 0.3),
        y = yard(s, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
        [v] = y.views();
      y.run(3 * 60_000 + 2000);
      assert.ok(v.trip?.arrive, 'it sets off');
      if (change.arrived) {
        arrive(v);
        assert.ok(v.button.classList.contains('looking-up'));
      }
      state.data.garden.trees = change.trees(plum);
      syncTreeMoments();
      assert.equal(visiting(v), false, 'no longer on a visit');
      assert.equal(v.target, null, 'not walking to where the tree stood');
      assert.equal(v.doing, null);
      assert.equal(v.button.classList.contains('looking-up'), false);
      assert.equal(v.button.dataset.tilt, undefined);
      y.run(6000);
      assert.equal(v.bubble.hidden, true, 'and nothing is said to empty snow');
    });
});

test('a garden change that leaves the plum where it stands lets the visit go on', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
    [v] = y.views();
  y.run(3 * 60_000 + 2000);
  arrive(v);
  state.data.garden.trees = [{ ...plum }, grown('o', 'oak', 0.8, 0.4)];
  syncTreeMoments();
  assert.ok(v.button.classList.contains('looking-up'));
  assert.equal(visiting(v), true);
  // A position saved back with float noise is the same place (tree-moment-rules.js treeStands).
  state.data.garden.trees = [{ ...plum, x: plum.x + 1e-9 }];
  syncTreeMoments();
  assert.equal(visiting(v), true, 'float noise is no move');
});

test('a visit under way when its hour or weather ends finishes gently, and no new one starts', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
    [v] = y.views();
  y.run(3 * 60_000 + 2000);
  arrive(v);
  scene.period = 'night';
  syncTreeMoments();
  assert.ok(v.button.classList.contains('looking-up'), 'it keeps looking up');
  assert.equal(visiting(v), true);
  y.run(6000);
  assert.equal(v.button.classList.contains('looking-up'), false, 'then goes on its way');
  assert.equal(visiting(v), false);
  y.run(10 * 60_000);
  assert.equal(visiting(v), false, 'no visit at night');
});

test('a new window size or land ends a visit, on the way or at the tree', async t => {
  for (const arrived of [false, true])
    await t.test(arrived ? 'at the tree' : 'on the way', s => {
      const plum = grown('r', 'red_plum', 0.5, 0.3),
        y = yard(s, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
        [v] = y.views();
      y.run(3 * 60_000 + 2000);
      if (arrived) arrive(v);
      cancelTreeVisit();
      assert.equal(visiting(v), false);
      assert.equal(v.target, null, 'not walking to where the tree was drawn');
      assert.equal(v.button.classList.contains('looking-up'), false);
      assert.equal(v.button.dataset.tilt, undefined);
    });
});

test('a friend at the plum, or on its way, gives way to what the person asks', t => {
  const plum = grown('r', 'red_plum', 0.5, 0.3),
    y = yard(t, { garden: { trees: [plum] }, pets: 1, values: { ...spring, season: 'winter' } }),
    [v] = y.views();
  y.run(3 * 60_000 + 2000);
  assert.equal(v.trip?.yields, true, 'its walk there yields');
  assert.equal(forPerson(0, 0), v, 'on its way');
  arrive(v);
  assert.equal(v.doing?.yields, true, 'and so does its standing there');
  assert.equal(forPerson(0, 0), v, 'and standing there');
  sendTo(v, { x: 0.9, y: 0.9 }, { arrive: () => {} });
  assert.equal(v.button.classList.contains('looking-up'), false, 'the errand takes it from the tree');
  assert.equal(visiting(v), false);
});

// ---- fallen fruit ----

const AUTUMN = new Date(2027, 9, 5, 11).getTime();
const chestnut = grown('c', 'chestnut', 0.5, 0.3);
async function fruitYard(ctx, { stored = null, values = {}, rng = [], tree = chestnut, now = AUTUMN, visible } = {}) {
  ctx.mock.method(Math, 'random', () => (rng.length ? rng.shift() : 0.5));
  const y = await drawYard(ctx, {
    now,
    scene: { season: 'autumn', world: 'woodland', weather: 'clear', period: 'day', ...values },
    garden: { trees: [tree] },
    art: [harvestOf(tree.kind).art],
    before: ({ storage }) => {
      if (stored) storage.setItem('fallen-fruit', stored);
    },
  });
  setupFruit({ visible });
  const live = () => y.shown().filter(b => b.classList.contains('fallen-fruit'));
  const saved = () => JSON.parse(state.recall('fallen-fruit'));
  return { ...y, live, saved };
}
const lyingFruit = (id, x = 0.52, y = 0.33, extra = {}) => ({
  id,
  tree: 'c',
  world: 'woodland',
  x,
  y,
  treeX: 0.5,
  treeY: 0.3,
  at: AUTUMN - 1000,
  ...extra,
});
const record = (out, extra = {}) => JSON.stringify({ next: AUTUMN + 3_600_000, picked: {}, out, ...extra });

test('a grown chestnut in autumn drops a burr at its foot now and then, drawn as it falls', async ctx => {
  const y = await fruitYard(ctx);
  fruitMinute();
  assert.equal(y.live().length, 0, 'the first look only sets the wait');
  // 0.5 of the way through the first wait.
  ctx.mock.timers.tick((FRUIT_FIRST[0] + FRUIT_FIRST[1]) / 2 - 1);
  fruitMinute();
  assert.equal(y.live().length, 0, 'not before it is due');
  ctx.mock.timers.tick(1);
  fruitMinute();
  const [button, ...more] = y.live();
  assert.equal(more.length, 0);
  const [burr] = y.saved().out;
  assert.equal(burr.tree, 'c');
  assert.equal(burr.world, 'woodland');
  assert.ok(burr.y > chestnut.y && Math.abs(burr.x - chestnut.x) < 0.1, 'at the foot, in front of the trunk');
  assert.deepEqual([burr.treeX, burr.treeY], [chestnut.x, chestnut.y], 'noting where its tree stands');
  assert.equal(button.dataset.kind, 'chestnut');
  assert.equal(button.title, translate('moment.chestnut_title'));
  assert.equal(button.getAttribute('aria-label'), translate('moment.chestnut_title'));
  const [svg] = button.children;
  assert.equal(svg.getAttribute('aria-hidden'), 'true');
  assert.equal(svg.children[0].getAttribute('href'), artHref(harvestOf('chestnut').art));
  assert.ok(button.classList.contains('dropped'), 'it drops as it comes');
  // From the crown's lower edge, the chestnut's own: the tree's foot and height as planted-trees.js
  // draws it.
  const foot = fieldToYard(chestnut),
    spot = fieldToYard(burr),
    tall = treeBox('chestnut', foot).height,
    fall = fruitFall(spot.y, foot.y, tall, crownOf('chestnut').low);
  assert.equal(button.style['--fall'], `${fall}px`);
  assert.ok(fall > 40, 'a fall the eye can follow');
  // Its shade settling first is not the fall ending.
  button.dispatch('animationend', { animationName: 'fruit-shade' });
  assert.ok(button.classList.contains('dropped'));
  // Landed, it is fruit lying like any other: nothing holds its last frame, so it can dim while a
  // friend comes for it, and nothing makes it fall again; its fall is no longer worked out.
  button.dispatch('animationend', { animationName: 'fruit-drop' });
  assert.ok(!button.classList.contains('dropped'), 'landed');
  button.style.removeProperty('--fall');
  renderFruit();
  assert.equal(button.style['--fall'], undefined);
  assert.equal(y.live()[0], button, 'the same fruit');
  // Drawn again (a state change), it stays where it lies and does not drop a second time.
  renderFruit();
  setupFruit();
  renderFruit();
  const [again] = y.live();
  assert.ok(!again.classList.contains('dropped'));
});

test('the first wait comes again each time the harvest comes back, and at each start', async ctx => {
  const y = await fruitYard(ctx, { stored: record([], { next: AUTUMN - 1 }) });
  fruitMinute();
  assert.equal(y.live().length, 0, 'a start waits first, whatever was stored');
  ctx.mock.timers.tick(FRUIT_FIRST[0] - 1000);
  scene.period = 'night';
  fruitMinute();
  ctx.mock.timers.tick(10 * 60_000);
  fruitMinute();
  scene.period = 'day';
  fruitMinute();
  assert.equal(y.live().length, 0, 'a new morning waits first too');
  ctx.mock.timers.tick(FRUIT_FIRST[1]);
  fruitMinute();
  assert.equal(y.live().length, 1, 'and then one drops');
});

test('while the yard is not seen no fruit drops, but fruit whose time is over still goes', async ctx => {
  let seen = false;
  const y = await fruitYard(ctx, {
    stored: record([lyingFruit('1', 0.52, 0.33, { at: AUTUMN - FRUIT_STAYS_MS + 60_000 })]),
    visible: () => seen,
  });
  fruitMinute();
  assert.equal(y.live().length, 1, 'what lies there is kept');
  ctx.mock.timers.tick(FRUIT_FIRST[1] + 60_000);
  fruitMinute();
  assert.equal(y.live().length, 0, 'none falls unseen, and the old one is gone');
  assert.deepEqual(y.saved().out, []);
  // Seen again, the harvest starts with its first wait, and the fruit falls where the eye can see it.
  seen = true;
  fruitMinute();
  assert.equal(y.live().length, 0, 'the first look only sets the wait');
  ctx.mock.timers.tick(FRUIT_FIRST[1]);
  fruitMinute();
  const [button] = y.live();
  assert.ok(button?.classList.contains('dropped'), 'and then one drops as it comes');
});

// The red plum flowers in winter and drops green plums in summer: the same code, its own fruit.
const SUMMER = new Date(2027, 6, 5, 11).getTime();
const plumTree = grown('c', 'red_plum', 0.5, 0.3);

test('a grown red plum in summer drops green plums, with their own drawing and title', async ctx => {
  const y = await fruitYard(ctx, { tree: plumTree, now: SUMMER, values: { season: 'summer' } });
  fruitMinute();
  ctx.mock.timers.tick(FRUIT_FIRST[1]);
  fruitMinute();
  const [button, ...more] = y.live();
  assert.equal(more.length, 0);
  assert.equal(button.dataset.kind, 'red_plum');
  assert.equal(button.title, translate('moment.plum_title'));
  assert.equal(button.children[0].children[0].getAttribute('href'), artHref(harvestOf('red_plum').art));
  assert.notEqual(harvestOf('red_plum').art, harvestOf('chestnut').art);
  scene.season = 'autumn';
  fruitMinute();
  assert.equal(y.live().length, 0, 'the summer takes its plums along');
});

test('a friend picking up green plums says the plum’s own lines', async ctx => {
  const y = await pickYard(ctx, {
    tree: plumTree,
    now: SUMMER,
    values: { season: 'summer' },
    stored: record([lyingFruit('1', 0.52, 0.33, { at: SUMMER - 1000 })], {
      picked: { chestnut: '2027-07-05' },
    }),
  });
  y.click();
  y.arrive();
  ctx.mock.timers.tick(FRUIT_LIFT_MS);
  assert.ok(list('moment.plum_first').includes(y.v.bubble.textContent), 'a chestnut picked today does not count');
  assert.deepEqual(y.saved().picked, { chestnut: '2027-07-05', red_plum: '2027-07-05' });
});

test('fruit stays with its place: another place does not show it, and coming back shows it again', async ctx => {
  const y = await fruitYard(ctx, { stored: record([lyingFruit('1')]) });
  fruitMinute();
  assert.equal(y.live().length, 1);
  scene.world = 'lakeside';
  fruitMinute();
  renderFruit();
  assert.equal(y.live().length, 0, 'not drawn by the lake');
  assert.deepEqual(
    y.saved().out.map(f => f.id),
    ['1'],
    'but still kept',
  );
  scene.world = 'workshop';
  fruitMinute();
  assert.deepEqual(
    y.saved().out.map(f => f.id),
    ['1'],
    'even where no season shows',
  );
  scene.world = 'woodland';
  fruitMinute();
  const [again] = y.live();
  assert.ok(again, 'back again, it lies where it was');
  assert.ok(!again.classList.contains('dropped'), 'without falling a second time');
});

test('a tree moved even a little takes its fallen fruit along', async ctx => {
  const y = await fruitYard(ctx, { stored: record([lyingFruit('1')]) });
  fruitMinute();
  assert.equal(y.live().length, 1);
  state.data.garden.trees = [{ ...chestnut, x: chestnut.x + 0.1 }];
  fruitMinute();
  assert.equal(y.live().length, 0, 'no fruit left on the grass where it stood');
  assert.deepEqual(y.saved().out, []);
});

test('at most two fruit lie under a tree, and none drop at night, but those there stay', async ctx => {
  const y = await fruitYard(ctx, {
    stored: record([lyingFruit('1'), lyingFruit('2', 0.46, 0.34)], { next: AUTUMN - 1 }),
  });
  fruitMinute();
  assert.equal(y.live().length, 2, 'a third waits for room');
  assert.equal(y.saved().out.length, 2);
  scene.period = 'night';
  setupFruit();
  fruitMinute();
  assert.equal(y.live().length, 2, 'at night they lie on');
  scene.season = 'winter';
  fruitMinute();
  assert.equal(y.live().length, 0, 'another season takes them');
  assert.deepEqual(y.saved().out, []);
});

// A friend picking fruit up (fallen-fruit.js pickFruit): it walks to stand beside the fruit and picks
// it up, with no digging.
async function pickYard(ctx, options = {}) {
  const y = await fruitYard(ctx, { stored: record([lyingFruit('1')]), ...options });
  fruitMinute();
  const pet = { id: 'clover', size: 112, name: 'Clover' },
    v = { pet, px: 120, py: 300, x: 0.1, y: 0.5, pose: 'idle', bubble: element('span') };
  state.views.set(pet.id, v);
  state.setSelected(pet.id);
  ctx.after(() => {
    release(v);
    state.views.clear();
    state.setSelected(null);
  });
  const [button] = y.live();
  return {
    ...y,
    v,
    button,
    click: () => button.dispatch('click', {}),
    arrive() {
      const { trip } = v;
      v.x = v.target.x;
      v.y = v.target.y;
      v.target = null;
      v.trip = null;
      trip.arrive(v, 0);
    },
    // Anything in the garden layer that is not fruit (a dig's soil, dirt or shovel).
    digging: () => y.shown().filter(node => !node.classList.contains('fallen-fruit')),
  };
}

test('clicking fruit sends a friend to pick it up; the day’s first pick has its own line', async ctx => {
  const y = await pickYard(ctx);
  y.click();
  assert.ok(y.v.target, 'the friend sets off');
  assert.ok(y.button.classList.contains('picking'));
  assert.equal(fruitPicking(), true);
  y.click();
  assert.equal(pickFruit('1'), false, 'one friend for one fruit');
  // It stands beside the fruit, not on it, at the fruit's depth.
  const spot = fieldToYard(lyingFruit('1')),
    stand = fieldToYard(y.v.target);
  assert.ok(Math.abs(stand.x - spot.x) > 10, 'beside it');
  y.arrive();
  assert.deepEqual(y.digging(), [], 'no soil, no dirt, no shovel');
  assert.equal(y.v.pose, 'jump', 'a friend with no pose of its own looks pleased');
  assert.ok(y.button.classList.contains('lifting'), 'the fruit lifts toward its paws');
  assert.match(y.button.style['--lift-x'], /^-?\d+px$/);
  assert.match(y.button.style['--lift-y'], /^-\d+px$/, 'upward');
  assert.ok(y.v.doing, 'held there while it picks');
  ctx.mock.timers.tick(FRUIT_LIFT_MS);
  assert.equal(y.live().length, 0, 'the fruit leaves the yard');
  assert.deepEqual(y.saved().out, []);
  assert.deepEqual(y.saved().picked, { chestnut: '2027-10-05' });
  assert.ok(list('moment.chestnut_first').includes(y.v.bubble.textContent), y.v.bubble.textContent);
  assert.equal(fruitPicking(), false);
  ctx.mock.timers.tick(1000);
  assert.equal(y.v.doing, null, 'and then it goes on with its day');
});

test('fruit picked up before it has landed never falls again, even when the pick is called off', async ctx => {
  const y = await pickYard(ctx);
  ctx.mock.timers.tick(FRUIT_FIRST[1]);
  fruitMinute();
  const falling = y.live().find(button => button.classList.contains('dropped'));
  assert.ok(falling, 'a second fruit is falling');
  falling.dispatch('click', {});
  y.arrive();
  assert.ok(falling.classList.contains('lifting'));
  assert.ok(!falling.classList.contains('dropped'), 'the lift takes over from the fall');
  release(y.v);
  assert.ok(!falling.classList.contains('lifting'));
  assert.ok(!falling.classList.contains('dropped'), 'it settles back where it lies');
});

test('with reduced motion fruit is simply there, with no fall to work out', async ctx => {
  const motion = reduced.matches;
  const y = await fruitYard(ctx);
  reduced.matches = true;
  ctx.after(() => (reduced.matches = motion));
  fruitMinute();
  ctx.mock.timers.tick(FRUIT_FIRST[1]);
  fruitMinute();
  const [button] = y.live();
  assert.ok(button);
  assert.ok(!button.classList.contains('dropped'));
  assert.equal(button.style['--fall'], undefined);
});

test('with reduced motion the fruit does not rise: it goes as the friend shows its pose and speaks', async ctx => {
  const y = await pickYard(ctx);
  const motion = reduced.matches;
  reduced.matches = true;
  ctx.after(() => (reduced.matches = motion));
  y.click();
  y.arrive();
  assert.ok(!y.button.classList.contains('lifting'));
  ctx.mock.timers.tick(0);
  assert.equal(y.live().length, 0, 'gone at once');
  assert.equal(y.v.pose, 'jump');
  assert.ok(list('moment.chestnut_first').includes(y.v.bubble.textContent));
  assert.deepEqual(y.digging(), []);
});

test('a later pick the same day says an ordinary line, and a friend taken away leaves the fruit', async ctx => {
  const y = await pickYard(ctx, { stored: record([lyingFruit('1')], { picked: { chestnut: '2027-10-05' } }) });
  y.click();
  release(y.v);
  assert.equal(fruitPicking(), false);
  assert.ok(!y.button.classList.contains('picking'));
  assert.equal(y.saved().out.length, 1, 'still there');
  y.click();
  y.arrive();
  ctx.mock.timers.tick(FRUIT_LIFT_MS);
  assert.ok(list('moment.chestnut_pick').includes(y.v.bubble.textContent), y.v.bubble.textContent);
});

test('whatever takes the friend while the fruit rises leaves the fruit lying where it was', async ctx => {
  for (const [name, take] of [
    ['a press or a drag', ({ v }) => release(v)],
    ['a new size or land', () => cancelFruitPicks()],
    [
      'a game',
      ({ v }) => {
        state.setGame({ kind: 'tag' });
        release(v);
      },
    ],
  ])
    await ctx.test(name, async s => {
      const y = await pickYard(s);
      s.after(() => state.setGame(null));
      y.click();
      y.arrive();
      assert.ok(y.button.classList.contains('lifting'));
      take(y);
      assert.ok(!y.button.classList.contains('lifting'), 'it settles back');
      assert.ok(!y.button.classList.contains('picking'));
      assert.equal(y.v.doing, null);
      s.mock.timers.tick(2000);
      assert.equal(y.saved().out.length, 1, 'still there');
      assert.equal(y.v.bubble.textContent ?? '', '', 'nothing said');
      assert.equal(fruitPicking(), false);
    });
});

test('a tree pulled up while its fruit rises takes the fruit, and nothing is said', async ctx => {
  const y = await pickYard(ctx);
  y.click();
  y.arrive();
  state.data.garden.trees = [];
  ctx.mock.timers.tick(FRUIT_LIFT_MS);
  assert.equal(y.v.bubble.textContent ?? '', '');
  assert.equal(y.v.doing, null, 'the friend is let go');
  assert.equal(fruitPicking(), false);
});

test('a friend on its way to fruit that is no longer there is let go at once', async ctx => {
  const y = await pickYard(ctx);
  y.click();
  assert.ok(y.v.target);
  // The tree is moved, and the garden drawn again: its fruit goes, and the walk to it with it.
  state.data.garden.trees = [{ ...chestnut, x: chestnut.x + 0.1 }];
  fruitMinute();
  assert.equal(y.live().length, 0);
  assert.equal(y.v.target, null, 'not walking to empty grass');
  assert.equal(fruitPicking(), false);
  assert.equal(y.v.bubble.textContent ?? '', '', 'nothing said');
});

test('a pick whose friend was already taken by something else ends on a new size, and frees the yard', async ctx => {
  const y = await pickYard(ctx);
  y.click();
  assert.ok(fruitPicking());
  // Something else took the walk over without ending the pick.
  y.v.trip = { cancel() {} };
  cancelFruitPicks();
  assert.equal(fruitPicking(), false, 'visits and flower viewing are not held back');
  assert.equal(y.live()[0].classList.contains('picking'), false, 'and the fruit can be clicked again');
});

test('with no friend in the yard a click says who could pick it up', async ctx => {
  const y = await fruitYard(ctx, { stored: record([lyingFruit('1')]) });
  fruitMinute();
  y.live()[0].dispatch('click', {});
  assert.deepEqual(
    y.document.getElementById('toast').children.map(line => line.textContent),
    [translate('moment.fruit_no_friend')],
  );
});

test('the yard wires the moments in with the sky, the garden and the frame loop', async () => {
  const app = await readFile('src/app.js', 'utf8'),
    render = await readFile('src/render.js', 'utf8');
  const sky = app.search(/^setupSky\(/m);
  for (const setup of ['setupFruit(', 'setupTreeMoments();']) {
    const at = app.indexOf(`\n${setup}`);
    assert.ok(at >= 0 && at < sky, `${setup} runs before the sky first paints`);
  }
  // Fruit drops only while the yard is seen, as the winter question and the year-end letter wait.
  assert.match(app, /\nsetupFruit\(\{ visible: \(\) => shown && !document\.hidden \}\);/);
  const minute = app.indexOf('fruitMinute();');
  assert.ok(minute > app.indexOf('shootsMinute();') && minute < app.indexOf('seasonPicked'), 'each repaint looks');
  assert.ok(app.indexOf('syncTreeMoments();') < app.indexOf('seasonPicked'));
  // The ground is drawn again in one helper, the fruit after the trees it lies under, and the work
  // friends were sent to in yard pixels ends in another.
  const helper = name => {
    const from = app.indexOf(`function ${name}() {`);
    return app.slice(from, app.indexOf('\n}', from));
  };
  const ground = helper('redrawGround'),
    work = helper('cancelYardWork');
  for (const step of ['renderGarden();', 'renderDecor();', 'renderShoots();', 'renderTrees();', 'renderFruit();'])
    assert.ok(ground.includes(step), step);
  assert.ok(ground.indexOf('renderFruit();') > ground.indexOf('renderTrees();'));
  for (const step of ['cancelDiscoveryWork();', 'cancelShootDigs();', 'cancelFruitPicks();', 'cancelTreeVisit();'])
    assert.ok(work.includes(step), step);
  for (const hook of ['worldChanged', 'landChanged', 'resized']) {
    const from = app.indexOf(`${hook}:`),
      body = app.slice(from, app.indexOf('\n  },', from));
    // Through the one refit every new frame runs (tests/reframe.test.mjs), which draws the ground.
    assert.ok(body.includes('refit();'), hook);
    assert.ok(!body.includes('renderFruit();'), `${hook} draws the ground through redrawGround`);
    if (hook !== 'worldChanged') {
      // A visit's walk and look were worked out in yard pixels: a new size or land ends it, and has
      // nothing else to look up.
      assert.ok(
        body.indexOf('cancelYardWork();') >= 0 && body.indexOf('cancelYardWork();') < body.indexOf('refit();'),
        hook,
      );
      assert.ok(!body.includes('syncTreeMoments();'), hook);
    } else assert.ok(body.indexOf('syncTreeMoments();') > body.indexOf('refit();'), hook);
  }
  assert.match(app, /const YARD_LIFE = \[[^\]]*treeMomentTick,/);
  // A state change redraws the fruit and looks the moments up only when what they stand on changed:
  // the place, the season, the limits or the garden. The clock, the hour and the weather reach them
  // through each repaint of the scene (above), and a drop or a pick redraws the fruit itself.
  const trees = render.match(/if \(changed\('trees', [^\n]*\) \{\n([\s\S]*?)\n {2}\}/);
  assert.ok(trees, 'the garden-change block');
  assert.match(
    trees[0],
    /changed\('trees', `\$\{scene\.world\}\|\$\{scene\.season\}\|[^`]*data\.limits[^`]*\$\{garden\}`\)/,
  );
  const block = trees[1];
  assert.ok(block.indexOf('renderFruit();') > block.indexOf('renderTrees();'), 'after the trees they lie under');
  assert.ok(block.includes('syncTreeMoments();'));
  assert.equal(render.split('renderFruit();').length, 2, 'drawn nowhere else in render');
  assert.equal(render.split('syncTreeMoments();').length, 2);
});

test('fruit falls from the crown, bounces once and settles, stays still for reduced motion, and lets a tool or a game through', async () => {
  const css = (await readFile('src/styles/garden.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  assert.match(css, /\.fallen-fruit\.dropped svg \{ animation: fruit-drop [\d.]+m?s both; \}/);
  const frames = css.match(/@keyframes fruit-drop \{(.*?\}) \}/)?.[1] || '';
  for (const [, property] of frames.matchAll(/([a-z-]+):/g))
    assert.ok(['transform', 'opacity', 'animation-timing-function'].includes(property), property);
  const steps = [...frames.matchAll(/(from|to|[\d.]+%) \{([^}]*)\}/g)].map(([, at, body]) => ({
    at: at === 'from' ? 0 : at === 'to' ? 100 : Number.parseFloat(at),
    body,
  }));
  // It starts at the crown's lower edge (--fall above where it lies) and falls faster as it goes.
  assert.match(steps[0].body, /translateY\(calc\(-1 \* var\(--fall\)\)\)/);
  const [x1, y1, x2, y2] = steps[0].body
    .match(/animation-timing-function: cubic-bezier\(([^)]*)\)/)[1]
    .split(',')
    .map(Number);
  assert.ok(x1 >= 0.4 && y1 === 0 && x2 > y2, 'speeding up');
  // It reaches the ground, lifts once a little (a share of its own height, never back up to the
  // crown) and settles; it never sinks below the ground or stretches.
  const lifts = steps.filter(s => /translateY\(-[\d.]+%\)/.test(s.body));
  assert.equal(lifts.length, 1, 'one bounce');
  assert.ok(Number.parseFloat(lifts[0].body.match(/translateY\(-([\d.]+)%\)/)[1]) <= 15, 'a small one');
  assert.doesNotMatch(frames, /translateY\((?!-|calc)/, 'never below where it lies');
  assert.doesNotMatch(frames, /scale/, 'no squash or stretch');
  assert.match(steps.at(-1).body, /transform: none/);
  // Its shade under it grows as it nears the ground.
  assert.match(css, /\.fallen-fruit\.dropped::before \{ animation: fruit-shade [\d.]+m?s both; \}/);
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\) \{[^@]*\.fallen-fruit\.dropped svg, \.fallen-fruit\.dropped::before \{ animation: none; \}/,
  );
  assert.match(
    css,
    /\.yard:is\(\.aiming, \.playing\) :is\(\.shoot, \.fallen-fruit, \.leaf-pile\) \{ pointer-events: none; \}/,
  );
});

test('picked fruit rises gently toward the paws and fades, with no bounce, and is simply gone for reduced motion', async () => {
  const css = (await readFile('src/styles/garden.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  const [, ms] = css.match(
    /\.fallen-fruit\.lifting svg \{ animation: fruit-lift (\d+)ms cubic-bezier\([^)]*\) forwards; \}/,
  );
  assert.equal(Number(ms), FRUIT_LIFT_MS);
  assert.ok(FRUIT_LIFT_MS >= 500 && FRUIT_LIFT_MS <= 700);
  const frames = css.match(/@keyframes fruit-lift \{(.*?\}) \}/)?.[1] || '';
  // From where it lies straight to the paws in one move, so nothing overshoots; it fades at the end.
  const steps = [...frames.matchAll(/(from|to|[\d.]+%) \{([^}]*)\}/g)];
  assert.deepEqual(
    steps.filter(([, , body]) => body.includes('transform')).map(([, at]) => at),
    ['to'],
  );
  assert.match(steps.at(-1)[2], /transform: translate\(var\(--lift-x\), var\(--lift-y\)\)/);
  assert.match(steps.at(-1)[2], /opacity: 0/);
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\) \{[^@]*\.fallen-fruit\.lifting svg \{ animation: none; \}/,
  );
  // Nothing of a dig is drawn for fruit.
  const code = await readFile('src/yard/fallen-fruit.js', 'utf8');
  assert.doesNotMatch(code, /sendToDig|startDig|doneDigging|'dig'/);
});
