// A gift whose drawing burns (catalog.json "flicker", poke.js giftLayers): its frames stand side by side
// on one sheet, the drawing the album and a still gift show is the first of them, and the flames
// move by sliding the sheet in steps. In the yard they burn while it is shown; on the desktop, where
// nothing loops on a timer (docs/standards/performance.md), they burn for a while after a poke.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import './support/content.mjs';
import { wrapperCrop } from '../scripts/art-webp-lib.mjs';
import { decodePng } from '../scripts/png-lossless-lib.mjs';

globalThis.playPets = {};
const { giftLayers, poke } = await import('../src/yard/poke.js');
const { giftKind } = await import('../src/yard/catalog.js');
const { element } = await import('./support/dom.mjs');

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const burning = JSON.parse(read('../src/content/catalog.json')).gifts.filter(g => g.flicker);

test('the campfire burns in frames cut from one sheet, its still drawing the first of them', () => {
  assert.deepEqual(
    burning.map(g => g.id),
    ['campfire'],
  );
  for (const gift of burning) {
    const { sheet, frames } = gift.flicker;
    const crop = wrapperCrop(read(`../src/art/${gift.art}`));
    assert.equal(crop.sheet, sheet, `${gift.id} draws its first frame from its own sheet`);
    assert.deepEqual(crop.crop.slice(0, 2), [0, 0]);
    assert.equal(crop.sheetSize[0], crop.crop[2] * frames, 'the sheet holds the frames side by side');
    assert.equal(crop.sheetSize[1], crop.crop[3]);
    // The box keeps the frame's shape, so a frame is drawn as the still drawing is.
    assert.ok(Math.abs(gift.size[0] / gift.size[1] - crop.crop[2] / crop.crop[3]) < 0.01, gift.id);
    const png = decodePng(readFileSync(new URL(`../assets/art/${sheet.replace(/\.webp$/, '.png')}`, import.meta.url)));
    assert.deepEqual([png.width, png.height], crop.sheetSize, 'the reviewed PNG is the sheet the app ships');
  }
});

test('a burning gift lays its frames over its still drawing, sliding in one step per frame', () => {
  const layers = giftLayers('campfire');
  assert.match(layers, /<svg[^>]*><use href="#[^"]+"\/><\/svg>/, 'the still drawing stays for its shape and the album');
  assert.match(
    layers,
    /<span class="flicker"><span class="strip" style="width: ?1000%; ?animation-timing-function: ?steps\(10\)"><img src="art\/decor\/campfire\.webp" alt=""><\/span><\/span>/,
  );
  assert.doesNotMatch(giftLayers('bench'), /flicker/);
});

test('poked on the desktop a campfire burns until its flames end, and not with reduced motion', () => {
  const view = { id: 'c', kind: 'campfire', button: element('button') };
  const flicker = element('span');
  view.button.querySelector = selector => (selector === '.flicker' ? flicker : null);
  poke(view, { period: 'day', reduced: false, ring() {} });
  assert.ok(flicker.classList.contains('moving'));
  flicker.dispatch('animationend');
  assert.equal(flicker.classList.contains('moving'), false);
  const calm = { id: 'd', kind: 'campfire', button: element('button') };
  const still = element('span');
  calm.button.querySelector = () => still;
  poke(calm, { period: 'day', reduced: true, ring() {} });
  assert.equal(still.classList.contains('moving'), false);
  assert.ok(giftKind('campfire').flicker);
});

// The loop costs the page nothing but the compositor's slide: it moves only `transform`, burns in the
// yard alone (a shown yard pauses it under data-unseen, base.css), and stops with reduced motion. On
// the desktop it burns a few times through after a poke and stops.
test('the flames loop in the yard and burn a while after a poke on the desktop', () => {
  const garden = read('../src/styles/garden.css'),
    overlay = read('../src/overlay/overlay.css'),
    worn = read('../src/styles/worn.css');
  const keyframes = worn.match(/@keyframes flicker \{[^}]*\{([^}]*)\}\s*\}/)?.[1] ?? '';
  assert.match(keyframes, /^\s*transform: translateX\(-100%\);\s*$/);
  assert.match(garden, /\.yard \.decor \.flicker \.strip \{\s*animation: flicker [\d.]+s infinite;/);
  assert.doesNotMatch(overlay, /flicker[^}]*infinite/);
  assert.match(overlay, /#friends \.decor \.flicker\.moving \.strip \{\s*animation: flicker [\d.]+s \d+;/);
  assert.match(
    garden,
    /@media \(prefers-reduced-motion: reduce\) \{\s*\.yard \.decor \.flicker \{\s*visibility: hidden;/,
  );
});
