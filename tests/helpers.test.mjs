// A coding agent's subagents at work bring free friends to help in the yard (src/yard/helpers.js).
import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { element, installDom } from './support/dom.mjs';

globalThis.playPets = { updatePet: async () => ({ ok: true, data: null }) };
const { reduced } = await import('../src/core/sprites.js');
// The namespace, not its `data` copied out: setData replaces the object.
const shared = await import('../src/core/state.js');
const { setData, views } = shared;
const { applyHelpers } = await import('../src/core/status.js');
const { EDGE, geometry } = await import('../src/yard/field.js');
const { seeToHelpers } = await import('../src/yard/helpers.js');
const { release } = await import('../src/yard/trips.js');

function yard(t) {
  installDom(t, { anyId: true, props: { rect: { width: 800, height: 560 } } });
  globalThis.document.querySelector = () => null;
  const before = reduced.matches;
  reduced.matches = false;
  t.after(() => {
    views.clear();
    reduced.matches = before;
  });
  views.clear();
}
const friend = (id, x, more = {}) => {
  const v = {
    pet: { id, size: 96, x, y: 0.5 },
    x,
    y: 0.5,
    nextWander: 0,
    button: element(),
    label: element(),
    ...more,
  };
  const { w, h, top } = geometry(v.pet);
  v.px = EDGE + v.x * w;
  v.py = top + v.y * h;
  views.set(id, v);
  return v;
};
// The boss's agent ('claude' reports to it) and how many subagents it has at work.
const state = (helpers, more = {}) => setData({ agentPets: { claude: 'boss' }, statuses: {}, helpers, ...more });
// Arriving as motion.js arrives: the trip is over before its `arrive` runs.
const arrive = v => {
  const { trip } = v;
  v.target = null;
  v.trip = null;
  trip.arrive(v, 0);
};

test('a subagent brings the nearest free friend to work beside the busy one, without moving its place', t => {
  yard(t);
  const boss = friend('boss', 0.5),
    near = friend('near', 0.6),
    far = friend('far', 0.95);
  state({});
  applyHelpers(shared.data, { petId: 'boss', count: 1 });
  seeToHelpers();
  assert.equal(near.helping, 'boss');
  assert.equal(far.helping, undefined, 'one subagent, one helper');
  assert.equal(near.trip.save, false, "the helper's own place stays its place");
  assert.ok(Math.abs(near.target.y - boss.y) < 0.05, "it stands on the busy friend's row");
  const nearSide = Math.sign(near.target.x - boss.x);
  arrive(near);
  assert.equal(near.pose, 'working');
  assert.equal(near.until, Infinity);
  applyHelpers(shared.data, { petId: 'boss', count: 2 });
  seeToHelpers();
  assert.equal(far.helping, 'boss', 'a second subagent brings the next friend');
  assert.equal(Math.sign(far.target.x - boss.x), -nearSide, 'on the other side');
  assert.equal(boss.target, undefined);
});

test('a friend with an agent of its own, or busy, never comes, and nobody comes when no one is free', t => {
  yard(t);
  friend('boss', 0.5);
  const linked = friend('linked', 0.55),
    working = friend('working', 0.6),
    held = friend('held', 0.65, { drag: {} });
  state(
    { boss: 3 },
    {
      agentPets: { claude: 'boss', codex: 'linked' },
      statuses: { working: { state: 'working', source: 'agent', at: Date.now() } },
    },
  );
  seeToHelpers();
  for (const v of [linked, working, held]) assert.equal(v.helping, undefined, v.pet.id);
});

test('the subagent done, its helper is pleased a moment, then strolls back to its own place', t => {
  yard(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  friend('boss', 0.5);
  const v = friend('helper', 0.2);
  state({ boss: 1 });
  seeToHelpers();
  arrive(v);
  v.x = 0.58;
  applyHelpers(shared.data, { petId: 'boss', count: 0 });
  seeToHelpers();
  assert.equal(v.helping, null);
  assert.equal(v.doing, null, 'its work is let go');
  assert.equal(v.pose, 'done');
  t.mock.timers.tick(1200);
  assert.deepEqual(v.target, { x: 0.2, y: 0.5 });
  assert.equal(v.trip.slow, true);
});

test('anything that takes a helper ends its help, and the next count brings another', t => {
  yard(t);
  friend('boss', 0.5);
  const a = friend('a', 0.6),
    b = friend('b', 0.7);
  state({ boss: 1 });
  seeToHelpers();
  arrive(a);
  release(a);
  assert.equal(a.helping, null);
  assert.notEqual(a.until, Infinity, 'the working pose ends with it');
  a.drag = {};
  seeToHelpers();
  assert.equal(b.helping, 'boss');
});
