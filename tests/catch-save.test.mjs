import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog } from './support/content.mjs';
import { element, installDom, installStorage } from './support/dom.mjs';

const catches = [],
  bonds = [];
globalThis.playPets = {
  catch: (...args) => new Promise(resolve => catches.push({ args, resolve })),
  befriend: async (...args) => {
    bonds.push(args);
    return { ok: true, data: { up: false } };
  },
};
globalThis.matchMedia = () => ({ matches: true });
installStorage();
const { setData, setGame, views } = await import('../src/core/state.js');
const { endFishing, onLake, setupCatch, soloFishing } = await import('../src/yard/catch.js');
const { scene, setScenery } = await import('../src/yard/world.js');

function page(context) {
  const { nodes } = installDom(context, {
    ids: ['yard', 'garden-layer', 'catch-card', 'toast', 'agent-summary', 'yard-hint'],
    props: { rect: { width: 800, height: 560 } },
  });
  // The card starts hidden as in index.html, and its text slots are plain nodes.
  Object.assign(nodes.get('catch-card'), { hidden: true, querySelector: () => element() });
  const pet = { id: 'friend', size: 112 },
    view = { pet, px: 100, py: 200, z: 40, pose: 'idle', bubble: element(), button: element() };
  views.clear();
  views.set(pet.id, view);
  setData({ pets: [pet], assets: [], statuses: {} });
  catches.length = 0;
  bonds.length = 0;
  setupCatch();
  return { nodes, view };
}
const settled = async () => {
  for (let turn = 0; turn < 6; turn++) await Promise.resolve();
};

function attemptCatch(kind, nodes, view, timers) {
  const yard = nodes.get('yard');
  const click = (x, y) => yard.dispatch('click', { clientX: x, clientY: y });
  if (kind === 'bug') {
    setScenery({ catchAt: () => ({ species: catalog.bugs[0].id, x: 100, y: 200 }) });
    click(100, 200);
  } else {
    setScenery({ catchAt: () => null, catchPetal: () => null });
    let point;
    for (let y = 0; y < 560 && !point; y += 5) {
      for (let x = 0; x < 800; x += 5) {
        if (onLake(x, y)) {
          point = [x, y];
          break;
        }
      }
    }
    assert.ok(point, 'the fixture exposes lake water');
    click(...point);
    const trip = view.trip;
    view.trip = null;
    view.target = null;
    trip.arrive(view);
    timers.tick(3000);
    nodes.get('garden-layer').children.at(-1).dispatch('click');
  }
}

for (const kind of ['bug', 'fish']) {
  test(`${kind} rewards wait for a successful album save`, async context => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    context.mock.method(Math, 'random', () => 0);
    const { nodes, view } = page(context);
    const attempt = () => attemptCatch(kind, nodes, view, context.mock.timers);
    try {
      attempt();
      assert.equal(catches.length, 1);
      assert.equal(bonds.length, 0, 'a pending save does not earn closeness');
      assert.equal(view.pose, 'idle', 'a pending save does not celebrate');
      assert.equal(view.button.children.length, 0, 'pending catches do not show a success tool');
      catches[0].resolve({ ok: false, error: 'The catch could not be saved.' });
      await settled();
      assert.equal(nodes.get('toast').textContent, 'The catch could not be saved.');
      assert.equal(bonds.length, 0, 'a failed save does not earn closeness');
      assert.equal(view.pose, 'idle');
      assert.equal(view.button.children.length, 0, 'failed catches do not show a success tool');
      assert.equal(nodes.get('catch-card').hidden, true);
      attempt();
      assert.equal(catches.length, 2);
      catches[1].resolve({ ok: true, data: { first: false, entry: { count: 1 } } });
      await settled();
      assert.equal(bonds.length, 1);
      assert.equal(bonds[0][1], 'catch');
      assert.equal(view.pose, 'jump');
      assert.equal(nodes.get('catch-card').hidden, false);
    } finally {
      for (const request of catches) request.resolve({ ok: false, error: 'Save cancelled.' });
      await settled();
      endFishing();
      views.clear();
    }
  });
}

