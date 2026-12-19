import assert from 'node:assert/strict';
import test from 'node:test';
import { views } from '../src/core/state.js';
import {
  decorFloor,
  DEPTH_FAR,
  depthAt,
  depthScaleAt,
  dockBox,
  drawnBox,
  field,
  fieldTop,
  fieldToYard,
  footOf,
  footTarget,
  geometry,
  measureYard,
  petHeight,
  standAt,
  tagOver,
  underDock,
  yardToDecor,
} from '../src/yard/field.js';
import { composition } from '../src/yard/layout.js';
import { clearAllOfDock, clearOfDock, place } from '../src/yard/views.js';
import { scene } from '../src/yard/world.js';
import { worldFor } from '../src/yard/worlds.js';
import { attic, withAttic } from './support/attic.mjs';
import { yard as painted } from './support/content.mjs';
import { element, installDom } from './support/dom.mjs';

function yardIn(t, environment, world = 'woodland') {
  const { nodes } = installDom(t, { ids: ['yard'] });
  const yard = nodes.get('yard');
  yard.getBoundingClientRect = () => ({ width: 1000, height: 700 });
  if (environment) yard.dataset.environment = environment;
  const before = scene.world;
  scene.world = world;
  t.after(() => {
    scene.world = before;
  });
  measureYard();
  return yard;
}

// The painted fallback (a picture that failed to load) draws yard.json's land and lake, so friends
// stand on its ridge, not on the line of the picture that is not there.
test('the field begins where the land shown begins: the picture, or the painted fallback', t => {
  assert.notEqual(worldFor('woodland').geometry.fieldTop, painted.fieldTop, 'the two layouts differ');
  const yard = yardIn(t, 'illustrated');
  assert.equal(fieldTop(), worldFor('woodland').geometry.fieldTop);
  yard.dataset.environment = 'painted';
  assert.equal(fieldTop(), painted.fieldTop);
  assert.equal(fieldTop(), composition.fieldTop);
  assert.equal(field().top, 700 * painted.fieldTop);
  yard.dataset.environment = 'illustrated';
  assert.equal(field().top, 700 * worldFor('woodland').geometry.fieldTop);
});

test('before the land is first drawn the field follows the place', t => {
  yardIn(t, undefined);
  assert.equal(fieldTop(), worldFor('woodland').geometry.fieldTop);
});

// A room without a sky has no painted land to line up with (its fallback is a plain floor).
test('a room keeps its own floor line when its picture is missing', t => {
  withAttic(t);
  yardIn(t, 'painted', attic.id);
  assert.equal(fieldTop(), worldFor(attic.id).geometry.fieldTop);
});

