// Play → Find → Catch a bug (catch.js): the selected friend goes for the bug nearest to it, the same
// catch as a press on one; with none out it says so instead.

import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog } from './support/content.mjs';
import { installDom, installStorage } from './support/dom.mjs';

const catches = [];
globalThis.playPets = {
  catch: (...args) => {
    catches.push(args);
    return Promise.resolve({ ok: true, data: { first: false, entry: { count: 1 } } });
  },
  befriend: async () => ({ ok: true, data: { up: false } }),
  updatePet: async (id, at) => {
    saved.push([id, at]);
    return { ok: true, data: null };
  },
};
const saved = [];
globalThis.matchMedia = () => ({ matches: true });
installStorage();
const { setData, setSelected, views } = await import('../src/core/state.js');
const { setupCatch, endFishing } = await import('../src/yard/catch.js');
const { setScenery } = await import('../src/yard/world.js');
const { list } = await import('../src/core/i18n.js');

function yardWith(context, bugs) {
  const { nodes, element } = installDom(context, {
    ids: ['yard', 'catch-card', 'toast', 'yard-hint', 'agent-summary', 'bug-tool'],
    props: { rect: { width: 800, height: 560 } },
  });
  nodes.get('catch-card').querySelector = () => element();
  const near = { id: 'near', size: 112 },
    far = { id: 'far', size: 112 },
    at = (pet, px) => ({
      pet,
      px,
      py: 200,
      x: px / 800,
      y: 0.5,
      z: 40,
      pose: 'idle',
      bubble: element(),
      button: element(),
    });
  views.set(near.id, at(near, 100));
  views.set(far.id, at(far, 600));
  setData({ pets: [near, far], assets: [], statuses: {} });
  const asked = [];
  // The yard's bugs, where they fly, as scenery.js tells of them: near() says whether one is within
  // reach, whereNear() where it is, and catchAt() takes it.
  const within = (x, y, reach) =>
    bugs
      .map(b => ({ b, d: Math.hypot(b.x - x, b.y - y) }))
      .filter(({ d }) => d < reach)
      .sort((a, b) => a.d - b.d)[0]?.b ?? null;
  setScenery({
    near: (x, y, reach = 22) => !!within(x, y, reach),
    whereNear: (x, y, reach = 22) => {
      const bug = within(x, y, reach);
      return bug && { x: bug.x, y: bug.y };
    },
    catchAt: (x, y, reach) => {
      asked.push([x, y, reach]);
      const bug = within(x, y, reach);
      if (bug) bugs.splice(bugs.indexOf(bug), 1);
      return bug && { kind: 'bug', species: bug.species, x: bug.x, y: bug.y };
    },
  });
  setupCatch();
  return { nodes, asked };
}
const settle = async () => {
  for (let turn = 0; turn < 6; turn++) await Promise.resolve();
};
const done = () => {
  endFishing();
  views.clear();
  setSelected(null);
};

test('Catch a bug sends the selected friend walking to the bug nearest it, and the net swings there', async context => {
  catches.length = 0;
  const bug = { species: catalog.bugs[0].id, x: 780, y: 120 },
    other = { species: catalog.bugs[0].id, x: 60, y: 160 };
  const { nodes, asked } = yardWith(context, [bug, other]);
  try {
    setSelected('far');
    nodes.get('bug-tool').dispatch('click', {});
    await settle();
    const v = views.get('far');
    assert.equal(catches.length, 0, 'nothing is caught from across the yard');
    assert.ok(v.target && v.trip?.arrive, 'the friend sets off');
    assert.ok(v.target.x > v.x, 'toward the bug nearest it, not the one by the other friend');
    // It gets there: the net reaches what is in front of it.
    v.px = bug.x - 56;
    v.py = bug.y;
    v.trip.arrive(v, 0);
    await settle();
    assert.ok(Number.isFinite(asked.at(-1)[2]), 'only within arm’s reach');
    assert.equal(catches.length, 1, 'the catch is kept, as a press on the bug keeps it');
    assert.equal(v.button.children.at(-1)?.className, 'bug-net', 'the selected friend swings the net');
  } finally {
    done();
  }
});