for (const kind of ['bug', 'fish']) {
  for (const change of ['removed', 'replaced']) {
    test(`${kind} save does not reward a ${change} friend view`, async context => {
      context.mock.timers.enable({ apis: ['setTimeout'] });
      context.mock.method(Math, 'random', () => 0);
      const { nodes, view } = page(context);
      try {
        attemptCatch(kind, nodes, view, context.mock.timers);
        assert.equal(catches.length, 1);
        views.delete(view.pet.id);
        if (change === 'replaced') views.set(view.pet.id, { ...view });
        catches[0].resolve({ ok: true, data: { first: false, entry: { count: 1 } } });
        await settled();
        assert.equal(bonds.length, 0, 'the removed view does not earn closeness');
        assert.equal(view.pose, 'idle', 'the detached friend does not celebrate');
        assert.equal(nodes.get('catch-card').hidden, false, 'the successful album save still shows its card');
      } finally {
        for (const request of catches) request.resolve({ ok: false, error: 'Save cancelled.' });
        await settled();
        endFishing();
        views.clear();
      }
    });
  }
}

for (const kind of ['bug', 'fish']) {
  for (const change of ['world', 'game']) {
    test(`${kind} save preserves a new ${change} after the catch`, async context => {
      context.mock.timers.enable({ apis: ['setTimeout'] });
      context.mock.method(Math, 'random', () => 0);
      const { nodes, view } = page(context);
      const previousWorld = scene.world;
      try {
        attemptCatch(kind, nodes, view, context.mock.timers);
        assert.equal(catches.length, 1);
        if (change === 'world') scene.world = 'workshop';
        else setGame({ type: 'tag' });
        catches[0].resolve({ ok: true, data: { first: false, entry: { count: 1 } } });
        await settled();
        assert.equal(bonds.length, 1, 'the friend still earned the completed catch');
        assert.equal(view.pose, 'idle', 'catch feedback does not interrupt the new activity');
        assert.equal(nodes.get('catch-card').hidden, false);
      } finally {
        scene.world = previousWorld;
        setGame(null);
        for (const request of catches) request.resolve({ ok: false, error: 'Save cancelled.' });
        await settled();
        endFishing();
        views.clear();
      }
    });
  }
}

test('fishing renders decorative tackle and labels the bite with its action', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  context.mock.method(Math, 'random', () => 0);
  const { nodes, view } = page(context);
  try {
    attemptCatch('fish', nodes, view, context.mock.timers);
    const [rod, line, grip, float] = nodes.get('garden-layer').children;
    assert.equal(rod.getAttribute('aria-hidden'), 'true');
    assert.equal(line.getAttribute('aria-hidden'), 'true', 'the rod and line are decoration rather than controls');
    assert.equal(line.getAttribute('fill'), 'none', 'curved tackle paths do not become solid shapes');
    assert.ok(Number(rod.style.zIndex) < view.z, 'the shaft passes behind the friend instead of covering its face');
    assert.ok(Number(line.style.zIndex) > view.z, 'the cast line stays in front of the fishing friend');
    assert.equal(grip?.getAttribute('class'), 'fishing-grip', 'the grip of the rod is drawn too');
    assert.equal(grip.getAttribute('aria-hidden'), 'true');
    assert.ok(Number(grip.style.zIndex) > view.z, 'the grip is in front, in the paws, where the shaft behind starts');
    assert.equal(float.getAttribute('aria-label'), (await import('../src/core/i18n.js')).t('catch.reel'));
  } finally {
    for (const request of catches) request.resolve({ ok: false, error: 'Save cancelled.' });
    await settled();
    endFishing();
    views.clear();
  }
});

