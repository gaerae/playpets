// The yard's content (src/content/, src/art/): everything it names is there, so adding a kind, a
// drawing or a layer is a change to these files and a test says what is missing.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { LIMITS } from '../src/core/limits.js';
import { STRINGS } from '../src/core/strings.js';
import { PAINTER_NAMES, THING_KINDS } from '../src/yard/backdrop.js';
import {
  ALBUM_BOOKS,
  artOf,
  eventGifts,
  giftKind,
  nameKey,
  SHOOTS,
  shootKind,
  TRACKS,
  trailArt,
} from '../src/yard/catalog.js';
import { SHOWN } from '../src/yard/decor-shown.js';
import { EFFECT_NAMES } from '../src/yard/effects.js';
import { GIFT_SCALE } from '../src/yard/find-out.js';
import { readPalette } from '../src/yard/palette.js';
import { MOMENT_KINDS } from '../src/yard/tree-moment-rules.js';
import { catalog, events, yard } from './support/content.mjs';

const LANGUAGES = Object.keys(STRINGS);

test('every kind in every album book has its name, and every gift its lines, in every language', () => {
  const keys = [
    ...ALBUM_BOOKS.flatMap(book => catalog[book].map(kind => nameKey(book, kind.id))),
    ...catalog.gifts.map(g => `decor.visit_${g.id}`),
    // A find out is named for the find; its visit lines are its own.
    ...catalog.findsOut.map(d => `decor.visit_${d.id}`),
    ...catalog.garden.stages.map(s => `garden.stage_${s.name}`),
  ];
  for (const lang of LANGUAGES) for (const key of keys) assert.ok(STRINGS[lang][key], `${lang}: ${key}`);
});

// The backend reads the weights of flowers, gifts, bugs, trees, keepsakes and shoots as whole
// numbers (pets/content.rs), so a fraction there would stop the catalogue loading at all.
test('the weights the backend reads are whole numbers', () => {
  for (const book of ['flowers', 'gifts', 'bugs', 'trees', 'treasures', 'shoots'])
    for (const kind of catalog[book])
      assert.ok(kind.weight === undefined || Number.isInteger(kind.weight), `${book}: ${kind.id} ${kind.weight}`);
});

test('the spring shoots are spring kinds with their drawings', () => {
  assert.ok(catalog.shoots.length > 0);
  for (const s of catalog.shoots) {
    assert.equal(s.season, 'spring', s.id);
    assert.equal(s.art, `shoots/${s.id}.svg`);
    assert.ok(s.size.length === 2 && s.size.every(Number.isFinite), `${s.id}: a size`);
    assert.equal(Math.max(...s.size), 40, `${s.id}: the longer side is 40`);
  }
  assert.deepEqual(SHOOTS, catalog.shoots);
  assert.equal(shootKind('morel').art, 'shoots/morel.svg');
  assert.equal(shootKind('carp'), null);
});

