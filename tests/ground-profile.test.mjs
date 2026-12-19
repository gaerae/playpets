import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { data, setData } from '../src/core/state.js';
import { treeSize } from '../src/yard/catalog.js';
import { groundAllows, projectFootprint } from '../src/yard/discovery-rules.js';
import { environmentLake } from '../src/yard/environment.js';
import { decorFloor, field, measureYard } from '../src/yard/field.js';
import { buildGroundProfile, groundProfile } from '../src/yard/ground.js';
import { scene } from '../src/yard/world.js';
import { worldFor } from '../src/yard/worlds.js';
import { installDom } from './support/dom.mjs';

const bounds = { width: 1000, height: 700, top: 350, bottom: 650 };
const base = options =>
  buildGroundProfile({
    world: { id: 'meadow', capabilities: { sky: true } },
    bounds,
    garden: {},
    scale: 1,
    giftDimensions: () => ({ w: 100, h: 100 }),
    ...options,
  });

test('soil respects explicit capabilities and conservatively excludes indoor floors', () => {
  assert.equal(base().soil, true);
  assert.equal(base({ world: { capabilities: { sky: false } } }).soil, false);
  assert.equal(base({ world: { capabilities: { sky: true, soil: false } } }).soil, false);
  assert.equal(base({ world: { capabilities: { sky: false, soil: true } } }).soil, true);
  assert.equal(base({ bounds: { ...bounds, bottom: bounds.top } }).soil, false);
});

test("the profile keeps the field's own line where a path raises the field's top", () => {
  assert.equal(base().line, undefined, 'a field with no path has no line to keep');
  // A path reaching back over the right half: the field begins at 200 there, not at 350.
  const raised = base({ topAt: px => (px > 500 ? 200 : bounds.top) });
  assert.equal(raised.line.length, 33);
  const at = x => raised.line[Math.round(x * 32)];
  assert.equal(at(0), 0);
  assert.equal(at(0.25), 0);
  // 150 of the 450 pixels from the raised top down to the field's foot.
  assert.ok(Math.abs(at(0.75) - 150 / 450) < 1e-9, `line ${at(0.75)}`);
  assert.ok(Math.abs(at(1) - 150 / 450) < 1e-9);
});

test('lake projection keeps cropped off-field centres and matches the visible water ellipse', () => {
  for (const [width, height] of [
    [1000, 700],
    [420, 700],
    [1400, 360],
  ]) {
    const current = { world: 'woodland' };
    const lake = environmentLake(width, height, current);
    const centerX = (lake.x0 + lake.x1) / 2;
    const centerY = (lake.shoreAt(centerX) + lake.ridgeAt(centerX)) / 2;
    const currentBounds = { width, height, top: centerY, bottom: height - 40 };
    const profile = base({ bounds: currentBounds, lake });
    assert.equal(profile.water.length, 1);
    const expected = projectFootprint(
      { x: centerX, y: centerY, rx: (lake.x1 - lake.x0) / 2, ry: lake.ridgeAt(centerX) - centerY },
      currentBounds,
    );
    assert.deepEqual(profile.water[0], expected);
    assert.equal(groundAllows({ x: expected.x, y: expected.y + expected.ry * 0.5 }, profile), false);
  }
  const lake = { x0: 300, x1: 700, shoreAt: () => 330, ridgeAt: () => 360 };
  const profile = base({ lake });
  assert.ok(profile.water[0].y < 0, 'water can cross the field edge from an off-field centre');
  assert.equal(groundAllows({ x: 0.5, y: 0 }, profile), false);
  assert.equal(base({ lake: { x0: 300, x1: 700, shoreAt: () => 100, ridgeAt: () => 200 } }).water.length, 0);
});

test('decor roots follow edge-clamped rendered placement and flat props occupy their floor area', () => {
  const profile = base({
    garden: {
      decor: [
        { kind: 'bench', x: 0, y: 0.5 },
        { kind: 'picnic', x: 0.8, y: 0.8 },
      ],
    },
  });
  const expectedX = (54 - 14) / (bounds.width - 28);
  assert.equal(profile.obstacles[0].x, expectedX);
  assert.equal(profile.obstacles[0].y, 0.5);
  assert.equal(groundAllows(profile.obstacles[0], profile), false);
  assert.ok(profile.obstacles[1].y < 0.8, 'blanket footprint extends back from its front foot');
});

