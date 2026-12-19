// The notes a friend leaves on a day the two have been together a while (src/yard/notes.js), and
// what the year-end letter and they share as messages at the top of a conversation
// (src/yard/messages.js): unread until the conversation opens, an envelope on the name tag
// meanwhile. Dates are built locally and the clock is the test's.

import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { element, installDom, installStorage } from './support/dom.mjs';

const kept = [];
// What keepNote answers in a test: the note the backend keeps, as pets/notes.rs makes it.
let keeping = (friend, day) => {
  const found = noteDay(state.data.bonds[friend]?.met, day);
  return { ok: true, data: found ? { friend, days: found.days, years: found.years, at: 9 } : null };
};
globalThis.playPets = {
  keepNote: async (...args) => {
    kept.push(args);
    return keeping(...args);
  },
};
const state = await import('../src/core/state.js');
const { list, t } = await import('../src/core/i18n.js');
const { NOTE_LATE_DAYS, noteDay, noteEntries, noteText, setupNotes } = await import('../src/yard/notes.js');
const { markRead, messageKey, unreadMessage } = await import('../src/yard/messages.js');

const d = (y, m, day, h = 12) => new Date(y, m - 1, day, h);
const flush = () => new Promise(resolve => setImmediate(resolve));

test('a note comes on the 100th, 200th, 300th, 500th and 1,000th day, and on each year’s date', () => {
  const met = '2026-01-01';
  assert.deepEqual(noteDay(met, '2026-04-11'), { days: 100, years: 0 });
  assert.equal(noteDay(met, '2026-04-10'), null);
  assert.deepEqual(noteDay(met, '2026-07-20'), { days: 200, years: 0 });
  assert.deepEqual(noteDay(met, '2026-10-28'), { days: 300, years: 0 });
  assert.deepEqual(noteDay(met, '2027-01-01'), { days: 365, years: 1 });
  assert.deepEqual(noteDay(met, '2027-05-16'), { days: 500, years: 0 });
  assert.deepEqual(noteDay(met, '2028-09-27'), { days: 1000, years: 0 });
  assert.equal(noteDay(met, met), null, 'not the first day');
  assert.equal(noteDay(undefined, '2026-04-11'), null, 'a bond kept without its first day');
  assert.deepEqual(noteDay('2028-02-29', '2029-02-28'), { days: 365, years: 1 }, 'the 28th when there is no 29th');
  assert.equal(noteDay('2028-02-29', '2029-03-01'), null);
});

test('a note says the days or the years from the string tables', () => {
  assert.equal(noteText({ days: 100, years: 0 }), t('note.days', { days: 100 }));
  assert.equal(noteText({ days: 365, years: 1 }), t('note.year_one'));
  assert.equal(noteText({ days: 730, years: 2 }), t('note.years', { years: 2 }));
});

test('a friend’s notes join its conversation as messages until they are cleared with it', () => {
  const notes = [
    { friend: 'a', days: 100, years: 0, at: 5 },
    { friend: 'b', days: 100, years: 0, at: 6 },
    { friend: 'a', days: 200, years: 0, at: 7, cleared: true },
  ];
  assert.deepEqual(noteEntries(notes, 'a'), [
    { role: 'assistant', content: t('note.days', { days: 100 }), note: 100, plain: true, at: 5, key: 'note|100' },
  ]);
  assert.deepEqual(noteEntries([], 'a'), []);
});

test('the newest unread message is a letter’s or a note’s, while its friend is here', () => {
  const pets = [{ id: 'a' }, { id: 'b' }];
  const letters = [{ year: 2026, friend: 'a', text: 'hi', at: 2 }],
    notes = [{ friend: 'b', days: 100, at: 3 }];
  const none = () => false;
  assert.equal(unreadMessage(letters, notes, pets, none)?.friend, 'b', 'the newest first');
  const noteRead = key => key === messageKey({ note: notes[0] });
  assert.equal(unreadMessage(letters, notes, pets, noteRead)?.friend, 'a');
  assert.equal(unreadMessage(letters, notes, [{ id: 'a' }], none)?.friend, 'a', 'its friend left');
  assert.equal(unreadMessage([{ ...letters[0], text: '' }], [{ ...notes[0], cleared: true }], pets, none), null);
  assert.equal(
    unreadMessage(letters, notes, pets, () => true),
    null,
    'all read',
  );
});