// A friend walks down nearly to the yard's foot: its name tag goes over its head there (views.js),
// so no room is kept under its feet. A stroll still does not end with the friend behind the dock.
test('a friend walks down nearly to the foot, past where plants keep to; a stroll does not end under the dock', t => {
  yardIn(t);
  const pet = { size: 96 },
    { h, top } = geometry(pet);
  assert.equal(top + h + petHeight(pet), 700 - 6);
  assert.equal(field().bottom, 700 - 76, 'plants and gifts keep their places');
  dockAt();
  assert.equal(underDock(800, 660, 48), true);
  assert.equal(underDock(570, 660, 48), true, 'half a body beside it is still behind it');
  assert.equal(underDock(500, 660, 48), false);
  // Only the friend itself counts: a tag that would hang behind the dock goes over its head.
  assert.equal(underDock(800, 650, 48), true, 'feet below its top edge are behind it');
  assert.equal(underDock(800, 640, 48), false, 'feet just above it leave the friend in view');
  // Measured once and asked many times, as a stroll's tries are: the box itself reads no layout.
  const box = dockBox();
  globalThis.document.querySelector = () => assert.fail('the dock is not measured again');
  assert.equal(underDock(800, 660, 48, box), true);
  assert.equal(underDock(500, 660, 48, box), false);
  globalThis.document.querySelector = () => ({ getBoundingClientRect: () => ({ width: 0 }) });
  assert.equal(dockBox(), null);
  assert.equal(underDock(800, 660, 48), false, 'a hidden dock hides nothing');
});
// A tool in hand puts a strip where the dock was, twice as tall: friends at the front stood under
// it with their names (Clover and Pip at 820 by 700, choosing where to dig).
test('the strip of a tool in hand keeps friends and their names clear as the dock does', t => {
  yardIn(t);
  globalThis.document.querySelector = selector =>
    selector === '.discovery-target:not([hidden])'
      ? { getBoundingClientRect: () => ({ left: 400, top: 600, width: 420, height: 88 }) }
      : selector === '.yard-dock'
        ? { getBoundingClientRect: () => ({ width: 0 }) }
        : null;
  assert.deepEqual(dockBox(), { left: 400, top: 600, width: 420 });
  assert.equal(underDock(600, 610, 48), true, 'feet behind the strip');
  assert.equal(underDock(600, 590, 48), false, 'its name goes over its head, not behind the strip');
});
// A small window hides the dock and keeps a corner button; a name tag at the foot went under it.
test('in a small window the corner button keeps friends and their names clear as the dock does', t => {
  yardIn(t);
  globalThis.document.querySelector = selector =>
    selector === '.yard-dock'
      ? { getBoundingClientRect: () => ({ width: 0 }) }
      : selector === '.compact-launcher'
        ? { getBoundingClientRect: () => ({ left: 956, top: 656, width: 36, height: 36 }) }
        : null;
  assert.deepEqual(dockBox(), { left: 956, top: 656, width: 36 });
  assert.equal(underDock(960, 670, 48), true);
  assert.equal(underDock(960, 640, 48), false);
  assert.equal(underDock(500, 690, 48), false);
});
// The dock floats over the foot at the right (shell.css .yard-dock), in this test's document.
function dockAt() {
  globalThis.document.querySelector = selector =>
    selector === '.yard-dock'
      ? { getBoundingClientRect: () => ({ left: 600, right: 988, top: 646, bottom: 688, width: 388, height: 42 }) }
      : null;
}
const friendAt = (x, y) => ({ pet: { size: 96 }, x, y, button: element(), label: element() });
// A friend saved at the front edge before friends walked past the field's foot comes back lower,
// and one can be dropped there: either would stand hidden behind the dock.
test('a friend kept or dropped behind the dock is lifted to stand just above it', t => {
  yardIn(t);
  dockAt();
  const v = friendAt(0.8, 1);
  place(v);
  const before = footOf(v);
  assert.equal(underDock(before.x, before.y, 48), true, 'a place saved at the front edge is behind it now');
  clearOfDock(v);
  const after = footOf(v);
  assert.equal(after.x, before.x, 'it is lifted, not moved aside');
  assert.ok(Math.abs(after.y - 646) < 1e-6, "its feet stand at the dock's top edge, its tag over its head");
  assert.equal(underDock(after.x, after.y, 48), false);
  const beside = friendAt(0.1, 1);
  place(beside);
  clearOfDock(beside);
  assert.equal(beside.y, 1, 'beside the dock it stays where it is');
});
// A name tag is often wider than its friend (みそ♥♥♥♥ at 300 by 210 reached 24px under the corner
// button while Miso stood clear of it): the tag goes over the head there, so the friend stays.
test('a friend whose name tag would reach behind the dock is not lifted for it', t => {
  yardIn(t);
  dockAt();
  const v = { ...friendAt(0, 1), tag: { offsetWidth: 160 } };
  place(v);
  const left = footOf(v).x;
  v.x = 1;
  place(v);
  v.x = (600 - 58 - left) / (footOf(v).x - left);
  place(v);
  const before = footOf(v);
  assert.ok(Math.abs(before.x - 542) < 1e-6);
  assert.equal(underDock(before.x, before.y, 48), false, 'the friend itself stands clear');
  clearOfDock(v);
  assert.deepEqual(footOf(v), before, 'it stands where it was');
});
// A friend farther back is drawn smaller about its feet. What goes with it follows the drawing, not
// its unshrunk box: the tag under its feet, its line and the agent's dot on its head (--depth), and
// the rod in its paws (drawnBox), or they float above a friend at the back.
test('what sits on a friend far back follows its shrunk drawing', t => {
  yardIn(t);
  for (const y of [0, 1]) {
    const v = friendAt(0.5, y);
    place(v);
    const width = 96,
      height = petHeight(v.pet),
      foot = footOf(v),
      depth = Math.round(depthScaleAt(foot.x, foot.y) * 100) / 100;
    assert.ok(y ? depth === 1 : depth >= DEPTH_FAR && depth < 1, `${depth} at ${y}`);
    assert.equal(v.depth, depth);
    assert.equal(v.label.style['--depth'], String(depth), 'the head offset shrinks with it');
    assert.equal(
      v.label.style.transform,
      `translate(${v.px}px,${v.py + height * (1 - depth)}px)`,
      'the label starts where the shrunk drawing does, so the tag stays under its feet',
    );
    const box = drawnBox(v);
    assert.ok(Math.abs(box.y + box.height - foot.y) < 1e-9, 'the drawing still stands on its feet');
    assert.ok(Math.abs(box.x + box.width / 2 - foot.x) < 1e-9, 'about its middle');
    assert.ok(Math.abs(box.width - width * depth) < 1e-9 && Math.abs(box.height - height * depth) < 1e-9);
  }
});
// Plants and gifts are ordered by where their foot is on the field (depthAt); friends walk on
// further down, so they are ordered by their feet the same way, or one standing just in front of a
// flower would be drawn behind it.
test('a friend is drawn in front of a plant it stands in front of, and behind one it stands behind', t => {
  yardIn(t);
  const plantFoot = fieldToYard({ x: 0.5, y: 0.9 }).y,
    plantZ = depthAt(plantFoot);
  for (const [gap, inFront] of [
    [9, true],
    [-9, false],
  ]) {
    const v = friendAt(0.5, 0);
    v.y = footTarget(v, 500, plantFoot + gap, 0).y;
    place(v);
    assert.equal(v.z, depthAt(footOf(v).y), 'by its feet, as plants and gifts');
    assert.equal(v.z > plantZ, inFront, `${gap}px from the plant's foot`);
  }
});
test("gifts stand below the friends' field, drawn in front of every friend above them", t => {
  withAttic(t);
  yardIn(t, 'illustrated', attic.id);
  const f = field(),
    floor = decorFloor();
  assert.equal(f.bottom, 700 - 76);
  // Nearly at the foot, 8px from it, as a place past 1 on the friends' field.
  assert.equal(floor, (700 - 8 - f.top) / (f.bottom - f.top));
  assert.equal(fieldToYard({ x: 0, y: floor }).y, 700 - 8);
  assert.deepEqual(yardToDecor(14, 700), { x: 0, y: floor }, 'no lower than the floor');
  assert.deepEqual(yardToDecor(14, f.top - 9), { x: 0, y: 0 });
  // The order friends use: 1 at the top of their field, 101 at its foot, more below it.
  assert.equal(depthAt(f.top), 1);
  assert.equal(depthAt(f.bottom), 101);
  assert.ok(depthAt(700 - 8) > 101);
});
// Set down, planted or sown, a thing stops above the dock in its column, so it is not put behind
// it; one kept lower stays where it was (standAt), so nothing moves when a tool's strip comes.
test('a gift set down in the dock’s column stops above the dock; elsewhere it reaches the foot', t => {
  yardIn(t);
  dockAt();
  dockBox();
  const f = field(),
    under = yardToDecor(800, 700),
    open = yardToDecor(200, 700);
  assert.ok(Math.abs(fieldToYard(under).y - (646 - 4)) < 1e-6, `${fieldToYard(under).y}`);
  assert.ok(Math.abs(fieldToYard(open).y - (700 - 8)) < 1e-6);
  assert.ok(f.bottom < 646);
  const kept = { x: under.x, y: open.y };
  assert.ok(Math.abs(standAt(kept).y - (700 - 8)) < 1e-6, 'a place kept lower is not lifted');
});

