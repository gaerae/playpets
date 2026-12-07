import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { installDom } from './support/dom.mjs';
import { flatField } from './support/flat-field.mjs';

let requests = [],
  pending;
globalThis.playPets = {
  moveDecor: (...args) => {
    requests.push(args);
    return new Promise(resolve => {
      pending = resolve;
    });
  },
};
const { setAiming, setData, setGame } = await import('../src/core/state.js');
const { letGoOfGifts, renderDecor } = await import('../src/yard/decor.js');
const { decorFloor, measureYard } = await import('../src/yard/field.js');

function fixture(t, at = { x: 0.4, y: 0.6 }, kind = 'bench') {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  flatField(t);
  const { nodes } = installDom(t, { anyId: true, ids: ['yard', 'garden-layer'] });
  nodes.get('yard').getBoundingClientRect = () => ({ left: 10, top: 20, width: 800, height: 560 });
  setData({ garden: { decor: [], plants: [], trees: [] }, pets: [] });
  renderDecor();
  const prop = { id: `${kind}-drag`, kind, ...at };
  setData({ garden: { decor: [prop], plants: [], trees: [] }, pets: [] });
  measureYard();
  renderDecor();
  requests = [];
  return { prop, button: nodes.get('garden-layer').children.at(-1) };
}

test('furniture follows pointer deltas without jumping its foot to the grab point', async t => {
  const { prop, button } = fixture(t);
  const original = button.style.transform;
  await button.dispatch('pointerdown', { button: 0, clientX: 300, clientY: 360, pointerId: 7 });
  await button.dispatch('pointermove', { clientX: 330, clientY: 360, pointerId: 7 });
  assert.notEqual(button.style.transform, original);
  assert.equal(requests.length, 0, 'drag preview never waits on persistence');
  const saving = button.dispatch('pointerup', { pointerId: 7 });
  assert.equal(requests.length, 1);
  assert.ok(Math.abs(requests[0][1] - (0.4 + 30 / (800 - 28))) < 1e-9);
  assert.ok(Math.abs(requests[0][2] - 0.6) < 1e-9, 'the foot stays fixed when grabbed above it');
  pending({ ok: false, error: 'Move failed' });
  await saving;
  assert.equal(prop.x, 0.4);
  assert.equal(button.style.transform, original, 'failed persistence restores the saved location');
});

test('cancelled furniture drags restore their original position without saving', async t => {
  const { button } = fixture(t);
  const original = button.style.transform;
  await button.dispatch('pointerdown', { button: 0, clientX: 300, clientY: 360, pointerId: 7 });
  await button.dispatch('pointermove', { clientX: 350, clientY: 380, pointerId: 7 });
  await button.dispatch('pointercancel', { pointerId: 7 });
  assert.equal(button.style.transform, original);
  assert.equal(requests.length, 0);
});

test('a gift in the hand when the yard is framed anew goes back to its place, and its drop saves nothing', async t => {
  const { button } = fixture(t);
  const original = button.style.transform;
  await button.dispatch('pointerdown', { button: 0, clientX: 300, clientY: 360, pointerId: 7 });
  await button.dispatch('pointermove', { clientX: 350, clientY: 380, pointerId: 7 });
  letGoOfGifts();
  renderDecor();
  assert.equal(button.style.transform, original);
  assert.ok(!button.classList.contains('dragging'));
  await button.dispatch('pointerup', { pointerId: 7 });
  assert.equal(requests.length, 0);
});

const moved = () => requests.at(-1).slice(1);
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('a wide gift past the edge it cannot reach moves back at once, and is saved where it is drawn', async t => {
  const { button } = fixture(t, { x: 1, y: 0.6 });
  await button.dispatch('pointerdown', { button: 0, clientX: 700, clientY: 360, pointerId: 7 });
  await button.dispatch('pointermove', { clientX: 690, clientY: 360, pointerId: 7 });
  button.dispatch('pointerup', { pointerId: 7 });
  const [x] = moved();
  // Drawn with its right side four pixels inside the yard; ten pixels left of that.
  const w = Number.parseFloat(button.style.width);
  assert.ok(near(x, (800 - w / 2 - 4 - 10 - 14) / (800 - 28)), `${x}`);
  pending({ ok: true, data: {} });
});

for (const [width, height] of [
  [800, 560],
  [460, 320],
]) {
  test(`arrow keys move a gift by the same pixels in a ${width}x${height} window`, async t => {
    const { button } = fixture(t);
    globalThis.document.getElementById('yard').getBoundingClientRect = () => ({ left: 0, top: 0, width, height });
    measureYard();
    await button.dispatch('keydown', { key: 'ArrowRight', preventDefault() {} });
    const [x, y] = moved();
    assert.ok(near(x, 0.4 + 16 / (width - 28)), `${x}`);
    assert.ok(near(y, 0.6));
    pending({ ok: true, data: {} });
  });
}

for (const [kind, lowest] of [
  ['lantern', () => decorFloor()],
  ['bench', () => 1],
]) {
  test(`a ${kind} dragged to the bottom stops ${kind === 'bench' ? 'where friends can still sit on it' : 'just above the dock'}`, async t => {
    const { button } = fixture(t, { x: 0.4, y: 0.6 }, kind);
    await button.dispatch('pointerdown', { button: 0, clientX: 300, clientY: 360, pointerId: 7 });
    await button.dispatch('pointermove', { clientX: 300, clientY: 900, pointerId: 7 });
    button.dispatch('pointerup', { pointerId: 7 });
    assert.ok(decorFloor() > 1);
    assert.ok(near(moved()[1], lowest()), `${moved()[1]}`);
    pending({ ok: true, data: {} });
  });
}

for (const busy of ['aiming', 'game'])
  test(`while ${busy === 'aiming' ? 'a treat or seed is aimed' : 'a game is on'} the keyboard leaves a gift alone, as it does a tree`, async t => {
    const { button } = fixture(t);
    if (busy === 'aiming') setAiming(true);
    else setGame({ kind: 'tag' });
    t.after(() => {
      setAiming(false);
      setGame(null);
    });
    await button.dispatch('keydown', { key: 'ArrowRight', preventDefault() {} });
    await button.dispatch('keydown', { key: 'Delete', preventDefault() {} });
    assert.equal(requests.length, 0, 'no move is saved');
    assert.equal(button.hidden, false, 'nothing is put away');
  });
