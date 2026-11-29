// Leaf piles in the falling leaves event (src/yard/leaf-pile-rules.js): where they lie, that a day
// and a place keep the same ones, and the leaves a jump sends up.

import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { seeded } from '../src/core/math.js';
import { pilesOf } from '../src/yard/events.js';
import {
  DESK_JUMP_REST,
  DESK_PILE_ROOM,
  DESK_PILE_SCALE,
  deskPileSpots,
  JUMP_CHANCE,
  JUMP_EVERY,
  LEAF_BITS,
  PILE_APART,
  pileSeed,
  pileSpots,
  pilesHere,
  pileUnder,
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

// On the desktop the piles lie along the grass strip (overlay/piles.js): a day keeps the same ones,
// they keep apart and inside the strip, a short strip holds fewer, and a friend that stops on one
// jumps in, though not into the same pile again for a while.
test('the desktop grass holds the day’s piles apart along it, fewer on a short strip', () => {
  const day = '2026-10-25',
    seed = pileSeed(day, 'desktop');
  const spots = deskPileSpots(seeded(seed), 3, 1500);
  assert.equal(spots.length, 3);
  assert.deepEqual(deskPileSpots(seeded(seed), 3, 1500), spots, 'the same all day');
  for (const at of spots) assert.ok(at >= 0.12 && at <= 0.88, 'inside the strip, clear of its ends');
  const px = spots.map(at => at * 1500).sort((a, b) => a - b);
  for (let i = 1; i < px.length; i++) assert.ok(px[i] - px[i - 1] >= DESK_PILE_ROOM, 'apart');
  assert.ok(deskPileSpots(seeded(seed), 3, 400).length <= 1, 'a short strip holds one at most');
  assert.equal(deskPileSpots(seeded(seed), 3, 100).length, 0, 'and a stub none');
});

test('a friend standing on a desktop pile is in it, and the pile rests after a jump', () => {
  const view = { left: 100, right: 1100 },
    spots = [0.25, 0.7];
  // A pile is drawn 64 x 26 at the desktop's gift scale, centred on its spot.
  const half = (64 * DESK_PILE_SCALE) / 2;
  assert.equal(pileUnder(spots, 350, view), 0);
  assert.equal(pileUnder(spots, 350 + half - 1, view), 0);
  assert.equal(pileUnder(spots, 350 + half + 2, view), -1, 'beside it is not in it');
  assert.equal(pileUnder(spots, 800, view), 1);
  assert.equal(pileUnder(spots, 600, view), -1);
  assert.ok(DESK_JUMP_REST >= 60_000, 'not again at once');
});

// A jump into a pile in the yard rustles, softly, as a press on a prop does.
test('a jump into a leaf pile in the yard makes a sound as it lands', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../src/yard/leaf-piles.js', import.meta.url), 'utf8');
  assert.match(source, /pose\(v, 'jump', JUMP_MS\);\n\s+cue\('press'\);/);
});
