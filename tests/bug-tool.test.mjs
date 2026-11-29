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
};
globalThis.matchMedia = () => ({ matches: true });
installStorage();
const { setData, setSelected, views } = await import('../src/core/state.js');
const { setupCatch, endFishing } = await import('../src/yard/catch.js');
const { setScenery } = await import('../src/yard/world.js');

function yardWith(context, catchAt) {
  const { nodes, element } = installDom(context, {
    ids: ['yard', 'catch-card', 'toast', 'yard-hint', 'agent-summary', 'bug-tool'],
    props: { rect: { width: 800, height: 560 } },
  });
  nodes.get('catch-card').querySelector = () => element();
  const near = { id: 'near', size: 112 },
    far = { id: 'far', size: 112 },
    at = (pet, px) => ({ pet, px, py: 200, z: 40, pose: 'idle', bubble: element(), button: element() });
  views.set(near.id, at(near, 100));
  views.set(far.id, at(far, 600));
  setData({ pets: [near, far], assets: [], statuses: {} });
  const asked = [];
  setScenery({
    catchAt: (...args) => {
      asked.push(args);
      return catchAt(...args);
    },
    near: () => false,
  });
  setupCatch();
  return { nodes, asked };
}

test('Catch a bug sends the selected friend for the bug nearest to it', async context => {
  catches.length = 0;
  const { nodes, asked } = yardWith(context, () => ({ species: catalog.bugs[0].id, x: 640, y: 180 }));
  try {
    setSelected('far');
    nodes.get('bug-tool').dispatch('click', {});
    for (let turn = 0; turn < 6; turn++) await Promise.resolve();
    assert.equal(asked.length, 1);
    const [x, , reach] = asked[0];
    assert.ok(x > 600, 'looked for from the selected friend, not from the first one');
    assert.equal(reach, Infinity, 'anywhere in the yard');
    assert.equal(catches.length, 1, 'the catch is kept, as a press on the bug keeps it');
    assert.equal(views.get('far').button.children.at(-1)?.className, 'bug-net', 'the selected friend swings the net');
  } finally {
    endFishing();
    views.clear();
    setSelected(null);
  }
});

test('Catch a bug with none out has the friend say so and keeps nothing', async context => {
  catches.length = 0;
  const { nodes } = yardWith(context, () => null);
  try {
    setSelected('near');
    nodes.get('bug-tool').dispatch('click', {});
    for (let turn = 0; turn < 6; turn++) await Promise.resolve();
    assert.equal(catches.length, 0);
    assert.ok(views.get('near').bubble.textContent, 'the friend says there is none');
  } finally {
    endFishing();
    views.clear();
    setSelected(null);
  }
});