// A tree names its moments (tree-moment-rules.js) as data: a new tree gets one by naming it.
test("every tree's moments are kinds the yard knows, with their drawings and lines in every language", () => {
  const named = catalog.trees.filter(tree => tree.moments);
  assert.deepEqual(
    named.map(tree => [tree.id, tree.moments.map(m => `${m.kind} ${m.season}`)]),
    [
      ['oak', ['harvest autumn']],
      ['persimmon', ['harvest autumn']],
      ['fig', ['harvest summer']],
      ['chestnut', ['harvest autumn']],
      ['red_plum', ['visit winter', 'harvest summer']],
      ['yuzu', ['harvest winter']],
    ],
    'every tree whose art shows fruit drops it in the season the art shows it',
  );
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  // A list of three or four lines a friend says (two or three for a day's first pick).
  const said = (key, least, most) => {
    for (const lang of LANGUAGES) {
      const lines = STRINGS[lang][key];
      assert.ok(
        Array.isArray(lines) && lines.length >= least && lines.length <= most,
        `${lang}: ${key} has ${least} to ${most} lines`,
      );
    }
  };
  for (const { id, moments } of named) {
    assert.ok(Array.isArray(moments) && moments.length > 0, `${id}: a list`);
    assert.equal(new Set(moments.map(m => m.season)).size, moments.length, `${id}: one moment a season`);
    assert.equal(new Set(moments.map(m => m.kind)).size, moments.length, `${id}: one moment of each kind`);
    for (const moment of moments) {
      assert.ok(seasons.includes(moment.season), `${id}: a season`);
      assert.ok(MOMENT_KINDS.includes(moment.kind), `${id}: a kind of moment`);
      for (const weather of moment.weather ?? []) assert.ok(['clear', 'snow'].includes(weather), `${id}: ${weather}`);
      if (moment.kind === 'visit') {
        assert.deepEqual(Object.keys(moment.lines), ['say'], `${id}: a line to say at the tree`);
        said(moment.lines.say, 3, 4);
      } else {
        assert.deepEqual(Object.keys(moment.lines).sort(), ['first', 'pick'], `${id}: a pick line and a first one`);
        said(moment.lines.pick, 3, 4);
        said(moment.lines.first, 2, 3);
        for (const lang of LANGUAGES)
          assert.ok(typeof STRINGS[lang][moment.title] === 'string', `${lang}: ${id}'s fruit has a title`);
        const text = readFileSync(new URL(`../src/art/${moment.art}`, import.meta.url), 'utf8');
        assert.equal(
          text.match(/viewBox="0 0 ([\d.]+ [\d.]+)"/)?.[1],
          moment.size.join(' '),
          `${id}: its size is its drawing's`,
        );
        assert.ok(artOf(catalog, events).includes(moment.art), `${id}: its drawing is loaded`);
      }
    }
  }
});

test('every drawing the catalogue names is an SVG file with a view box, and nothing in it runs', () => {
  for (const path of artOf(catalog, events)) {
    const file = new URL(`../src/art/${path}`, import.meta.url);
    assert.ok(existsSync(file), `src/art/${path}`);
    const text = readFileSync(file, 'utf8');
    assert.match(text, /^<svg[^>]*viewBox="0 0 [\d.]+ [\d.]+"/, `${path}: an svg with a view box from 0 0`);
    assert.doesNotMatch(text, /<script|\son\w+=/i, path);
    for (const [, href] of text.matchAll(/<image[^>]+href="([^"]+)"/g)) {
      assert.match(href, /^art\/[\w/-]+\.webp$/, `${path}: raster art stays local`);
      assert.ok(existsSync(new URL(`../src/${href}`, import.meta.url)), `${path}: ${href} exists`);
    }
  }
});

test('the garden grows in stages that each have a drawing, and flowers in its last', () => {
  const stages = catalog.garden.stages;
  assert.equal(stages[0].minutes, 0);
  for (let i = 1; i < stages.length; i++) assert.ok(stages[i].minutes > stages[i - 1].minutes, 'later and later');
  assert.equal(stages.at(-1).name, 'bloom');
  for (const s of stages.slice(0, -1)) assert.ok(s.art, `${s.name} has a drawing`);
  for (const f of catalog.flowers) assert.ok(f.art && f.colors?.petal, `${f.id}: a drawing and its colours`);
});

test('flower raster specimens resolve locally with transparent isolated atlas crops', () => {
  const sheet = readFileSync(new URL('../assets/art/flowers/specimens.png', import.meta.url));
  assert.equal(sheet.readUInt32BE(16), 1536);
  assert.equal(sheet.readUInt32BE(20), 1024);
  assert.equal(sheet[25], 6, 'RGBA preserves transparent specimen edges');
  for (const flower of catalog.flowers) {
    const svg = readFileSync(new URL(`../src/art/${flower.art}`, import.meta.url), 'utf8');
    // Any painted sheet the app ships, so a new flower can come on a new sheet.
    const sheet = svg.match(/<image[^>]+href="art\/([^"]+)\.webp"/)?.[1];
    assert.ok(sheet && existsSync(new URL(`../src/art/${sheet}.webp`, import.meta.url)), `${flower.id}: ${sheet}`);
    assert.match(svg, /overflow="hidden"/, 'a specimen cannot show its neighboring cell');
  }
});