// A friend fishing on its own calls the person when a fish bites; the album and closeness come
// only from what the person reels in.
for (const reeled of [false, true])
  test(`a bite on a friend's own trip ${reeled ? 'is caught when the person reels it in' : 'gets away if no one reels it in'}`, async context => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    context.mock.method(Math, 'random', () => 0);
    const { nodes, view } = page(context);
    setData({ pets: [view.pet], assets: [], statuses: {}, bonds: { [view.pet.id]: { points: 300 } } });
    try {
      // The trip's cadence is the module's own: each case starts later than the last one's.
      const start = reeled ? 1e9 : 0;
      soloFishing(start);
      soloFishing(start + 60 * 60 * 1000);
      const trip = view.trip;
      assert.ok(trip, 'a close friend goes fishing on its own');
      view.trip = null;
      view.target = null;
      trip.arrive(view);
      context.mock.timers.tick(3000);
      const float = nodes.get('garden-layer').children.at(-1);
      assert.ok(float.classList.contains('bite'), 'a fish bites');
      assert.notEqual(view.bubble.textContent, '', 'the friend calls the person over');
      if (reeled) float.dispatch('click');
      else for (let i = 0; i < 10; i++) context.mock.timers.tick(1000);
      assert.equal(catches.length, reeled ? 1 : 0);
      if (reeled) {
        catches[0].resolve({ ok: true, data: { first: false, entry: { count: 1 } } });
        await settled();
      }
      assert.equal(bonds.length, reeled ? 1 : 0);
    } finally {
      for (const request of catches) request.resolve({ ok: false, error: 'Save cancelled.' });
      await settled();
      endFishing();
      views.clear();
    }
  });

// Making the window smaller or larger (a small window, a drag on its edge) keeps the fishing going:
// the friend still walks to the lake, or stays at it with its float on the water.
test('fishing goes on when the window changes size, on the way to the lake and at it', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  context.mock.method(Math, 'random', () => 0);
  const { measureYard } = await import('../src/yard/field.js');
  const { refitFishing, fishingNow } = await import('../src/yard/catch.js');
  const { nodes, view } = page(context);
  // A friend at the lake is stood again, name tag and all.
  view.label = element();
  const yard = nodes.get('yard');
  const resize = (width, height) => {
    yard.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height });
    measureYard();
    refitFishing();
  };
  setScenery({ catchAt: () => null, catchPetal: () => null });
  try {
    resize(800, 560);
    let point;
    for (let y = 0; y < 560 && !point; y += 5)
      for (let x = 0; x < 800; x += 5)
        if (onLake(x, y)) {
          point = [x, y];
          break;
        }
    yard.dispatch('click', { clientX: point[0], clientY: point[1] });
    assert.equal(typeof view.trip?.arrive, 'function', 'a friend heads for the lake');
    resize(460, 320);
    assert.ok(fishingNow(), 'the smaller window keeps the fishing');
    assert.equal(typeof view.trip?.arrive, 'function', 'and the friend still on its way');
    const trip = view.trip;
    view.trip = null;
    view.target = null;
    trip.arrive(view);
    const float = nodes.get('garden-layer').children.at(-1);
    assert.equal(float.className, 'bobber');
    const small = parseFloat(float.style.left);
    resize(800, 560);
    assert.ok(fishingNow(), 'a larger window keeps it too');
    assert.equal(float.removed, undefined, 'with the float still out');
    assert.ok(parseFloat(float.style.left) > small, 'moved with the lake');
    assert.ok(onLake(parseFloat(float.style.left), parseFloat(float.style.top) - 2), 'and on its water');
    context.mock.timers.tick(3000);
    assert.ok(float.classList.contains('bite'), 'the fish still bites');
    float.dispatch('click');
    assert.equal(catches.length, 1, 'and is reeled in');
  } finally {
    for (const request of catches) request.resolve({ ok: false, error: 'Save cancelled.' });
    await settled();
    endFishing();
    views.clear();
  }
});

