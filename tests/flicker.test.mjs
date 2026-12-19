// A gift whose drawing burns (catalog.json "flicker", poke.js giftLayers): its frames stand side by side
// on one sheet, the drawing the album and a still gift show is the first of them, and each frame
// shows in turn by its opacity alone, which the compositor runs (WebKit runs steps() on the page's
// thread). In the yard they burn while it is shown; on the desktop, where nothing loops on a timer
// (docs/standards/performance.md), they burn for a while after a poke.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import './support/content.mjs';
import { wrapperCrop } from '../scripts/art-webp-lib.mjs';
import { decodePng } from '../scripts/png-lossless-lib.mjs';

globalThis.playPets = {};
const { FLAME_TURN, giftLayers, poke } = await import('../src/yard/poke.js');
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

test('a burning gift lays its frames over its still drawing, each a window on the sheet that waits its turn', () => {
  const layers = giftLayers('campfire');
  assert.match(layers, /<svg[^>]*><use href="#[^"]+"\/><\/svg>/, 'the still drawing stays for its shape and the album');
  const frames = [
    ...layers.matchAll(
      /<span class="frame" style="animation-delay: -(\d+)ms"><img src="art\/decor\/campfire\.webp" alt="" style="width: 1000%; left: (-?\d+)%"><\/span>/g,
    ),
  ].map(m => [Number(m[1]), Number(m[2])]);
  assert.match(layers, /<span class="flicker">(<span class="frame"[^]*?<\/span>){10}<\/span>/);
  // Frame i shows in the i-th tenth of a turn: its animation starts (10 - i) tenths early.
  assert.deepEqual(
    frames,
    Array.from({ length: 10 }, (_, i) => [Math.round(((10 - i) % 10) * FLAME_TURN * 100), i === 0 ? 0 : -i * 100]),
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

// The loop asks nothing of the page: each frame changes only its opacity, held then dropped within a
// hundredth of a frame, so the compositor runs it without steps(). It burns in the yard alone (a shown
// yard pauses it under data-unseen, base.css) and stops with reduced motion. On the desktop it burns a
// few times through after a poke and stops.
test('the flames loop in the yard and burn a while after a poke on the desktop', () => {
  const garden = read('../src/styles/garden.css'),
    overlay = read('../src/overlay/overlay.css'),
    worn = read('../src/styles/worn.css');
  const keyframes = worn.match(/@keyframes flame \{([^]*?)\n\}/)?.[1] ?? '';
  assert.doesNotMatch(keyframes, /transform|var\(/, 'opacity only, no variables');
  // A frame's share of the turn is the sheet's: one tenth for every burning gift.
  for (const gift of burning) assert.equal(gift.flicker.frames, 10, gift.id);
  assert.match(keyframes, /0%,\s*9\.9%\s*\{\s*opacity: 1;\s*\}\s*10%,\s*100%\s*\{\s*opacity: 0;\s*\}/);
  // The delays poke.js writes are parts of the same turn the stylesheets give.
  assert.match(
    garden,
    new RegExp(`\\.yard \\.decor \\.flicker \\.frame \\{\\s*animation: flame ${FLAME_TURN}s infinite;`),
  );
  assert.doesNotMatch(overlay, /flame[^}]*infinite/);
  assert.match(
    overlay,
    new RegExp(`#friends \\.decor \\.flicker\\.moving \\.frame \\{\\s*animation: flame ${FLAME_TURN}s \\d+;`),
  );
  const declarations = (read('../src/yard/poke.js') + worn).replace(/\/\*[^]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(declarations, /steps\(/, 'no steps(): WebKit runs them on the page');
  assert.match(
    garden,
    /@media \(prefers-reduced-motion: reduce\) \{\s*\.yard \.decor \.flicker \{\s*visibility: hidden;/,
  );
});