// The desktop draws a gift by its footprint as the yard does, and the backend reads the same number
// to know where a press on the desktop lands on it, so every gift names it.
test('every gift has a footprint in the shape of its drawing', () => {
  for (const g of catalog.gifts) {
    assert.ok(Array.isArray(g.size) && g.size.length === 2 && g.size.every(n => n > 0), `${g.id}: size`);
    const box = readFileSync(new URL(`../src/art/${g.art}`, import.meta.url), 'utf8').match(/viewBox="([^"]+)"/)[1];
    const [, , w, h] = box.split(/\s+/).map(Number);
    assert.ok(Math.abs(g.size[0] / g.size[1] - w / h) < 0.03 * (w / h), `${g.id}: ${g.size} keeps ${w}×${h}`);
  }
});

test('every effect a gift names exists', () => {
  for (const g of catalog.gifts)
    for (const name of g.effects || []) assert.ok(EFFECT_NAMES.includes(name), `${g.id}: ${name}`);
  for (const g of catalog.gifts) assert.ok(!g.stand || g.stand === 'on', `${g.id}: stand is "on" or left out`);
});

// A gift stands where its drawing ends: its `foot` is the share of its box's height at which the
// lowest drawn pixels are (1 when they are on the box's edge), and its contact shade is centred
// there, as wide as its base. Furniture seen from the side at an angle stands on spread feet
// (`feet`), each a small dark shade of its own, inside the wide soft one under it all. Only what
// is drawn as ground itself (a pond, stepping stones, the petal aisle) has none. Shares of the box,
// measured from the drawings (docs/how-to/add-to-the-yard.md).
const GROUND_ITSELF = new Set(['pond', 'stepping_stones', 'petal_aisle']);
test('every gift that stands on the ground stands on its foot and a shade there', () => {
  const share = (v, lo = 0, hi = 1) => typeof v === 'number' && v > lo && v <= hi;
  for (const g of catalog.gifts) {
    if (GROUND_ITSELF.has(g.id)) {
      assert.ok(!g.shade && !g.feet, `${g.id}: drawn as ground, it needs no shade`);
      continue;
    }
    const foot = g.foot ?? 1;
    assert.ok(share(foot, 0.8), `${g.id}: foot ${g.foot}`);
    assert.ok(Array.isArray(g.shade), `${g.id}: stands on a shade`);
    const [w, h, y, x = 0.5] = g.shade;
    assert.ok(g.shade.length === 3 || (g.shade.length === 4 && share(x, 0.1, 0.9)), `${g.id}: shade x`);
    // The wide shade under spread feet reaches from the front foot to the back ones.
    assert.ok(share(w, 0.2, 1.2) && share(h, 0, g.feet ? 0.4 : 0.3), `${g.id}: shade size`);
    if (!g.feet) {
      assert.ok(Math.abs(y - foot) <= 0.05, `${g.id}: shade at ${y}, foot at ${foot}`);
      continue;
    }
    // The front foot is the lowest point drawn, and every foot stands in the wide shade.
    assert.ok(Array.isArray(g.feet) && g.feet.length >= 2, `${g.id}: feet`);
    assert.ok(Math.abs(Math.max(...g.feet.map(f => f[1])) - foot) <= 0.01, `${g.id}: its front foot is its foot`);
    for (const [fx, fy, fw] of g.feet) {
      assert.ok(share(fx) && share(fy, 0.5) && share(fw, 0, 0.15), `${g.id}: foot ${fx},${fy},${fw}`);
      assert.ok(((fx - x) / (w / 2)) ** 2 + ((fy - y) / (h / 2)) ** 2 <= 1.05, `${g.id}: ${fx},${fy} in its shade`);
    }
  }
  // A flower's stem may end above its box's edge; it stands where its drawing ends.
  for (const f of catalog.flowers) assert.ok(f.foot === undefined || share(f.foot, 0.75), `${f.id}: foot`);
});

