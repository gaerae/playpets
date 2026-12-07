// A flower and a planted tree are moved the same way (props.js movable): dragged or moved with the
// arrow keys, their menu opened by a right click or the menu key, Delete takes them away, and a
// click right after a drop is not a press.
import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { element, installDom } from './support/dom.mjs';

globalThis.playPets = {};
const { letGo, movable, pickable } = await import('../src/yard/props.js');
const { artHref } = await import('../src/yard/art.js');
const { setAiming, setGame } = await import('../src/core/state.js');
const { measureYard } = await import('../src/yard/field.js');
const { scene } = await import('../src/yard/world.js');

function fixture(t, more = {}) {
  const { nodes } = installDom(t, { anyId: true, ids: ['yard', 'garden-layer'] });
  nodes.get('yard').getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 560 });
  measureYard();
  const world = scene.world;
  t.after(() => (scene.world = world));
  const item = { id: 'p', x: 0.5, y: 0.5 };
  const seen = { shown: [], saved: [], menus: [], removed: 0, settled: 0, presses: 0 };
  const view = {
    id: 'p',
    button: element('button', { rect: { left: 300, top: 200, width: 50, height: 75 } }),
    drag: null,
  };
  movable(view, {
    current: () => item,
    show: at => seen.shown.push(at),
    save: at => seen.saved.push(at),
    menu: at => seen.menus.push(at),
    remove: () => seen.removed++,
    settle: () => seen.settled++,
    press: () => seen.presses++,
    ...more,
  });
  return { view, button: view.button, seen };
}
const drag = async (button, end) => {
  await button.dispatch('pointerdown', { button: 0, clientX: 300, clientY: 300, pointerId: 1 });
  await button.dispatch('pointermove', { clientX: 340, clientY: 300, pointerId: 1 });
  await button.dispatch(end, { pointerId: 1 });
};

test('a click right after a drop is not a press, but one after a cancelled drag is', async t => {
  const { button, seen } = fixture(t);
  await button.dispatch('click');
  assert.equal(seen.presses, 1);
  await drag(button, 'pointerup');
  assert.equal(seen.saved.length, 1, 'dropped, it is kept where it was let go');
  assert.ok(seen.saved[0].x > 0.5);
  await button.dispatch('click');
  assert.equal(seen.presses, 1, 'the click that ends a drag waters nothing');
  await button.dispatch('click');
  assert.equal(seen.presses, 2);
  await drag(button, 'pointercancel');
  assert.equal(seen.saved.length, 1, 'a cancelled drag keeps nothing');
  assert.equal(seen.settled, 2, 'and the field is drawn again after each');
  await button.dispatch('click');
  assert.equal(seen.presses, 3, 'no click follows a cancel, so the next one is a press');
});

test('the arrow keys move it, the menu key opens its menu below it, and Delete takes it away', async t => {
  const { button, seen } = fixture(t);
  await button.dispatch('keydown', { key: 'ArrowRight' });
  await button.dispatch('keydown', { key: 'ArrowUp' });
  assert.deepEqual(seen.saved, [
    { x: 0.53, y: 0.5 },
    { x: 0.5, y: 0.45 },
  ]);
  await button.dispatch('keydown', { key: 'F10', shiftKey: true });
  await button.dispatch('contextmenu', { clientX: 12, clientY: 34 });
  // Each names the thing too, which its bar is placed over (controls.js).
  assert.deepEqual(seen.menus, [
    { x: 300, y: 275, from: button },
    { x: 12, y: 34, from: button },
  ]);
  await button.dispatch('keydown', { key: 'Delete' });
  assert.equal(seen.removed, 1);
});