// In a window wider than the picture its sides are the picture's edge out of focus
// (environment.js paintSides): the field spans the picture, so a place kept as 0 to 1 across stands
// on it, and a press beside it is not on the ground.
test('in a window wider than the picture, the field spans the picture, not its blurred sides', async t => {
  const { environmentFrame } = await import('../src/yard/environment.js');
  const { sizeOf, yardToField } = await import('../src/yard/field.js');
  const yard = yardIn(t, 'illustrated');
  yard.getBoundingClientRect = () => ({ width: 2560, height: 1080 });
  measureYard();
  const frame = environmentFrame(2560, 1080, scene),
    f = field();
  assert.ok(frame.x > 100, 'the picture has sides here');
  assert.equal(f.left, frame.x);
  assert.equal(f.right, frame.x + frame.width);
  assert.equal(fieldToYard({ x: 0, y: 0.5 }).x, frame.x + 14);
  assert.equal(fieldToYard({ x: 1, y: 0.5 }).x, frame.x + frame.width - 14);
  assert.equal(yardToField(frame.x + 14, 900).x, 0);
  assert.ok(Math.abs(yardToDecor(frame.x + frame.width / 2, 900).x - 0.5) < 1e-9);
  const pet = { size: 100 },
    box = geometry(pet, 0);
  assert.equal(box.left, frame.x + 14, "a friend's place starts at the picture's edge");
  assert.ok(Math.abs(box.w - (frame.width - 28 - sizeOf(pet))) < 1e-9, 'and spans it');
  yard.getBoundingClientRect = () => ({ width: 1920, height: 1080 });
  measureYard();
  assert.deepEqual([field().left, field().right], [0, 1920], 'a window the picture covers keeps the whole width');
});

