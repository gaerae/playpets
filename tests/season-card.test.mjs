// A new season gets its card once (festival.js seasonCame): what it brings, and a friend's line for
// it. Not on the first run, not for a season picked by hand, and winter across New Year is one.

import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { seasonCame, seasonKey } from '../src/yard/festival.js';
import { scene } from '../src/yard/world.js';
import { element, installStorage, keepGlobals } from './support/dom.mjs';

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
  globalThis.document = {
    hidden: false,
    getElementById: () => card,
    addEventListener() {},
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
