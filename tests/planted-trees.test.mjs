import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { installDom } from './support/dom.mjs';

const requests = [];
let moveResult = { ok: true };
globalThis.playPets = Object.fromEntries(
  ['moveTree', 'removeTree'].map(method => [
    method,
    async (...args) => {
      requests.push({ method, args });
      return method === 'moveTree' ? moveResult : { ok: true };
    },
  ]),
);
const state = await import('../src/core/state.js');
const { setData } = state;
const { letGoOfTrees, renderTrees } = await import('../src/yard/planted-trees.js');
const { decorFloor, depthAt, fieldToYard, measureYard } = await import('../src/yard/field.js');
const { propScale } = await import('../src/yard/props.js');
// A tree is drawn with the yard and smaller farther back, as a friend standing at its foot is.
const zoomAt = tree => propScale(fieldToYard(tree));
const { scene } = await import('../src/yard/world.js');
const { treeKind } = await import('../src/yard/catalog.js');

function fixture(t) {
  const previous = state.data,
    world = scene.world,
    season = scene.season;
  t.after(() => {
    setData(previous);
    scene.world = world;
    scene.season = season;
  });
  const { nodes } = installDom(t, { anyId: true, ids: ['yard', 'garden-layer'] });
  setData({ ...previous, garden: { trees: [] } });
  renderTrees();
  scene.world = 'woodland';
  let width = 800,
    height = 560;
  nodes.get('yard').getBoundingClientRect = () => ({ left: 0, top: 0, width, height });
  const tree = { id: 'tree-test', kind: 'cherry', world: 'woodland', stage: 2, planted: Date.now(), x: 0.25, y: 0.7 };
  setData({ ...previous, garden: { trees: [tree], decor: [], plants: [] } });
  requests.length = 0;
  moveResult = { ok: true };
  measureYard();
  renderTrees();
  const button = nodes.get('garden-layer').children.at(-1);
  return {
    tree,
    button,
    nodes,
    resize(w, h) {
      width = w;
      height = h;
      measureYard();
      renderTrees();
    },
  };
}

test('trees retain scene ownership and their foot anchor while scaling with the yard', t => {
  const { tree, button, nodes, resize } = fixture(t);
  const foot = fieldToYard(tree);
  assert.equal(button.style.width, `${160 * zoomAt(tree)}px`);
  assert.equal(button.style.height, `${170 * zoomAt(tree)}px`);
  assert.equal(button.style.transform, `translate(${foot.x - 80 * zoomAt(tree)}px,${foot.y - 170 * zoomAt(tree)}px)`);
  // Ordered by where its feet are, as friends and gifts are, so a friend far behind it on raised
  // ground is never drawn over it.
  assert.equal(button.style.zIndex, String(depthAt(foot.y)));
  assert.match(button.innerHTML, /cherry-mature/);
  resize(300, 210);
  assert.equal(button.style.width, `${160 * zoomAt(tree)}px`);
  // The same tree stands in every place with soil, as flowers and gifts do.
  scene.world = 'lakeside';
  renderTrees();
  assert.equal(button.removed, undefined, 'still drawn by the lake');
  scene.world = 'workshop';
  renderTrees();
  assert.equal(button.removed, true, 'not on a floor without soil');
  assert.equal(state.data.garden.trees.length, 1, 'switching places never deletes a saved tree');
  scene.world = 'woodland';
  renderTrees();
  assert.notEqual(nodes.get('garden-layer').children.at(-1), button);
});

