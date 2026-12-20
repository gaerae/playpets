// Finds out of the album come alive: a fish's size follows its length, every find answers a poke on
// the desktop in its own way, friends who visit one name it, and sixteen new entries join the album
// (src/yard/find-out.js, src/yard/poke.js; docs/design/2026-11-20-finds-come-alive.md).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodePng } from '../scripts/png-lossless-lib.mjs';
import { catalog } from './support/content.mjs';
import { element, installDom } from './support/dom.mjs';

globalThis.playPets = {};
const { STRINGS, loadStrings } = await import('../src/core/strings.js');
const { list, t } = await import('../src/core/i18n.js');
const { drawHeld, findScale, heldLayers, pokeOf, visitLines } = await import('../src/yard/find-out.js');
const { giftSize } = await import('../src/yard/props.js');
const { poke } = await import('../src/yard/poke.js');

const NEW = {
  flowers: ['lily_of_the_valley', 'peony', 'rose', 'lily', 'marigold', 'japanese_anemone', 'poinsettia', 'amaryllis'],
  trees: ['lilac', 'silk_tree', 'osmanthus', 'holly'],
  treasures: ['heart_locket', 'perfume_bottle', 'pearl_hair_clip', 'shell_mirror'],
};
// The wedding keepsakes joined later (2026-12-07), painted and named the same way; the one dress
// seen from the back became four seen from the front, with a groom's tuxedo (2026-12-08).
const DRESSES = ['wedding_dress', 'pearl_lace_gown', 'off_shoulder_gown', 'cape_veil_gown'];
const WEDDING = [
  'wedding_rings',
  'bridal_bouquet',
  'wedding_cake',
  'ring_box',
  'stacking_rings',
  'pearl_necklace',
  'pearl_earrings',
  'pearl_hairpin',
  'satin_heels',
  ...DRESSES,
  'wedding_tuxedo',
];
const NAME = { flowers: id => `garden.kind_${id}`, trees: id => `tree.${id}`, treasures: id => `treasure.${id}` };
// A tree is drawn by its stages, the rest by one painting.
const drawings = (book, kind) => (book === 'trees' ? kind.stages.map(stage => stage.art) : [kind.art]);
const LANGS = ['ko', 'en', 'ja', 'zh-hans'];
await Promise.all(LANGS.map(loadStrings));

test('sixteen new entries join the album, each painted and named in every language', () => {
  for (const [book, ids] of Object.entries(NEW))
    for (const id of ids) {
      const kind = catalog[book].find(k => k.id === id);
      assert.ok(kind, `${book}: ${id}`);
      for (const art of drawings(book, kind)) assert.match(art, /\.svg$/, id);
      for (const lang of LANGS) assert.ok(STRINGS[lang][NAME[book](id)], `${lang}: ${id}`);
    }
});

test('the wedding keepsakes are painted, named in every language and answer a poke', () => {
  for (const id of WEDDING) {
    const kind = catalog.treasures.find(k => k.id === id);
    assert.ok(kind, id);
    assert.match(kind.art, /\.svg$/, id);
    for (const lang of LANGS) assert.ok(STRINGS[lang][`treasure.${id}`], `${lang}: ${id}`);
    assert.ok(pokeOf('treasure', id)?.motion, id);
  }
  // The rings chime when poked, as the perfume sprays; the shoes take a little hop.
  assert.deepEqual(pokeOf('treasure', 'wedding_rings'), { motion: 'twinkle', cue: 'chime' });
  assert.equal(pokeOf('treasure', 'satin_heels').motion, 'hop');
  // Every dress and the tuxedo sway on their forms.
  for (const id of [...DRESSES, 'wedding_tuxedo']) assert.equal(pokeOf('treasure', id).motion, 'rock', id);
});

