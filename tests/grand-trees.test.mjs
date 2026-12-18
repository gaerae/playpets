// Every little tree with a night look grows as the Christmas tree does: on a snowy winter evening or
// night, the ribbon tree and the retro tree stand as their big potted trees, with the same change,
// and go back when the night does (src/yard/christmas-night.js, grand-tree.js). The big trees stay
// gifts of their own; the sleigh stays the Christmas tree's.
import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';

globalThis.playPets = {
  moveDecor: async () => ({ ok: true, data: null }),
  hideDecor: async () => ({ ok: true, data: null }),
  putAway: async () => ({ ok: true, data: null }),
};
const told = [];
globalThis.playPets.decorNight = async kinds => {
  told.push(kinds);
  return { ok: true, data: null };
};
const { t } = await import('../src/core/i18n.js');
const { percent } = await import('../src/core/math.js');
const { giftKind, GIFTS } = await import('../src/yard/catalog.js');
const { scene } = await import('../src/yard/world.js');
const { grandKinds } = await import('../src/yard/decor-shown.js');
const { grandBox, nightLook, treeSizes } = await import('../src/yard/grand-tree.js');
const { readFileSync } = await import('node:fs');
const { christmasNightCheck, setupChristmasNight } = await import('../src/yard/christmas-night.js');
const { drawYard } = await import('./support/yard.mjs');

const NOW = new Date(2026, 11, 24, 21).getTime();
const NIGHT = { world: 'woodland', event: 'lights', season: 'winter', period: 'night', weather: 'snow' };
const GROWING = ['xmas_tree', 'ribbon_tree', 'retro_tree'];
const art = kinds => kinds.flatMap(kind => [giftKind(kind).art, nightLook(kind).art]);

async function yard(ctx, decor, before) {
  const parts = await drawYard(ctx, {
    now: NOW,
    scene: NIGHT,
    art: [...art(GROWING), 'decor/sleigh.svg'],
    garden: { decor },
    drawn: christmasNightCheck,
    setup: () => setupChristmasNight(),
    before,
  });
  return { ...parts, find: kind => parts.shown().find(b => b.dataset.kind === kind) };
}
const has = (button, name) => button.classList.contains(name);
const layer = button => button.children.find(c => typeof c === 'object' && c.classList.contains('xmas-night'));

test('the trees that grow are the little ones with a night look, each to a drawing it has', () => {
  assert.deepEqual(
    GIFTS.filter(gift => gift.night).map(gift => gift.id),
    GROWING,
  );
  for (const kind of GROWING) {
    const look = nightLook(kind),
      { small, big } = treeSizes(kind);
    assert.ok(look.art, `${kind} has no night drawing`);
    assert.ok(big[1] > small[1] * 1.3, `${kind} does not grow much`);
    assert.ok(look.bulbs.length >= 10, `${kind} has too few bulbs to glint`);
    for (const [x, y] of [...look.bulbs, look.star]) assert.ok(x > 0 && x < 1 && y > 0 && y < 1, `${kind} ${x},${y}`);
  }
  // The ribbon and retro trees grow into the big trees the album has, potted as they are.
  assert.equal(nightLook('ribbon_tree').art, giftKind('ribbon_tree_big').art);
  assert.equal(nightLook('retro_tree').art, giftKind('retro_tree_big').art);
  assert.deepEqual(treeSizes('ribbon_tree').big, giftKind('ribbon_tree_big').size);
});

test('on the same snowy night every little tree out stands grand', () => {
  const decor = GROWING.map(kind => ({ kind }));
  const night = new Date(NOW);
  assert.deepEqual(grandKinds(NIGHT, decor, night), GROWING);
  assert.deepEqual(grandKinds({ ...NIGHT, weather: 'clear' }, decor, night), []);
  assert.deepEqual(grandKinds({ ...NIGHT, period: 'day' }, decor, night), []);
  assert.deepEqual(grandKinds(NIGHT, [{ kind: 'retro_tree' }], night), ['retro_tree']);
  assert.deepEqual(grandKinds(NIGHT, [{ kind: 'retro_tree_big' }], night), [], 'a big tree is a gift as it is');
});

