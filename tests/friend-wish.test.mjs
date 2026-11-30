// A friend's wish (src/yard/wish-rules.js, src/yard/wish.js): once a day one friend wishes for
// something the yard can give right now, by the yard's own rules (catalog.js fishHere and
// bugChances, a flower in bud), says so in its bubble, and wears a small tag until it comes true or
// the day ends. The backend keeps the wish and grants it once (src-tauri/src/pets/wish.rs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import './support/content.mjs';
import { installDom } from './support/dom.mjs';

const state = await import('../src/core/state.js');
const { setLanguageForTests, t } = await import('../src/core/i18n.js');
const { BUGS, bugChances, fishHere } = await import('../src/yard/catalog.js');
const { STAGES } = await import('../src/yard/growth.js');
const rules = await import('../src/yard/wish-rules.js');
const { renderWish } = await import('../src/yard/wish.js');

const MIN = 60_000;
const NOON = new Date(2026, 6, 15, 12).getTime();
const yard = (at = {}) => ({
  season: 'summer',
  period: 'day',
  weather: 'clear',
  event: null,
  fishing: true,
  wildlife: true,
  plants: [],
  now: NOON,
  dayEnds: rules.dayEnds(new Date(NOON)),
  ...at,
});
const kinds = (choices, book) => choices.filter(c => c.book === book).map(c => c.kind);
const ids = list => list.map(k => k.id);

test('every wish offered is one the yard can give right now', () => {
  const day = rules.wishChoices(yard());
  assert.deepEqual(kinds(day, 'fish'), ids(fishHere('summer', 'day')), 'what bites now');
  assert.deepEqual(kinds(day, 'bug'), ids(bugChances('summer', 'day', 'clear')), 'what flies now');
  assert.deepEqual(kinds(day, 'flower'), [], 'no flower without a bud');
  assert.ok(day.every(c => c.weight > 0));
  // At night in summer, fireflies; no butterflies.
  const night = kinds(rules.wishChoices(yard({ period: 'night' })), 'bug');
  assert.ok(night.includes('firefly') && !night.includes('cabbage_white'), night.join());
  assert.deepEqual(kinds(rules.wishChoices(yard({ weather: 'rain' })), 'bug'), [], 'no bugs in the rain');
  // A kind of an event only while the event is on.
  assert.ok(!night.includes('golden_firefly'));
  assert.ok(kinds(rules.wishChoices(yard({ period: 'night', event: 'fireflies' })), 'bug').includes('golden_firefly'));
  // A place without water or wildlife offers neither.
  assert.deepEqual(rules.wishChoices(yard({ fishing: false, wildlife: false })), []);
  assert.ok(BUGS.length > kinds(day, 'bug').length, 'not every bug, only the ones about now');
});

test('a flower is wished for only in bud, and only when it blooms before the day ends', () => {
  const bloomsAt = STAGES.at(-1).at,
    plant = (id, kind, bloomsIn, more = {}) => ({ id, kind, planted: NOON - bloomsAt + bloomsIn, ...more });
  const plants = [
    plant('a', 'sunflower', 60 * MIN),
    plant('b', 'rose', 100 * MIN),
    plant('c', 'lavender', 3.5 * 60 * MIN),
    plant('d', 'lily', -5 * MIN, { bloomed: true }),
    plant('e', 'sunflower', 30 * MIN),
  ];
  assert.deepEqual(
    kinds(rules.wishChoices(yard({ plants })), 'flower'),
    ['sunflower', 'rose'],
    'in bud, each kind once; not one still a surprise (its kind shows in bud) nor one in bloom',
  );
  assert.deepEqual(
    kinds(rules.wishChoices(yard({ plants, dayEnds: NOON + 45 * MIN })), 'flower'),
    ['sunflower'],
    'late in the day, only a bud that opens before midnight',
  );
  assert.deepEqual(
    kinds(rules.wishChoices(yard({ plants, fishing: false, wildlife: false })), 'flower'),
    ['sunflower', 'rose'],
    'indoors too: a pot blooms there',
  );
});

test('a wish picks a book first, then a kind by how often it comes', () => {
  const choices = [
    { book: 'fish', kind: 'carp', weight: 1 },
    { book: 'fish', kind: 'eel', weight: 3 },
    { book: 'bug', kind: 'firefly', weight: 0.1 },
  ];
  const rolls =
    (...values) =>
    () =>
      values.shift();
  assert.deepEqual(rules.pickWish(choices, rolls(0.1, 0.9)), { book: 'fish', kind: 'eel' });
  assert.deepEqual(rules.pickWish(choices, rolls(0.1, 0.1)), { book: 'fish', kind: 'carp' });
  assert.deepEqual(
    rules.pickWish(choices, rolls(0.9, 0.5)),
    { book: 'bug', kind: 'firefly' },
    'a rare book is as likely',
  );
  assert.equal(rules.pickWish([], Math.random), null);
});