test('drag cancellation and invalid ground never save, while keyboard moves use self-excluded ground', async t => {
  const { tree, button } = fixture(t);
  const original = button.style.transform;
  await button.dispatch('pointerdown', { button: 0, clientX: 200, clientY: 400, pointerId: 1 });
  await button.dispatch('pointermove', { clientX: 230, clientY: 410, pointerId: 1 });
  await button.dispatch('pointercancel', { pointerId: 1 });
  assert.equal(button.style.transform, original);
  assert.equal(requests.length, 0);
  state.data.garden.plants.push({ id: 'blocked-root', x: tree.x, y: 0 });
  await button.dispatch('pointerdown', { button: 0, clientX: 200, clientY: 400, pointerId: 1 });
  await button.dispatch('pointermove', { clientX: 200, clientY: -10000, pointerId: 1 });
  await button.dispatch('pointerup', { pointerId: 1 });
  assert.equal(requests.length, 0, 'clamped coordinates outside valid soil are rejected');
  await button.dispatch('keydown', { key: 'ArrowRight' });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'moveTree');
  assert.equal(requests[0].args[0], tree.id);
  assert.equal(requests[0].args[1], 0.28);
  assert.ok(
    requests[0].args[3].obstacles.every(o => Math.abs(o.x - 0.25) > 0.00001 || Math.abs(o.y - 0.7) > 0.00001),
    'the tree does not collide with itself',
  );
  scene.world = 'workshop';
  await button.dispatch('keydown', { key: 'ArrowRight' });
  assert.equal(requests.length, 1, 'a tree not drawn in this place is not moved from a stale button');
});

test('a tree in the hand when the yard is framed anew goes back to its place, and its drop saves nothing', async t => {
  const { button } = fixture(t);
  const original = button.style.transform;
  await button.dispatch('pointerdown', { button: 0, clientX: 200, clientY: 400, pointerId: 1 });
  await button.dispatch('pointermove', { clientX: 260, clientY: 420, pointerId: 1 });
  assert.notEqual(button.style.transform, original);
  letGoOfTrees();
  renderTrees();
  assert.equal(button.style.transform, original);
  assert.ok(!button.classList.contains('dragging'));
  await button.dispatch('pointerup', { pointerId: 1 });
  assert.equal(requests.length, 0);
});

test('pulling a tree up asks nothing, offers Undo, and removes it only when Undo is not taken', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { button } = fixture(t);
  document.querySelectorAll = () => [];
  await button.dispatch('keydown', { key: 'Delete' });
  assert.equal(button.hidden, true, 'it leaves the field at once');
  assert.equal(requests.length, 0);
  const undo = document
    .getElementById('toast')
    .children.at(-1)
    .children.find(child => child.localName === 'button');
  await undo.onclick();
  assert.equal(button.hidden, false, 'Undo puts it back');
  t.mock.timers.tick(7000);
  assert.equal(requests.length, 0);
  await button.dispatch('keydown', { key: 'Delete' });
  t.mock.timers.tick(6000);
  await Promise.resolve();
  assert.equal(requests[0].method, 'removeTree');
  assert.deepEqual(requests[0].args, ['tree-test']);
});

test('a tree pulled up just before moving to another place is still removed', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { button } = fixture(t);
  document.querySelectorAll = () => [];
  await button.dispatch('keydown', { key: 'Delete' });
  scene.world = 'room';
  renderTrees();
  t.mock.timers.tick(6000);
  await Promise.resolve();
  assert.deepEqual(
    requests.map(r => r.method),
    ['removeTree'],
    'the Undo window ends in another place, and the tree goes all the same',
  );
});

test('accepted pointer moves keep their foot offset and failed saves restore the saved position', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { tree, button } = fixture(t);
  const original = button.style.transform;
  moveResult = { ok: false, error: 'The tree could not be moved.' };
  await button.dispatch('pointerdown', { button: 0, clientX: 170, clientY: 390, pointerId: 4 });
  await button.dispatch('pointermove', { clientX: 190, clientY: 390, pointerId: 4 });
  await button.dispatch('pointerup', { pointerId: 4 });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].args[1], 0.25 + 20 / (800 - 28));
  assert.equal(requests[0].args[2], 0.7, 'grabbing above the root does not teleport it to the pointer');
  assert.equal(tree.x, 0.25);
  assert.equal(button.style.transform, original);
  assert.equal(button.disabled, false);
  assert.equal(document.getElementById('toast').textContent, 'The tree could not be moved.');
  moveResult = { ok: true };
  tree.x = 0.99;
  renderTrees();
  const drawnRight = () =>
    Number(button.style.transform.match(/translate\(([-\d.]+)px/)[1]) + Number.parseFloat(button.style.width);
  assert.ok(drawnRight() <= 800 - 4 + 0.01, 'drawn whole at the right side');
  const before = requests.length;
  await button.dispatch('keydown', { key: 'ArrowLeft' });
  assert.equal(requests.length, before + 1);
  assert.ok(requests.at(-1).args[1] < 0.99 - 0.03, 'a press moves it from where it is drawn, at once');
});

