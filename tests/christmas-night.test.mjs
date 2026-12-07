// On a snowy winter evening or night, whatever the date, the little Christmas tree grows into the
// grand tree; it goes back when the snow stops and grows again when the night comes together again
// (src/yard/christmas-night.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import './support/content.mjs';

globalThis.playPets = {
  moveDecor: async () => ({ ok: true, data: null }),
  hideDecor: async () => ({ ok: true, data: null }),
  putAway: async () => ({ ok: true, data: null }),
};
const { element: domElement } = await import('./support/dom.mjs');
const { views } = await import('../src/core/state.js');
const { t } = await import('../src/core/i18n.js');
const { reduced } = await import('../src/core/sprites.js');
const { markFresh } = await import('../src/yard/decor.js');
const { fieldToYard, petHeight } = await import('../src/yard/field.js');
const { scene } = await import('../src/yard/world.js');
const { callSleigh, christmasNight, christmasNightCheck, nightOf, setupChristmasNight, sleighReady } =
  await import('../src/yard/christmas-night.js');
const { drawYard } = await import('./support/yard.mjs');

// December 24 at nine in the evening, local time.
const NOW = new Date(2026, 11, 24, 21).getTime();
const TREE = { id: 'tree', kind: 'xmas_tree', x: 0.5, y: 0.5 };
const ART = ['decor/xmas_tree.svg', 'decor/xmas_tree_grand.svg', 'decor/sleigh.svg'];

const NIGHT = { world: 'woodland', event: 'lights', season: 'winter', period: 'night', weather: 'snow' };
// What the yard tells the desktop about its night look (decorNight), in order.
const told = [];
globalThis.playPets.decorNight = async kinds => {
  told.push(kinds);
  return { ok: true, data: null };
};

async function yard(ctx, { decor = [TREE], seen, before, now = NOW, pets, press } = {}) {
  const parts = await drawYard(ctx, {
    now,
    scene: NIGHT,
    art: ART,
    garden: { decor },
    pets,
    press,
    drawn: christmasNightCheck,
    setup: () => setupChristmasNight(seen ? { seen } : undefined),
    before,
  });
  const tree = () => parts.shown().find(b => b.dataset.kind === 'xmas_tree');
  return { ...parts, tree };
}
const layers = button => button.children.filter(c => typeof c === 'object' && c.classList.contains('xmas-night'));
const has = (button, name) => button.classList.contains(name);

test('Christmas night needs a winter yard, evening or night, snow and the tree, on any date', () => {
  const at = (y, m, d, h) => new Date(y, m - 1, d, h);
  const night = { world: 'woodland', season: 'winter', period: 'night', weather: 'snow' };
  const tree = [{ kind: 'xmas_tree' }];
  assert.equal(christmasNight(night, tree, at(2026, 12, 24, 21)), true);
  assert.equal(christmasNight({ ...night, period: 'evening' }, tree, at(2026, 12, 24, 18)), true);
  assert.equal(christmasNight({ ...night, period: 'day' }, tree, at(2026, 12, 24, 13)), false);
  assert.equal(christmasNight({ ...night, weather: 'clear' }, tree, at(2026, 12, 24, 21)), false);
  assert.equal(
    christmasNight({ ...night, season: 'autumn' }, tree, at(2026, 12, 24, 21)),
    false,
    'no snow play in a kept season',
  );
  assert.equal(
    christmasNight({ ...night, world: 'workshop' }, tree, at(2026, 12, 24, 21)),
    false,
    'the garden workshop has no seasonal effects',
  );
  assert.equal(christmasNight(night, tree, at(2027, 1, 3, 21)), true, 'the lights are over, the winter night is not');
  assert.equal(christmasNight(night, tree, at(2026, 7, 15, 21)), true, 'a snowy winter night picked in July');
  assert.equal(christmasNight(night, [{ kind: 'santa' }], at(2026, 12, 24, 21)), false);
  assert.equal(nightOf(at(2026, 12, 24, 21)), '2026-12-24');
  assert.equal(nightOf(new Date(2026, 11, 25, 4, 59)), '2026-12-24');
  assert.equal(nightOf(at(2026, 12, 25, 5)), '2026-12-25');
  assert.equal(nightOf(new Date(2027, 0, 1, 0, 30)), '2026-12-31');
});

test('a snowy December night turns the little tree grand once', async ctx => {
  const { tree, storage } = await yard(ctx);
  assert.ok(has(tree(), 'xmas-grand'));
  assert.ok(has(tree(), 'xmas-rise'));
  assert.equal(storage.getItem('xmas-night'), '2026-12-24');
  assert.equal(tree().title, t('decor.title', { kind: t('decor.kind_xmas_tree_grand') }));
  assert.equal(layers(tree()).length, 1);
  ctx.mock.timers.tick(2600);
  assert.ok(!has(tree(), 'xmas-rise'));
  assert.ok(has(tree(), 'xmas-grand'));
  christmasNightCheck();
  assert.equal(layers(tree()).length, 1);
  assert.ok(!has(tree(), 'xmas-rise'));
});

test('a restart the same night shows the grand tree without the change', async ctx => {
  const { tree } = await yard(ctx, { before: ({ storage }) => storage.setItem('xmas-night', '2026-12-24') });
  assert.ok(has(tree(), 'xmas-grand'));
  assert.ok(!has(tree(), 'xmas-rise'));
});

test('when the snow stops the tree goes back, and snow again the same night grows it again', async ctx => {
  const { tree } = await yard(ctx);
  ctx.mock.timers.tick(2600);
  scene.weather = 'clear';
  christmasNightCheck();
  assert.ok(!has(tree(), 'xmas-grand'));
  assert.equal(tree().title, t('decor.title', { kind: t('decor.kind_xmas_tree') }));
  scene.weather = 'snow';
  christmasNightCheck();
  assert.ok(has(tree(), 'xmas-grand'));
  assert.ok(has(tree(), 'xmas-rise'), 'the night called up again is seen growing again');
});

