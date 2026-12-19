// The ⋯ on a thing (docs/design/2026-12-19-resize-things.md): pointing at or focusing a friend, a gift,
// a flower or a tree shows one small button at its corner, and pressing it opens the menu a
// right-click opens, so nobody has to know about right-click.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { element, installDom, keepGlobals } from './support/dom.mjs';

function fixture(t) {
  keepGlobals(t, 'innerWidth', 'innerHeight', 'MouseEvent');
  globalThis.innerWidth = 800;
  globalThis.innerHeight = 600;
  globalThis.MouseEvent = class {
    constructor(type, init) {
      Object.assign(this, { type, ...init });
    }
  };
  const { nodes } = installDom(t, { ids: ['yard', 'thing-more'] });
  const yard = nodes.get('yard'),
    more = nodes.get('thing-more');
  more.hidden = true;
  more.getBoundingClientRect = () => ({ width: 24, height: 24 });
  const gift = element('button', { rect: { left: 300, top: 200, width: 60, height: 80 } });
  gift.className = 'decor';
  gift.isConnected = true;
  const sent = [];
  gift.dispatchEvent = event => {
    sent.push(event);
    return true;
  };
  const grass = element('div');
  return { yard, more, gift, sent, grass };
}

test('pointing at a thing shows the ⋯ at its top corner, and pointing away hides it a moment later', async t => {
  const { setupThingMore } = await import('../src/yard/thing-more.js');
  const { yard, more, gift, grass } = fixture(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  setupThingMore();
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  assert.equal(more.hidden, false);
  assert.equal(more.style.left, '344px', 'inside the right edge');
  assert.equal(more.style.top, '196px', 'just over the top');
  yard.dispatch('pointerover', { target: more, pointerType: 'mouse' });
  assert.equal(more.hidden, false, 'reaching for it keeps it');
  // On the way to it the pointer may cross grass, or a tree's see-through gap: it waits a moment.
  yard.dispatch('pointerover', { target: grass, pointerType: 'mouse' });
  assert.equal(more.hidden, false);
  more.dispatch('pointerenter');
  t.mock.timers.tick(1000);
  assert.equal(more.hidden, false, 'reached in time, it stays');
  more.dispatch('pointerleave');
  yard.dispatch('pointerover', { target: grass, pointerType: 'mouse' });
  t.mock.timers.tick(1000);
  assert.equal(more.hidden, true);
});

test('a press anywhere in the yard is heard before a gift’s drag keeps it to itself', async () => {
  const code = await readFile('src/yard/thing-more.js', 'utf8');
  assert.match(code, /addEventListener\(\s*'pointerdown',[\s\S]*?,\s*true,?\s*\)/);
});

test('pressing the ⋯ opens the thing’s own menu, as a right-click there would', async t => {
  const { setupThingMore } = await import('../src/yard/thing-more.js');
  const { yard, more, gift, sent } = fixture(t);
  setupThingMore();
  yard.dispatch('focusin', { target: gift });
  assert.equal(more.hidden, false, 'focus shows it too');
  more.dispatch('click');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].type, 'contextmenu');
  assert.equal(sent[0].bubbles, true);
  assert.deepEqual([sent[0].clientX, sent[0].clientY], [330, 240], 'at the thing’s middle');
  assert.equal(more.hidden, true, 'the menu takes its place');
});

test('a touch keeps the ⋯ until something else is touched; a press on the thing hides it for a mouse', async t => {
  const { setupThingMore } = await import('../src/yard/thing-more.js');
  const { yard, more, gift, grass } = fixture(t);
  setupThingMore();
  yard.dispatch('pointerover', { target: gift, pointerType: 'touch' });
  yard.dispatch('pointerdown', { target: gift, pointerType: 'touch' });
  assert.equal(more.hidden, false, 'a tap shows it and leaves it');
  yard.dispatch('pointerover', { target: grass, pointerType: 'touch' });
  yard.dispatch('pointerdown', { target: grass, pointerType: 'touch' });
  assert.equal(more.hidden, true, 'a tap elsewhere hides it at once');
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  yard.dispatch('pointerdown', { target: gift, pointerType: 'mouse' });
  assert.equal(more.hidden, true, 'a drag or a pat starts');
});