test('the little ribbon tree grows into its big potted tree, named for it, and goes back with the snow', async ctx => {
  const { find } = await yard(ctx, [{ id: 'r', kind: 'ribbon_tree', x: 0.5, y: 0.5 }]);
  const tree = find('ribbon_tree');
  assert.ok(has(tree, 'xmas-grand'));
  assert.ok(has(tree, 'xmas-rise'), 'it grows with the same change');
  const { small, big } = treeSizes('ribbon_tree');
  assert.equal(layer(tree).style.height, percent(big[1] / small[1]), 'as tall as the big tree');
  assert.equal(tree.title, t('decor.title', { kind: t('decor.kind_ribbon_tree_big') }));
  ctx.mock.timers.tick(2600);
  assert.ok(!has(tree, 'xmas-rise'));
  scene.weather = 'clear';
  christmasNightCheck();
  assert.ok(!has(find('ribbon_tree'), 'xmas-grand'));
});

// A big potted tree stands where the little one stood and is taken by its whole drawing: its pot on
// the little tree's foot, its own shade under the pot, and only the big tree's light, not the little
// one's halo round its middle.
test("a grand ribbon or retro tree stands on the little one's foot, on its own shade, and is pressed anywhere on it", async ctx => {
  const { find } = await yard(ctx, [
    { id: 'r', kind: 'ribbon_tree', x: 0.3, y: 0.5 },
    { id: 't', kind: 'retro_tree', x: 0.7, y: 0.5 },
  ]);
  for (const kind of ['ribbon_tree', 'retro_tree']) {
    const tree = find(kind),
      grand = layer(tree),
      small = giftKind(kind),
      big = giftKind(small.night.as),
      named = name => grand.children.filter(c => c.classList?.contains(name));
    assert.equal(named('xmas-hit').length, 1, `${kind}: its whole grand drawing takes presses`);
    const lift = ((1 - small.foot) * small.size[1] - (1 - big.foot) * big.size[1]) / small.size[1];
    assert.equal(grand.style.bottom, percent(lift), `${kind}: the pot stands on the little tree's foot`);
    assert.equal(
      grandBox(10, 10, small.foot, kind).foot.toFixed(3),
      big.foot.toFixed(3),
      `${kind}: the ground stands it there too`,
    );
    const [shade] = named('decor-shade');
    assert.ok(shade, `${kind}: the big tree's own shade`);
    assert.equal(shade.style['--shade-w'], String(big.shade[0]));
    assert.equal(shade.style['--shade-y'], String(big.shade[2]));
  }
});

test("a grand tree hides the little tree's light and shade, keeping its own", () => {
  const css = file => readFileSync(new URL(`../src/styles/${file}`, import.meta.url), 'utf8');
  assert.match(css('worn.css'), /\.decor\.xmas-grand > :is\(\.fx-glow, \.fx-pool\)/);
  assert.match(css('garden.css'), /\.decor\.xmas-grand:has\(> \.xmas-night > \.decor-shade\) > \.decor-shade/);
});

test('the Christmas tree and a retro tree grow together, and the desktop hears both', async ctx => {
  told.length = 0;
  const { find } = await yard(ctx, [
    { id: 'x', kind: 'xmas_tree', x: 0.3, y: 0.5 },
    { id: 'r', kind: 'retro_tree', x: 0.7, y: 0.5 },
  ]);
  assert.ok(has(find('xmas_tree'), 'xmas-grand'));
  assert.ok(has(find('retro_tree'), 'xmas-grand'));
  assert.deepEqual(told.at(-1), ['xmas_tree', 'retro_tree']);
  scene.weather = 'clear';
  christmasNightCheck();
  assert.deepEqual(told.at(-1), []);
  assert.ok(!has(find('xmas_tree'), 'xmas-grand'));
  assert.ok(!has(find('retro_tree'), 'xmas-grand'));
});

// One glint chain serves every grand tree, so with more trees out it runs more often: each tree still
// glints about every 10 to 16 seconds, as the Christmas tree alone does.
test('with two trees grand, a glint comes twice as often, so each glints as often as one alone', async ctx => {
  ctx.mock.method(Math, 'random', () => 0);
  const { find } = await yard(
    ctx,
    [
      { id: 'x', kind: 'xmas_tree', x: 0.3, y: 0.5 },
      { id: 'r', kind: 'ribbon_tree', x: 0.7, y: 0.5 },
    ],
    ({ storage }) => storage.setItem('xmas-night', '2026-12-24'),
  );
  const glinting = () =>
    ['xmas_tree', 'ribbon_tree'].some(kind =>
      layer(find(kind)).children.some(c => c.classList?.contains('xmas-glint') && c.classList.contains('glinting')),
    );
  ctx.mock.timers.tick(4_999);
  assert.ok(!glinting());
  ctx.mock.timers.tick(1);
  assert.ok(glinting());
});