test('a night that comes together after a restart grows the tree, though it grew earlier that night', async ctx => {
  const { tree } = await yard(ctx, {
    before: ({ storage }) => {
      storage.setItem('xmas-night', '2026-12-24');
      scene.weather = 'clear';
    },
  });
  assert.ok(!has(tree(), 'xmas-grand'));
  scene.weather = 'snow';
  christmasNightCheck();
  assert.ok(has(tree(), 'xmas-rise'));
});

test('a snowy winter night picked in July grows the tree too', async ctx => {
  const { tree, storage } = await yard(ctx, { now: new Date(2026, 6, 15, 21).getTime() });
  assert.ok(has(tree(), 'xmas-rise'));
  assert.equal(storage.getItem('xmas-night'), '2026-07-15');
});

test('the next evening plays it again', async ctx => {
  const { tree, storage } = await yard(ctx);
  ctx.mock.timers.tick(2600);
  scene.period = 'day';
  christmasNightCheck();
  assert.ok(!has(tree(), 'xmas-grand'));
  ctx.mock.timers.setTime(new Date(2026, 11, 25, 18).getTime());
  scene.period = 'evening';
  christmasNightCheck();
  assert.ok(has(tree(), 'xmas-rise'));
  assert.equal(storage.getItem('xmas-night'), '2026-12-25');
});

test('nothing plays while the yard cannot be seen; it plays when it is seen', async ctx => {
  const { tree, storage, document } = await yard(ctx, {
    before: ({ document }) => {
      document.hidden = true;
    },
  });
  assert.ok(!has(tree(), 'xmas-grand'));
  assert.equal(storage.getItem('xmas-night'), null);
  document.hidden = false;
  document.dispatch('visibilitychange');
  assert.ok(has(tree(), 'xmas-rise'));
});

test('nothing plays while the window is hidden by the app', async ctx => {
  const { tree, storage } = await yard(ctx, { seen: () => false });
  assert.ok(!has(tree(), 'xmas-grand'));
  assert.equal(storage.getItem('xmas-night'), null);
});

test('the yard tells the desktop when the tree stands grand, seen or not, once per change', async ctx => {
  told.length = 0;
  let shown = false;
  await yard(ctx, { seen: () => shown });
  // The empty yard drawn first says no; the yard with the tree, yes.
  assert.deepEqual(told, [[], ['xmas_tree']], 'the desktop is not hidden with the window');
  christmasNightCheck();
  shown = true;
  christmasNightCheck();
  assert.equal(told.length, 2, 'the same look is not sent twice');
  scene.weather = 'clear';
  christmasNightCheck();
  assert.deepEqual(told.at(-1), []);
});

// Two friends beside the tree's foot and one far off, on an 800 px yard with the tree at x 0.5.
function friends(version = 2) {
  const foot = fieldToYard(TREE),
    py = foot.y - petHeight({ size: 96 }) + 6;
  const view = (id, px) => ({
    pet: { id, size: 96 },
    asset: { version },
    x: 0,
    y: 0,
    px,
    py,
    look: null,
    pose: 'idle',
    until: 0,
  });
  views.set('near', view('near', 360));
  views.set('far', view('far', 20));
  return { near: views.get('near'), far: views.get('far') };
}

test('with reduced motion the change is a crossfade and no friend moves', async ctx => {
  let near;
  const { tree } = await yard(ctx, {
    before: () => {
      reduced.matches = true;
      ({ near } = friends());
    },
  });
  assert.ok(has(tree(), 'xmas-grand'));
  assert.ok(!has(tree(), 'xmas-rise'));
  assert.equal(near.look, null);
  assert.equal(near.pose, 'idle');
});

test('nearby friends look up at the star, a far one does not', async ctx => {
  let near, far;
  await yard(ctx, {
    before: () => {
      ({ near, far } = friends());
    },
  });
  assert.ok(near.look && near.look.y < 0, 'the near one looks up');
  assert.equal(far.look, null);
  ctx.mock.timers.tick(2400);
  assert.equal(near.look, null);
});

test('a nearby friend with no look rows waves instead', async ctx => {
  let near;
  await yard(ctx, {
    before: () => {
      ({ near } = friends(1));
    },
  });
  assert.equal(near.pose, 'wave');
  assert.equal(near.look, null);
});

// Undo, from the notice (props.js removeWithUndo).
const undo = nodes => nodes.get('toast').querySelector('.toast-action').onclick();

test('putting the tree away mid-change leaves nothing behind, and Undo after it brings it back grand', async ctx => {
  const { tree, nodes } = await yard(ctx);
  ctx.mock.timers.tick(1000);
  await tree().dispatch('keydown', { key: 'Delete', preventDefault() {} });
  assert.ok(!has(tree(), 'xmas-grand'));
  assert.ok(!has(tree(), 'xmas-rise'));
  assert.doesNotThrow(() => ctx.mock.timers.tick(2000));
  undo(nodes);
  assert.equal(tree().hidden, false);
  assert.ok(has(tree(), 'xmas-grand'));
  assert.ok(!has(tree(), 'xmas-rise'));
});

