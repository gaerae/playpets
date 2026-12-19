// Each gift, flower, find and tree takes its own size, one of five steps, on top of the window's
// zoom and its depth (docs/design/2026-12-19-resize-things.md). Larger is held to a share of the
// yard's height while the step itself is kept, so a taller window shows it again.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import './support/content.mjs';

globalThis.playPets = {};
const { giftSize } = await import('../src/yard/props.js');
const { fitStep, SIZE_STEPS } = await import('../src/yard/field.js');
const { treeBox } = await import('../src/yard/planted-trees.js');

const near = (a, b) => Math.abs(a - b) < 1e-9;

test('the five sizes are the friends’ five, Tiny to Huge', () => {
  assert.deepEqual(SIZE_STEPS, [0.5, 0.75, 1, 1.25, 1.5]);
});

test('a gift and a tree are drawn their step times as large, at the same foot', () => {
  const one = giftSize('pinwheel'),
    big = giftSize('pinwheel', undefined, [], 1.5),
    small = giftSize('pinwheel', undefined, [], 0.5);
  assert.ok(near(big.w, one.w * 1.5) && near(big.h, one.h * 1.5));
  assert.ok(near(small.h, one.h * 0.5));
  assert.equal(big.foot, one.foot, 'it grows from where it stands');
  const tree = treeBox('cherry', undefined),
    half = treeBox('cherry', undefined, 2, 0.5);
  assert.ok(near(half.height, tree.height / 2) && near(half.width, tree.width / 2));
});

test('larger stays within the room the yard has, and smaller is never held back', () => {
  // 600px of yard: 40% is 240px.
  assert.equal(fitStep(1.5, 100, 600), 1.5);
  assert.ok(near(fitStep(1.5, 200, 600), 1.2));
  assert.equal(fitStep(1.5, 300, 600), 1, 'never smaller than Medium for being large already');
  assert.equal(fitStep(0.5, 400, 600), 0.5);
  // A short strip gives 70%, or nothing large would grow at all.
  assert.ok(near(fitStep(1.5, 150, 240), 1.12));
  // Not measured (a test, or before the yard is laid out): the step as it is.
  assert.equal(fitStep(1.25, 999), 1.25);
  assert.equal(fitStep(undefined, 50, 600), 1);
});

test('every drawing of a sized thing reads its saved step', async () => {
  const [decor, garden, trees] = await Promise.all(
    ['decor', 'garden', 'planted-trees'].map(f => readFile(`src/yard/${f}.js`, 'utf8')),
  );
  assert.match(decor, /size\(kind, at, holds, point\.scale\)/);
  assert.match(garden, /fitStep\(plant\.scale/);
  assert.equal(
    (trees.match(/treeBox\(tree\.kind, foot, stage, tree\.scale\)/g) || []).length,
    2,
    'its foot and its drawing',
  );
});
