// Someone who keeps the yard closed and is with friends on the desktop is not left out: a pat there
// counts as one in the yard does (the backend answers with the friend's level), a level reached is
// cheered there, and a gift that comes while the yard is not seen is told by the friend who brings
// it (the backend's `brought` event, commands/friends.rs) before it pops up beside it.

import assert from 'node:assert/strict';
import test from 'node:test';
import { element, installDom, installStorage, keepGlobals } from './support/dom.mjs';

const ORIGIN = { x: 0, y: 0, width: 1920, height: 1080 };
const friend = (id, name) => ({ id, assetId: 'cat', name, visualStyle: 'default', size: 112, x: 0.5, y: 0.5 });
const FRIENDS = [friend('a', 'Momo'), friend('b', 'Pip')];
const at = (id, x) => ({ id, x, y: 500, width: 200, height: 250, displayId: '0', origin: ORIGIN });
const OUT = [at('a', 100), at('b', 900)];
// A gift set down beside Momo, who brought it, arriving: Momo stands nearest to it, and would say
// something about it on its arrival as about any other.
const GIFT = { ...at('g', 250), decor: 'unknown-gift', width: 80, height: 80, arriving: true };
const state = () => ({
  pets: FRIENDS,
  assets: [{ id: 'cat', displayName: 'Cat', spriteUrl: 'pet-asset://sprite/cat' }],
  statuses: {},
  garden: { plants: [], trees: [], decor: [{ id: 'g', kind: 'unknown-gift', x: 0.5, y: 0.5 }] },
  desktopLayout: OUT,
  desktopGround: null,
  language: 'en',
  sound: { on: false, volume: 50 },
  scene: { season: 'auto' },
});
const flush = () => new Promise(resolve => setImmediate(resolve));

async function desktop(t, { play = async () => ({ ok: true, data: null }) } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { document } = installDom(t, {
    anyId: true,
    props: {
      querySelector(selector) {
        return this.querySelectorAll(selector)[0] ?? element('span');
      },
      setPointerCapture() {},
      hasPointerCapture: () => false,
      releasePointerCapture() {},
    },
  });
  document.documentElement = element('html');
  installStorage(t);
  keepGlobals(t, 'fetch', 'Image');
  globalThis.fetch = async () => {
    throw new Error('no catalogue here');
  };
  globalThis.Image = class {};
  let event;
  const asked = [];
  window.__DISPLAY = '0';
  window.playPets = {
    bootstrap: async () => ({ ok: true, data: state() }),
    onChange() {},
    onEvent: cb => (event = cb),
    dragStart: async () => ({ ok: true }),
    dragStop: async () => ({ ok: true }),
    setBody: async () => ({ ok: true }),
    play: async (...args) => {
      asked.push(args);
      return play(...args);
    },
  };
  // A fresh page each time: the overlay is an entry point and runs once per import.
  await import(`../src/overlay/overlay.js?gift=${Math.random()}`);
  await flush();
  const { list } = await import('../src/core/i18n.js');
  const wrap = id =>
    document
      .getElementById('friends')
      .children.find(node => node.className === 'friend-wrap' && node.dataset.id === id);
  const bubbleOf = id => wrap(id).children[0].children.find(node => node.className === 'bubble');
  const hearts = id => wrap(id).children[0].children.filter(node => node.className === 'heart').length;
  return { event: e => event(e), asked, list, wrap, bubbleOf, hearts };
}

test('a friend out on the desktop tells of the gift it brought, and the gift pops up without another remark', async t => {
  const page = await desktop(t);
  page.event({ type: 'brought', petId: 'a', decorId: 'g', memento: false, thanks: false, level: null });
  const said = page.bubbleOf('a');
  assert.equal(said.hidden, false);
  assert.ok(page.list('decor.gift').includes(said.textContent), said.textContent);
  assert.equal(page.bubbleOf('b').hidden, true, 'only the friend who brought it speaks');
  page.event({ type: 'layout', layout: [...OUT, GIFT], ground: null });
  assert.equal(page.bubbleOf('b').hidden, true, 'the friend nearest the gift leaves it to the one who brought it');
  assert.ok(page.list('decor.gift').includes(page.bubbleOf('a').textContent));
});