test('Undo before the change would have ended brings the tree back grand, and the old end changes nothing', async ctx => {
  const { tree, nodes } = await yard(ctx);
  ctx.mock.timers.tick(1000);
  await tree().dispatch('keydown', { key: 'Delete', preventDefault() {} });
  assert.ok(!has(tree(), 'xmas-grand'));
  assert.ok(!has(tree(), 'xmas-rise'));
  ctx.mock.timers.tick(500);
  undo(nodes);
  assert.equal(tree().hidden, false);
  assert.ok(has(tree(), 'xmas-grand'));
  assert.ok(!has(tree(), 'xmas-rise'), 'not the change again');
  const classes = tree().className;
  ctx.mock.timers.tick(1100);
  assert.equal(tree().className, classes, 'the 2.6 s mark passes with nothing to end');
});

const glint = button => layers(button)[0].children.find(c => c.classList.contains('xmas-glint'));
const lit = button => glint(button).classList.contains('glinting');
const bulbs = (await import('../src/yard/catalog.js')).giftKind('xmas_tree').night.bulbs;
const { percent } = await import('../src/core/math.js');
const at = bulb => ({ left: percent(bulb[0]), top: percent(bulb[1]) });
const spot = button => ({ left: glint(button).style.left, top: glint(button).style.top });
const TONIGHT = ({ storage }) => storage.setItem('xmas-night', '2026-12-24');

test('a single bulb glints now and then, 10 to 16 seconds apart', async ctx => {
  ctx.mock.method(Math, 'random', () => 0);
  const { tree } = await yard(ctx, { before: TONIGHT });
  const { timers } = ctx.mock;

  timers.tick(9_999);
  assert.ok(!lit(tree()));
  timers.tick(1);
  assert.ok(lit(tree()));
  assert.deepEqual(spot(tree()), at(bulbs[0]));
  timers.tick(800);
  assert.ok(!lit(tree()));
  timers.tick(9_200);
  assert.ok(lit(tree()));
  assert.deepEqual(spot(tree()), at(bulbs[1]));
});

const glints = button => layers(button)[0].children.filter(c => c.classList?.contains('xmas-glint'));
const spotOf = node => ({ left: node.style.left, top: node.style.top });

test('two more bulbs follow a glint a moment apart, each a different bulb, and the star breathes with them', async ctx => {
  ctx.mock.method(Math, 'random', () => 0);
  const { tree } = await yard(ctx, { before: TONIGHT });
  const { timers } = ctx.mock,
    [first, second, third] = glints(tree()),
    star = () => layers(tree())[0].classList.contains('shimmer');
  assert.ok(third, 'three glints on the tree');
  timers.tick(10_000);
  assert.ok(first.classList.contains('glinting') && !second.classList.contains('glinting'));
  assert.ok(star(), 'the star breathes with the run');
  timers.tick(350);
  assert.ok(second.classList.contains('glinting'));
  timers.tick(350);
  assert.ok(third.classList.contains('glinting'));
  const spots = [first, second, third].map(spotOf).map(JSON.stringify);
  assert.equal(new Set(spots).size, 3, spots.join(' '));
  timers.tick(800);
  assert.ok(
    glints(tree()).every(g => !g.classList.contains('glinting')),
    'all out again',
  );
  assert.ok(!star());
});

test('a glint run stops at once with the night', async ctx => {
  ctx.mock.method(Math, 'random', () => 0);
  const { tree } = await yard(ctx, { before: TONIGHT });
  ctx.mock.timers.tick(10_400);
  const button = tree();
  scene.weather = 'clear';
  christmasNightCheck();
  assert.ok(glints(button).every(g => !g.classList.contains('glinting')));
  assert.ok(!layers(button)[0].classList.contains('shimmer'));
  ctx.mock.timers.tick(5_000);
  assert.ok(
    glints(button).every(g => !g.classList.contains('glinting')),
    'no later bulb of the run',
  );
});

test('as the tree grows, rays open from its star and sparkles climb with the light', async ctx => {
  const { tree } = await yard(ctx);
  const layer = layers(tree())[0],
    named = name => layer.children.find(c => c.classList?.contains(name));
  assert.ok(named('xmas-rays'));
  const climb = named('xmas-climb');
  assert.ok(climb && climb.children.length >= 5);
  const worn = uncommented(await readFile('src/styles/worn.css', 'utf8'));
  for (const name of ['xmas-rays-open', 'xmas-climb'])
    assert.ok(
      new RegExp(`\\.xmas-rise[^{]*\\{[^}]*animation:[^;]*\\b${name}\\b`).test(worn),
      `${name} plays with the change`,
    );
});

