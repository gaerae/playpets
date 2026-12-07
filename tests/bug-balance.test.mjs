import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import * as catalog from '../src/yard/catalog.js';
import { boostOf } from '../src/yard/events.js';
import { fireflyCount, flutterCount } from '../src/yard/scene.js';

test('individual wildlife chances share the actual group split and preserve every species', () => {
  assert.equal(typeof catalog.bugChances, 'function');
  const seen = new Set();
  for (const season of ['spring', 'summer', 'autumn', 'winter'])
    for (const period of ['morning', 'day', 'evening', 'night'])
      for (const weather of ['clear', 'rain', 'snow'])
        for (const event of [null, 'blossom', 'fireflies', 'harvest', 'lights', 'rainy', 'leaves']) {
          const pool = catalog.bugChances(season, period, weather, event);
          const total = pool.reduce((sum, b) => sum + b.chance, 0);
          assert.ok(Math.abs(total - (pool.length ? 1 : 0)) < 1e-12);
          if (weather === 'snow' || season === 'winter') assert.equal(pool.length, 0);
          // Rain keeps everything in but the kinds that come out in it (the rainy season's).
          if (weather === 'rain')
            assert.ok(
              pool.every(bug => bug.rain),
              `${season} ${period} ${event}`,
            );
          for (const bug of pool) {
            seen.add(bug.id);
            assert.ok(bug.chance > 0);
            assert.ok(bug.periods.includes(period) && bug.seasons.includes(season));
          }
        }
  assert.deepEqual([...seen].sort(), catalog.BUGS.map(b => b.id).sort());
  const summer = catalog.bugChances('summer', 'day', 'clear');
  assert.ok(Math.abs(summer.filter(b => b.kind === 'dragonfly').reduce((sum, b) => sum + b.chance, 0) - 0.25) < 1e-12);
  for (const kind of ['beetle', 'cricket'])
    assert.ok(Math.abs(summer.filter(b => b.kind === kind).reduce((sum, b) => sum + b.chance, 0) - 0.1) < 1e-12);
  assert.ok(catalog.bugChances('spring', 'day', 'clear').some(b => b.kind === 'dragonfly'));
});

test('ordinary fireflies remain common while the festival species is a small part of its pool', () => {
  assert.equal(typeof catalog.bugChances, 'function');
  const ordinary = catalog.bugChances('summer', 'night', 'clear');
  assert.ok(Math.abs(ordinary.find(b => b.id === 'firefly').chance - 70 / 110) < 1e-12);
  const festival = catalog.bugChances('summer', 'night', 'clear', 'fireflies');
  assert.ok(Math.abs(festival.find(b => b.id === 'golden_firefly').chance - 1 / 111) < 1e-12);
  assert.deepEqual(
    catalog.bugChances('spring', 'night', 'clear').map(b => [b.id, b.chance]),
    [['firefly', 1]],
  );
  const rare = catalog.BUGS.filter(b => b.rarity === 'rare')
    .map(b => b.id)
    .sort();
  assert.deepEqual(rare, [
    'black_swallowtail',
    'butterfly_dragonfly',
    'golden_firefly',
    'purple_emperor',
    'rhinoceros_beetle',
  ]);
  // Fireflies and the crickets of autumn nights come after dark; everything else by day.
  for (const bug of catalog.BUGS.filter(b => b.kind !== 'firefly'))
    assert.ok(
      bug.periods.every(p => p === 'morning' || p === 'day') ||
        (bug.kind === 'cricket' && bug.seasons.join() === 'autumn'),
      bug.id,
    );
});

test('crickets sing on clear autumn evenings and nights, alone and only then', () => {
  for (const period of ['evening', 'night']) {
    const pool = catalog.bugChances('autumn', period, 'clear');
    assert.ok(pool.length, period);
    assert.ok(pool.every(b => b.kind === 'cricket'));
    assert.ok(pool.some(b => b.id === 'emma_cricket'));
    assert.deepEqual(catalog.bugChances('autumn', period, 'rain'), []);
    assert.ok(!catalog.bugChances('summer', period, 'clear').some(b => b.kind === 'cricket'));
  }
  assert.ok(!catalog.bugChances('autumn', 'day', 'clear').some(b => b.id === 'emma_cricket'));
});