test('a gift that waits in the album is told as such, and a thanks gift or a memento in its own words', async t => {
  const page = await desktop(t);
  page.event({ type: 'brought', petId: 'a', decorId: null, memento: false, thanks: false, level: null });
  assert.ok(page.list('decor.gift_album').includes(page.bubbleOf('a').textContent));
  page.event({ type: 'brought', petId: 'b', decorId: 'g', memento: false, thanks: true, level: null });
  assert.ok(page.list('decor.gift_thanks').includes(page.bubbleOf('b').textContent));
  page.event({ type: 'brought', petId: 'b', decorId: 'g', memento: true, thanks: true, level: null });
  assert.ok(page.list('decor.gift_memento').includes(page.bubbleOf('b').textContent));
});

test('a level the gift brought is cheered on the desktop once the gift is told', async t => {
  const page = await desktop(t);
  page.event({ type: 'brought', petId: 'a', decorId: 'g', memento: false, thanks: false, level: 2 });
  assert.ok(page.list('decor.gift').includes(page.bubbleOf('a').textContent));
  t.mock.timers.tick(4000);
  assert.ok(page.list('bond.up_line').includes(page.bubbleOf('a').textContent), page.bubbleOf('a').textContent);
  assert.ok(page.hearts('a') > 0, 'hearts float up');
});

test('a pat on the desktop counts with its day, and a level it reaches is cheered there', async t => {
  const page = await desktop(t, { play: async () => ({ ok: true, data: { points: 60, level: 2, up: true } }) });
  const button = page.wrap('a').children[0];
  await button.onpointerdown({ button: 0, screenX: 10, screenY: 10, pointerId: 1 });
  await button.onpointerup({ pointerId: 1 });
  await flush();
  assert.equal(page.asked.length, 1);
  const [action, id, day] = page.asked[0];
  assert.deepEqual([action, id], ['pet', 'a']);
  assert.match(day, /^\d{4}-\d{2}-\d{2}$/, "the person's own day");
  // The backend's play event comes too, and its everyday words do not cover the level's.
  page.event({ type: 'play', action: 'pet', petId: 'a' });
  assert.ok(page.list('bond.up_line').includes(page.bubbleOf('a').textContent), page.bubbleOf('a').textContent);
  assert.ok(page.hearts('a') > 0);
});

// Hearts rise over the friend but under its words, as in the yard (friends.css .particle sits under
// the label layer): drawn after the bubble, they crossed the line it was saying.
test("a pat's hearts rise over the friend and under its words", async t => {
  const page = await desktop(t, { play: async () => ({ ok: true, data: { points: 60, level: 2, up: true } }) });
  const button = page.wrap('a').children[0];
  await button.onpointerdown({ button: 0, screenX: 10, screenY: 10, pointerId: 1 });
  await button.onpointerup({ pointerId: 1 });
  await flush();
  page.event({ type: 'play', action: 'pet', petId: 'a' });
  const kids = button.children,
    bubble = kids.findIndex(node => node.className === 'bubble'),
    hearts = kids.flatMap((node, i) => (node.className === 'heart' ? [i] : []));
  assert.equal(page.bubbleOf('a').hidden, false, 'it says something');
  assert.ok(hearts.length > 0, 'hearts float up inside the friend');
  assert.ok(Math.max(...hearts) < bubble, 'every heart comes before the bubble, so the words are drawn over them');
  assert.equal(page.wrap('a').children.filter(node => node.className === 'heart').length, 0);
});

// A level reached on the desktop rings as one in the yard does (bond.js celebrate cues 'level').
test('a level cheered on the desktop rings the level chime', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../src/overlay/overlay.js', import.meta.url), 'utf8'),
    body = source.slice(
      source.indexOf('function celebrate('),
      source.indexOf('\n}\n', source.indexOf('function celebrate(')),
    );
  assert.match(body, /ring\(sound, 'level'\)/);
});
