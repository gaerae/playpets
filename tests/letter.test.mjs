// The year-end letter (src/yard/letter.js): when it is written, who writes it, the true things it
// says, how it comes on the first day open from December 15, and the lines it adds to its writer's
// conversation (docs/design/2026-11-09-a-winter-to-share.md, 2026-12-20). Dates are built locally
// and the clock is the test's, so no test reads the real one.

import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import './support/content.mjs';
import { element, installDom, installStorage } from './support/dom.mjs';

const writes = [],
  backs = [];
const write = (year, friend, _facts, text) => ({ ok: true, data: { year, friend, text, answer: null, at: 1 } });
// What writeLetter answers in a test; by default the page's own letter is kept.
let writing = write;
// What letterBack answers.
let bringing = () => ({ ok: true, data: null });
globalThis.playPets = {
  writeLetter: async (...args) => {
    writes.push(args);
    return writing(...args);
  },
  letterBack: async year => {
    backs.push(year);
    return bringing(year);
  },
  // Not asked for in a test of the letter: the conversation answers it (panel/chat.js).
  answerLetter: async () => assert.fail('answerLetter'),
  moveDecor: async () => ({ ok: true, data: null }),
  hideDecor: async () => ({ ok: true, data: null }),
};
// The namespace, not a copy: setData replaces `data`.
const state = await import('../src/core/state.js');
const { list, t } = await import('../src/core/i18n.js');
const { levelOf } = await import('../src/yard/bond.js');
const { markDecor, setupDecor } = await import('../src/yard/decor.js');
const {
  answered,
  composeLetter,
  factLines,
  letterEntries,
  letterFacts,
  letterPress,
  letterTime,
  letterYear,
  markLetterRead,
  setupLetters,
  unreadLetter,
  writerOf,
} = await import('../src/yard/letter.js');
const { drawYard } = await import('./support/yard.mjs');

const d = (y, m, day, h = 12) => new Date(y, m - 1, day, h);

test('the letter comes from December 15 and comes back from January 1 to 15', () => {
  assert.equal(letterTime(d(2026, 12, 14, 23)), null);
  assert.equal(letterTime(d(2026, 12, 15, 0)), 'write');
  assert.equal(letterTime(d(2026, 12, 31, 23)), 'write');
  assert.equal(letterTime(d(2027, 1, 1, 0)), 'back');
  assert.equal(letterTime(d(2027, 1, 15, 23)), 'back');
  assert.equal(letterTime(d(2027, 1, 16, 0)), null);
  assert.equal(letterYear(d(2027, 1, 3)), 2026);
  assert.equal(letterYear(d(2026, 12, 30)), 2026);
});

// A letter waits to be read until its writer's conversation is opened, whatever the date: it stays
// as the conversation does.
test('a letter is unread until opened, and only while its writer is here with its text', () => {
  const pets = [{ id: 'a' }, { id: 'b' }];
  const letters = [
    { year: 2025, friend: 'b', text: 'old', answer: 'x', at: 1 },
    { year: 2026, friend: 'a', text: 'hi', answer: null, at: 2 },
  ];
  const none = () => false;
  assert.equal(unreadLetter(letters, pets, none)?.year, 2026, 'the newest first');
  assert.equal(unreadLetter(letters, pets, l => l.year === 2026)?.year, 2025);
  assert.equal(
    unreadLetter(letters, pets, () => true),
    null,
    'all read',
  );
  assert.equal(
    unreadLetter(letters, [{ id: 'b' }], l => l.year === 2025),
    null,
    'its writer left',
  );
  assert.equal(unreadLetter([{ ...letters[1], text: '' }], pets, none), null, 'cleared with the chat');
});