// With no room for its name tag under its feet (the yard's foot, or the dock under it), a friend's
// tag goes over its head; it comes back under only well clear of that line, so a friend walking
// along it does not flicker.
test('a name tag goes over the head where there is no room under the feet, and back only well clear', () => {
  assert.equal(tagOver(500, 700, null, false), false, 'in the middle of the yard');
  assert.equal(tagOver(680, 700, null, false), true, 'at the foot');
  assert.equal(tagOver(673, 700, null, true), true, 'just above the line it stays over');
  assert.equal(tagOver(665, 700, null, true), false, 'well clear it comes back under');
  assert.equal(tagOver(673, 700, null, false), true, 'over the line from under');
  assert.equal(tagOver(630, 700, 646, false), true, 'its tag would hang behind the dock');
  assert.equal(tagOver(600, 700, 646, false), false, 'a tag above the dock');
});
test('a friend at the foot wears its tag over its head, and under it again further up', t => {
  yardIn(t);
  globalThis.document.querySelector = () => null;
  const v = friendAt(0.2, 1);
  place(v);
  assert.equal(v.label.dataset.tag, 'over');
  v.y = 0.5;
  place(v);
  assert.equal(v.label.dataset.tag, undefined);
});
test('beside the dock a friend wears its tag over its head when the tag would hang behind it', t => {
  yardIn(t);
  dockAt();
  dockBox();
  const v = friendAt(0.8, 0);
  v.y = footTarget(v, 800, 636, 0).y;
  place(v);
  assert.equal(v.label.dataset.tag, 'over');
  const beside = friendAt(0.1, 0);
  beside.y = footTarget(beside, 100, 636, 0).y;
  place(beside);
  assert.equal(beside.label.dataset.tag, undefined, 'away from the dock there is room under it');
});

// A friend standing still under a tool's strip wears its tag over its head; when the strip goes and
// the lower dock comes back, the tag stands under its feet again.
test('a tool put away brings a still friend’s tag back under its feet', t => {
  yardIn(t);
  let strip = true;
  globalThis.document.querySelector = selector =>
    strip && selector === '.discovery-target:not([hidden])'
      ? { getBoundingClientRect: () => ({ left: 400, top: 600, width: 420, height: 88 }) }
      : selector === '.yard-dock'
        ? { getBoundingClientRect: () => ({ left: 600, top: 646, width: 388, height: 42 }) }
        : null;
  views.clear();
  t.after(() => views.clear());
  const v = friendAt(0.6, 0);
  v.pet.id = 'pip';
  views.set('pip', v);
  v.y = footTarget(v, 500, 590, 0).y;
  place(v);
  clearAllOfDock();
  assert.equal(v.label.dataset.tag, 'over', 'its tag would hang behind the strip');
  strip = false;
  clearAllOfDock();
  assert.equal(v.label.dataset.tag, undefined, 'beside the dock there is room again');
});