test('decor roots go below the field as far as gifts may, and gifts friends stand on stay on it', () => {
  const lantern = y => ({ kind: 'lantern', x: 0.5, y });
  // Well below the field it still takes the ground a flower or a tree could stand on there; a bench
  // stays on the field's edge.
  const profile = base({
    giftFloor: 1.2,
    garden: { decor: [lantern(1.15), { kind: 'bench', x: 0.5, y: 1.15 }] },
  });
  assert.equal(profile.floor, 1.2, 'flowers and trees go as low as gifts');
  const [low, bench] = profile.obstacles;
  assert.ok(Math.abs(low.y - 1.15) < 1e-9);
  assert.equal(groundAllows({ x: 0.5, y: 1.15 }, profile, { planting: true }), false);
  assert.equal(bench.y, 1, 'a bench stays where friends can sit on it');
  const [near] = base({ giftFloor: 1.2, garden: { decor: [lantern(1.02)] } }).obstacles;
  assert.ok(Math.abs(near.y - 1.02) < 1e-9, 'just below, its footprint still reaches the field');
  const [kept] = base({ giftFloor: 1.01, garden: { decor: [lantern(1.02)] } }).obstacles;
  assert.ok(Math.abs(kept.y - 1.01) < 1e-9, 'drawn no lower than the floor of a smaller window');
  assert.equal(base({ giftFloor: Number.NaN }).soil, false);
});

test('flower and tree roots take every tree, wherever planted, and skip the tree being moved', () => {
  const garden = {
    plants: [{ x: 0.2, y: 0.7, kind: 'tulip' }],
    trees: [
      { id: 'here', world: 'meadow', kind: 'cherry', x: 0.5, y: 0.5 },
      { id: 'moving', world: 'meadow', kind: 'pine', x: 0.7, y: 0.5 },
      { id: 'away', world: 'workshop', kind: 'maple', x: 0.9, y: 0.5 },
    ],
  };
  const profile = base({ garden, skipTreeId: 'moving' });
  assert.equal(profile.obstacles.length, 3);
  assert.equal(groundAllows({ x: 0.5, y: 0.5 }, profile), false);
  assert.equal(groundAllows({ x: 0.2, y: 0.7 }, profile), false);
  assert.equal(groundAllows({ x: 0.7, y: 0.5 }, profile), true);
  assert.equal(groundAllows({ x: 0.9, y: 0.5 }, profile), false, 'a tree planted in the workshop stands here too');
});

test('a tree planted at the edge takes the ground where it is drawn, whole inside the yard', () => {
  const [w] = treeSize('cherry', 2),
    width = bounds.width - 28;
  const profile = base({
    now: 43_200_000,
    garden: { trees: [{ id: 'edge', world: 'meadow', kind: 'cherry', x: 0, y: 0.8, planted: 0 }] },
  });
  const [root] = profile.obstacles,
    [box] = profile.bodies;
  assert.ok(Math.abs(box.left - (4 - 14) / width) < 1e-9, `${box.left}`);
  assert.ok(Math.abs(root.x - (w / 2 + 4 - 14) / width) < 1e-9, `${root.x}`);
});

test('trees and standing gifts keep the box they are drawn in; flat gifts lie under everything', () => {
  const profile = base({
    now: 43_200_000,
    scale: 0.5,
    giftDimensions: () => ({ w: 50, h: 60 }),
    garden: {
      trees: [{ id: 'grown', world: 'meadow', kind: 'cherry', x: 0.5, y: 0.8, planted: 0 }],
      decor: [
        { kind: 'bench', x: 0.3, y: 0.5 },
        { kind: 'picnic', x: 0.7, y: 0.5 },
      ],
    },
  });
  const width = bounds.width - 28,
    height = bounds.bottom - bounds.top,
    [w, h] = treeSize('cherry', 2);
  assert.deepEqual(profile.unit, { x: 0.5 / width, y: 0.5 / height }, "a drawing's pixel at the yard's zoom");
  assert.equal(profile.bodies.length, 2);
  const [tree, bench] = profile.bodies;
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
  near(tree.left, 0.5 - (w * 0.5) / 2 / width);
  near(tree.right, 0.5 + (w * 0.5) / 2 / width);
  near(tree.top, 0.8 - (h * 0.5) / height);
  near(tree.bottom, 0.8);
  near(bench.left, 0.3 - 25 / width);
  near(bench.top, 0.5 - 60 / height);
  near(bench.bottom, 0.5);
});

