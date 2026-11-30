// What the album sets out stands at its size beside a friend: a Christmas tree as tall as a tree, a
// signpost or a mailbox near a friend's height, and nothing small enough to read as a crumb. Every
// one of these was measured against Daisy at the same depth (feedback, 2026-11-30); the yard and the
// desktop read the same sizes (catalog.json, content.rs). Bugs are left small on purpose.
import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog } from './support/content.mjs';

globalThis.playPets = {};
const { flowerKind, treeKind, treeSize } = await import('../src/yard/catalog.js');
const { giftSize } = await import('../src/yard/props.js');
const { treeSizes } = await import('../src/yard/grand-tree.js');

test('a Christmas tree stands as tall as a tree, so what hangs on it can be seen', () => {
  const cherry = treeSize('cherry', 2)[1],
    lilac = treeSize('lilac', 2)[1];
  assert.ok(giftSize('xmas_tree').h >= cherry * 0.85, `${giftSize('xmas_tree').h} beside a cherry's ${cherry}`);
  for (const kind of ['ribbon_tree', 'retro_tree']) assert.ok(giftSize(kind).h >= lilac * 0.85, kind);
  for (const kind of ['ribbon_tree_big', 'retro_tree_big']) assert.ok(giftSize(kind).h > cherry, kind);
  // A bauble is a share of the tree's width: at the old 49 units wide it was about 5px across.
  const narrowest = Math.min(...catalog.gifts.find(g => g.id === 'xmas_tree').hooks.map(([, , w]) => w));
  assert.ok(giftSize('xmas_tree').w * narrowest >= 6.5, 'the smallest bauble is big enough to see');
});

test("Christmas night's grand tree grows by half again, not to twice a tree's height", () => {
  const { small, big } = treeSizes();
  const grows = big[1] / small[1];
  assert.ok(grows >= 1.4 && grows <= 1.7, `the grand tree is ${grows} times the small one`);
  // The drawing is not stretched.
  const [w, h] = catalog.gifts.find(g => g.id === 'xmas_tree').night.size;
  assert.ok(Math.abs(w / h - 113.7 / 158) < 0.01);
});

test('the smallest grown trees stand clearly taller than a friend, in the same order as before', () => {
  for (const tree of catalog.trees) assert.ok((tree.stature ?? 1) >= 0.84, `${tree.id}: ${tree.stature}`);
  assert.ok(treeSize('lilac', 2)[1] < treeSize('cherry', 2)[1], 'a lilac still stands under a cherry');
  assert.ok(treeKind('metasequoia').stature > treeKind('ginkgo').stature);
});

test('things a friend stands beside are near its height, and small things are no crumbs', () => {
  // Yard units at full size, the box the drawing fits (props.js giftSize).
  const least = {
    signpost: 120,
    birdhouse: 100,
    mailbox: 95,
    lantern: 85,
    leaf_rake: 72,
    pinwheel: 84,
    cherry_sapling: 72,
    flowerpot: 53,
    stump: 50,
    pumpkin: 46,
    watermelon: 42,
  };
  for (const [kind, h] of Object.entries(least)) {
    const size = catalog.gifts.find(g => g.id === kind).size;
    assert.ok(size[1] >= h, `${kind}: ${size[1]}`);
  }
});

test('flowers that grow as a shrub stand taller than a tulip as one bloom', () => {
  for (const [kind, tall] of Object.entries({ hydrangea: 1.2, camellia: 1.35, flowering_kale: 1.15 }))
    assert.ok((flowerKind(kind).stature ?? 1) >= tall, kind);
});