test('the letter, the answer, the thanks and the New Year line join the writer’s conversation', () => {
  const letters = [
    { year: 2026, friend: 'a', text: 'Dear you', answer: 'More <b>hikes</b>', at: 2, back: true },
    { year: 2025, friend: 'a', text: 'Last year', answer: null, at: 1 },
    { year: 2024, friend: 'b', text: 'Not mine', answer: null, at: 0 },
    { year: 2023, friend: 'a', text: '', answer: null, at: 0 },
  ];
  const entries = letterEntries(letters, 'a');
  assert.deepEqual(
    entries.map(m => [m.role, m.content]),
    [
      ['assistant', 'Last year'],
      ['assistant', 'Dear you'],
      ['user', 'More <b>hikes</b>'],
      ['assistant', list('letter.thanks')[2026 % list('letter.thanks').length]],
      ['assistant', `${t('letter.back_quote', { answer: 'More <b>hikes</b>' })}\n${t('letter.back_cheer')}`],
    ],
    'older years first, and only the writer’s letters with their text',
  );
  assert.equal(entries[0].letter, 2025);
  assert.equal(entries[0].reply, true, 'unanswered: it can be written back to');
  assert.equal(entries[1].reply, false);
  assert.ok(
    entries.every(m => m.plain),
    'drawn as text, never as Markdown',
  );
  assert.equal(new Set(entries.map(m => m.key)).size, entries.length);
  const before = letterEntries([{ ...letters[0], answer: null, back: false }], 'a')[0].key;
  assert.notEqual(before, entries[1].key, 'answering draws the letter again, without its button');
  assert.deepEqual(letterEntries(letters, 'c'), []);
});

test('the closest friend writes, and the one earlier in the list on a tie', () => {
  const pets = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(writerOf(pets, { b: { points: 300 }, c: { points: 300 } }).id, 'b');
  assert.equal(writerOf(pets, {}).id, 'a', 'no bonds yet: the first friend');
  assert.equal(writerOf([], {}), null);
});

test('the facts are this year’s, and days since meeting only when known', () => {
  const at = (y, m, day) => d(y, m, day).getTime();
  const album = {
    fish: { koi: { count: 1, first: at(2026, 3, 1) } },
    bugs: { ant: { count: 2, first: at(2025, 6, 1) } },
    flowers: { tulip: { count: 1, first: at(2026, 9, 1) } },
    secrets: { wish: { count: 1, first: at(2026, 10, 1) } },
  };
  const trees = [
    { kind: 'cherry', planted: at(2026, 4, 1), matured: true },
    { kind: 'pine', planted: at(2026, 8, 1), matured: false },
  ];
  const f = letterFacts({
    album,
    trees,
    bond: { points: 300, met: '2026-12-01' },
    level: 3,
    year: 2026,
    today: '2026-12-27',
  });
  assert.deepEqual(f, { finds: 2, newest: { book: 'flowers', id: 'tulip' }, tree: 'cherry', level: 3, days: 26 });
  assert.equal(
    letterFacts({ album: {}, trees: [], bond: { points: 0 }, level: 1, year: 2026, today: '2026-12-27' }).days,
    null,
  );
  assert.equal(
    letterFacts({ album: {}, trees: [], bond: { met: '2027-01-01' }, level: 1, year: 2026, today: '2026-12-27' }).days,
    null,
    'a clock set ahead',
  );
});

test('the footprint book counts too, and the newest find can be a track', () => {
  const at = (y, m, day) => d(y, m, day).getTime();
  const album = {
    fish: { koi: { count: 1, first: at(2026, 3, 1) } },
    tracks: { fox: { count: 1, first: at(2026, 12, 20) } },
  };
  const f = letterFacts({ album, trees: [], bond: {}, level: 1, year: 2026, today: '2026-12-27' });
  assert.equal(f.finds, 2);
  assert.deepEqual(f.newest, { book: 'tracks', id: 'fox' });
  const lines = factLines({ finds: 1, newest: f.newest, tree: null, level: 1, days: null });
  assert.equal(lines[0], t('letter.fact_finds_one', { thing: t('track.fox') }));
});