test('a drag asks about each spot with the same drag, so the ground it checks against is built once', async t => {
  const asked = [];
  const allowed = (at, drag) => {
    asked.push(drag);
    drag.ground ??= { built: asked.length };
    return true;
  };
  const { button } = fixture(t, { allowed });
  await button.dispatch('pointerdown', { button: 0, clientX: 300, clientY: 300, pointerId: 1 });
  for (const x of [320, 340, 360]) await button.dispatch('pointermove', { clientX: x, clientY: 300, pointerId: 1 });
  await button.dispatch('pointerup', { pointerId: 1 });
  assert.equal(asked.length, 3);
  assert.ok(
    asked.every(drag => drag === asked[0]),
    'every move of one drag is asked with that drag',
  );
  assert.deepEqual(asked[0].ground, { built: 1 });
});

// The yard framed anew in the middle of a drag (the side panel, small or full) measured the drag in
// the old frame: the thing jumped, and the drop kept a spot never shown. It goes back to its place,
// and letting go then keeps nothing.
test('a drag the yard is framed anew under is let go, and its drop keeps nothing', async t => {
  const { view, button, seen } = fixture(t);
  await button.dispatch('pointerdown', { button: 0, clientX: 300, clientY: 300, pointerId: 1 });
  await button.dispatch('pointermove', { clientX: 340, clientY: 300, pointerId: 1 });
  assert.ok(button.classList.contains('dragging'));
  letGo(new Map([['p', view]]));
  assert.equal(view.drag, null);
  assert.ok(!button.classList.contains('dragging') && !button.classList.contains('invalid'));
  await button.dispatch('pointermove', { clientX: 380, clientY: 300, pointerId: 1 });
  await button.dispatch('pointerup', { pointerId: 1 });
  assert.equal(seen.saved.length, 0);
  assert.equal(seen.shown.length, 1, 'not drawn at the pointer again');
  // The click that ends it is still the end of a drag, not a press (a flower's would water it).
  await button.dispatch('click', {});
  assert.equal(seen.presses, 0, 'the release after a let-go drag presses nothing');
  await button.dispatch('click', {});
  assert.equal(seen.presses, 1, 'and the next click is a press again');
});

test('a drag let go before it moved, then cancelled, leaves the next click a press', async t => {
  const { view, button, seen } = fixture(t);
  await button.dispatch('pointerdown', { button: 0, clientX: 300, clientY: 300, pointerId: 1 });
  letGo(new Map([['p', view]]));
  await button.dispatch('pointercancel', { pointerId: 1 });
  await button.dispatch('click', {});
  assert.equal(seen.presses, 1);
});

// A shoot, fallen fruit and a leaf pile are made the same way: a labelled button holding its picture,
// whose press sends a friend, except with a tool in hand or in a game, when the press is the yard's.
test('a thing a friend picks up is a labelled button with its picture, and leaves a press to a tool or a game', async t => {
  const { nodes } = installDom(t, { anyId: true, ids: ['yard', 'garden-layer'] });
  t.after(() => {
    setAiming(false);
    setGame(null);
  });
  let pressed = 0;
  const button = pickable('shoot', 'clover', {
    art: 'shoots/clover',
    size: [20, 30],
    title: 'Dig it up',
    id: 'a',
    press: () => pressed++,
  });
  assert.equal(button.className, 'shoot');
  assert.equal(button.dataset.kind, 'clover');
  assert.ok(nodes.get('garden-layer').children.includes(button));
  assert.equal(button.title, 'Dig it up');
  assert.equal(button.getAttribute('aria-label'), 'Dig it up');
  const [svg] = button.children;
  assert.equal(svg.getAttribute('aria-hidden'), 'true');
  assert.equal(svg.getAttribute('viewBox'), '0 0 20 30');
  assert.equal(svg.children[0].getAttribute('href'), artHref('shoots/clover'));
  let stopped = 0;
  await button.dispatch('click', { stopPropagation: () => stopped++ });
  assert.deepEqual([pressed, stopped], [1, 1], 'the press is its own, not the yard’s');
  setAiming(true);
  await button.dispatch('click', { stopPropagation: () => stopped++ });
  setAiming(false);
  setGame({ kind: 'tag' });
  await button.dispatch('click', { stopPropagation: () => stopped++ });
  assert.deepEqual([pressed, stopped], [1, 1], 'with a tool or in a game it goes on to the yard');
});
