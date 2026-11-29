import assert from 'node:assert/strict';
import test from 'node:test';
import { clamp, shuffle } from '../src/core/math.js';

test('clamp keeps a number inside its range', () => {
  assert.equal(clamp(2), 1);
  assert.equal(clamp(-1), 0);
  assert.equal(clamp(5, 1, 3), 3);
  assert.equal(clamp(0.4), 0.4);
});

test('shuffle keeps every item once and follows the random numbers it is given', () => {
  const items = [1, 2, 3, 4, 5];
  const out = shuffle(items, () => 0);
  assert.deepEqual([...out].sort(), items);
  assert.deepEqual(items, [1, 2, 3, 4, 5], 'the input is left alone');
  assert.deepEqual(
    shuffle(items, () => 0.999),
    items,
    'always picking the last leaves the order',
  );
});

// One FNV-1a for every page seed (the leaf piles, the trails, a wish's line), so the same day gives
// the same piles, trails and words everywhere, as each did before they shared it.
test('fnv1a hashes text the same everywhere it seeds something', async () => {
  const { fnv1a } = await import('../src/core/math.js');
  assert.equal(fnv1a(''), 0x811c9dc5);
  assert.equal(fnv1a('a'), 0xe40c292c);
  const { pileSeed } = await import('../src/yard/leaf-pile-rules.js');
  const { seedOf } = await import('../src/yard/trail-rules.js');
  assert.equal(pileSeed('2026-10-25', 'woodland'), 3732870689);
  assert.equal(pileSeed('2026-10-25', 'desktop'), 2489844695);
  assert.equal(seedOf('2026-10-25', 1), 1983021623);
  const { readFile } = await import('node:fs/promises');
  for (const file of ['leaf-pile-rules.js', 'trail-rules.js', 'wish-rules.js'])
    assert.doesNotMatch(await readFile(`src/yard/${file}`, 'utf8'), /0x01000193|16777619/, `${file} uses fnv1a`);
});

// A catalogue unit is drawn the same size in the yard, on the desktop page and by the backend that
// places desktop flowers and trees (desktop/items.rs), from one number in the page.
test('one yard unit for the page, and the backend keeps the same', async () => {
  const { UNIT } = await import('../src/yard/catalog.js');
  assert.equal(UNIT, 1.25);
  const { readFile } = await import('node:fs/promises');
  const items = await readFile('src-tauri/src/desktop/items.rs', 'utf8');
  assert.equal(Number(items.match(/const UNIT: f64 = ([\d.]+);/)[1]), UNIT);
  for (const file of ['src/yard/garden.js', 'src/overlay/growing.js'])
    assert.doesNotMatch(await readFile(file, 'utf8'), /const UNIT = /, `${file} uses the catalogue's`);
});