test('a fish comes out sized by its length, from a killifish to a sturgeon', () => {
  assert.equal(findScale('fish_out', ['killifish']), 0.7);
  assert.equal(findScale('fish_out', ['sturgeon']), 1.45);
  const goldfish = findScale('fish_out', ['goldfish']);
  assert.ok(goldfish > 0.9 && goldfish < 1.05, `goldfish ${goldfish}`);
  assert.ok(findScale('fish_out', ['minnow']) < findScale('fish_out', ['carp']));
  // A gift keeps its own size.
  assert.equal(findScale('bench'), 1);
  assert.equal(findScale('fish_out', []), 1);
  const big = giftSize('fish_out', undefined, ['sturgeon']),
    small = giftSize('fish_out', undefined, ['killifish']);
  assert.ok(Math.abs(big.w / small.w - 1.45 / 0.7) < 1e-9);
  assert.equal(giftSize('fish_out').w, giftSize('fish_out', undefined, []).w);
});

// Every book's finds are sized by their length as a fish is (catalog.json "length", in cm, on the
// log scale of the book's find out, "grow"): a ladybug comes out smaller than a lantern, not as big
// as a swallowtail; the backend sizes them the same (content.rs find_scale).
test('bugs, treasures and footprint animals come out sized by their length, as fish do', () => {
  const s = (kind, id) => findScale(kind, [id]);
  for (const [book, kind] of [
    ['bugs', 'bug_out'],
    ['treasures', 'treasure_out'],
    ['tracks', 'track_out'],
  ]) {
    const [[, least], [, most]] = catalog.findsOut.find(k => k.id === kind).grow;
    for (const found of catalog[book]) {
      assert.ok(found.length > 0, `${found.id} has a length`);
      // One that stands by a friend's height (the next test) is off the length's scale.
      if (found.stands) continue;
      const scale = s(kind, found.id);
      assert.ok(scale >= least && scale <= most, `${found.id}: ${scale}`);
    }
  }
  assert.equal(s('bug_out', 'ladybug'), 0.55, 'the smallest bug');
  assert.ok(s('bug_out', 'ladybug') < s('bug_out', 'firefly'));
  assert.ok(s('bug_out', 'firefly') < s('bug_out', 'cabbage_white'));
  assert.ok(s('bug_out', 'cabbage_white') < s('bug_out', 'swallowtail'));
  const ladybug = giftSize('bug_out', undefined, ['ladybug']),
    lantern = giftSize('lantern');
  assert.ok(ladybug.w <= lantern.w && ladybug.h < lantern.h, 'a ladybug is smaller than a lantern');
  assert.equal(s('treasure_out', 'freshwater_pearl'), 1.15, 'the smallest treasure');
  // Feedback: a pearl came out 29px beside a friend about 110px tall. The smallest find of every book
  // but the bugs comes out at least 36px tall before the yard's zoom; order by length stays. A bug
  // stays small: one as big as a hand on the desktop is unwelcome (feedback, 2026-11-30).
  for (const [book, kind] of [
    ['fish', 'fish_out'],
    ['treasures', 'treasure_out'],
    ['tracks', 'track_out'],
  ]) {
    const box = catalog.findsOut.find(k => k.id === kind).size[1];
    for (const found of catalog[book])
      assert.ok(box * s(kind, found.id) >= 36, `${found.id}: ${box * s(kind, found.id)}px`);
  }
  assert.ok(s('treasure_out', 'old_coin') < s('treasure_out', 'toy_robot'));
  assert.equal(s('track_out', 'water_deer'), 1.3, 'the largest animal');
  assert.ok(s('track_out', 'sparrow') < s('track_out', 'cat'));
  assert.equal(s('bug_out', 'no-such-bug'), 1);
});