test('the spring shoot book counts too, and the newest find can be a shoot', () => {
  const at = (y, m, day) => d(y, m, day).getTime();
  const album = {
    fish: { koi: { count: 1, first: at(2026, 3, 1) } },
    shoots: { morel: { count: 1, first: at(2026, 4, 20) } },
  };
  const f = letterFacts({ album, trees: [], bond: {}, level: 1, year: 2026, today: '2026-12-27' });
  assert.equal(f.finds, 2);
  assert.deepEqual(f.newest, { book: 'shoots', id: 'morel' });
  const lines = factLines({ finds: 1, newest: f.newest, tree: null, level: 1, days: null });
  assert.equal(lines[0], t('letter.fact_finds_one', { thing: t('shoot.morel') }));
});

test('the letter says only what is true, and asks about the year and the next', () => {
  mock.method(Math, 'random', () => 0);
  try {
    const lines = factLines({ finds: 0, newest: null, tree: null, level: 5, days: null });
    assert.deepEqual(lines, [t('letter.fact_close_5')]);
    const full = factLines({ finds: 2, newest: { book: 'flowers', id: 'tulip' }, tree: 'cherry', level: 3, days: 1 });
    assert.deepEqual(full, [
      t('letter.fact_finds', { count: 2, thing: t('garden.kind_tulip') }),
      t('letter.fact_tree', { tree: t('tree.cherry') }),
      t('letter.fact_close_3'),
      t('letter.fact_days_one', { days: 1 }),
    ]);
    const text = composeLetter(lines, 'more hikes');
    assert.equal(text.split('\n')[0], list('letter.hello')[0]);
    assert.ok(text.includes(t('letter.recall', { answer: 'more hikes' })));
    assert.equal(text.split('\n').at(-1), t('letter.ask'));
    assert.ok(!composeLetter(lines, null).includes('more hikes'));
  } finally {
    mock.restoreAll();
  }
});

test('every closeness level has its line', () => {
  for (let level = 1; level <= 5; level++)
    assert.deepEqual(factLines({ finds: 0, newest: null, tree: null, level, days: null }), [
      t(`letter.fact_close_${level}`),
    ]);
});

async function letterStrings(lang) {
  const { strings } = await import(`../src/core/strings/${lang}.js`);
  return Object.entries(strings).filter(([key]) => key.startsWith('letter.'));
}

test('no letter line asks whether a plan was done', async () => {
  for (const lang of ['en', 'ko', 'ja', 'zh-hans']) {
    const entries = await letterStrings(lang);
    assert.ok(entries.length > 0, `${lang} has letter strings`);
    for (const [key, value] of entries)
      assert.ok(
        !/did you|have you done|했어[?？]|했니|した[?？]|できた[?？]|做了吗|完成了吗/i.test([value].flat().join(' ')),
        `${lang} ${key}`,
      );
  }
});

// How the letter comes. Two friends, b the closer; a check is the scene's minute repaint.
const flush = () => new Promise(resolve => setImmediate(resolve));
const PETS = [
  { id: 'a', name: 'Mochi', size: 96 },
  { id: 'b', name: 'Daisy', size: 96 },
];
const BONDS = { a: { points: 50 }, b: { points: 600, met: '2026-03-14' } };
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
  look: null,
  pose: 'idle',
  until: 0,
  target: null,
  trip: null,
});
// The state and the friends in the yard, `writing` reset and the calls forgotten.
function friends(ctx, { pets = PETS, bonds = BONDS, letters = [] } = {}) {
  Object.assign(state.data, { pets, bonds, letters, album: {}, assets: [] });
  state.data.garden ??= { decor: [], plants: [], trees: [], boxed: [] };
  state.views.clear();
  ctx.after(() => state.views.clear());
  for (const pet of pets) state.views.set(pet.id, friendView(pet));
  writes.length = 0;
  backs.length = 0;
  writing = write;
  bringing = () => ({ ok: true, data: null });
}
// A page at `now` with the letter's ways in; `talked` records the friends whose conversation opened.
function page(ctx, { now = d(2026, 12, 27, 10), ...rest } = {}) {
  // A test may open the page more than once, each time at its own date.
  ctx.mock.timers.reset();
  ctx.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: now.getTime() });
  const { nodes } = installDom(ctx, { anyId: true });
  installStorage(ctx);
  state.setData({ ...state.data, garden: { decor: [], plants: [], trees: [], boxed: [] } });
  friends(ctx, rest);
  const talked = [];
  const check = setupLetters({ talk: id => talked.push(id) });
  return { check, talked, $: id => nodes.get(id) ?? document.getElementById(id) };
}
const bubbleOf = id => state.views.get(id).bubble;
// The name tag shows, with an envelope, while the friend's letter waits to be read (friends.css).
const lettered = id => state.views.get(id).button.classList.contains('lettered');

