// A press on a friend on its way somewhere stops it where it is (views.js): the backend still has
// the place it set out from, so the next state pushed must not take it back there.
import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { installDom, keepGlobals } from './support/dom.mjs';

const saved = [];
globalThis.playPets = {
  updatePet: async (id, at) => {
    saved.push({ id, ...at });
    return { ok: true, data: null };
  },
  play: async () => ({ ok: true, data: null }),
};
const state = await import('../src/core/state.js');
const { reduced } = await import('../src/core/sprites.js');
const { measureYard } = await import('../src/yard/field.js');
const { sendTo } = await import('../src/yard/trips.js');
const { place, syncViews } = await import('../src/yard/views.js');

function yard(t) {
  installDom(t, { anyId: true });
  keepGlobals(t, 'MutationObserver');
  globalThis.MutationObserver = class {
    observe() {}
    disconnect() {}
  };
  document.getElementById('yard').getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 700 });
  measureYard();
  const motion = reduced.matches;
  reduced.matches = false;
  const previous = state.data;
  state.setData({
    pets: [{ id: 'a', name: 'a', size: 100, x: 0.2, y: 0.5 }],
    assets: [],
    statuses: {},
    busy: [],
    garden: { decor: [], trees: [] },
  });
  state.views.clear();
  state.setGame(null);
  state.setAiming(false);
  saved.length = 0;
  syncViews();
  t.after(() => {
    state.views.clear();
    state.setData(previous);
    reduced.matches = motion;
  });
  return state.views.get('a');
}
// The backend's next push: the friend's place as it last heard of it.
const push = () => {
  state.setData({ ...state.data, pets: state.data.pets.map(p => ({ ...p })) });
  syncViews();
};
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

test('a friend pressed on its way stays where it stopped, after the pat and the next push', async t => {
  const v = yard(t);
  sendTo(v, { x: 0.8, y: 0.5 });
  // Halfway there, as the frame loop moves it.
  v.x = 0.5;
  place(v);
  v.button.dispatch('pointerdown', { button: 0, clientX: 500, clientY: 350, pointerId: 1 });
  v.button.dispatch('pointerup', { button: 0, clientX: 500, clientY: 350, pointerId: 1 });
  await settle();
  assert.equal(v.target, null, 'the press stopped it');
  push();
  assert.equal(v.x, 0.5, 'not back where it set out from');
  assert.deepEqual(saved, [{ id: 'a', x: 0.5, y: 0.5 }], 'the place it stopped is saved');
});

test('a press on a friend standing still saves nothing', async t => {
  const v = yard(t);
  v.button.dispatch('pointerdown', { button: 0, clientX: 200, clientY: 350, pointerId: 1 });
  v.button.dispatch('pointerup', { button: 0, clientX: 200, clientY: 350, pointerId: 1 });
  await settle();
  push();
  assert.equal(v.x, 0.2);
  assert.deepEqual(saved, []);
});