test('snapshots contain at most 64 valid intersecting ellipses', () => {
  const plants = Array.from({ length: 100 }, () => ({ x: 0.5, y: 0.5 }));
  plants.unshift({ x: NaN, y: 0.5 }, { x: 100, y: 100 });
  const profile = base({ garden: { plants } });
  assert.equal(profile.obstacles.length, 64);
  for (const e of [...profile.water, ...profile.obstacles]) {
    assert.ok([e.x, e.y, e.rx, e.ry].every(Number.isFinite));
    assert.ok(e.x >= -4 && e.x <= 4 && e.y >= -4 && e.y <= 4 && e.rx > 0 && e.rx <= 4 && e.ry > 0 && e.ry <= 4);
  }
});

test('live snapshot reads the measured field, current world and saved garden', t => {
  const before = data,
    oldScene = { ...scene };
  t.after(() => {
    setData(before);
    Object.assign(scene, oldScene);
  });
  const { nodes } = installDom(t, { ids: ['yard'] });
  nodes.get('yard').getBoundingClientRect = () => ({ width: 1000, height: 700 });
  measureYard();
  scene.world = 'workshop';
  assert.equal(groundProfile().soil, false);
  scene.world = 'woodland';
  setData({ ...before, garden: { plants: [{ x: 0.2, y: 0.8 }] } });
  const live = groundProfile();
  assert.equal(live.soil, true);
  assert.deepEqual(live.bounds, { left: 0, top: 0, right: 1, bottom: 1 });
  assert.equal(live.floor, decorFloor());
  assert.equal(groundAllows({ x: 0.2, y: 0.8 }, live), false);
  assert.ok(worldFor(scene.world));
  assert.ok(field().height > 0);
});

test('gifts the yard does not draw leave their ground free; drawn, they take it', () => {
  const garden = {
    decor: [
      { kind: 'xmas_tree', x: 0.5, y: 0.6 },
      { kind: 'snowman', x: 0.2, y: 0.6 },
    ],
  };
  const march = new Date(2027, 2, 10, 12).getTime(),
    december = new Date(2026, 11, 20, 12).getTime();
  const away = base({ garden, now: march, season: 'spring' });
  assert.equal(away.obstacles.length, 0, 'a Christmas tree in March and a snowman in spring take no root');
  assert.equal(away.bodies.length, 0);
  assert.equal(groundAllows({ x: 0.5, y: 0.6 }, away), true);
  assert.equal(groundAllows({ x: 0.2, y: 0.6 }, away), true);
  const shown = base({ garden, now: december, season: 'winter' });
  assert.equal(shown.obstacles.length, 2);
  assert.equal(groundAllows({ x: 0.5, y: 0.6 }, shown), false);
  assert.equal(groundAllows({ x: 0.2, y: 0.6 }, shown), false);
  // December in a spring yard: the tree shows, the snowman does not.
  const spring = base({ garden, now: december, season: 'spring' });
  assert.equal(groundAllows({ x: 0.5, y: 0.6 }, spring), false);
  assert.equal(groundAllows({ x: 0.2, y: 0.6 }, spring), true);
});

test('the live snapshot leaves out what the shown season hides', t => {
  const before = data,
    oldScene = { ...scene };
  t.after(() => {
    setData(before);
    Object.assign(scene, oldScene);
  });
  const { nodes } = installDom(t, { ids: ['yard'] });
  nodes.get('yard').getBoundingClientRect = () => ({ width: 1000, height: 700 });
  measureYard();
  Object.assign(scene, { world: 'woodland', season: 'spring' });
  setData({ ...before, garden: { decor: [{ kind: 'snowman', x: 0.5, y: 0.8 }] } });
  assert.equal(groundAllows({ x: 0.5, y: 0.8 }, groundProfile()), true);
  scene.season = 'winter';
  assert.equal(groundAllows({ x: 0.5, y: 0.8 }, groundProfile()), false);
});

// Review: a flower blooming as its patch took one flower's ground, so friends walked into the patch
// and stood in it to water it. A patch takes the ground it is drawn on; one bloom keeps its own.
test('a flower blooming as a patch takes the ground of its patch', () => {
  const bloomed = { x: 0.5, y: 0.6, kind: 'tulip', planted: 0 },
    now = 10 * 24 * 3600 * 1000;
  const [patch] = base({ garden: { plants: [bloomed] }, now }).obstacles,
    [one] = base({ garden: { plants: [{ ...bloomed, single: true }] }, now }).obstacles;
  assert.ok(patch.rx > one.rx * 1.6, `${patch.rx} against ${one.rx}`);
  const [sprout] = base({ garden: { plants: [{ ...bloomed, planted: now }] }, now }).obstacles;
  assert.equal(sprout.rx, one.rx, 'a sprout takes one flower’s ground');
});