test('the letter is written on the first check from December 26 with the closest friend\u2019s facts', async ctx => {
  const { check, talked } = page(ctx);
  check();
  assert.equal(writes.length, 0, 'the first check only arms');
  check();
  await flush();
  assert.equal(writes.length, 1);
  const [year, friend, lines, text] = writes[0];
  const facts = letterFacts({
    album: {},
    trees: [],
    bond: BONDS.b,
    level: levelOf('b'),
    year: 2026,
    today: '2026-12-27',
  });
  assert.deepEqual([year, friend, lines], [2026, 'b', factLines(facts)]);
  assert.ok(text.endsWith(t('letter.ask')));
  assert.equal(state.data.letters.length, 1, 'kept at once');
  assert.ok(lettered('b'), 'its tag shows the envelope');
  assert.ok(state.views.get('b').label.classList.contains('lettered'), 'on the label the eye reads too');
  assert.ok(!lettered('a'));
  const said = bubbleOf('b');
  assert.ok(list('letter.bubble').includes(said.textContent));
  assert.equal(said.hidden, false);
  assert.ok(said.classList.contains('acts'), 'the bubble can be pressed');
  said.onclick({ stopPropagation() {} });
  assert.deepEqual(talked, ['b'], 'it opens the writer\u2019s conversation');
  assert.equal(bubbleOf('a').hidden, true, 'only the writer says so');
});

test('a later bubble of the same friend is not pressable', async ctx => {
  const { check } = page(ctx);
  check();
  check();
  await flush();
  const { bubble } = await import('../src/yard/views.js');
  bubble(state.views.get('b'), 'Hello');
  assert.ok(!bubbleOf('b').classList.contains('acts'));
  assert.equal(bubbleOf('b').onclick, null);
});

test('a second check while the letter is being written asks nothing', async ctx => {
  const { check } = page(ctx);
  let done;
  check();
  writing = (...args) => new Promise(resolve => (done = () => resolve(write(...args))));
  check();
  check();
  check();
  assert.equal(writes.length, 1);
  done();
  await flush();
  check();
  assert.equal(writes.length, 1, 'written: not asked again');
});

test('a write the backend asks to wait for is tried again at the next check, with nothing on screen', async ctx => {
  const { check, $ } = page(ctx);
  check();
  writing = () => ({ ok: false, error: 'Still answering. Try again in a moment.' });
  check();
  await flush();
  assert.equal(writes.length, 1);
  assert.equal(state.data.letters.length, 0);
  assert.ok(!lettered('b'));
  assert.equal($('toast').children.length, 0, 'no notice');
  assert.equal(bubbleOf('b').hidden, true);
  writing = write;
  check();
  await flush();
  assert.equal(writes.length, 2);
  assert.ok(lettered('b'));
});