test('a bug within reach is caught where the friend stands', async context => {
  catches.length = 0;
  const { nodes } = yardWith(context, [{ species: catalog.bugs[0].id, x: 170, y: 190 }]);
  try {
    setSelected('near');
    nodes.get('bug-tool').dispatch('click', {});
    await settle();
    assert.equal(views.get('near').target ?? null, null, 'no walk for a bug at hand');
    assert.equal(catches.length, 1);
  } finally {
    done();
  }
});

// A bug flies or crawls on while the friend walks, so it goes after it a body length at a time and
// looks again at each step's end, as a person chasing one would.
const { CHASE_LEGS } = await import('../src/yard/catch.js');
const { geometry } = await import('../src/yard/field.js');
// Arrives as motion.js arrives: the trip ends, then its arrive runs.
const stepTo = (v, bug, gap) => {
  const { arrive } = v.trip;
  v.target = v.trip = null;
  v.px = bug.x - 56 - gap;
  v.py = bug.y;
  v.x += 0.1;
  arrive(v, 0);
};

test('a long way to the bug is walked a body length at a time, passing each step at its pace', async context => {
  catches.length = 0;
  const bugs = [{ species: catalog.bugs[0].id, x: 780, y: 200 }];
  const { nodes } = yardWith(context, bugs);
  try {
    setSelected('near');
    nodes.get('bug-tool').dispatch('click', {});
    await settle();
    const v = views.get('near'),
      { left, w } = geometry(v.pet),
      step = v.target.x * w + left - v.px;
    assert.ok(step > 100 && step <= 113, `about one body length (${step})`);
    assert.equal(v.trip.through, true, 'walked through, not stopped at');
    assert.equal(v.trip.save, false, 'a step on the way is not kept');
    // It comes into reach while the friend walks: the net swings on the way, no walk on to where it was.
    bugs[0].x = 300;
    stepTo(v, bugs[0], 0);
    await settle();
    assert.equal(catches.length, 1, 'caught as it came near');
    assert.equal(v.target ?? null, null);
    // The chase ends here, so this is its place now: the yard drawn again does not take it back.
    assert.deepEqual(saved.at(-1), ['near', { x: v.x, y: v.y }]);
    assert.deepEqual([v.pet.x, v.pet.y], [v.x, v.y]);
  } finally {
    done();
  }
});

test('the last step stops with the bug in reach, and a bug that keeps away gets away', async context => {
  catches.length = 0;
  const bugs = [{ species: catalog.bugs[0].id, x: 780, y: 120 }];
  const { nodes } = yardWith(context, bugs);
  try {
    setSelected('far');
    nodes.get('bug-tool').dispatch('click', {});
    await settle();
    const v = views.get('far');
    assert.equal(v.trip.through, false, 'the step that reaches it stops there');
    // It keeps a little ahead each time the friend looks again.
    for (let leg = 0; leg < CHASE_LEGS; leg++) {
      assert.ok(v.trip?.arrive, `still after it (${leg})`);
      bugs[0].x = Math.max(bugs[0].x, v.px + 56) + 140;
      stepTo(v, bugs[0], 140);
      await settle();
    }
    assert.equal(catches.length, 0);
    assert.equal(v.target ?? null, null, 'it gives up');
    assert.ok(list('catch.bug_away').includes(v.bubble.textContent), 'it got away');
  } finally {
    done();
  }
});

test('a bug that is gone when the friend looks again is missed, and said so', async context => {
  catches.length = 0;
  const bugs = [{ species: catalog.bugs[0].id, x: 780, y: 120 }];
  const { nodes } = yardWith(context, bugs);
  try {
    setSelected('far');
    nodes.get('bug-tool').dispatch('click', {});
    await settle();
    const v = views.get('far');
    bugs.length = 0;
    v.trip.arrive(v, 0);
    await settle();
    assert.equal(catches.length, 0);
    assert.ok(list('catch.bug_away').includes(v.bubble.textContent), 'it got away');
  } finally {
    done();
  }
});

test('Catch a bug with none out has the friend say so and keeps nothing', async context => {
  catches.length = 0;
  const { nodes } = yardWith(context, []);
  try {
    setSelected('near');
    nodes.get('bug-tool').dispatch('click', {});
    await settle();
    assert.equal(catches.length, 0);
    assert.ok(list('catch.bug_none').includes(views.get('near').bubble.textContent), 'the friend says there is none');
  } finally {
    done();
  }
});