// The owner asked for believable proportions beside a friend: a 30 cm dress on the length's scale
// came out no taller than a toy robot. A keepsake that "stands" is drawn that share of the height of
// a friend at the same depth, in its drawing's own proportions; the backend sizes it the same
// for the desktop (content.rs find_scale). Measured from the paintings: a friend's drawing from its
// head to its feet, a keepsake's within its crop.
test('a keepsake that stands is drawn by the height of a friend beside it, and the rest by their length', () => {
  const pixelRows = (png, [left, top, width, height]) => {
    let first = -1,
      last = -1;
    for (let y = top; y < top + height; y++)
      for (let x = left; x < left + width; x++)
        if (png.pixels[(y * png.width + x) * 4 + 3] > 24) {
          if (first < 0) first = y;
          last = y;
          break;
        }
    return last - first + 1;
  };
  // A Medium friend (128 px wide, its cell 192 × 208) as the yard and the desktop draw it.
  const MEDIUM = 128,
    friends = ['daisy', 'clover', 'pip', 'miso'].map(id => {
      const sheet = decodePng(readFileSync(new URL(`../assets/pets/${id}/spritesheet.png`, import.meta.url)));
      return (pixelRows(sheet, [0, 0, 192, 208]) * MEDIUM) / 192;
    }),
    friend = catalog.findsOut.find(k => k.id === 'treasure_out').friendHeight;
  for (const h of friends)
    assert.ok(Math.abs(h / friend - 1) < 0.05, `a friend draws ${h}px, the catalogue says ${friend}`);
  const collection = JSON.parse(readFileSync(new URL('../src/art/collection.json', import.meta.url), 'utf8'));
  // How tall a keepsake set out is drawn, in a share of a friend: its box, the square its drawing is
  // fit in, and the drawing within its crop.
  const drawn = id => {
    const art = collection.find(a => a.kind === 'treasure' && a.id === id),
      sheet = decodePng(
        readFileSync(new URL(`../assets/art/${art.atlas.replace(/\.webp$/, '.png')}`, import.meta.url)),
      ),
      [, , cw, ch] = art.crop,
      box = giftSize('treasure_out', undefined, [id]).h;
    return (box * pixelRows(sheet, art.crop)) / Math.max(cw, ch) / friend;
  };
  // Every dress stands a little taller than a friend, like a young tree.
  const dresses = DRESSES.map(drawn);
  for (const [i, dress] of dresses.entries())
    assert.ok(dress >= 1.15 && dress <= 1.25, `${DRESSES[i]} stands ${dress} of a friend`);
  // The tuxedo stands a touch taller than the dresses beside it.
  const tuxedo = drawn('wedding_tuxedo');
  assert.ok(tuxedo > Math.max(...dresses) && tuxedo <= 1.3, `the tuxedo stands ${tuxedo} of a friend`);
  const cake = drawn('wedding_cake');
  assert.ok(cake >= 0.84 && cake <= 0.9 && cake < Math.min(...dresses), `a cake stands ${cake} of a friend`);
  assert.ok(cake > drawn('bridal_bouquet'), 'a cake is taller than a bouquet');
  assert.ok(drawn('bridal_bouquet') > drawn('satin_heels'), 'a bouquet is taller than the shoes');
  // Shoes and a bouquet beside the rings read as things in a friend's hands and on its feet: they
  // come out bigger than the jewellery, which keeps the length's scale.
  const jewellery = Math.max(
    ...['wedding_rings', 'stacking_rings', 'ring_box', 'pearl_earrings', 'pearl_hairpin'].map(drawn),
  );
  assert.ok(drawn('satin_heels') > jewellery * 1.05, `the shoes ${drawn('satin_heels')} beside jewellery ${jewellery}`);
  for (const [id, share] of [
    ...DRESSES.map(id => [id, 1.2]),
    ['wedding_tuxedo', 1.25],
    ['wedding_cake', 0.9],
    ['bridal_bouquet', 0.76],
    ['satin_heels', 0.74],
  ])
    assert.equal(catalog.treasures.find(k => k.id === id).stands, share, id);
  // A keepsake without one is sized exactly as before, and the jewellery keeps its length.
  assert.equal(findScale('treasure_out', ['freshwater_pearl']), 1.15);
  assert.ok(Math.abs(findScale('treasure_out', ['toy_robot']) - (1.15 + 0.55 * (Math.log(10) / Math.log(12)))) < 1e-12);
  for (const id of ['wedding_rings', 'stacking_rings', 'pearl_earrings', 'ring_box', 'pearl_necklace', 'pearl_hairpin'])
    assert.equal(catalog.treasures.find(k => k.id === id).stands, undefined, id);
  // The album draws every keepsake in its 40 px box, as before.
  for (const id of WEDDING)
    assert.deepEqual(collection.find(a => a.kind === 'treasure' && a.id === id).size, [40, 40], id);
});