test('the letter is delivered by the friend the backend kept it from, and only with its text', async ctx => {
  const { check } = page(ctx);
  check();
  writing = year => ({ ok: true, data: { year, friend: 'a', text: 'Hi', answer: null, at: 1 } });
  check();
  await flush();
  assert.ok(list('letter.bubble').includes(bubbleOf('a').textContent));
  assert.equal(bubbleOf('b').hidden, true);
  assert.ok(lettered('a') && !lettered('b'));
  // A letter cleared meanwhile (its conversation cleared in another window) comes back empty.
  friends(ctx);
  writing = year => ({ ok: true, data: { year, friend: '', text: '', answer: null, at: 1 } });
  check();
  await flush();
  assert.equal(bubbleOf('a').hidden, true);
  assert.equal(bubbleOf('b').hidden, true);
  assert.ok(!lettered('a') && !lettered('b'));
});

test('not before December 15, and once a year', async ctx => {
  let { check } = page(ctx, { now: d(2026, 12, 14, 10) });
  check();
  check();
  await flush();
  assert.equal(writes.length, 0, 'not yet');
  ({ check } = page(ctx, {
    now: d(2026, 12, 28, 10),
    letters: [{ year: 2026, friend: 'b', text: 'Hi', answer: null, at: 1 }],
  }));
  check();
  check();
  await flush();
  assert.equal(writes.length, 0, 'this year has its letter');
  ({ check } = page(ctx, {
    now: d(2027, 12, 15, 10),
    letters: [{ year: 2026, friend: 'b', text: '', answer: 'more hikes', at: 1 }],
  }));
  check();
  check();
  await flush();
  assert.equal(writes.length, 1);
  assert.equal(writes[0][0], 2027);
  assert.ok(writes[0][3].includes(t('letter.recall', { answer: 'more hikes' })), 'last year\u2019s answer');
});

test('a year cleared with its conversation is not written again', async ctx => {
  const { check } = page(ctx, {
    now: d(2026, 12, 28, 10),
    letters: [{ year: 2026, friend: '', text: '', answer: null, at: 1 }],
  });
  check();
  check();
  await flush();
  assert.equal(writes.length, 0);
  assert.ok(!lettered('a') && !lettered('b'));
});

test('the first check shows a letter already there at once, and writes nothing', ctx => {
  const { check } = page(ctx, {
    now: d(2027, 3, 2, 10),
    letters: [{ year: 2026, friend: 'b', text: 'Hi', answer: null, at: 1 }],
  });
  check();
  assert.ok(lettered('b'), 'unread in March too: it stays as the conversation does');
  assert.equal(writes.length, 0);
});

test('opening the writer\u2019s conversation reads the letter, and it stays read after a restart', ctx => {
  const { check } = page(ctx, {
    letters: [{ year: 2026, friend: 'b', text: 'Hi', answer: null, at: 7 }],
  });
  check();
  assert.ok(lettered('b'));
  markLetterRead('a');
  assert.ok(lettered('b'), 'another friend\u2019s conversation reads nothing');
  markLetterRead('b');
  assert.ok(!lettered('b'));
  assert.ok(!state.views.get('b').label.classList.contains('lettered'));
  const again = setupLetters({ talk() {} });
  again();
  assert.ok(!lettered('b'));
});

test('nothing while the window is hidden, or with no friends', async ctx => {
  let { check } = page(ctx);
  document.hidden = true;
  check();
  check();
  await flush();
  assert.equal(writes.length, 0, 'hidden');
  document.hidden = false;
  ({ check } = page(ctx, { pets: [] }));
  check();
  check();
  await flush();
  assert.equal(writes.length, 0, 'no friends');
  // The window the backend hid (visible() from app.js) counts as hidden too.
  friends(ctx);
  const quiet = setupLetters({ talk() {}, visible: () => false });
  quiet();
  quiet();
  await flush();
  assert.equal(writes.length, 0, 'not seen');
});