const PETS = [
  { id: 'a', name: 'Mochi', size: 96 },
  { id: 'b', name: 'Daisy', size: 96 },
];
// Mochi met on January 1, Daisy has no first day kept.
const BONDS = { a: { points: 50, met: '2026-01-01' }, b: { points: 600 } };
const friendView = pet => ({
  pet,
  asset: { id: pet.id, version: 2 },
  button: element('button'),
  label: element('div'),
  bubble: element('span', { hidden: true }),
  x: 0.5,
  y: 0.5,
  px: 300,
  py: 300,
  pose: 'idle',
  until: 0,
});
// A page at `now` with the notes' ways in; `talked` records the conversations opened.
function page(ctx, { now = d(2026, 4, 11, 10), notes = [], visible } = {}) {
  ctx.mock.timers.reset();
  ctx.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: now.getTime() });
  installDom(ctx, { anyId: true });
  installStorage(ctx);
  state.setData({ ...state.data, pets: PETS, bonds: BONDS, letters: [], notes, album: {}, assets: [] });
  state.views.clear();
  ctx.after(() => state.views.clear());
  for (const pet of PETS) state.views.set(pet.id, friendView(pet));
  kept.length = 0;
  const talked = [];
  const check = setupNotes({ talk: id => talked.push(id), ...(visible ? { visible } : {}) });
  return { check, talked };
}
const lettered = id => state.views.get(id).button.classList.contains('lettered');

test('on the 100th day the friend leaves a note once, says so, and its tag carries an envelope', async ctx => {
  const { check, talked } = page(ctx);
  check();
  assert.equal(kept.length, 0, 'the first check only shows the ways in');
  check();
  await flush();
  assert.deepEqual(kept, [['a', '2026-04-11']]);
  assert.deepEqual(state.data.notes, [{ friend: 'a', days: 100, years: 0, at: 9 }]);
  assert.ok(lettered('a') && !lettered('b'));
  const said = state.views.get('a').bubble;
  assert.ok(list('note.bubble').includes(said.textContent));
  assert.ok(said.classList.contains('acts'), 'a press on it opens the conversation');
  check();
  await flush();
  assert.equal(kept.length, 1, 'left once');
  markRead('a');
  assert.ok(!lettered('a'), 'read once its conversation opens');
  const again = setupNotes({ talk() {} });
  again();
  assert.ok(!lettered('a'), 'and still read after a restart');
  assert.deepEqual(talked, []);
});

test('no note on another day, for a cleared one, or while the yard is not seen', async ctx => {
  let { check } = page(ctx, { now: d(2026, 4, 25, 10) });
  check();
  check();
  await flush();
  assert.equal(kept.length, 0, 'no day of the last week brings one');
  ({ check } = page(ctx, { notes: [{ friend: 'a', days: 100, years: 0, at: 1, cleared: true }] }));
  check();
  check();
  await flush();
  assert.equal(kept.length, 0, 'cleared with the conversation, not left again');
  assert.ok(!lettered('a'));
  ({ check } = page(ctx, { visible: () => false }));
  check();
  check();
  await flush();
  assert.equal(kept.length, 0, 'not seen');
});

test('a note the backend refuses changes nothing kept, and is not asked for again that run', async ctx => {
  const { check } = page(ctx);
  keeping = () => ({ ok: true, data: null });
  ctx.after(
    () =>
      (keeping = (friend, day) => {
        const found = noteDay(state.data.bonds[friend]?.met, day);
        return { ok: true, data: found ? { friend, days: found.days, years: found.years, at: 9 } : null };
      }),
  );
  check();
  check();
  await flush();
  check();
  await flush();
  assert.equal(kept.length, 1);
  assert.deepEqual(state.data.notes, []);
  assert.ok(!lettered('a'));
});

// Someone who opens the yard only now and then still gets a note that came a few days before.
test('a note left on a day the yard was closed comes the next time within a week', async ctx => {
  let { check } = page(ctx, { now: d(2026, 4, 15, 10) });
  check();
  check();
  await flush();
  assert.deepEqual(kept, [['a', '2026-04-11']], 'the day it was for, four days on');
  assert.equal(state.data.notes[0].days, 100);
  assert.ok(NOTE_LATE_DAYS >= 5 && NOTE_LATE_DAYS <= 10);
  ({ check } = page(ctx, { now: d(2026, 4, 11 + NOTE_LATE_DAYS, 10) }));
  check();
  check();
  await flush();
  assert.deepEqual(kept, [], 'too long ago');
});