test('every find answers a poke in its own way, and a few make a sound', () => {
  const book = { fish: 'fish', bugs: 'bug', treasures: 'treasure' };
  const motion = (b, id) => pokeOf(b, id)?.motion;
  assert.equal(motion('fish', 'goldfish'), 'swim');
  const byKind = { butterfly: 'flutter', dragonfly: 'dart', firefly: 'blink', beetle: 'hop', cricket: 'hop' };
  for (const bug of catalog.bugs) assert.equal(motion('bug', bug.id), byKind[bug.kind], `${bug.id} (${bug.kind})`);
  assert.equal(motion('treasure', 'quartz'), 'twinkle');
  assert.deepEqual(pokeOf('treasure', 'perfume_bottle'), { motion: 'twinkle', cue: 'spritz' });
  assert.equal(motion('treasure', 'heart_locket'), 'rock');
  assert.equal(pokeOf('bug', 'no-such-bug'), null);
  // Every find of every book has a motion the stylesheet draws.
  const css = readFileSync(new URL('../src/styles/answer.css', import.meta.url), 'utf8');
  for (const [b, list] of Object.entries(catalog).filter(([b]) => b in book))
    for (const k of list) {
      const m = motion(book[b], k.id);
      assert.ok(m, `${b}: ${k.id}`);
      assert.match(css, new RegExp(`\\.held\\.moving\\[data-motion="${m}"\\]`), `${k.id}: ${m}`);
    }
  // Every treasure has sparkles to show, the locket that sways too (yard-pokes.test.mjs).
  assert.equal(heldLayers('treasure_out', ['quartz']).match(/class="sparkle"/g).length, 1);
});

test('a poke plays the find’s motion, and its sound even with reduced motion', () => {
  const view = (kind, holds) => {
    const held = element('span');
    held.className = 'held';
    const button = element('button');
    button.querySelector = selector => (selector === '.held' ? held : null);
    return { id: kind, kind, holds, button, held };
  };
  const cues = [];
  const ring = cue => cues.push(cue);
  const perfume = view('treasure_out', ['perfume_bottle']);
  poke(perfume, { period: 'day', reduced: false, ring });
  assert.equal(perfume.held.dataset.motion, 'twinkle');
  assert.ok(perfume.held.classList.contains('moving'));
  assert.deepEqual(cues, ['spritz']);
  const again = view('treasure_out', ['perfume_bottle']);
  poke(again, { period: 'day', reduced: true, ring });
  assert.equal(again.held.classList.contains('moving'), false, 'nothing moves');
  assert.deepEqual(cues, ['spritz', 'spritz'], 'the perfume still sprays');
  const locket = view('treasure_out', ['heart_locket']);
  poke(locket, { period: 'day', reduced: false, ring });
  assert.equal(locket.held.dataset.motion, 'rock');
  const butterfly = view('bug_out', ['swallowtail']);
  poke(butterfly, { period: 'day', reduced: false, ring });
  assert.equal(butterfly.held.dataset.motion, 'flutter');
  assert.deepEqual(cues, ['spritz', 'spritz'], 'a silent find makes no sound');
});

test('a friend who visits a find names it, by its book', () => {
  for (const lang of LANGS)
    for (const kind of ['fish_out', 'bug_out', 'treasure_out']) {
      const lines = STRINGS[lang][`decor.visit_${kind}`];
      assert.ok(lines.length >= 3, `${lang}: ${kind}`);
      assert.ok(
        lines.some(line => line.includes('{name')),
        `${lang}: ${kind} names the find`,
      );
    }
  const said = visitLines('fish_out', ['goldfish']);
  assert.ok(said.some(line => line.includes(t('catch.fish_goldfish'))));
  assert.ok(said.every(line => !line.includes('{')));
  assert.deepEqual(visitLines('bench'), list('decor.visit_bench'), 'a gift keeps its own lines');
});