test('the lit tree stands in a warm halo, its bulbs twinkle in warm colours and gold flecks drift round it', async ctx => {
  const { tree } = await yard(ctx, { before: TONIGHT });
  const layer = layers(tree())[0],
    named = name => layer.children.find(c => c.classList?.contains(name));
  const halo = named('xmas-halo');
  assert.ok(halo);
  assert.ok(layer.children.indexOf(halo) < layer.children.indexOf(named('xmas-reveal')), 'behind the tree');
  const lights = named('xmas-lights');
  assert.ok(lights && lights.children.length >= 3, 'groups that twinkle in turn, several bulbs at once');
  const lit = lights.children.map(g => (g.style.backgroundImage.match(/radial-gradient/g) || []).length);
  assert.equal(
    lit.reduce((a, b) => a + b, 0),
    bulbs.length,
    'every bulb, once',
  );
  assert.ok(
    new Set(lights.children.map(g => g.style.backgroundImage.match(/#[0-9a-f]{6}/)[0])).size >= 3,
    'warm colours',
  );
  assert.ok(named('xmas-flecks')?.children.length >= 4);
  // Made once: the next check finds them.
  christmasNightCheck();
  assert.equal(layer.children.filter(c => c.classList?.contains('xmas-lights')).length, 1);
});

test('as the tree grows a warm light blooms round it over the snow and the friends, and is gone after', async ctx => {
  const { tree, nodes } = await yard(ctx);
  const blooms = () => nodes.get('yard').children.filter(c => c.classList?.contains('xmas-bloom') && !c.removed);
  assert.ok(has(tree(), 'xmas-rise'));
  assert.equal(blooms().length, 1);
  const [bloom] = blooms();
  assert.ok(parseFloat(bloom.style.width) > 0 && bloom.style.left.endsWith('px') && bloom.style.top.endsWith('px'));
  ctx.mock.timers.tick(2_600);
  assert.equal(blooms().length, 0);
});

test('no bloom without the change: a night already seen, or reduced motion', async ctx => {
  const { nodes } = await yard(ctx, {
    before: opts => {
      TONIGHT(opts);
    },
  });
  assert.equal(nodes.get('yard').children.filter(c => c.classList?.contains('xmas-bloom') && !c.removed).length, 0);
});

test('the next glint waits up to 16 seconds', async ctx => {
  ctx.mock.method(Math, 'random', () => 0.999);
  const { tree } = await yard(ctx, { before: TONIGHT });
  ctx.mock.timers.tick(15_900);
  assert.ok(!lit(tree()));
  ctx.mock.timers.tick(100);
  assert.ok(lit(tree()));
});

test('the change ends, then the glints begin', async ctx => {
  ctx.mock.method(Math, 'random', () => 0);
  const { tree } = await yard(ctx);
  ctx.mock.timers.tick(2_600);
  ctx.mock.timers.tick(9_999);
  assert.ok(!lit(tree()));
  ctx.mock.timers.tick(1);
  assert.ok(lit(tree()));
});

// Forty seconds pass and no bulb has glinted.
const quiet = (ctx, button) => {
  ctx.mock.timers.tick(40_000);
  assert.ok(!lit(button));
};
const still = (name, play) => {
  test(`no glints ${name}`, async ctx => {
    ctx.mock.method(Math, 'random', () => 0);
    await play(ctx);
  });
};

still('with reduced motion', async ctx => {
  const { tree } = await yard(ctx, {
    before: opts => {
      TONIGHT(opts);
      reduced.matches = true;
    },
  });
  quiet(ctx, tree());
});
still('while the yard cannot be seen, and a glint 10 s after it can', async ctx => {
  const { tree, document } = await yard(ctx, { before: TONIGHT });
  document.hidden = true;
  ctx.mock.timers.tick(5_000);
  christmasNightCheck();
  quiet(ctx, tree());
  document.hidden = false;
  document.dispatch('visibilitychange');
  ctx.mock.timers.tick(10_000);
  assert.ok(lit(tree()));
});
still('once the app hides the yard after setup', async ctx => {
  let shown = true;
  const { tree } = await yard(ctx, { before: TONIGHT, seen: () => shown });
  shown = false;
  quiet(ctx, tree());
});
still('once the snow stops', async ctx => {
  const { tree } = await yard(ctx, { before: TONIGHT });
  scene.weather = 'clear';
  christmasNightCheck();
  quiet(ctx, tree());
});
still('once the tree is put away', async ctx => {
  const { tree } = await yard(ctx, { before: TONIGHT });
  await tree().dispatch('keydown', { key: 'Delete', preventDefault() {} });
  quiet(ctx, tree());
});

// The sleigh: the grand tree with the baby reindeer and Santa out, on a night (not an evening).
const GUESTS = [
  TREE,
  { id: 'reindeer', kind: 'baby_reindeer', x: 0.35, y: 0.5 },
  { id: 'santa', kind: 'santa', x: 0.65, y: 0.5 },
];
const NO_SANTA = GUESTS.slice(0, 2);
const decorButton = (nodes, kind) =>
  nodes.get('garden-layer').children.find(b => !b.removed && b.dataset.kind === kind);
async function sleighYard(ctx, { decor = GUESTS, before, seen, pets } = {}) {
  ctx.mock.method(Math, 'random', () => 0);
  const parts = await yard(ctx, {
    decor,
    seen,
    pets,
    press: { santa: { take: callSleigh } },
    before: opts => {
      TONIGHT(opts);
      before?.(opts);
    },
  });
  const { nodes, document } = parts;
  return {
    ...parts,
    sleigh: document.getElementById('xmas-sleigh'),
    reindeer: () => decorButton(nodes, 'baby_reindeer'),
    santa: () => decorButton(nodes, 'santa'),
    moon: () => nodes.get('yard').classList.contains('xmas-moon'),
    motes: () =>
      layers(parts.tree())[0].children.filter(
        c => typeof c === 'object' && !c.removed && c.classList.contains('xmas-mote'),
      ),
  };
}
const looking = button => !!button && has(button, 'look-up');

test('the sleigh waits for the moon and for both guests', async ctx => {
  const date = new Date(2026, 11, 24, 21),
    night = { event: 'lights', season: 'winter', period: 'night', weather: 'snow' },
    guests = ['baby_reindeer', 'santa'];
  assert.equal(sleighReady(night, GUESTS, date, guests), true);
  assert.equal(
    sleighReady({ ...night, period: 'evening' }, GUESTS, date, guests),
    false,
    'the sun is up, not the moon',
  );
  assert.equal(sleighReady(night, NO_SANTA, date, guests), false);
  assert.equal(sleighReady({ ...night, weather: 'clear' }, GUESTS, date, guests), false);

  const { sleigh, tree, storage, moon } = await sleighYard(ctx, {
    before: () => {
      scene.period = 'evening';
    },
  });
  assert.ok(has(tree(), 'xmas-grand'), 'the grand tree shows from evening');
  ctx.mock.timers.tick(60_000);
  assert.equal(sleigh.hidden, true);
  assert.equal(storage.getItem('xmas-sleigh'), null, 'no flight was used up');
  assert.ok(!moon());
});

test('the sleigh waits for Santa too', async ctx => {
  const { sleigh, storage, moon } = await sleighYard(ctx, { decor: NO_SANTA });
  ctx.mock.timers.tick(60_000);
  assert.equal(sleigh.hidden, true);
  assert.equal(storage.getItem('xmas-sleigh'), null);
  assert.ok(!moon());
});

test('with the baby reindeer and Santa out, the sleigh crosses the moon once that night', async ctx => {
  const parts = await sleighYard(ctx),
    { sleigh, storage, reindeer, santa, moon, motes } = parts,
    { timers } = ctx.mock;
  timers.tick(999);
  assert.ok(!moon(), 'a beat after the tree stands grand');
  assert.equal(storage.getItem('xmas-sleigh'), null);
  timers.tick(1);
  assert.ok(looking(reindeer()), 'the reindeer looks up first');
  assert.ok(!looking(santa()));
  assert.ok(moon(), 'the moon brightens');
  assert.equal(storage.getItem('xmas-sleigh'), '2026-12-24');
  assert.equal(sleigh.hidden, true);
  timers.tick(400);
  assert.ok(looking(santa()), 'then Santa');
  timers.tick(800);
  assert.ok(!looking(reindeer()));
  assert.equal(sleigh.hidden, false);
  assert.ok(has(sleigh, 'flying'));
  assert.ok(sleigh.innerHTML.includes('#'), 'the sleigh is drawn the first time it flies');
  assert.ok(sleigh.innerHTML.includes('xmas-trail'), 'with a trail of gold dust behind it');
  const dust = () => parts.nodes.get('yard').children.filter(c => c.classList?.contains('xmas-dust') && !c.removed);
  assert.equal(dust().length, 1, 'and dust it lets fall along its way');
  assert.ok(dust()[0].children.length >= 14);
  const waits = dust()[0].children.map(m => parseFloat(m.style.animationDelay));
  assert.deepEqual(
    [...waits].sort((a, b) => a - b),
    waits,
    'from its first stretch to its last',
  );
  assert.ok(waits.at(-1) < 6000);
  timers.tick(6000);
  assert.equal(sleigh.hidden, true);
  assert.ok(!has(sleigh, 'flying'));
  assert.equal(motes().length, 24, 'gold falls from the star');
  assert.deepEqual(
    [0, 1, 2].map(size => motes().filter(m => m.classList.contains(`s${size}`)).length),
    [8, 8, 8],
    'in three sizes',
  );
  timers.tick(4799);
  assert.equal(motes().length, 24, 'the latest, slowest mote is still falling');
  assert.ok(moon());
  timers.tick(1);
  assert.equal(motes().length, 0);
  assert.ok(!moon());
  assert.equal(
    parts.nodes.get('yard').children.filter(c => c.classList?.contains('xmas-dust') && !c.removed).length,
    0,
  );
  for (let n = 0; n < 12; n++) {
    timers.tick(10_000);
    christmasNightCheck();
    assert.equal(sleigh.hidden, true);
    assert.ok(!moon(), 'no second flight');
  }
});

// As it crosses the moon the moon's halo brightens a moment, and once it has passed stars along
// its way twinkle one after another; all of it goes with the flight (feedback, 2026-12-07).
test('the moon glows as the sleigh crosses it, then stars twinkle in turn, and all of it goes', async ctx => {
  const parts = await sleighYard(ctx),
    { timers } = ctx.mock,
    glow = () => parts.nodes.get('yard').children.filter(c => c.classList?.contains('xmas-glow') && !c.removed);
  timers.tick(1000);
  assert.equal(glow().length, 0);
  timers.tick(1200);
  assert.equal(glow().length, 1, 'with the flight');
  const [box] = glow();
  assert.equal(box.children.filter(c => c.classList.contains('xmas-moonglow')).length, 1, 'the halo round the moon');
  const twinkles = box.children.filter(c => c.classList.contains('xmas-star-glint'));
  assert.ok(twinkles.length >= 8);
  const waits = twinkles.map(c => parseFloat(c.style.animationDelay));
  assert.ok(waits[0] >= 6000, 'after the sleigh has passed');
  assert.deepEqual(
    [...waits].sort((a, b) => a - b),
    waits,
    'one after another',
  );
  assert.ok(waits.at(-1) + 1800 <= 6000 + 4800, 'over before the night is given back');
  timers.tick(6000);
  timers.tick(4800);
  assert.equal(glow().length, 0, 'gone with the flight');
});

// The stars are placed in shares of the sleigh's box from the moon. In a narrow window the moon
// stands near the edge and the sleigh keeps its size, so the spread draws in to stay in view; a
// wide yard keeps it as it is.
async function starsAt(ctx, yardWidth, moonX) {
  const parts = await sleighYard(ctx),
    { document, nodes } = parts,
    box = { left: moonX, top: 86, width: 124, height: 64, right: moonX + 124, bottom: 150 },
    none = { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
  nodes.get('yard').getBoundingClientRect = () => ({
    ...none,
    width: yardWidth,
    height: 900,
    right: yardWidth,
    bottom: 900,
  });
  const make = document.createElement;
  document.createElement = tag => {
    const el = make(tag);
    el.getBoundingClientRect = () => ({ ...(el.classList.contains('xmas-glow') ? box : none) });
    return el;
  };
  ctx.mock.timers.tick(1000);
  ctx.mock.timers.tick(1200);
  const [glow] = nodes.get('yard').children.filter(c => c.classList?.contains('xmas-glow') && !c.removed);
  return glow.children
    .filter(c => c.classList.contains('xmas-star-glint'))
    .map(c => moonX + (parseFloat(c.style.left) / 100) * box.width);
}
test('the stars after the sleigh stay inside a narrow yard', async ctx => {
  const xs = await starsAt(ctx, 500, 196);
  assert.ok(xs.length >= 8);
  assert.ok(
    xs.every(x => x >= 0.14 * 124 && x <= 500 - 0.14 * 124),
    xs.map(Math.round).join(),
  );
});
test('a wide yard keeps the whole spread of the stars', async ctx => {
  const xs = await starsAt(ctx, 1400, 560);
  assert.ok(Math.min(...xs) <= 560 - 2.5 * 124, xs.map(Math.round).join());
  assert.ok(Math.max(...xs) >= 560 + 1.4 * 124, xs.map(Math.round).join());
});

test('a restart the same night after the sleigh brings no second one', async ctx => {
  const { sleigh, moon } = await sleighYard(ctx, {
    before: ({ storage }) => storage.setItem('xmas-sleigh', '2026-12-24'),
  });
  for (let n = 0; n < 12; n++) {
    ctx.mock.timers.tick(10_000);
    christmasNightCheck();
    assert.equal(sleigh.hidden, true);
    assert.ok(!moon());
  }
});

test('snow that stops and comes back the same night grows the tree and brings the sleigh again', async ctx => {
  const { moon } = await sleighYard(ctx),
    { timers } = ctx.mock;
  for (const step of [1000, 1200, 6000, 4800]) timers.tick(step);
  assert.ok(!moon(), 'the first flight is over');
  scene.weather = 'clear';
  christmasNightCheck();
  scene.weather = 'snow';
  christmasNightCheck();
  timers.tick(2600);
  timers.tick(999);
  assert.ok(!moon());
  timers.tick(1);
  assert.ok(moon(), 'a second flight for the night called up again');
});

test('with reduced motion the sleigh is a still vignette and no gold falls', async ctx => {
  const { sleigh, reindeer, santa, moon, motes, nodes } = await sleighYard(ctx, {
    before: () => {
      reduced.matches = true;
    },
  });
  ctx.mock.timers.tick(1000);
  assert.equal(sleigh.hidden, false);
  assert.ok(has(sleigh, 'still'));
  assert.ok(!has(sleigh, 'flying'));
  assert.equal(nodes.get('yard').children.filter(c => c.classList?.contains('xmas-dust')).length, 0, 'no dust');
  assert.equal(nodes.get('yard').children.filter(c => c.classList?.contains('xmas-glow')).length, 0, 'no glow');
  assert.ok(moon());
  assert.ok(!looking(reindeer()) && !looking(santa()));
  for (let n = 0; n < 30; n++) {
    ctx.mock.timers.tick(100);
    assert.equal(motes().length, 0);
    assert.ok(!looking(reindeer()) && !looking(santa()));
  }
  assert.equal(sleigh.hidden, true);
  assert.ok(!has(sleigh, 'still'));
  assert.ok(!moon());
  ctx.mock.timers.tick(20_000);
  assert.equal(motes().length, 0);
});

// Nothing of the sleigh is left, and the timers still to come change nothing.
function allGone(ctx, { sleigh, reindeer, santa, moon, tree, nodes }) {
  const gone = () => {
    assert.equal(nodes.get('yard').children.filter(c => c.classList?.contains('xmas-dust') && !c.removed).length, 0);
    assert.equal(sleigh.hidden, true);
    assert.ok(!has(sleigh, 'flying'));
    assert.ok(!moon());
    assert.ok(!looking(reindeer()) && !looking(santa()));
    const layer = layers(tree())[0];
    assert.equal(
      layer.children.filter(c => typeof c === 'object' && !c.removed && c.classList.contains('xmas-mote')).length,
      0,
    );
  };
  gone();
  for (let n = 0; n < 10; n++) {
    ctx.mock.timers.tick(1_000);
    gone();
  }
}

test('if the night ends during the sleigh, everything goes', async ctx => {
  const parts = await sleighYard(ctx);
  // A tick starts the timers set during it from its end, so the crossing's own steps wait for the next.
  ctx.mock.timers.tick(1000);
  ctx.mock.timers.tick(1_500);
  assert.ok(has(parts.sleigh, 'flying'));
  scene.weather = 'clear';
  christmasNightCheck();
  allGone(ctx, parts);
});

test('if Santa is put away while the reindeer looks up, everything goes', async ctx => {
  const parts = await sleighYard(ctx);
  ctx.mock.timers.tick(1000);
  ctx.mock.timers.tick(100);
  assert.ok(looking(parts.reindeer()));
  await parts.santa().dispatch('keydown', { key: 'Delete', preventDefault() {} });
  allGone(ctx, parts);
});

test('the app hiding the window during the sleigh ends it (app.js checks on every window event)', async ctx => {
  let shown = true;
  const parts = await sleighYard(ctx, { seen: () => shown });
  ctx.mock.timers.tick(1000);
  ctx.mock.timers.tick(1_500);
  assert.ok(has(parts.sleigh, 'flying'));
  shown = false;
  christmasNightCheck();
  allGone(ctx, parts);
});

test('the yard going out of sight ends a sleigh still to come, and it comes when the yard is seen', async ctx => {
  const { sleigh, document, moon } = await sleighYard(ctx);
  ctx.mock.timers.tick(500);
  document.hidden = true;
  christmasNightCheck();
  ctx.mock.timers.tick(30_000);
  assert.ok(!moon());
  document.hidden = false;
  document.dispatch('visibilitychange');
  ctx.mock.timers.tick(1000);
  ctx.mock.timers.tick(1_200);
  assert.ok(has(sleigh, 'flying'));
});

test('hiding the window during the look-up gives the night back; hiding it mid-flight does not', async ctx => {
  const early = await sleighYard(ctx);
  ctx.mock.timers.tick(1_500);
  assert.ok(early.moon());
  early.document.hidden = true;
  christmasNightCheck();
  assert.equal(early.storage.getItem('xmas-sleigh'), null, 'the sleigh had not appeared');
  early.document.hidden = false;
  early.document.dispatch('visibilitychange');
  ctx.mock.timers.tick(1000);
  ctx.mock.timers.tick(1_200);
  assert.ok(has(early.sleigh, 'flying'), 'it flies later that night');
  ctx.mock.timers.tick(5_000);
  early.document.hidden = true;
  christmasNightCheck();
  assert.equal(early.storage.getItem('xmas-sleigh'), '2026-12-24', 'a seen sleigh uses the night up');
  early.document.hidden = false;
  early.document.dispatch('visibilitychange');
  ctx.mock.timers.tick(120_000);
  assert.ok(!early.moon(), 'no second flight');
});

// Feedback (2026-12-07): the sleigh came 20 to 60 s after the tree, too long to wait for, and could
// not be called again. It comes a beat after the tree, and a press on Santa calls it any time
// Christmas night stands, as often as wanted; Santa is pressed, as the tree's press decorates it.
test('a press on Santa calls the sleigh again, as often as wanted, and only on Christmas night', async ctx => {
  const { sleigh, moon, santa, storage } = await sleighYard(ctx),
    { timers } = ctx.mock;
  for (const step of [1000, 1200, 6000, 4800]) timers.tick(step);
  assert.ok(!moon(), 'the first flight is over');
  for (let n = 0; n < 2; n++) {
    const enter = { key: 'Enter', preventDefault() {} };
    await santa().dispatch('keydown', enter);
    assert.ok(moon(), `called ${n + 1}`);
    timers.tick(1200);
    assert.ok(has(sleigh, 'flying'));
    timers.tick(6000);
    timers.tick(4800);
    assert.ok(!moon());
  }
  assert.equal(storage.getItem('xmas-sleigh'), '2026-12-24');
  scene.weather = 'clear';
  christmasNightCheck();
  assert.equal(callSleigh(), false, 'no Christmas night, so Santa is pressed as any gift');
  assert.ok(!moon());
});

test('a press on Santa while the sleigh flies takes the press and starts nothing more', async ctx => {
  const { moon, sleigh } = await sleighYard(ctx),
    { timers } = ctx.mock;
  timers.tick(1000);
  timers.tick(1200);
  assert.ok(has(sleigh, 'flying'));
  assert.equal(callSleigh(), true);
  timers.tick(6000);
  timers.tick(4800);
  assert.ok(!moon(), 'one flight, not two');
});

// The tree still growing: the sleigh is on its way a beat after, so the press is taken (a gift's
// press would bounce Santa) and starts nothing more.
test('a press on Santa while the tree grows takes the press, and the one sleigh follows', async ctx => {
  const { moon, sleigh, tree } = await sleighYard(ctx, { before: ({ storage }) => storage.removeItem('xmas-night') }),
    { timers } = ctx.mock;
  assert.ok(has(tree(), 'xmas-rise'));
  assert.equal(callSleigh(), true);
  assert.ok(!moon(), 'nothing starts during the change');
  timers.tick(2600);
  timers.tick(1000);
  timers.tick(1200);
  assert.ok(has(sleigh, 'flying'));
  timers.tick(6000);
  timers.tick(4800);
  assert.ok(!moon(), 'one flight');
});

// A called sleigh stopped before it showed gives back only what the call took: the night's own
// flight had already been seen, so it does not come again by itself.
test('a called sleigh stopped before it shows leaves the night used up', async ctx => {
  const { moon, document, storage } = await sleighYard(ctx),
    { timers } = ctx.mock;
  for (const step of [1000, 1200, 6000, 4800]) timers.tick(step);
  assert.equal(callSleigh(), true);
  assert.ok(moon());
  document.hidden = true;
  christmasNightCheck();
  assert.equal(storage.getItem('xmas-sleigh'), '2026-12-24');
  document.hidden = false;
  document.dispatch('visibilitychange');
  timers.tick(120_000);
  assert.ok(!moon(), 'no flight by itself');
});

// After it passes, the friends out wave at it, one of them says so, and Santa waves back.
test('when the sleigh has passed, friends wave, one says so, and Santa waves', async ctx => {
  let v;
  const parts = await sleighYard(ctx, {
      before: () => {
        ({ near: v } = friends());
        v.bubble = domElement('div');
      },
    }),
    { timers } = ctx.mock;
  timers.tick(1000);
  timers.tick(1200);
  timers.tick(6000);
  assert.equal(v.pose, 'wave');
  assert.ok(v.bubble.textContent.length > 0, 'one of them says so');
  assert.ok(has(parts.santa(), 'waving'), 'Santa waves back');
  timers.tick(4800);
  assert.ok(!has(parts.santa(), 'waving'));
});

test('the pop of a tree that arrived this session is over before the change ends', async ctx => {
  const { tree } = await yard(ctx, { before: () => markFresh('tree') });
  assert.ok(has(tree(), 'xmas-rise'));
  ctx.mock.timers.tick(2_600);
  assert.ok(!has(tree(), 'xmas-rise'));
  assert.ok(!has(tree(), 'arrive'), 'the small tree must not pop again over the grand one');
});

const uncommented = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
// The body of each block that opens at `{` after a matching head, braces balanced.
function blocks(css, head) {
  const found = [];
  for (const match of css.matchAll(head)) {
    let depth = 0,
      at = css.indexOf('{', match.index);
    const start = at;
    do {
      if (css[at] === '{') depth++;
      else if (css[at] === '}') depth--;
      at++;
    } while (depth && at < css.length);
    found.push({ head: match[0], body: css.slice(start + 1, at - 1) });
  }
  return found;
}

// Feedback (2026-11-30): at night the pool at the tree's foot ended in a straight line below it.
// The halo's box reached only a tenth of the tree below the foot, and the pool's ellipse ran past it.
test("the halo's pool of light fades out on every side, centred on the tree's foot", async () => {
  const garden = uncommented(await readFile('src/styles/garden.css', 'utf8'));
  const [{ body }] = blocks(garden, /^\.xmas-halo\s*(?=\{)/gm);
  const num = name => Number(body.match(new RegExp(`(?:^|[\\s;])${name}:\\s*(-?[\\d.]+)%`))[1]);
  const bottom = num('bottom'),
    height = num('height');
  const ellipses = [...body.matchAll(/ellipse ([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%/g)].map(m =>
    m.slice(1).map(Number),
  );
  assert.equal(ellipses.length, 2, 'the pool and the glow');
  for (const [rx, ry, x, y] of ellipses) {
    assert.ok(x - rx >= 0 && x + rx <= 100, 'inside the box across');
    assert.ok(y - ry >= 0 && y + ry <= 100, `inside the box up and down: ${y} ± ${ry}`);
  }
  // The pool is the lower one; its centre, in the tree's heights above the foot.
  const [, , , y] = ellipses.reduce((a, b) => (b[3] > a[3] ? b : a));
  const above = bottom + height * (1 - y / 100);
  assert.ok(Math.abs(above) <= 2, `the pool sits ${above}% of the tree above its foot`);
});

test('the keyframes move only transform and opacity and read no variables, and only the lit tree in the yard loops, slowly', async () => {
  const garden = uncommented(await readFile('src/styles/garden.css', 'utf8'));
  const worn = uncommented(await readFile('src/styles/worn.css', 'utf8'));
  const scenery = uncommented(await readFile('src/styles/scenery.css', 'utf8'));
  const drawn = blocks(worn, /@keyframes\s+xmas-[\w-]+/g).map(b => b.head.split(/\s+/)[1]);
  for (const name of ['xmas-small-out', 'xmas-reveal-in', 'xmas-star-swell'])
    assert.ok(drawn.includes(name), `worn.css draws the change for the yard and the desktop: ${name}`);
  assert.ok(readFileSync('src/overlay.html', 'utf8').includes('styles/worn.css'), 'the desktop loads it');
  for (const css of [garden, worn, scenery]) {
    for (const { head, body } of blocks(css, /@keyframes\s+xmas-[\w-]+/g)) {
      assert.ok(!body.includes('var('), `${head} reads no variable`);
      for (const [, property] of body.matchAll(/([\w-]+)\s*:/g))
        assert.ok(['transform', 'opacity'].includes(property), `${head} moves ${property}`);
    }
    for (const { head, body } of blocks(css, /(?<=^|[{}])[^{}@]*xmas[^{}]*(?=\{)/g)) {
      if (!/\binfinite\b/.test(body)) continue;
      // Only the tree standing lit in the yard breathes and twinkles for as long as the night
      // lasts, slowly: never the change, never the desktop (worn.css), never faster than 3 s.
      assert.ok(css === garden, `${head.trim()} loops only in the yard`);
      assert.match(head, /\.xmas-grand:not\(\.xmas-rise\)/, `${head.trim()} loops only while it stands lit`);
      for (const [, seconds] of body.matchAll(/([\d.]+)s\b[^;]*\binfinite\b/g))
        assert.ok(Number(seconds) >= 3, `${head.trim()} is slow: ${seconds}s`);
    }
  }
  assert.match(
    garden,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.xmas-flecks[^{]*\{\s*display:\s*none/,
    'with reduced motion no flecks drift',
  );
});

// A friend behind the grand tree covers it by the grand drawing, not by the little tree's button:
// a mask there cut the grand tree to the little one's box (the report: a tree caught in a frame).
test('a friend behind the grand tree opens a window in the grand drawing, which stays whole', async ctx => {
  const { friendAt, friendGone } = await import('../src/yard/veil.js');
  const { element } = await import('./support/dom.mjs');
  const { tree } = await yard(ctx, { before: () => (reduced.matches = true) });
  const button = tree();
  assert.ok(has(button, 'xmas-grand'));
  const box = {
    w: parseFloat(button.style.width),
    h: parseFloat(button.style.height),
    x: parseFloat(button.style.transform.match(/translate\(([-\d.]+)px/)[1]),
    y: parseFloat(button.style.transform.match(/,([-\d.]+)px\)/)[1]),
  };
  // Behind the tree, high up: above the little tree's box, within the grand one's.
  const v = {
    pet: { id: 'behind', size: 40 },
    button: element(),
    px: box.x + box.w / 2 - 20,
    py: box.y - 60,
    z: 0,
  };
  ctx.after(() => friendGone('behind'));
  friendAt(v);
  assert.ok(has(button, 'veiled'), 'the grand tree covers it');
  const y = parseFloat(button.style['--veil-y'] ?? button.style.getPropertyValue?.('--veil-y'));
  assert.ok(y > 0, `the window is measured from the grand drawing's corner, above the button (${y})`);
  const worn = (await readFile('src/styles/worn.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  assert.match(worn, /\.decor\.xmas-grand\.veiled \{ -webkit-mask-image: none; mask-image: none; \}/);
  assert.match(
    worn,
    /\.decor\.xmas-grand\.veiled \.xmas-art \{[^}]*mask-image: radial-gradient\( ellipse var\(--veil-rx\)/,
  );
});