// The wedding corner stands by a friend at the same depth: a Medium friend is drawn `friendHeight`
// tall (treasure_out, measured in tests/finds-come-alive.test.mjs) and a gift its size times
// GIFT_SCALE, up to its foot. The arch rises well over a friend; the flower stand, the bench's back
// and the fairy lights' posts are about its height; the candle table is low, its cloth top near a
// friend's waist. The garden ceremony's pieces that came next: the pergola a little over the arch,
// the flower wall about as tall, the chairs' backs below a friend's shoulder (their seats near its
// knee), the dessert table's sweets stand at about its height, the taller lantern at its waist.
const WEDDING = [
  'flower_arch',
  'petal_aisle',
  'ribbon_bench',
  'candle_table',
  'flower_stand',
  'fairy_lights',
  'lace_chairs',
  'garden_lanterns',
  'peony_wall',
  'dessert_table',
  'garden_pergola',
];
test('the wedding decorations stand in proportion to a friend', () => {
  const friend = catalog.findsOut.find(k => k.id === 'treasure_out').friendHeight;
  const tall = id => {
    const g = giftKind(id);
    return (g.size[1] * (g.foot ?? 1) * GIFT_SCALE) / friend;
  };
  const between = (id, lo, hi) => assert.ok(tall(id) >= lo && tall(id) <= hi, `${id} stands ${tall(id)} of a friend`);
  between('flower_arch', 1.3, 1.6);
  between('flower_stand', 0.85, 1.05);
  between('ribbon_bench', 0.85, 1.05);
  between('fairy_lights', 0.85, 1.1);
  between('candle_table', 0.55, 0.75);
  between('garden_pergola', 1.55, 1.85);
  assert.ok(tall('garden_pergola') > tall('flower_arch'), 'the pergola over the arch');
  between('peony_wall', 1.3, 1.6);
  between('lace_chairs', 0.7, 0.9);
  between('dessert_table', 0.85, 1.05);
  between('garden_lanterns', 0.55, 0.75);
  // The runner lies on the grass like the stepping stones; friends stand on it, on the bench and on
  // the pergola's low floor.
  assert.ok(giftKind('petal_aisle').flat);
  for (const id of ['petal_aisle', 'ribbon_bench', 'garden_pergola']) assert.equal(giftKind(id).stand, 'on', id);
  // Every piece holds small lights (bulbs in the arch's flowers and along the bench's back, tea
  // lights along the aisle and on the dessert table, candles on the stand, the table and in the
  // lanterns, the fairy lights' string, bulbs in the chairs' posies, the flower wall's tulle and
  // along the pergola's beam): lit from evening on, a click switches it, and its halo is sized to it
  // rather than a lamp's 230%, so a corner of them is warm at night without a fog over it.
  for (const id of WEDDING) {
    const g = giftKind(id);
    assert.ok(g.effects?.includes('glow'), `${id}: glows`);
    assert.equal(g.poke, 'switch', id);
    assert.equal(g.light?.length, 3, `${id}: names its light and its halo's width`);
    assert.ok(g.light[2] <= 1.6, `${id}: a halo ${g.light[2]} of its width`);
  }
  // Everyday gifts, after every older one, so they come to a yard that has had them all too.
  const everyday = catalog.gifts.filter(g => !g.event && !g.built).map(g => g.id);
  assert.deepEqual(everyday.slice(-WEDDING.length), WEDDING);
});

test('every layer of the scenery names a painter, every thing a kind, and every colour the palette', () => {
  const palette = Object.keys(readPalette(() => ''));
  const tones = c =>
    typeof c === 'string' ? [c] : Object.values(c).flatMap(v => v.filter(x => typeof x !== 'number').flatMap(tones));
  for (const layer of yard.layers) {
    assert.ok(PAINTER_NAMES.includes(layer.paint), `a painter for "${layer.paint}"`);
    for (const name of ['curve', 'along'])
      if (layer[name]) assert.ok(yard.curves[layer[name]], `curve "${layer[name]}"`);
    if (layer.tone) assert.ok(palette.includes(layer.tone), `colour ${layer.tone}`);
    for (const [, c] of layer.stops || [])
      for (const name of tones(c)) assert.ok(palette.includes(name), `colour ${name}`);
    for (const thing of layer.things || []) assert.ok(THING_KINDS.includes(thing.kind), `a thing "${thing.kind}"`);
  }
  assert.ok(yard.curves[yard.lake.under], 'the lake is on a curve there is');
});