test('a wish is open on its own day until granted, and only what it asked for answers it', () => {
  const wish = { day: '2026-07-15', friend: 'pip', book: 'bug', kind: 'firefly', since: 0, granted: false };
  assert.ok(rules.wishOpen(wish, '2026-07-15'));
  assert.ok(!rules.wishOpen(wish, '2026-07-16'), 'it ends with its day');
  assert.ok(!rules.wishOpen({ ...wish, granted: true }, '2026-07-15'));
  assert.ok(!rules.wishOpen(undefined, '2026-07-15'));
  assert.ok(rules.answers(wish, '2026-07-15', 'bug', 'firefly'));
  assert.ok(!rules.answers(wish, '2026-07-15', 'bug', 'heike_firefly'));
  assert.ok(!rules.answers(wish, '2026-07-15', 'fish', 'firefly'));
  assert.ok(!rules.answers(wish, '2026-07-16', 'bug', 'firefly'));
});

test('a friend wishes once a day, after a few minutes with the yard, and never in a game', () => {
  const ask = (at, roll = 0) =>
    rules.mayWish({ today: '2026-07-15', wish: null, seen: rules.WISH_AFTER, busy: false, ...at }, () => roll);
  assert.ok(ask({}));
  assert.ok(!ask({ seen: rules.WISH_AFTER - 1 }), 'not the moment the yard opens');
  assert.ok(!ask({ busy: true }));
  assert.ok(!ask({}, 0.99), 'at a minute of its own, not on the dot');
  assert.ok(!ask({ wish: { day: '2026-07-15', granted: true } }), 'one a day, granted or not');
  assert.ok(!ask({ wish: { day: '2026-07-16' } }), 'nor after a clock set back');
  assert.ok(ask({ wish: { day: '2026-07-14' } }), 'yesterday’s ended');
});

test('the wish line is the same in the yard and on the desktop, and names the kind in every language', async () => {
  const wish = { day: '2026-07-15', friend: 'pip', book: 'fish', kind: 'carp', since: 0, granted: false };
  try {
    for (const language of ['ko', 'en', 'ja', 'zh-hans']) {
      await setLanguageForTests(language);
      const line = rules.wishLine(wish);
      assert.equal(line, rules.wishLine({ ...wish }), language);
      assert.ok(line.includes(t('catch.fish_carp')), `${language}: ${line}`);
      assert.ok(rules.wishLine({ ...wish, book: 'flower', kind: 'tulip' }).includes(t('garden.kind_tulip')));
      assert.ok(rules.wishLine({ ...wish, book: 'bug', kind: 'firefly' }).includes(t('catch.bug_firefly')));
    }
  } finally {
    await setLanguageForTests('en');
  }
});

