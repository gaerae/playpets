// The yard is alive with nobody touching it (docs/design/2026-11-24-the-yard-plays-like-a-game.md,
// G3): each place shows at least three kinds of motion, all on small layers that CSS moves by
// transform and opacity alone, placed from the place's own geometry.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import './support/content.mjs';

const { livingPlan } = await import('../src/yard/living.js');
const { worlds } = await import('../src/yard/worlds.js');

test('every place has at least three kinds of motion, outdoors and in', () => {
  for (const world of worlds.map(w => w.id)) {
    const plan = livingPlan(world, 1180, 850);
    const kinds = Object.entries(plan.kinds).filter(([, on]) => on);
    assert.ok(kinds.length >= 3, `${world}: ${kinds.map(([k]) => k).join(', ')}`);
  }
});

// The water keeps the shine painted into it: blinking glints over it, eight on a small pond, read as
// a machine at work rather than as water.
test('nothing blinks on the water: it keeps the shine painted into it', async () => {
  for (const world of worlds.map(w => w.id)) {
    const plan = livingPlan(world, 1180, 850);
    assert.equal('glints' in plan, false, world);
    assert.equal('glints' in plan.kinds, false, world);
  }
  const css = await readFile('src/styles/scenery.css', 'utf8'),
    source = await readFile('src/yard/living.js', 'utf8');
  assert.doesNotMatch(css, /living-glint/);
  assert.doesNotMatch(source, /glint/i);
});

test("the room's dust drifts in its window light", () => {
  const plan = livingPlan('workshop', 1180, 850);
  assert.ok(plan.motes.length >= 4);
  assert.ok(plan.beams.length >= 1, 'a soft shaft of light from the window');
  assert.equal(plan.kinds.tufts, false, 'no grass indoors');
  assert.equal(plan.kinds.shadows, false, 'no cloud shadows on a floor');
  for (const m of plan.motes) assert.ok(m.x >= 0 && m.x <= 1180 && m.y >= 0 && m.y <= 850);
});

test('the living layers move by transform and opacity only, and rest with reduced motion', async () => {
  const css = (await readFile('src/styles/scenery.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const name of ['living-shadow', 'living-mote', 'living-beam']) {
    const frames = css.match(new RegExp(`@keyframes ${name}\\s*\\{([\\s\\S]*?\\n)\\}`))?.[1];
    assert.ok(frames, `${name} is defined`);
    const properties = [...frames.matchAll(/([\w-]+)\s*:/g)].map(m => m[1]);
    assert.deepEqual(
      [...new Set(properties)].filter(p => p !== 'transform' && p !== 'opacity'),
      [],
      name,
    );
    assert.doesNotMatch(frames, /var\(/, `${name} reads no custom property`);
  }
  const rules = [...css.matchAll(/([^{}]*\.living-[\w-]+[^{}]*)\{([^{}]*)\}/g)];
  for (const [, selector, body] of rules)
    if (/animation\s*:/.test(body))
      assert.doesNotMatch(body, /filter\s*:/, `${selector.trim()} moves without a filter`);
  // Clouds' shadows only on a clear day, and none at night or in the rain.
  assert.match(
    css,
    /\.yard:is\(\.period-night, \.period-evening, :not\(\.weather-clear\)\) \.living-shadows\s*\{[^}]*display:\s*none/,
  );
});

// The room's light and dust are yard pixels: placed for the old size, a larger window left them
// where the window used to be until the next repaint.
test("a resized window places the room's light and dust again", async () => {
  // Every new frame runs the whole refit (tests/reframe.test.mjs).
  const app = await readFile('src/app.js', 'utf8'),
    from = app.indexOf('function refit()');
  assert.ok(app.slice(from, app.indexOf('\n}\n', from)).includes('renderLiving();'));
  const small = livingPlan('workshop', 1180, 850),
    large = livingPlan('workshop', 1800, 1100);
  assert.notDeepEqual(large.beams, small.beams, 'the light follows the window');
  for (const m of large.motes) assert.ok(m.x >= 0 && m.x <= 1800 && m.y >= 0 && m.y <= 1100);
  assert.deepEqual(livingPlan('workshop', 1800, 1100), large, 'the same yard always gets the same');
});
