// Leaf piles in the falling leaves event (src/yard/leaf-pile-rules.js): where they lie, that a day
// and a place keep the same ones, and the leaves a jump sends up.

import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { pilesOf } from '../src/yard/events.js';
import {
  JUMP_CHANCE,
  JUMP_EVERY,
  LEAF_BITS,
  PILE_APART,
  pileSeed,
  pileSpots,
  pilesHere,
  seeded,
} from '../src/yard/leaf-pile-rules.js';

const open = {
  soil: true,
  bounds: { left: 0, top: 0, right: 1, bottom: 1 },
  water: [],
  obstacles: [],
  bodies: [],
  unit: { x: 0.001, y: 0.002 },
};

test('only the falling leaves event lays leaf piles, a few of its own drawing', () => {
  const piles = pilesOf('leaves');
  assert.ok(piles, 'the falling leaves have piles');
  assert.match(piles.art, /\.svg$/);
  assert.equal(piles.size.length, 2);
  assert.ok(piles.count >= 2 && piles.count <= 4, 'a few, never a field of them');
  for (const id of [null, 'rainy', 'harvest', 'lights']) assert.equal(pilesOf(id), null, `${id}`);
  assert.equal(pilesHere({ event: 'leaves', world: 'woodland' })?.count, piles.count);
  assert.equal(pilesHere({ event: 'harvest', world: 'woodland' }), null);
});

test('a day and a place keep the same piles, apart from each other, on open ground', () => {
  const day = (d, world = 'woodland') => pileSpots(seeded(pileSeed(d, world)), open, 3, 60);
  const first = day('2026-10-25');
  assert.equal(first.length, 3);
  assert.deepEqual(day('2026-10-25'), first, 'the same day, the same piles');
  assert.notDeepEqual(day('2026-10-26'), first, 'another day, other piles');
  assert.notDeepEqual(day('2026-10-25', 'lakeside'), first, 'each place its own');
  for (const [i, p] of first.entries()) {
    assert.equal(p.id, `pile-${i}`);
    for (const q of first.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= PILE_APART);
  }
  // Ground where nothing may lie (no soil, or all of it taken) has none.
  assert.deepEqual(pileSpots(seeded(1), { ...open, soil: false }, 3, 60), []);
  const taken = { ...open, obstacles: [{ x: 0.5, y: 0.5, rx: 2, ry: 2 }] };
  assert.deepEqual(pileSpots(seeded(1), taken, 3, 60), []);
});

test('a jump now and then, sending up a handful of leaves of the falling ones', () => {
  assert.ok(JUMP_EVERY[0] >= 60_000 && JUMP_EVERY[1] > JUMP_EVERY[0]);
  assert.ok(JUMP_CHANCE > 0 && JUMP_CHANCE <= 1);
  assert.ok(LEAF_BITS.length >= 4 && LEAF_BITS.length <= 8);
  for (const bit of LEAF_BITS) {
    // A maple, a red maple or a birch leaf of the weather's falling leaves (seasonal.webp's top row).
    assert.ok([0, 1, 2].includes(bit.cell));
    assert.ok(bit.dy < 0, 'up out of the pile');
    assert.ok(Math.abs(bit.dx) <= 1.2, 'within about a pile on either side');
  }
  assert.ok(LEAF_BITS.some(bit => bit.dx < 0) && LEAF_BITS.some(bit => bit.dx > 0), 'both ways');
});