test('every seasonal event has its words, its gift in the catalogue as its own, and real looks', () => {
  for (const e of events.events) {
    for (const lang of LANGUAGES)
      for (const key of ['name', 'about', 'lines'])
        assert.ok(STRINGS[lang][`event.${e.id}.${key}`], `${lang}: ${e.id}.${key}`);
    assert.ok(eventGifts(e.id).length, `${e.id} brings a gift`);
    assert.match(e.from, /^\d\d-\d\d$/);
    assert.match(e.to, /^\d\d-\d\d$/);
  }
  assert.ok(!events.events.some(e => 'gift' in e), 'an event’s gifts are the catalogue’s');
  // A kind marked with an event names one there is.
  for (const k of [...catalog.gifts, ...catalog.fish, ...catalog.bugs, ...catalog.flowers])
    if (k.event)
      assert.ok(
        events.events.some(e => e.id === k.event),
        `${k.id}: ${k.event}`,
      );
  // Every look an event names has its rules in the stylesheet.
  const css = readFileSync(new URL('../src/styles/scenery.css', import.meta.url), 'utf8');
  for (const look of events.events.flatMap(e => e.looks || [])) assert.ok(css.includes(`.look-${look}`), look);
  // An event's leaf piles are drawn from its own drawing, loaded with the rest, at a size in its shape.
  for (const e of events.events.filter(e => e.piles)) {
    assert.ok(artOf(catalog, events).includes(e.piles.art), `${e.id}: its piles' drawing is loaded`);
    assert.ok(
      e.piles.size.every(n => n > 0),
      `${e.id}: piles' size`,
    );
  }
  // Only a fish or a bug of an event comes out in the rain, on the ground where it crawls or hops.
  for (const bug of catalog.bugs.filter(b => b.rain)) {
    assert.equal(bug.rain, true, `${bug.id}: rain is a yes`);
    assert.ok(['beetle', 'cricket'].includes(bug.kind), `${bug.id}: on the ground`);
  }
});

test('a gift says how it comes and when it shows', () => {
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  for (const g of catalog.gifts) {
    if (g.built) assert.ok(!g.event, `${g.id}: a built kind has no event`);
    if (g.shown) assert.ok(Object.hasOwn(SHOWN, g.shown), `${g.id}: shown`);
    for (const s of g.seasons || []) assert.ok(SEASONS.includes(s), `${g.id}: ${s}`);
  }
  // Gifts that come and go are the snowman and the winter lights' own.
  assert.ok(catalog.gifts.filter(g => g.shown || g.seasons).length <= 14);
  // The tree, the reindeer and Santa first, as before; then the newer decorations, a big tree last.
  const lights = [
    'xmas_tree',
    'baby_reindeer',
    'santa',
    'ribbon_tree',
    'light_arch',
    'gift_stack',
    'wreath_stand',
    'candy_lamp',
    'retro_tree',
    'gingerbread_house',
    'sundries_cart',
    'ribbon_tree_big',
    'retro_tree_big',
  ];
  assert.deepEqual(eventGifts('lights'), lights);
  assert.deepEqual(
    catalog.gifts.slice(-lights.length).map(g => g.id),
    lights,
  );
  // The little ribbon and retro trees grow on Christmas night into their big trees; no other newer
  // decoration has a night look, and only the Christmas tree takes ornaments.
  const growing = { ribbon_tree: 'ribbon_tree_big', retro_tree: 'retro_tree_big' };
  for (const id of lights.slice(3)) {
    const g = giftKind(id);
    assert.equal(g.shown, 'christmas', id);
    assert.deepEqual(g.seasons, ['winter'], id);
    assert.ok(!g.hooks, `${id}: no ornaments, the Christmas tree's own`);
    assert.equal(g.night?.as, growing[id], `${id}: its night look`);
  }
});

// A lit gift's halo is round its light, which is not always at the top of the middle: a lamp hung
// to one side of its post, a cart's lantern. `light` is that point, as shares of the drawing.
test('a gift that names where its light is is lit, and the light is on its drawing', () => {
  const named = catalog.gifts.filter(g => g.light);
  assert.ok(named.length >= 2);
  for (const g of named) {
    assert.ok(
      g.effects?.some(e => e === 'glow' || e === 'halo'),
      `${g.id}: lit`,
    );
    assert.ok(g.light.length === 2 || g.light.length === 3, g.id);
    assert.ok(
      g.light.slice(0, 2).every(v => v > 0 && v < 1),
      `${g.id}: on the drawing`,
    );
    // A halo's own width, as a share of the gift's: narrower than a lamp's 230%.
    if (g.light.length === 3) assert.ok(g.light[2] > 0 && g.light[2] < 2.3, `${g.id}: halo width`);
  }
  assert.equal(giftKind('fairy_lights').light.length, 3, 'the fairy lights halo along their width');
});