test('with a mailbox the letter waits there, and a press on it opens the writer\u2019s conversation', async ctx => {
  const talked = [];
  ctx.after(() => {
    markDecor('mailbox', null);
    setupDecor();
  });
  const y = await drawYard(ctx, {
    now: d(2026, 12, 27, 10).getTime(),
    art: ['decor/mailbox.svg'],
    garden: { decor: [{ id: 'box', kind: 'mailbox', x: 0.6, y: 0.6 }], received: ['mailbox'] },
    setup: () => setupDecor({ press: { mailbox: { take: letterPress } } }),
    before: () => friends(ctx),
  });
  for (const pet of PETS) Object.assign(state.views.get(pet.id), friendView(pet));
  const check = setupLetters({ talk: id => talked.push(id) });
  const mailbox = () => y.shown().find(b => b.dataset.kind === 'mailbox');
  check();
  check();
  await flush();
  assert.equal(writes.length, 1);
  assert.equal(mailbox().dataset.mark, 'letter');
  const said = bubbleOf('b');
  assert.ok(list('letter.mailbox_bubble').includes(said.textContent));
  assert.ok(!said.classList.contains('acts'), 'the mailbox is the way in');
  assert.equal(mailbox().title, t('decor.title', { kind: t('decor.kind_mailbox') }), 'not a thing to decorate');
  const press = async () => {
    await mailbox().dispatch('pointerdown', { button: 0, clientX: 10, clientY: 10, pointerId: 1 });
    await mailbox().dispatch('pointerup', { button: 0, clientX: 10, clientY: 10, pointerId: 1 });
  };
  await press();
  assert.deepEqual(talked, ['b']);
  assert.ok(
    [...state.views.values()].every(v => !v.target),
    'no friend walks over',
  );
  let prevented = false;
  await mailbox().dispatch('keydown', { key: 'Enter', preventDefault: () => (prevented = true) });
  assert.deepEqual(talked, ['b', 'b'], 'Enter opens it too');
  assert.ok(prevented);
  markLetterRead('b');
  assert.equal(mailbox().dataset.mark, undefined, 'read: the mark goes');
  assert.equal(letterPress(), false, 'read: a press is the mailbox\u2019s own again');
});

test('a letter that comes while the window hid is not said, and its tag still leads to it', async ctx => {
  page(ctx);
  let seen = true,
    done;
  const check = setupLetters({ talk() {}, visible: () => seen });
  check();
  writing = (...args) => new Promise(resolve => (done = () => resolve(write(...args))));
  check();
  seen = false;
  done();
  await flush();
  assert.equal(state.data.letters.length, 1, 'kept');
  assert.equal(bubbleOf('b').hidden, true, 'nobody there to hear it');
  assert.ok(lettered('b'));
});

test('a failure after the letter came is not left unhandled, and the check goes on', async ctx => {
  const unhandled = [];
  const record = reason => unhandled.push(reason);
  process.on('unhandledRejection', record);
  ctx.after(() => process.off('unhandledRejection', record));
  const { check } = page(ctx);
  // A friend whose bubble cannot be drawn: saying the letter throws.
  state.views.get('b').bubble = null;
  check();
  check();
  await flush();
  await flush();
  assert.deepEqual(unhandled, []);
  assert.equal(state.data.letters.length, 1);
  check();
  await flush();
  assert.equal(writes.length, 1, 'not busy for good, and not asked again');
});

// In the New Year: the writer cheers in a bubble, and its conversation gains the quote and cheer.
function newYear(ctx, { now = d(2027, 1, 2, 9), answer = 'Go camping', friend = 'a', ...rest } = {}) {
  return page(ctx, { now, letters: [{ year: 2026, friend, text: 'hi', answer, at: 1 }], ...rest });
}
const backLine = answer => `${t('letter.back_quote', { answer })}\n${t('letter.back_cheer')}`;