test('the wish is looked at once a minute and on what already happens, never in the frame loop', () => {
  const source = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
  const app = source('app.js'),
    life = app.slice(app.indexOf('const YARD_LIFE'), app.indexOf('];', app.indexOf('const YARD_LIFE')));
  assert.ok(!/wish/i.test(life.replace('wishAt', '')), 'nothing in the frame loop');
  assert.match(source('yard/wish.js'), /everyMinute\(/);
  const caught = source('yard/catch.js');
  assert.match(caught, /wishAnswered\('fish', fish\.id\)/, 'a fish caught');
  assert.match(caught, /wishAnswered\('bug', bug\.id\)/, 'a bug caught');
  assert.match(source('yard/garden.js'), /wishAnswered\('flower', plant\.kind\)/, 'a flower in bloom');
  assert.match(source('overlay/overlay.js'), /hearWish\(/, 'the desktop says it too');
});

test('the friend who wished wears a picture and one word until it comes true or the day ends', ctx => {
  installDom(ctx, { anyId: true });
  const before = state.data,
    label = document.createElement('div'),
    other = document.createElement('div'),
    view = (id, node) => ({ pet: { id, name: id }, label: node, bubble: { hidden: true } });
  state.views.set('pip', view('pip', label));
  state.views.set('miso', view('miso', other));
  ctx.after(() => {
    state.setData(before);
    state.views.delete('pip');
    state.views.delete('miso');
  });
  const wish = { day: '2026-07-15', friend: 'pip', book: 'fish', kind: 'carp', since: 0, granted: false };
  state.setData({ ...before, garden: { wish } });
  renderWish('2026-07-15');
  const mark = label.children.find(node => node.classList?.contains('wish-mark'));
  assert.ok(mark, 'the tag is on the friend who wished');
  assert.equal(mark.textContent, t('wish.mark'), 'one word beside the picture, no sentence');
  assert.equal(mark.dataset.kind, 'carp');
  assert.equal(mark.title, rules.wishLine(wish), "the friend's own words for it, on hover");
  assert.ok(!other.children.some(node => node.classList?.contains('wish-mark')), 'and on nobody else');
  renderWish('2026-07-15');
  assert.equal(label.children.filter(node => node.classList?.contains('wish-mark')).length, 1, 'drawn once');
  renderWish('2026-07-16');
  assert.ok(mark.removed, 'gone with the day');
  state.setData({ ...before, garden: { wish: { ...wish, granted: true } } });
  renderWish('2026-07-15');
  assert.equal(
    label.children.filter(node => node.classList?.contains('wish-mark') && !node.removed).length,
    0,
    'gone once granted',
  );
});

// Feedback: in a small window the tag crowds the yard. There it shows only the picture, and a press
// on the tag (or pointing at it) gives the friend's own words again; the tag used to let the pointer
// through, so pointing at it showed nothing.
test('a press on the wish tag makes its friend say the wish again', ctx => {
  installDom(ctx, { anyId: true });
  const before = state.data,
    label = document.createElement('div'),
    bubble = document.createElement('div');
  bubble.hidden = true;
  const v = { pet: { id: 'pip', name: 'pip' }, label, bubble, px: 0, py: 0 };
  state.views.set('pip', v);
  ctx.after(() => {
    clearTimeout(v.bubbleTimer);
    state.setData(before);
    state.views.delete('pip');
  });
  const wish = { day: '2026-07-15', friend: 'pip', book: 'fish', kind: 'carp', since: 0, granted: false };
  state.setData({ ...before, garden: { wish } });
  renderWish('2026-07-15');
  const mark = label.children.find(node => node.classList?.contains('wish-mark'));
  mark.dispatch('click');
  assert.equal(bubble.hidden, false, 'the friend speaks');
  assert.match(bubble.textContent, new RegExp(rules.wishLine(wish).slice(0, 8)));
});

test('the wish tag takes the pointer, and a small window shows only its picture', () => {
  const css = readFileSync(new URL('../src/styles/friends.css', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  const tag = css.match(/\.wish-mark \{([^}]*)\}/)?.[1] || '';
  assert.match(tag, /pointer-events: auto/);
  assert.match(css, /body\.compact \.wish-mark > span \{[^}]*display: none/);
});

// A wish that comes true while the yard is not seen and its friend is out on the desktop is told
// there (commands/friends.rs wish_granted): the desktop thanks, sets its gift out and cheers a level,
// and the yard, unseen, does none of it again.
test('a wish told on the desktop is told there once, not again in the yard', () => {
  const source = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
  const wish = source('yard/wish.js'),
    thank = wish.slice(wish.indexOf('function thank('), wish.indexOf('\n}\n', wish.indexOf('function thank(')));
  assert.match(thank, /if \(answer\.desktop\) \{[^}]*return \[\];/s, 'the yard leaves it to the desktop');
  // The thanks is a hop where the friend stands: a stroll stops first, and a friend held only says it.
  // A stroll stops (and that spot is kept, trips.js stay); a friend on its way where the person
  // sent it keeps going and says it walking, since the walk would cut a hop short.
  assert.match(thank, /if \(strolling\(v\)\) \{\s*release\(v\);\s*stay\(v\);\s*\}/);
  assert.match(thank, /if \(!v\.drag && !v\.target\) pose\(v, 'jump', 1300\);/);
  // Told on the desktop, a first gift of its kind still waits in the album marked new.
  assert.match(thank, /if \(answer\.desktop\) \{[^}]*markNew\('gift'\)/);
  const overlay = source('overlay/overlay.js');
  assert.match(overlay, /event\.type === 'wished'\) wished\(v, event\)/, 'the desktop hears it');
  const told = overlay.slice(
    overlay.indexOf('function wished('),
    overlay.indexOf('\n}\n', overlay.indexOf('function wished(')),
  );
  assert.match(told, /wishHeard = /, 'and does not say it twice when the state comes');
  assert.match(told, /brought\.add\(event\.decorId\)/, 'its gift pops up beside it');
  assert.match(told, /celebrate\(v\)/, 'a level it reached is cheered');
  // A gift that waits in the album (a full yard: no decorId) is still said, as for any desktop gift.
  assert.match(told, /else if \(event\.gift\) later\(1, \(\) => tell\(v, pick\(list\('decor\.gift_album'\)\)\)\)/);
});

// A flower can bloom, and grant a wish, while the window is hidden and no friend is on the desktop:
// the thanks waits for the yard to be seen instead of playing to an empty screen.
test('a wish granted while nobody sees the yard is thanked when it is seen', () => {
  const wish = readFileSync(new URL('../src/yard/wish.js', import.meta.url), 'utf8');
  // Each step waits while the yard is not seen, the gift and the level after the thanks too
  // (core/seen.js inTurn; tests/seen.test.mjs).
  assert.match(wish, /inTurn\(thank\(answer, received\)\)/);
  assert.doesNotMatch(wish, /setTimeout\(/, 'no step on a timer of its own');
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /seenNow\(\)/, 'the app says when the yard is seen again');
});
