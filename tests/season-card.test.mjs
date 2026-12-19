// A new season gets its card once (festival.js seasonCame): what it brings, and a friend's line for
// it. Not on the first run, not for a season picked by hand, and winter across New Year is one.

import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { element, installStorage, keepGlobals } from './support/dom.mjs';

// state.js reads the bridge when it is first imported, so its fake comes first: a friend's place
// kept (trips.js stay) is recorded here.
const saved = [];
globalThis.playPets = {
  updatePet: async (id, at) => {
    saved.push([id, at]);
    return { ok: true, data: null };
  },
};
const { seenNow } = await import('../src/core/seen.js');
const { newsTeller, seasonCame, seasonKey } = await import('../src/yard/festival.js');
const { scene } = await import('../src/yard/world.js');

test('a winter is one season across New Year, in the north', () => {
  assert.equal(seasonKey('winter', new Date(2026, 11, 20)), seasonKey('winter', new Date(2027, 0, 10)));
  assert.notEqual(seasonKey('spring', new Date(2026, 3, 1)), seasonKey('spring', new Date(2027, 3, 1)));
  // South of the equator winter is mid-year and needs no turn of the year.
  assert.equal(seasonKey('winter', new Date(2026, 5, 10), true), seasonKey('winter', new Date(2026, 7, 10), true));
  // ...and its summer runs across New Year instead: one summer, told once.
  assert.equal(seasonKey('summer', new Date(2026, 11, 20), true), seasonKey('summer', new Date(2027, 1, 10), true));
  assert.notEqual(seasonKey('summer', new Date(2026, 11, 20), true), seasonKey('summer', new Date(2027, 11, 20), true));
});

function page(t, told = null) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(2026, 8, 2, 10) });
  const previous = { ...scene };
  t.after(() => Object.assign(scene, previous));
  keepGlobals(t, 'document');
  const card = element('div', { hidden: true, querySelector: () => element() }),
    stored = new Map(told ? [['season-told', told]] : []);
  installStorage(t, { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) });
  const unseen = new Set();
  globalThis.document = {
    hidden: false,
    getElementById: () => card,
    addEventListener() {},
    createElement: tag => element(tag),
    documentElement: {
      hasAttribute: name => unseen.has(name),
      toggleAttribute: (name, on) => (on ? unseen.add(name) : unseen.delete(name)),
    },
  };
  Object.assign(scene, { world: 'woodland', season: 'autumn' });
  return { card, stored };
}

test('a season that comes shows its card once', t => {
  const { card, stored } = page(t, seasonKey('summer', new Date(2026, 6, 1)));
  seasonCame('autumn');
  t.mock.timers.tick(2400);
  assert.equal(card.hidden, false, 'the card shows');
  // What the season brings is what the card is about, so it stays in view (card.js keep).
  assert.equal(card.classList.contains('keep-detail'), true, 'its sentence stays');
  assert.equal(stored.get('season-told'), seasonKey('autumn', new Date()));
  card.hidden = true;
  seasonCame('autumn');
  t.mock.timers.tick(2400);
  assert.equal(card.hidden, true, 'and not again');
});

test('the first run only notes the season, and a season picked by hand is not told', t => {
  const { card, stored } = page(t);
  seasonCame('autumn');
  t.mock.timers.tick(2400);
  assert.equal(card.hidden, true, 'no card on the first run');
  assert.equal(stored.get('season-told'), seasonKey('autumn', new Date()));
  seasonCame('winter', { chosen: true });
  t.mock.timers.tick(2400);
  assert.equal(card.hidden, true, 'a season picked by hand is no news');
  assert.equal(stored.get('season-told'), seasonKey('autumn', new Date()), 'nor noted');
});

test('a minimized window keeps the card until the yard is seen', t => {
  // WebView2 keeps a minimized page visible, so the backend's word (data-unseen) is what says it.
  const { card } = page(t, seasonKey('summer', new Date(2026, 6, 1)));
  document.documentElement.toggleAttribute('data-unseen', true);
  seasonCame('autumn');
  t.mock.timers.tick(2400);
  assert.equal(card.hidden, true, 'nobody would see it');
  document.documentElement.toggleAttribute('data-unseen', false);
  seenNow();
  t.mock.timers.tick(2400);
  assert.equal(card.hidden, false, 'it shows once the window is seen');
});

test('the news is told by a friend standing free, or one strolling, which stops first', () => {
  const held = { id: 'held', drag: true },
    away = { id: 'away', away: true },
    working = { id: 'working', target: { x: 0.5, y: 0.5 }, trip: { arrive() {} } },
    free = { id: 'free' };
  assert.equal(
    newsTeller([held, away, working, free], () => 0),
    free,
    'never one held, away or busy',
  );
  saved.length = 0;
  const stroller = {
    id: 'stroller',
    pet: { id: 'stroller', x: 0.1, y: 0.5 },
    x: 0.3,
    y: 0.6,
    target: { x: 0.2, y: 0.5 },
    trip: { slow: true },
  };
  assert.equal(
    newsTeller([held, working, stroller], () => 0),
    stroller,
    'a stroll is let go of',
  );
  assert.equal(stroller.target, null, 'it stops to hop where it stands');
  // That is its place now, so the yard drawn again (views.js syncViews) does not take it back.
  assert.deepEqual([stroller.pet.x, stroller.pet.y], [0.3, 0.6]);
  assert.deepEqual(saved, [['stroller', { x: 0.3, y: 0.6 }]], 'and kept');
  assert.ok(stroller.nextWander > 0, 'and rests before wandering on');
  assert.equal(newsTeller([held, away, working]), null, 'nobody free: nobody tells it');
});