// The float's spot was kept as a share of the yard's width, while the place's picture, and its lake
// with it, is framed to keep its middle in view rather than squeezed: in a narrower window the float
// came down at a spot the person never chose. It keeps its share along the lake instead.
test('the float keeps its spot along the lake when the window changes shape', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  context.mock.method(Math, 'random', () => 0);
  const { lakeNow, measureYard } = await import('../src/yard/field.js');
  const { refitFishing } = await import('../src/yard/catch.js');
  const { nodes, view } = page(context);
  view.label = element();
  const yard = nodes.get('yard');
  const resize = (width, height) => {
    yard.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height });
    measureYard();
    refitFishing();
  };
  setScenery({ catchAt: () => null, catchPetal: () => null });
  // The place's picture, framed to keep its middle in view.
  yard.dataset.environment = 'illustrated';
  try {
    resize(1400, 500);
    let point;
    for (let y = 0; y < 500 && !point; y += 5)
      for (let x = 1000; x < 1400; x += 5)
        if (onLake(x, y)) {
          point = [x, y];
          break;
        }
    yard.dispatch('click', { clientX: point[0], clientY: point[1] });
    const trip = view.trip;
    view.trip = null;
    view.target = null;
    trip.arrive(view);
    const float = nodes.get('garden-layer').children.at(-1),
      along = () => {
        const [from, to] = lakeNow().ends;
        return (parseFloat(float.style.left) - from) / (to - from);
      },
      wide = along();
    resize(500, 800);
    assert.ok(Math.abs(along() - wide) < 0.03, `${along()} against ${wide}`);
  } finally {
    delete yard.dataset.environment;
    endFishing();
    views.clear();
  }
});

// Reeling before the float dips bobs it, rather than a notice; its label already says to wait.
test('a reel before the bite bobs the float and says nothing on screen', context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  context.mock.method(Math, 'random', () => 0);
  const { nodes, view } = page(context);
  try {
    setScenery({ catchAt: () => null, catchPetal: () => null });
    let point;
    for (let y = 0; y < 560 && !point; y += 5)
      for (let x = 0; x < 800 && !point; x += 5) if (onLake(x, y)) point = [x, y];
    nodes.get('yard').dispatch('click', { clientX: point[0], clientY: point[1] });
    const trip = view.trip;
    view.trip = null;
    view.target = null;
    trip.arrive(view);
    const float = nodes.get('garden-layer').children.at(-1);
    float.dispatch('click');
    assert.ok(float.classList.contains('early'));
    assert.equal(nodes.get('toast').textContent, '');
    assert.equal(catches.length, 0);
    context.mock.timers.tick(400);
    assert.equal(float.classList.contains('early'), false);
  } finally {
    endFishing();
    views.clear();
  }
});

// A fish bigger than the biggest of its kind caught before is a record; the first of a kind is news
// of its own, and a smaller one is neither.
for (const [best, first, record] of [
  [0.5, false, true],
  [9999, false, false],
  [0, true, false],
])
  test(`a fish ${record ? 'over' : 'not over'} its best (${best} cm, first: ${first}) ${record ? 'is' : 'is not'} a record`, async context => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    context.mock.method(Math, 'random', () => 0);
    const { nodes, view } = page(context);
    const fish = Object.fromEntries(catalog.fish.map(f => [f.id, { count: 1, best }]));
    setData({ pets: [view.pet], assets: [], statuses: {}, album: first ? {} : { fish } });
    try {
      attemptCatch('fish', nodes, view, context.mock.timers);
      catches[0].resolve({ ok: true, data: { first, entry: { count: 2 } } });
      await settled();
      assert.equal(nodes.get('catch-card').classList.contains('record'), record);
    } finally {
      for (const request of catches) request.resolve({ ok: false, error: 'Save cancelled.' });
      await settled();
      endFishing();
      views.clear();
    }
  });