test('daytime families renormalize when a season has no members of a family', () => {
  const kinds = ['butterfly', 'dragonfly', 'beetle', 'cricket'].map(kind => ({
    id: kind,
    kind,
    weight: 10,
    seasons: ['summer'],
    periods: ['day'],
  }));
  const all = catalog.bugChances('summer', 'day', 'clear', null, kinds);
  assert.deepEqual(
    all.map(b => b.chance),
    [0.55, 0.25, 0.1, 0.1],
  );
  const partial = catalog.bugChances(
    'summer',
    'day',
    'clear',
    null,
    kinds.filter(b => b.kind !== 'cricket'),
  );
  assert.ok(Math.abs(partial[0].chance - 0.55 / 0.9) < 1e-12);
  assert.deepEqual(
    catalog.bugChances('summer', 'day', 'clear', null, kinds.slice(2, 3)).map(b => b.chance),
    [1],
  );
});

// A few fireflies for the yard's size: the light of each one counts, so a full yard has a handful,
// a small window one or two, and no screen is ever crowded. Feedback (2026-12-07): too many bugs at
// once broke the calm; a few, even small, are enough, since the album keeps what was caught.
test('fireflies come in a handful for the yard area, a few more in their event, never a crowd', () => {
  assert.equal(fireflyCount('night', 1180, 850), 4);
  assert.equal(fireflyCount('evening', 1180, 850), 2);
  assert.equal(fireflyCount('night', 300, 210), 2, 'a small window still has a couple');
  assert.equal(fireflyCount('evening', 300, 210), 1);
  assert.equal(fireflyCount('night', 0, 0), 2, 'a yard not laid out yet still has its floor');
  assert.equal(fireflyCount('evening', -10, 100), 1);
  assert.ok(fireflyCount('night', 600, 420) <= fireflyCount('night', 1180, 850));
  assert.ok(fireflyCount('night', 1180, 850) <= fireflyCount('night', 1600, 1000));
  for (const period of ['evening', 'night']) {
    assert.ok(fireflyCount(period, 5120, 2880) <= 5, `${period}: a firm cap`);
    assert.ok(fireflyCount(period, 5120, 2880, boostOf('fireflies', 'fireflies')) <= 6, 'and in the event');
  }
  const festival = fireflyCount('night', 1180, 850, boostOf('fireflies', 'fireflies'));
  assert.ok(festival > fireflyCount('night', 1180, 850), 'the event is richer');
  const small = fireflyCount('night', 300, 210, boostOf('fireflies', 'fireflies'));
  assert.ok(small >= fireflyCount('night', 300, 210) && small <= 3, 'a small window still has only a few');
  // The golden one still turns up now and then: a spell of the event on a full yard has one about
  // one time in twenty, a few spells an hour.
  const golden = catalog
    .bugChances('summer', 'night', 'clear', 'fireflies')
    .find(b => b.id === 'golden_firefly').chance;
  assert.ok(1 - (1 - golden) ** festival > 0.05);
});

// By day two fly in spring and summer and one after, and the blossom festival's extra butterflies
// stop at three, so the yard stays calm.
test('by day only a few fly at once, a festival included', () => {
  assert.equal(flutterCount(true), 2);
  assert.equal(flutterCount(false), 1);
  assert.equal(flutterCount(true, boostOf('blossom', 'butterflies')), 3);
  assert.equal(flutterCount(false, boostOf('blossom', 'butterflies')), 2);
});

// A bug's yard size follows its real length against the longest of its kind, eased (a square root)
// so a small one still shows; the album, not the yard, is where its size is told.
test('each bug flies at a size by its length among its kind, the longest at full size', () => {
  for (const kind of ['dragonfly', 'butterfly', 'beetle', 'cricket']) {
    const bugs = catalog.BUGS.filter(b => b.kind === kind).sort((a, b) => a.length - b.length);
    const sizes = bugs.map(catalog.yardSize);
    for (const [i, size] of sizes.entries()) {
      assert.ok(size >= 0.55 && size <= 1, `${bugs[i].id} ${size}`);
      if (i) assert.ok(size >= sizes[i - 1], `${bugs[i].id} is no smaller than a shorter one`);
    }
    assert.equal(sizes.at(-1), 1, `the longest ${kind} is the full size`);
  }
  const of = id => catalog.yardSize(catalog.BUGS.find(b => b.id === id));
  // The slender damselfly is drawn a little larger than its length gives (its own `yard`), so its
  // thin line still shows on a flower; it stays shorter than a dragonfly (feedback, 2026-12-07).
  assert.equal(of('damselfly'), 0.72);
  assert.ok(of('damselfly') < of('red_dragonfly') && of('damselfly') < of('dragonfly'));
  // A firefly is its light, sized by its own look.
  assert.equal(of('late_firefly'), 1.3);
  assert.equal(of('firefly'), 1);
});