test('on the first day open in the New Year the friend cheers, and its conversation quotes the answer', async ctx => {
  const { check } = newYear(ctx);
  check();
  assert.equal(bubbleOf('a').hidden, true, 'the first check only arms');
  check();
  await flush();
  assert.ok(list('letter.back_bubble').includes(bubbleOf('a').textContent));
  assert.equal(state.views.get('a').pose, 'jump');
  assert.deepEqual(backs, [2026], 'kept once it was said');
  assert.equal(state.data.letters[0].back, true);
  assert.equal(letterEntries(state.data.letters, 'a').at(-1).content, backLine('Go camping'));
  bubbleOf('a').hidden = true;
  check();
  await flush();
  assert.equal(bubbleOf('a').hidden, true, 'once');
  // The next start: the backend kept it.
  const again = setupLetters({ talk() {} });
  again();
  again();
  await flush();
  assert.equal(bubbleOf('a').hidden, true, 'not after a restart either');
  assert.deepEqual(backs, [2026]);
  assert.equal(writes.length, 0);
});

test('no answer, no cheer', async ctx => {
  const { check } = newYear(ctx, { now: d(2027, 1, 1, 0), answer: null });
  check();
  check();
  await flush();
  assert.equal(bubbleOf('a').hidden, true);
  assert.deepEqual(backs, []);
});

test('no cheer while the window is hidden, or with the writer gone', async ctx => {
  let { check } = newYear(ctx);
  const doc = document;
  doc.hidden = true;
  ctx.after(() => (doc.hidden = false));
  check();
  check();
  await flush();
  assert.equal(bubbleOf('a').hidden, true, 'hidden');
  doc.hidden = false;
  ({ check } = newYear(ctx, { friend: 'gone' }));
  check();
  check();
  await flush();
  assert.ok(
    [...state.views.values()].every(v => v.bubble.hidden),
    'nobody else speaks for it',
  );
  assert.deepEqual(backs, []);
});

test('a save that keeps failing is tried again once a run, so the cheer never comes every minute', async ctx => {
  const { check } = newYear(ctx);
  bringing = () => ({ ok: false, error: 'Could not save.' });
  check();
  check();
  await flush();
  check();
  await flush();
  assert.deepEqual(backs, [2026, 2026], 'tried again once');
  check();
  check();
  await flush();
  assert.deepEqual(backs, [2026, 2026], 'not a third time this run');
  assert.equal(state.data.letters[0].back, undefined);
});

test('an answer written from January 1 to 7 counts as brought back, so no cheer follows', async ctx => {
  const { check } = newYear(ctx, { answer: null });
  check();
  check();
  await flush();
  state.setData({ ...state.data, letters: state.data.letters.map(kept => ({ ...kept, answer: 'More walks' })) });
  await answered(2026);
  assert.deepEqual(backs, [2026]);
  assert.equal(state.data.letters[0].back, true);
  check();
  await flush();
  assert.equal(bubbleOf('a').hidden, true, 'no "remembered your answer" a minute after writing it');
  assert.deepEqual(backs, [2026], 'asked once');
});

test('an answer written in December is not brought back, and one for another year is not either', async ctx => {
  newYear(ctx, { now: d(2026, 12, 28), answer: null });
  await answered(2026);
  await answered(2025, d(2027, 1, 2));
  assert.deepEqual(backs, []);
});

test('across midnight into the New Year: writing ends and the answer comes back once', async ctx => {
  const { check } = newYear(ctx, { now: d(2026, 12, 31, 23, 59), answer: 'Go camping' });
  check();
  check();
  await flush();
  assert.equal(bubbleOf('a').hidden, true, 'December: nothing to bring back');
  assert.deepEqual(backs, []);
  assert.equal(writes.length, 0, 'this year already has its letter');
  ctx.mock.timers.setTime(new Date(2027, 0, 1, 0, 1).getTime());
  check();
  await flush();
  assert.ok(list('letter.back_bubble').includes(bubbleOf('a').textContent));
  assert.deepEqual(backs, [2026], 'the answer comes back once');
  assert.equal(writes.length, 0, 'no new letter for 2027 in January');
  check();
  await flush();
  assert.deepEqual(backs, [2026], 'once');
});
