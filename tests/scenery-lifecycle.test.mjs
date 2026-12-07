import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import './support/content.mjs';
import { WING_BEAT, wingSpread } from '../src/yard/ambient-art.js';
import { groundFor } from '../src/yard/scene.js';
import { createScenery, stepFlier, stepGroundBug } from '../src/yard/scenery.js';

// What flies or falls moves every frame, so the yard runs at its busy pace while it is out
// (app.js); at the calm pace a butterfly crossed in visible hops.
test('creatures and falling petals out keep the yard at its busy pace, and not without motion', t => {
  const { scene, reduced } = yard(t, false);
  scene.frame(10, 10);
  assert.equal(scene.lively(), true, 'a butterfly is out');
  reduced.matches = true;
  assert.equal(scene.lively(), false, 'with reduced motion it rests where it is');
  reduced.matches = false;
  scene.set('day', 'clear', 'summer', null, 'workshop');
  scene.frame(20, 10);
  assert.equal(scene.lively(), false, 'nothing flies in the workshop');
});

// The yard draws twenty frames a second while wings beat: a beat over fewer than six frames is
// drawn at a few scattered points of it and flickers instead of beating.
test('a butterfly or a dragonfly beats its wings over six frames or more, open and closed', () => {
  const frame = 50;
  for (const kind of ['butterfly', 'dragonfly']) {
    assert.ok(WING_BEAT[kind] >= 6 * frame, `${kind}: a beat of ${WING_BEAT[kind]} ms`);
    const spreads = Array.from({ length: Math.ceil(WING_BEAT[kind] / frame) }, (_, i) =>
      wingSpread((i * frame) / WING_BEAT[kind]),
    );
    assert.ok(Math.min(...spreads) < 0.3, `${kind} folds its wings in a beat`);
    assert.ok(Math.max(...spreads) > 0.9, `${kind} spreads them in a beat`);
  }
});

