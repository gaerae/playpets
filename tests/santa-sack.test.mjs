// Santa's sack (src/yard/santa-sack.js, garden.rs sack): in the ten days before Christmas, the first
// minute the yard is seen each day, every Christmas gift not yet received waits in the album at
// once, and a card with the sleigh says how many.
import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { element, installDom } from './support/dom.mjs';

const asks = [];
let sack = [];
globalThis.playPets = {
  santaSack: async (day, event) => {
    asks.push([day, event]);
    return { ok: true, data: sack };
  },
};
const state = await import('../src/core/state.js');
const { eventGifts } = await import('../src/yard/catalog.js');
const flush = () => new Promise(resolve => setImmediate(resolve));
let imports = 0;
const fresh = () => import(`../src/yard/santa-sack.js?sack=${++imports}`);

function fixture(t, received = []) {
  // The card's own timers (its sound, how long it stays) end with the test.
  t.mock.timers.enable({ apis: ['setTimeout'] });
  installDom(t, { anyId: true });
  asks.length = 0;
  sack = [];
  const previous = state.data;
  state.setData({ pets: [], assets: [], bonds: {}, garden: { received, decor: [], boxed: [] } });
  t.after(() => state.setData(previous));
}

test('the sack is asked for on December 15 to 25 during the winter lights, once a day', async t => {
  fixture(t);
  const { askSack } = await fresh();
  assert.equal(askSack(new Date(2026, 11, 14, 10)), null, 'not before the fifteenth');
  assert.equal(askSack(new Date(2026, 11, 26, 10)), null, 'not after Christmas');
  sack = eventGifts('lights').map((kind, i) => ({ id: `s${i}`, kind }));
  // The card put away, its parts made as the card asks for them (as card-marks.test.mjs does).
  const card = Object.assign(globalThis.document.getElementById('catch-card'), {
    hidden: true,
    querySelector: () => element(),
  });
  await askSack(new Date(2026, 11, 15, 10));
  assert.deepEqual(asks, [['2026-12-15', 'lights']]);
  assert.equal(askSack(new Date(2026, 11, 15, 10, 1)), null, 'once a day');
  await flush();
  assert.equal(card.hidden, false, 'a card says the sleigh came');
  assert.ok(card.classList.contains('keep-detail'), 'how many came stays in view');
  await askSack(new Date(2026, 11, 25, 22));
  assert.deepEqual(asks.at(-1), ['2026-12-25', 'lights'], 'on Christmas Day too');
});

test('with every Christmas gift received, or the yard not seen, nothing is asked', async t => {
  fixture(t, eventGifts('lights'));
  const { askSack } = await fresh();
  assert.equal(askSack(new Date(2026, 11, 20, 10)), null);
  state.data.garden.received = [];
  globalThis.document.documentElement = { hasAttribute: name => name === 'data-unseen' };
  assert.equal(askSack(new Date(2026, 11, 20, 10)), null, 'the card would go unseen');
  assert.equal(asks.length, 0);
});

// The minute ticker first wakes at the next whole minute: without a look at setup, a yard opened on
// a sack day showed no sack for up to a minute.
test('the sack is looked for as the yard is set up, not only at the next minute', async t => {
  fixture(t);
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(2026, 11, 20, 10, 0, 30) });
  const { setupSantaSack } = await fresh();
  setupSantaSack();
  assert.deepEqual(asks, [['2026-12-20', 'lights']]);
});

// The gifts are in the album as soon as the backend answers, so a card shown to a yard hidden
// meanwhile would be the only word of them, gone unseen.
test('a sack that comes while the yard is hidden shows its card once the yard is seen', async t => {
  fixture(t);
  const { askSack } = await fresh();
  const { seenNow } = await import('../src/core/seen.js');
  sack = [{ id: 's0', kind: eventGifts('lights')[0] }];
  const card = Object.assign(globalThis.document.getElementById('catch-card'), {
    hidden: true,
    querySelector: () => element(),
  });
  const asking = askSack(new Date(2026, 11, 20, 10));
  globalThis.document.documentElement = { hasAttribute: name => name === 'data-unseen' };
  await asking;
  await flush();
  assert.equal(card.hidden, true, 'not shown to an empty screen');
  globalThis.document.documentElement = { hasAttribute: () => false };
  seenNow();
  assert.equal(card.hidden, false);
});