test('nothing shows while aiming or in a game, or for a thing that is gone', async t => {
  const { setupThingMore } = await import('../src/yard/thing-more.js');
  const { yard, more, gift, sent } = fixture(t);
  let busy = true;
  setupThingMore({ busy: () => busy });
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  assert.equal(more.hidden, true);
  busy = false;
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  gift.isConnected = false;
  more.dispatch('click');
  assert.equal(sent.length, 0);
  assert.equal(more.hidden, true);
});

test('the ⋯ is one quiet icon button with its name in every language', async () => {
  const html = await readFile('src/index.html', 'utf8');
  assert.match(
    html,
    /<button id="thing-more" type="button" class="icon-button quiet thing-more" tabindex="-1" aria-haspopup="menu" data-i18n-aria-label="thing.more" data-i18n-title="thing.more" hidden><span data-icon="more"><\/span><\/button>/,
  );
  for (const lang of ['ko', 'en', 'ja', 'zh-hans'])
    assert.match(await readFile(`src/core/strings/${lang}.js`, 'utf8'), /'thing\.more':/, lang);
  const app = await readFile('src/app.js', 'utf8');
  assert.match(app, /setupThingMore\(/);
});

// A friend keeps walking while it is pointed at; the ⋯ goes along by each step it takes.
test('the ⋯ on a walking friend goes along with it, and only with the thing it is on', async t => {
  const { followThingMore, setupThingMore } = await import('../src/yard/thing-more.js');
  const { yard, more, gift } = fixture(t);
  setupThingMore();
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  followThingMore(gift, 10, -4);
  followThingMore(gift, 5, 0);
  assert.equal(more.style.translate, '15px -4px');
  followThingMore(element('button'), 50, 50);
  assert.equal(more.style.translate, '15px -4px', 'another friend’s step moves nothing');
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  assert.equal(more.style.translate, '0px 0px', 'shown again, it starts from the corner');
});

test('a friend’s step tells the ⋯ how far it went', async () => {
  const views = await readFile('src/yard/views.js', 'utf8');
  assert.match(views, /followThingMore\(v\.button, v\.px - was\[0\], v\.py - was\[1\], ms\)/);
});

// A box is often bigger than its drawing: a tree's crown, a friend's sprite cell. The ⋯ sits at the
// corner of what is drawn, not out in the box's empty corner.
test('the ⋯ sits at the corner of a tree’s painted shape, not of its box', async t => {
  const { setupThingMore } = await import('../src/yard/thing-more.js');
  const { yard, more, gift } = fixture(t);
  const hit = element('path', { rect: { left: 310, top: 240, width: 30, height: 40 } });
  gift.querySelectorAll = selector => (selector === '.hit' ? [hit] : []);
  setupThingMore();
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  assert.equal(more.style.left, '324px', 'by the shape’s right edge (340 − 24 + 8)');
  assert.equal(more.style.top, '236px', 'just over the shape’s top');
});

test('the ⋯ on a friend sits by the pixels it is drawn with', async t => {
  const { setupThingMore } = await import('../src/yard/thing-more.js');
  const { yard, more, gift } = fixture(t);
  // A 20 × 20 canvas drawn at 60 × 80 on screen (3 × 4), opaque from (5, 4) to (14, 15).
  const data = new Uint8ClampedArray(20 * 20 * 4);
  for (let y = 4; y <= 15; y++) for (let x = 5; x <= 14; x++) data[(y * 20 + x) * 4 + 3] = 255;
  const canvas = element('canvas', { rect: { left: 300, top: 200, width: 60, height: 80 } });
  Object.assign(canvas, { width: 20, height: 20, getContext: () => ({ getImageData: () => ({ data }) }) });
  gift.querySelector = selector => (selector === 'canvas' ? canvas : null);
  setupThingMore();
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  assert.equal(more.style.left, '329px', 'right of the pixels at 345, less 24, plus 8');
  assert.equal(more.style.top, '212px', 'top of the pixels at 216, less 4');
});

test('a friend whose pixels cannot be read keeps the ⋯ at its box', async t => {
  const { setupThingMore } = await import('../src/yard/thing-more.js');
  const { yard, more, gift } = fixture(t);
  const canvas = element('canvas', { rect: { left: 300, top: 200, width: 60, height: 80 } });
  Object.assign(canvas, {
    width: 20,
    height: 20,
    getContext: () => ({
      getImageData: () => {
        throw new Error('tainted');
      },
    }),
  });
  gift.querySelector = selector => (selector === 'canvas' ? canvas : null);
  setupThingMore();
  yard.dispatch('pointerover', { target: gift, pointerType: 'mouse' });
  assert.equal(more.style.left, '344px');
});