function yard(t, reduce = true, random = 0.5, options) {
  const dice = { value: random };
  t.mock.method(Math, 'random', () => dice.value);
  t.mock.method(performance, 'now', () => 0);
  globalThis.window = { devicePixelRatio: 1 };
  return { ...sceneryAt({ width: 1000, height: 600 }, { matches: reduce }, options), dice };
}
// A scenery on a canvas of `size` (which a test may change before scene.resize()).
function sceneryAt(size, reduced, options) {
  const draws = { paints: 0, rotations: 0, fills: [] };
  const target = {
    clearRect() {
      draws.paints++;
    },
    rotate() {
      draws.rotations++;
    },
    fill() {
      draws.fills.push(target.fillStyle);
    },
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  const context = new Proxy(target, { get: (object, key) => object[key] ?? (() => {}) });
  const scene = createScenery(
    {
      getContext: () => context,
      getBoundingClientRect: () => size,
    },
    reduced,
    undefined,
    undefined,
    null,
    options,
  );
  scene.resize();
  return { scene, reduced, draws, size };
}

// A window resized (the panel opening, a drag at its edge) started the scene again: a mantis about
// to be caught turned into a butterfly somewhere else, and the leaves in the air into others. Each
// now stays the one it was, moved to where it lies in the new size.
test('a resized window keeps each creature and falling petal, where it now lies', t => {
  for (const [season, event] of [
    ['autumn', null],
    ['spring', 'blossom'],
  ]) {
    const { scene, size, dice, reduced } = yard(t, false),
      twin = sceneryAt({ width: 1000, height: 600 }, reduced).scene;
    for (const s of [scene, twin]) s.set('day', 'clear', season, event);
    const before = twin.catchAt(500, 0, 2000);
    assert.ok(before, `${season}: something flies or crawls`);
    // Anything drawn again would now come out elsewhere, and as another kind.
    dice.value = 0.05;
    size.width = 500;
    size.height = 300;
    scene.resize();
    const after = scene.catchAt(before.x / 2, before.y / 2, 2);
    assert.ok(after, `${season}: it is where it was, at half the size`);
    assert.equal(after.species, before.species, `${season}: and it is the same one`);
    // A petal was laid at half the width and half its depth's fall (scene.js spawnFaller).
    if (event === 'blossom')
      assert.ok(scene.nearPetal(250, (0.5 * groundFor(0.5, 600)) / 2), 'the petals in the air stay as they were');
    t.mock.restoreAll();
  }
});

test('reduced motion keeps butterflies and fireflies catchable without animating or drawing falling petals', t => {
  const { scene, draws } = yard(t);
  assert.equal(scene.near(500, 420), true);
  // Where the nearest one is, for a friend sent to catch it (catch.js catchNearest).
  const spot = scene.whereNear(500, 420, Infinity);
  assert.ok(Number.isFinite(spot?.x) && Number.isFinite(spot?.y), JSON.stringify(spot));
  assert.ok(Math.hypot(spot.x - 500, spot.y - 420) < 22, 'the one by the point');
  assert.equal(scene.whereNear(500, 420, 0), null, 'none within no reach');
  assert.equal(draws.rotations, 0, 'decorative falling petals are absent');
  assert.equal(scene.catchAt(500, 420)?.kind, 'butterfly');
  scene.frame(10, 10);
  const before = draws.paints;
  for (const now of [100, 1000, 30000, 60000]) scene.frame(now, 100);
  assert.equal(draws.paints, before, 'static scenery does not repaint with time');
  assert.equal(scene.busy(), false);
  scene.set('night', 'clear', 'summer');
  assert.equal(scene.catchAt(500, 420)?.kind, 'firefly');
});

test('night stars and shooting stars are drawn behind the land, not over it', t => {
  t.mock.method(Math, 'random', () => 0.5);
  t.mock.method(performance, 'now', () => 0);
  globalThis.window = { devicePixelRatio: 1 };
  const counting = () => {
    const calls = { arcs: 0, strokes: 0, clears: 0 };
    const ctx = new Proxy(
      {
        arc() {
          calls.arcs++;
        },
        stroke() {
          calls.strokes++;
        },
        clearRect() {
          calls.clears++;
        },
        createLinearGradient: () => ({ addColorStop() {} }),
      },
      { get: (object, key) => object[key] ?? (() => {}) },
    );
    return { calls, canvas: { getContext: () => ctx, getBoundingClientRect: () => ({ width: 1000, height: 600 }) } };
  };
  const weather = counting(),
    sky = counting();
  const scene = createScenery(weather.canvas, { matches: false }, undefined, undefined, sky.canvas);
  scene.resize();
  scene.set('night', 'clear', 'winter');
  assert.ok(sky.calls.arcs > 0, 'stars are on the sky layer');
  assert.equal(weather.calls.arcs, 0, 'no star is painted over the hills and trees');
  // The first streak is only scheduled; the next one crosses the sky layer.
  scene.frame(1, 1);
  scene.frame(60000, 1);
  assert.ok(sky.calls.strokes > 0, 'a shooting star crosses the sky layer');
  const clears = sky.calls.clears;
  scene.set('night', 'rain', 'winter');
  assert.ok(sky.calls.clears > clears, 'rain clears the stars away');
});

test('catching an existing bug after enabling reduced motion repaints it away once', t => {
  const { scene, reduced, draws } = yard(t, false);
  reduced.matches = true;
  let caught = 0;
  while (scene.catchAt(500, 420)) caught++;
  // Two fly by day in summer (scene.js flutterCount).
  assert.equal(caught, 2);
  const before = draws.paints;
  scene.frame(100, 40);
  assert.equal(draws.paints, before + 1);
  scene.frame(200, 40);
  assert.equal(draws.paints, before + 1, 'no repeated drawing after the dirty frame');
  assert.equal(scene.near(500, 420), false);
});

test('reduced rain and snow stay still without requesting a busy frame cadence', t => {
  const { scene, draws } = yard(t);
  for (const weather of ['rain', 'snow']) {
    scene.set('day', weather, 'winter');
    const before = draws.paints;
    scene.frame(100, 40);
    scene.frame(200, 40);
    assert.equal(draws.paints, before);
    assert.equal(scene.busy(), false);
  }
});

test('catching every stationary bug replenishes them after the normal rest without idle animation', t => {
  const { scene, draws } = yard(t);
  let caught = 0;
  while (scene.catchAt(500, 420)) caught++;
  // Two fly by day in summer (scene.js flutterCount).
  assert.equal(caught, 2);
  scene.frame(10, 10);
  assert.equal(scene.near(500, 420), false, 'the caught bugs disappear immediately');
  const before = draws.paints;
  scene.frame(44999, 100);
  assert.equal(scene.near(500, 420), false, 'the yard waits for the rest period');
  assert.equal(draws.paints, before);
  scene.frame(45000, 1);
  assert.equal(scene.near(500, 420), true, 'new stationary bugs can be caught');
  assert.equal(draws.paints, before + 1);
  assert.equal(draws.rotations, 0);
  assert.equal(scene.busy(), false);
  scene.frame(90000, 100);
  assert.equal(draws.paints, before + 1, 'the replenished bugs remain still');
  assert.equal(scene.catchAt(500, 420)?.kind, 'butterfly');
});

test('enabling reduced motion during a natural firefly rest schedules stationary replacements', t => {
  const { scene, reduced, draws } = yard(t, false);
  scene.set('night', 'clear', 'summer');
  assert.equal(scene.near(500, 420), true);
  scene.frame(1, 1);
  scene.frame(24002, 1);
  scene.frame(25503, 1501);
  assert.equal(scene.near(500, 420), false);
  reduced.matches = true;
  scene.frame(25504, 1);
  const before = draws.paints;
  scene.frame(70503, 100);
  assert.equal(draws.paints, before);
  scene.frame(70504, 1);
  assert.equal(scene.near(500, 420), true);
  assert.equal(draws.paints, before + 1);
  assert.equal(scene.catchAt(500, 420)?.kind, 'firefly');
});

test('a dragonfly crosses the yard once, while a butterfly comes back round', () => {
  const air = { width: 1000, height: 600 };
  const fly = kind => {
    const c = { kind, x: 990, y: 400, heading: 0, phase: 0, light: 1 };
    let away = false;
    for (let frame = 0; frame < 120; frame++) {
      if (!stepFlier(c, 16, air, true, () => 0.5)) {
        away = true;
        break;
      }
    }
    return { away, c };
  };
  // A quick flier coming back in from the far side, spell after spell, reads as a swarm.
  assert.equal(fly('dragonfly').away, true, 'a dragonfly past the edge has gone');
  const butterfly = fly('butterfly');
  assert.equal(butterfly.away, false, 'a butterfly keeps fluttering about');
  assert.ok(butterfly.c.x < 500, 'it came back in from the other side');
});

test('ground bugs crawl or briefly hop within the walkable field', () => {
  const bounds = { width: 1000, top: 450, bottom: 570, scale: 1 };
  for (const kind of ['beetle', 'cricket']) {
    const c = { kind, x: 500, y: 500, groundY: 500, heading: 0, phase: 0 };
    const heights = [];
    for (let frame = 0; frame < 200; frame++) {
      assert.equal(
        stepGroundBug(c, 16, bounds, false, () => 0.5),
        true,
      );
      heights.push(c.groundY - c.y);
      assert.ok(c.y >= bounds.top && c.y <= bounds.bottom);
    }
    assert.ok(c.x > 500 && c.x < 550, 'ground movement is slower than flight');
    if (kind === 'beetle') assert.ok(heights.every(height => height === 0));
    else {
      assert.ok(heights.some(height => height > 0 && height <= 3));
      assert.ok(
        heights.some(height => height === 0),
        'cricket rests between hops',
      );
    }
  }
});

test('new ground families spawn on land and stay catchable with reduced motion', t => {
  for (const [random, species, kind] of [
    [0.82, 'ladybug', 'beetle'],
    [0.92, 'field_cricket', 'cricket'],
  ]) {
    const { scene, draws } = yard(t, true, random);
    scene.set('day', 'clear', 'summer');
    const y = 600 * (0.695 + (0.94 - 0.695) * random);
    const caught = scene.catchAt(1000 * random, y);
    assert.equal(caught?.species, species);
    assert.equal(caught?.kind, kind);
    scene.frame(1, 1);
    const before = draws.paints;
    scene.frame(100, 99);
    assert.equal(draws.paints, before);
    assert.equal(scene.busy(), false);
  }
});

// Ground bugs walked on the place's own field line, a share of the yard's height, while friends
// stand on the field as the picture is framed (field.js fieldTop): in a short, wide window, or on
// the painted land, they crawled in the hills above it. They keep to the field the yard gives.
test('ground bugs keep to the field the yard gives, not the place’s own line', t => {
  const { scene } = yard(t, true, 0.82, { fieldTop: () => 0.8 });
  scene.set('day', 'clear', 'summer');
  const y = 600 * (0.835 + (0.94 - 0.835) * 0.82),
    caught = scene.catchAt(820, y);
  assert.equal(caught?.species, 'ladybug');
  assert.ok(Math.abs(caught.y - y) < 0.5, `at ${caught.y}, not ${y}`);
});
test('the yard’s sky gives its scenery the field as it is framed', async () => {
  assert.match(await readFile('src/yard/sky.js', 'utf8'), /createScenery\([^;]*\{ fieldTop \}\)/);
});

// A yard with its sky layer, counting what each canvas draws.
function layered(t, reduce = false, size = { width: 1000, height: 600 }) {
  t.mock.method(Math, 'random', () => 0.5);
  t.mock.method(performance, 'now', () => 0);
  globalThis.window = { devicePixelRatio: 1 };
  const counting = () => {
    // `xs`: how far across each arc and line begins, since the last clear.
    const calls = { arcs: 0, strokes: 0, clears: 0, xs: [] };
    const ctx = new Proxy(
      {
        arc(x) {
          calls.arcs++;
          calls.xs.push(x);
        },
        moveTo(x) {
          calls.xs.push(x);
        },
        stroke() {
          calls.strokes++;
        },
        clearRect() {
          calls.clears++;
          calls.xs = [];
        },
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
      },
      { get: (object, key) => object[key] ?? (() => {}) },
    );
    return { calls, canvas: { getContext: () => ctx, getBoundingClientRect: () => size } };
  };
  const weather = counting(),
    sky = counting(),
    reduced = { matches: reduce };
  const scene = createScenery(weather.canvas, reduced, undefined, undefined, sky.canvas);
  scene.resize();
  return { scene, sky: sky.calls, reduced };
}
// How many shooting stars begin across the frames from `from` to `to`, 100 ms apart.
function crossings(scene, sky, from, to) {
  let count = 0,
    crossing = false;
  for (let now = from; now <= to; now += 100) {
    const before = sky.strokes;
    scene.frame(now, 100);
    const drawn = sky.strokes > before;
    if (drawn && !crossing) count++;
    crossing = drawn;
  }
  return count;
}

test('in a meteor shower a shooting star crosses every few seconds, and only now and then after it', t => {
  const { scene, sky } = layered(t);
  scene.set('night', 'clear', 'summer');
  scene.shower(true);
  assert.ok(crossings(scene, sky, 1, 20000) >= 3);
  scene.shower(false);
  assert.ok(crossings(scene, sky, 20100, 40000) <= 1);
});

test('a wish can be sent from the moon across a clear night sky at once, never by day or without motion', t => {
  const { scene, sky, reduced } = layered(t);
  scene.set('night', 'clear', 'winter');
  scene.frame(1, 1);
  assert.equal(scene.shoot({ x: 200, y: 60 }), true);
  assert.equal(scene.busy(), true);
  let before = sky.strokes;
  scene.frame(101, 100);
  assert.ok(sky.strokes > before);
  assert.equal(scene.shoot({ x: 200, y: 60 }), false, 'one wish at a time');
  scene.frame(1000, 100);
  before = sky.strokes;
  scene.frame(2600, 100);
  assert.ok(sky.strokes > before, 'its dust glitters after it has gone');
  scene.frame(6000, 100);
  before = sky.strokes;
  scene.frame(6100, 100);
  assert.equal(sky.strokes, before, 'then the sky is left as it was');
  scene.set('day', 'clear', 'winter');
  assert.equal(scene.shoot({ x: 200, y: 60 }), false);
  scene.set('night', 'clear', 'winter');
  reduced.matches = true;
  scene.frame(7000, 100);
  assert.equal(scene.shoot({ x: 200, y: 60 }), false);
});

test('sparks flare on the sky layer while they last, then the layer is left as it was', t => {
  const { scene, sky, reduced } = layered(t);
  scene.set('day', 'clear', 'summer');
  scene.frame(1, 1);
  const spark = { cx: 500, cy: 100, tx: 560, ty: 80, fall: 10, since: 100, life: 1000, color: '#ffd27a' };
  assert.equal(
    scene.flare(() => [spark]),
    true,
  );
  assert.equal(scene.busy(), true);
  const before = sky.strokes;
  scene.frame(600, 100);
  assert.ok(sky.strokes > before, 'drawn while it lasts');
  scene.frame(1200, 100);
  assert.equal(scene.busy(), false);
  const clears = sky.clears,
    strokes = sky.strokes;
  scene.frame(1300, 100);
  assert.equal(sky.clears, clears, 'nothing to draw once it is over');
  assert.equal(sky.strokes, strokes);
  reduced.matches = true;
  scene.frame(1400, 100);
  assert.equal(
    scene.flare(() => [{ ...spark, since: 1500 }]),
    false,
  );
});

test('a window resized in the middle of a show (the panel opening) keeps the sparks in the sky', t => {
  const { scene, sky } = layered(t);
  scene.set('night', 'clear', 'summer');
  scene.frame(1, 1);
  scene.flare(() => [{ cx: 500, cy: 100, tx: 560, ty: 80, fall: 10, since: 100, life: 4000, color: '#ffd27a' }]);
  scene.frame(200, 100);
  scene.resize();
  const before = sky.strokes;
  scene.frame(1000, 100);
  assert.ok(sky.strokes > before);
  assert.equal(scene.busy(), true);
});

// A narrower window in the middle of a show or a wish (the panel opening) left the sparks, the
// rising shells and the shooting star where they were in the wider sky: a burst hung past the
// edge, or beyond the moon. They move with the sky as the creatures do.
test('a narrower window carries the sparks in the air with the sky', t => {
  const size = { width: 1000, height: 600 },
    { scene } = layered(t, false, size);
  scene.set('night', 'clear', 'summer');
  scene.frame(1, 1);
  const spark = { cx: 800, cy: 300, tx: 900, ty: 240, fall: 30, since: 100, life: 4000, color: '#ffd27a' };
  scene.flare(() => [spark]);
  scene.frame(200, 100);
  size.width = 500;
  size.height = 300;
  scene.resize();
  assert.deepEqual([spark.cx, spark.cy, spark.tx, spark.ty, spark.fall], [400, 150, 450, 120, 15]);
});

test('a narrower window carries a shooting star with the sky', t => {
  const size = { width: 1000, height: 600 },
    { scene, sky } = layered(t, false, size);
  scene.set('night', 'clear', 'summer');
  scene.frame(1, 1);
  assert.ok(scene.shoot({ x: 900, y: 80 }));
  scene.frame(200, 100);
  size.width = 500;
  size.height = 300;
  scene.resize();
  scene.frame(900, 100);
  assert.ok(sky.xs.length > 0, 'the wish is drawn');
  assert.ok(Math.max(...sky.xs) <= 500, `drawn at ${Math.max(...sky.xs)}`);
});

// What one frame paints, in rotations (one per petal), or null when the canvas rested.
function petalsAt(scene, draws, now, dt = 16) {
  const paints = draws.paints,
    rotations = draws.rotations;
  scene.frame(now, dt);
  return draws.paints > paints ? draws.rotations - rotations : null;
}
// Runs frames from `from` to `to` ms in steps of `step`.
function run(scene, from, to, step = 500) {
  for (let now = from; now <= to; now += step) scene.frame(now, step);
}

test("a gathering's band adds a few petals near the tree, through the rest between spells", t => {
  const { scene, draws, size } = yard(t, false);
  scene.set('day', 'clear', 'spring', 'blossom');
  const base = petalsAt(scene, draws, 16);
  assert.ok(base > 0);
  scene.gather({ x: 300, width: 200 });
  const banded = petalsAt(scene, draws, 32) - base;
  assert.ok(banded >= 3 && banded <= 6, `${banded} banded petals`);
  // A resize (the panel opening) draws the scene again; the band is still there.
  const before = draws.rotations;
  size.width = 1001;
  scene.resize();
  assert.equal(draws.rotations - before, base + banded, 'a resize keeps the band');
  // The spell ends and its petals land; by 60 s only the band falls, and the canvas still paints.
  run(scene, 500, 60000);
  assert.equal(petalsAt(scene, draws, 60500), banded, 'the rest draws the banded ones');
});

// A refit while friends gather (dragging the window's edge refits every frame) moves the band to
// where the spot now stands; it does not pour another few petals in each time.
test('a band moved to a new spot keeps its petals and adds none', t => {
  const { scene, draws } = yard(t, false);
  scene.set('day', 'clear', 'spring', 'blossom');
  const base = petalsAt(scene, draws, 16);
  scene.gather({ x: 300, width: 200 });
  const banded = petalsAt(scene, draws, 32) - base;
  for (let i = 0; i < 30; i++) scene.gather({ x: 300 + i * 4, width: 200 });
  assert.equal(petalsAt(scene, draws, 48), base + banded, 'thirty refits, the same petals');
  scene.gather(null);
  run(scene, 500, 60000);
  assert.equal(petalsAt(scene, draws, 60500) ?? 0, 0, 'the moved band still ends with the gathering');
});

test('a new spell during a gathering keeps its band', t => {
  const { scene, draws } = yard(t, false);
  scene.set('day', 'clear', 'spring', 'blossom');
  const base = petalsAt(scene, draws, 16);
  scene.gather({ x: 300, width: 200 });
  const banded = petalsAt(scene, draws, 32) - base;
  // The rest is 45 s here (random 0.5): the next spell starts at about 69 s and spawns its own petals.
  run(scene, 500, 68000);
  assert.equal(petalsAt(scene, draws, 68500), banded);
  run(scene, 69000, 69500);
  assert.equal(petalsAt(scene, draws, 70000), base + banded, "the new spell's petals and the band");
});

test('the band stops with the gathering', t => {
  const { scene, draws } = yard(t, false);
  scene.set('day', 'clear', 'spring', 'blossom');
  const base = petalsAt(scene, draws, 16);
  scene.gather({ x: 300, width: 200 });
  const banded = petalsAt(scene, draws, 32) - base;
  assert.ok(banded >= 3);
  scene.gather(null);
  // They are still falling, and nothing new joins them.
  run(scene, 500, 20000);
  assert.equal(petalsAt(scene, draws, 20500), base + banded, 'still on their way down');
  // A banded petal starts about 100 px above the yard and falls 0.022 px/ms at this depth: it lands
  // after about 26 s, and the spell's own petals, not recycled after 24 s, are down by about 37 s.
  // The next spell is not before 69 s.
  run(scene, 21000, 45000);
  assert.equal(petalsAt(scene, draws, 45500) ?? 0, 0, 'every petal landed');
});

test('the band adds nothing at night, in rain or with reduced motion', t => {
  for (const [period, weather] of [
    ['night', 'clear'],
    ['day', 'rain'],
  ]) {
    const { scene, draws } = yard(t, false);
    scene.set(period, weather, 'spring', 'blossom');
    const before = draws.rotations;
    scene.gather({ x: 300, width: 200 });
    run(scene, 16, 5000);
    assert.equal(draws.rotations, before, `${period} ${weather}`);
  }
  const { scene, draws } = yard(t, true);
  scene.gather({ x: 300, width: 200 });
  scene.frame(100, 100);
  assert.equal(draws.rotations, 0, 'reduced motion');
});

const GLINT = '#fff6d8';

test('a falling petal can be caught during the festival and twirls into a glint', t => {
  const { scene, draws } = yard(t, false, 0.5);
  scene.set('day', 'clear', 'spring', 'blossom');
  // With the random held at 0.5 the fallers all sit at x = 500, half way down the ground at depth 0.5.
  const y = 0.5 * groundFor(0.5, 600);
  assert.equal(scene.nearPetal(500, y), true);
  assert.equal(scene.nearPetal(500, y + 60), false, 'a petal far from the pointer is not under it');
  assert.equal(scene.near(500, y), false, 'a creature tool never sees petals');
  assert.equal(scene.busy(), false);
  const caught = scene.catchPetal(500, y);
  assert.deepEqual(caught, { x: 500, y });
  assert.equal(scene.busy(), true, 'frames repaint while the twirl lasts');
  const before = draws.rotations;
  scene.frame(350, 350);
  assert.ok(draws.rotations > before, 'the twirling petal turns');
  assert.equal(draws.fills.includes(GLINT), false, 'no glint yet');
  assert.equal(scene.busy(), true);
  draws.fills.length = 0;
  scene.frame(800, 450);
  assert.ok(draws.fills.includes(GLINT), 'the glint shows after the twirl');
  assert.equal(scene.busy(), true);
  scene.frame(1150, 350);
  draws.fills.length = 0;
  scene.frame(1200, 50);
  assert.equal(scene.busy(), false, 'the twirl is over');
  assert.equal(draws.fills.includes(GLINT), false, 'and its glint is gone');
  scene.set('day', 'clear', 'spring', 'harvest');
  assert.equal(scene.catchPetal(500, y), null, 'petals are wishes only in the festival');
  assert.equal(scene.nearPetal(500, y), false);
  scene.set('day', 'clear', 'autumn', null);
  assert.equal(scene.catchPetal(500, y), null, 'leaves are not wishes');
});

test('a petal is caught once, and the nearest one is the one taken', t => {
  const { scene } = yard(t, false, 0.5);
  scene.set('day', 'clear', 'spring', 'blossom');
  const y = 0.5 * groundFor(0.5, 600);
  // Many petals sit on one point; one catch takes one, so the next press can take another.
  assert.ok(scene.catchPetal(500, y));
  assert.ok(scene.catchPetal(500, y));
  assert.equal(scene.catchPetal(100, y), null, 'nothing within reach there');
});

test('petals cannot be caught with reduced motion', t => {
  const { scene } = yard(t, true);
  scene.set('day', 'clear', 'spring', 'blossom');
  assert.equal(scene.catchPetal(500, 0.5 * groundFor(0.5, 600)), null);
  assert.equal(scene.nearPetal(500, 0.5 * groundFor(0.5, 600)), false);
});

// refit() also runs on a change of place or of the land's side, where the yard keeps its size:
// the sky is not drawn again then, only for a new size or a screen of another density.
test('a refit at the same size and density paints nothing again', t => {
  const { scene, draws, size } = yard(t, true);
  const painted = draws.paints;
  scene.resize();
  assert.equal(draws.paints, painted, 'the same frame');
  globalThis.window.devicePixelRatio = 2;
  scene.resize();
  assert.ok(draws.paints > painted, 'another density');
  const again = draws.paints;
  size.width = 900;
  scene.resize();
  assert.ok(draws.paints > again, 'another size');
});