// On Christmas night the little tree stands grand (christmas-night.js): friends walk round the grand
// tree and stand behind it by its own size, not inside it by the little one's.
test('the grand tree takes its own ground on Christmas night', async () => {
  const { treeSizes } = await import('../src/yard/grand-tree.js');
  const { small, big } = treeSizes(),
    tree = { garden: { decor: [{ kind: 'xmas_tree', x: 0.5, y: 0.6 }] }, season: 'winter' },
    little = base(tree),
    grand = base({ ...tree, grand: ['xmas_tree'] });
  const across = big[0] / small[0],
    up = big[1] / small[1];
  assert.ok(Math.abs(grand.obstacles[0].rx / little.obstacles[0].rx - across) < 1e-9);
  assert.ok(Math.abs(grand.obstacles[0].x - little.obstacles[0].x) < 1e-9, 'on the same foot');
  const height = b => b.bottom - b.top;
  assert.ok(height(grand.bodies[0]) / height(little.bodies[0]) > up * 0.95, 'drawn over by its grand height');
  assert.ok(Math.abs(grand.bodies[0].bottom - little.bodies[0].bottom) < 1e-9, 'standing on the same ground');
  assert.deepEqual(
    base({ ...tree, grand: ['xmas_tree'], garden: { decor: [{ kind: 'bench', x: 0.5, y: 0.6 }] } }).obstacles,
    base({ ...tree, garden: { decor: [{ kind: 'bench', x: 0.5, y: 0.6 }] } }).obstacles,
    'only the tree grows',
  );
  // A ribbon tree standing grand takes its big tree's ground the same way; one not named stays small.
  const ribbon = { garden: { decor: [{ kind: 'ribbon_tree', x: 0.5, y: 0.6 }] }, season: 'winter' },
    sizes = treeSizes('ribbon_tree');
  const grown = base({ ...ribbon, grand: ['ribbon_tree'] }).obstacles[0].rx / base(ribbon).obstacles[0].rx;
  assert.ok(Math.abs(grown - sizes.big[0] / sizes.small[0]) < 1e-9);
  assert.deepEqual(base({ ...ribbon, grand: ['xmas_tree'] }).obstacles, base(ribbon).obstacles);
});

// Review: at the yard's side a grand tree's ground was moved inward by its grand width, while the
// tree itself stays drawn where the little one stands (decor.js places the little tree; the grand
// drawing grows about its foot), so friends walked through the drawn tree and round empty grass.
test('a grand tree at the yard’s side takes the ground where it is drawn', () => {
  for (const kind of ['xmas_tree', 'ribbon_tree']) {
    for (const x of [0.02, 0.98]) {
      const tree = { garden: { decor: [{ kind, x, y: 0.6 }] }, season: 'winter' },
        little = base(tree).obstacles[0],
        grand = base({ ...tree, grand: [kind] }).obstacles[0];
      assert.ok(Math.abs(grand.x - little.x) < 1e-9, `${kind} at ${x}: ${grand.x} against ${little.x}`);
    }
  }
});

// docs/design/2026-12-19-resize-things.md: friends walk around a thing at the size it is drawn, so a
// tree or a gift made bigger takes more ground, and a smaller one less.
test('a tree or a gift at a chosen size takes the ground it is drawn on', () => {
  const tree = { id: 't', kind: 'oak', x: 0.5, y: 0.6, planted: 0, stage: 2 };
  const gift = { id: 'g', kind: 'bench', x: 0.3, y: 0.6 };
  const reach = (scale, giftScale = 1) =>
    base({
      garden: { trees: [{ ...tree, scale }], decor: [{ ...gift, scale: giftScale }] },
      giftDimensions: (_kind, _holds, step = 1) => ({ w: 100 * step, h: 100 * step, foot: 1 }),
      now: 10 * 365 * 24 * 3600 * 1000,
    }).obstacles;
  const [medium, big, small] = [reach(1), reach(1.25), reach(0.5)];
  assert.ok(big[0].rx > medium[0].rx && small[0].rx < medium[0].rx, 'the tree');
  assert.ok(reach(1, 1.5).at(-1).rx > medium.at(-1).rx, 'the gift');
});