test("a gift's Christmas night names its drawings, its star, its bulbs and its guests", () => {
  const loaded = new Set(artOf(catalog, events));
  const nights = catalog.gifts.filter(g => g.night);
  assert.deepEqual(
    nights.map(g => g.id),
    ['xmas_tree', 'ribbon_tree', 'retro_tree'],
  );
  for (const { id, event, night } of nights) {
    const inside = ([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1;
    assert.ok(inside(night.star), `${id}: star`);
    assert.ok(night.bulbs.length >= 6 && night.bulbs.every(inside), `${id}: bulbs`);
    // A tree that grows into a big gift takes that gift's drawing; the sleigh is the Christmas tree's.
    if (night.as) {
      const big = catalog.gifts.find(g => g.id === night.as);
      assert.equal(big?.event, event, `${id}: grows into a gift of its own event`);
      assert.ok(!night.art && !night.sleigh && !night.guests, `${id}: no drawing or sleigh of its own`);
      continue;
    }
    assert.ok(loaded.has(night.art) && loaded.has(night.sleigh), `${id}: its drawings load`);
    for (const guest of night.guests)
      assert.equal(catalog.gifts.find(g => g.id === guest)?.event, event, `${id}: ${guest}`);
  }
});

test('the Christmas tree has twelve hooks on each drawing, each on a painted bauble or clear of them all', () => {
  const tree = catalog.gifts.find(g => g.id === 'xmas_tree');
  const collection = JSON.parse(readFileSync(new URL('../src/art/collection.json', import.meta.url), 'utf8'));
  const grand = collection.find(r => r.id === 'xmas_tree_grand');
  // A hook and a painted bauble are a ball's centre and width: x and width as shares of the
  // drawing's width, y of its height. Distances are in widths.
  const drawings = [
    [tree, tree.size, 'small'],
    [tree.night, grand.size, 'grand'],
  ];
  for (const [{ hooks, baubles }, [w, h], label] of drawings) {
    const apart = (a, b) => Math.hypot(a[0] - b[0], ((a[1] - b[1]) * h) / w);
    const on = a => baubles.find(b => apart(a, b) <= 0.005);
    assert.equal(hooks.length, LIMITS.ornamentHooks, label);
    assert.ok(baubles.length >= 4, `${label}: its painted baubles are listed`);
    for (const ball of [...hooks, ...baubles]) {
      assert.equal(ball.length, 3, `${label}: ${ball} is a centre and a width`);
      assert.ok(ball[0] > 0 && ball[0] < 1 && ball[1] > 0 && ball[1] < 1, `${label}: ${ball} inside`);
      assert.ok(ball[2] >= 0.05 && ball[2] <= 0.13, `${label}: ${ball} about a painted bauble's size`);
      assert.ok(
        ball.every(v => v === Math.round(v * 1000) / 1000),
        `${label}: three decimals`,
      );
    }
    for (const a of hooks) {
      const under = on(a);
      // A hung ball over a painted one covers it, and is not much larger, so it reads as that
      // bauble in the ornament's tint; one elsewhere leaves a gap to every painted bauble.
      if (under) assert.ok(a[2] >= under[2] + 0.005 && a[2] <= under[2] + 0.02, `${label}: ${a} covers ${under}`);
      else for (const b of baubles) assert.ok(apart(a, b) >= (a[2] + b[2]) / 2 + 0.03, `${label}: ${a} clear of ${b}`);
    }
    hooks.forEach((a, i) =>
      hooks
        .slice(i + 1)
        .forEach(b => assert.ok(apart(a, b) >= (a[2] + b[2]) / 2 + 0.03, `${label}: ${a} and ${b} apart`)),
    );
    if (label === 'small')
      assert.ok(
        baubles.every(b => hooks.some(a => on(a) === b)),
        'small: every painted bauble can be re-tinted',
      );
    if (label === 'grand') {
      assert.ok(hooks.every(on), 'grand: crowded with painted baubles, so each hook takes the place of one');
      for (const a of hooks)
        for (const l of [tree.night.star, ...tree.night.bulbs])
          assert.ok(apart(a, l) >= a[2] / 2, `grand: ${a} leaves the light at ${l} uncovered`);
    }
  }
  // Hook i is about the same place on both drawings: across, and down the run of hooks.
  const down = hooks => {
    const ys = hooks.map(p => p[1]),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    return hooks.map(([x, y]) => [x, (y - top) / (bottom - top)]);
  };
  const small = down(tree.hooks),
    big = down(tree.night.hooks);
  small.forEach((a, i) =>
    assert.ok(Math.hypot(a[0] - big[i][0], a[1] - big[i][1]) <= 0.25, `hook ${i}: ${a} and ${big[i]} close`),
  );
});

test('the snowman has a ball, a stack and three things to wear, all drawn', () => {
  const s = giftKind('snowman');
  assert.equal(s.built, true);
  assert.deepEqual(s.seasons, ['winter']);
  assert.deepEqual(
    s.dress.map(p => p.id),
    ['scarf', 'nose', 'hat'],
    'drawn in this order',
  );
  for (const p of s.dress) assert.ok(p.at.length === 3 && p.at.every(v => v > 0 && v < 1), p.id);
  // A part may be turned a little, never so far it reads as falling off.
  for (const p of s.dress) assert.ok(p.turn === undefined || (p.turn !== 0 && Math.abs(p.turn) <= 15), p.id);
  assert.ok(s.stack.length === 2 && s.stack[0] > 0.5 && s.stack[0] < 1 && s.stack[1] >= 0 && s.stack[1] < 0.3);
  const arts = artOf(catalog);
  for (const art of [s.ball, ...s.dress.map(p => p.art)])
    assert.ok(arts.includes(art) && existsSync(`src/art/${art}`), art);
});

test("every animal's prints, tail, whole drawing and finds are in the catalogue", () => {
  assert.deepEqual(
    TRACKS.map(k => k.id),
    ['hare', 'fox', 'water_deer', 'raccoon_dog', 'squirrel', 'sparrow', 'magpie', 'cat'],
  );
  const art = artOf(catalog, events);
  const treasures = catalog.treasures.map(t => t.id);
  for (const k of TRACKS) {
    for (const path of [k.print, k.tail, k.whole]) {
      assert.ok(art.includes(path), `${k.id}: ${path} is named`);
      assert.ok(existsSync(new URL(`../src/art/${path}`, import.meta.url)), `src/art/${path}`);
    }
    for (const find of k.finds) assert.ok(treasures.includes(find), `${k.id}: ${find} is a treasure`);
    assert.equal(typeof k.gait.group, 'boolean', k.id);
    for (const key of ['step', 'size']) assert.ok(k.gait[key] > 0, `${k.id}: ${key}`);
    assert.ok(k.gait.side >= 0, `${k.id}: side`);
    assert.equal(k.bird, k.id === 'sparrow' || k.id === 'magpie', k.id);
  }
  for (const id of ['bush', 'twigs', 'puff']) assert.ok(trailArt(id), id);
});

// In the yard a firefly is mostly its light, with a small body under it, drawn from a crop of the
// bug alone (`yard`): some album crops keep empty margin, which would shrink the bug in the yard.
test('every firefly has a yard crop of the bug alone, inside its album crop', () => {
  const collection = JSON.parse(readFileSync(new URL('../src/art/collection.json', import.meta.url), 'utf8'));
  for (const bug of catalog.bugs.filter(b => b.kind === 'firefly')) {
    const record = collection.find(r => r.id === bug.id);
    assert.ok(record?.yard?.length === 4, `${bug.id}: a yard crop`);
    const [x, y, w, h] = record.yard,
      [cx, cy, cw, ch] = record.crop;
    assert.ok(x >= cx && y >= cy && x + w <= cx + cw && y + h <= cy + ch, `${bug.id}: inside the album crop`);
    assert.ok(w * h < cw * ch, `${bug.id}: tighter than the album crop`);
  }
  for (const record of collection.filter(r => r.yard))
    assert.ok(catalog.bugs.find(b => b.id === record.id)?.kind === 'firefly', `${record.id}: only fireflies have one`);
});