test('a tree at either side of the yard is drawn whole, as a wide gift is', t => {
  const { tree, button } = fixture(t);
  for (const [x, inside] of [
    [0, left => left >= 4 - 0.01],
    [1, left => left + Number.parseFloat(button.style.width) <= 800 - 4 + 0.01],
  ]) {
    tree.x = x;
    renderTrees();
    const left = Number(button.style.transform.match(/translate\(([-\d.]+)px/)[1]);
    assert.ok(inside(left), `x=${x}: ${left}`);
  }
});

test('a tree goes as low as a gift does, just above the dock, and the backend is told that floor', async t => {
  const { button } = fixture(t);
  await button.dispatch('pointerdown', { button: 0, clientX: 200, clientY: 400, pointerId: 2 });
  await button.dispatch('pointermove', { clientX: 200, clientY: 10000, pointerId: 2 });
  await button.dispatch('pointerup', { pointerId: 2 });
  const [, x, y, ground] = requests.at(-1).args,
    // Where a path raises the field, its floor at the tree's x is a little higher.
    floor = decorFloor(fieldToYard({ x, y: 0 }).x);
  assert.ok(floor > 1);
  assert.ok(Math.abs(y - floor) < 1e-9, `${y}`);
  assert.ok(Math.abs(ground.floor - decorFloor()) < 1e-9, 'the lowest floor goes with the ground');
  await button.dispatch('keydown', { key: 'ArrowDown' });
  assert.ok(requests.at(-1).args[2] <= floor + 1e-9, 'the keyboard stops there too');
});

test('growth keeps the root fixed and seasonal art applies only to mature trees', t => {
  let now = 1000000;
  t.mock.method(Date, 'now', () => now);
  const { tree, button } = fixture(t);
  const kind = treeKind(tree.kind),
    previous = kind.seasonArt;
  t.after(() => {
    kind.seasonArt = previous;
  });
  kind.seasonArt = { autumn: 'trees/cherry-mature-autumn.svg' };
  tree.stage = 0;
  tree.planted = now;
  scene.season = 'autumn';
  renderTrees();
  const foot = fieldToYard(tree);
  assert.match(button.innerHTML, /cherry-seedling/);
  assert.equal(button.style.height, `${40 * zoomAt(tree)}px`);
  now += 2 * 60 * 60 * 1000;
  renderTrees();
  assert.match(button.innerHTML, /cherry-young/);
  now += 10 * 60 * 60 * 1000;
  renderTrees();
  assert.match(button.innerHTML, /cherry-mature-autumn/);
  assert.equal(button.style.transform, `translate(${foot.x - 80 * zoomAt(tree)}px,${foot.y - 170 * zoomAt(tree)}px)`);
});

test('the planting spot shows a see-through sapling of the kind in hand, at the size it starts at there', async t => {
  fixture(t);
  const { saplingPreview, treeBox } = await import('../src/yard/planted-trees.js');
  const { treeArt } = await import('../src/yard/catalog.js');
  const near = { x: 300, y: 400 },
    look = saplingPreview('maple', near, 'autumn'),
    box = treeBox('maple', near, 0);
  // The sapling it is planted as, not the grown tree.
  assert.equal(look.art, treeArt('maple', 0, 'autumn'));
  // A seedling is small: shown half again its size so its kind reads at a glance.
  assert.equal(look.width, box.width * 1.5);
  assert.equal(look.height, box.height * 1.5);
  // The soil under it follows the depth and the yard's size, no larger than 1.4.
  assert.equal(look.zoom, Math.min(box.zoom * 1.2, 1.4));
  assert.equal(saplingPreview('no-such-tree', near, 'autumn'), null);
});