test('the yard and the desktop draw what a find out holds with the one helper, only when it changed', ctx => {
  installDom(ctx);
  const fish = catalog.fish[0].id,
    other = catalog.fish[1].id,
    view = { kind: 'fish_out', button: element('button') };
  assert.equal(drawHeld(view, [fish]), true);
  assert.equal(view.button.children.at(-1), view.heldLayer, 'its layer is made once, on the button');
  assert.equal(view.heldLayer.className, 'held-layer');
  assert.equal(view.heldLayer.innerHTML, heldLayers('fish_out', [fish]));
  view.heldLayer.innerHTML = 'kept';
  assert.equal(drawHeld(view, [fish]), false, 'the same find is not drawn again');
  assert.equal(view.heldLayer.innerHTML, 'kept');
  assert.equal(drawHeld(view, [other]), true);
  assert.equal(view.heldLayer.innerHTML, heldLayers('fish_out', [other]));
  assert.equal(view.button.children.length, 1);
  for (const file of ['src/yard/decor.js', 'src/overlay/wear.js']) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /drawHeld\(/, `${file} draws with drawHeld`);
    assert.doesNotMatch(source, /'held-layer'/, `${file} makes no layer of its own`);
  }
});

// A find out of the album with a part that sways in the yard's breeze, like the flowers: a gown's
// skirt, held at the waist and free at its hem, so its bodice and stand stay still; the bouquet's
// blooms, held where they meet the ribbon and free at their top, so the ribbon and stems stay still.
// The part is the same painting drawn again over the still one, cut to that band (worn.css .sway).
test('a gown sways at its skirt and the bouquet at its blooms, and nothing else sways', () => {
  const share = v => `${Math.round(v * 1000) / 10}%`;
  for (const id of [...DRESSES, 'bridal_bouquet']) {
    const [held, free] = catalog.treasures.find(k => k.id === id).sway;
    assert.ok(
      held >= 0 && held <= 1 && free >= 0 && free <= 1 && Math.abs(free - held) >= 0.3,
      `${id}: ${held} ${free}`,
    );
    assert.equal(held < free, id !== 'bridal_bouquet', `${id}: a skirt hangs, the blooms rise`);
    const [top, bottom] = [Math.min(held, free), Math.max(held, free)],
      layers = heldLayers('treasure_out', [id]);
    assert.equal(layers.match(/<svg/g).length, 2, `${id}: the still painting and the part that sways`);
    assert.ok(
      layers.includes(
        `<span class="sway" style="clip-path:inset(${share(top)} 0 ${share(1 - bottom)} 0);transform-origin:50% ${share(held)}">`,
      ),
      `${id}: its part, leant from where it is held`,
    );
  }
  assert.ok(
    heldLayers('treasure_out', ['wedding_dress']).includes(',0 89%,100% 89%,'),
    'the still gown leaves its skirt out',
  );
  assert.ok(
    heldLayers('treasure_out', ['bridal_bouquet']).includes('polygon(0 0,100% 0,100% 0%,0 0%,0 61%,'),
    'and the bouquet its blooms',
  );
  for (const id of ['wedding_tuxedo', 'heart_locket', 'wedding_cake'])
    assert.doesNotMatch(heldLayers('treasure_out', [id]), /sway/, id);
  const worn = readFileSync('src/styles/worn.css', 'utf8');
  assert.match(worn, /\.decor \.held \.sway \{[^}]*animation: held-breeze/, 'it sways on its own, as the flowers do');
  assert.match(worn, /prefers-reduced-motion: reduce\)[^@]*\.decor \.held \.sway[^}]*animation: none/s);
});
