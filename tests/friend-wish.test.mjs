// A friend's wish (src/yard/wish-rules.js, src/yard/wish.js): once a day one friend wishes for
// something the yard can give right now, by the yard's own rules (catalog.js fishHere and
// bugChances, a flower in bud), says so in its bubble, and wears a small tag until it comes true or
// the day ends. The backend keeps the wish and grants it once (src-tauri/src/pets/wish.rs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import './support/content.mjs';
import { installDom } from './support/dom.mjs';

// The backend's answer to a wish let go: the friend who made it.
const calls = [];
globalThis.playPets = {
  letGoWish: async day => {
    calls.push(['letGoWish', day]);
    return { ok: true, data: 'pip' };
  },
  hideWish: async day => {
    calls.push(['hideWish', day]);
    return { ok: true, data: 'pip' };
  },
};
const state = await import('../src/core/state.js');
const { list, setLanguageForTests, t } = await import('../src/core/i18n.js');
const { BUGS, bugChances, fishHere } = await import('../src/yard/catalog.js');
const { STAGES } = await import('../src/yard/growth.js');
const rules = await import('../src/yard/wish-rules.js');
const wishes = await import('../src/yard/wish.js');
const { renderWish } = wishes;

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
  assert.ok(!rules.wishOpen({ ...wish, letGo: true }, '2026-07-15'), 'let go, it ends');
  assert.ok(!rules.answers({ ...wish, letGo: true }, '2026-07-15', 'bug', 'firefly'));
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
  // A packet goes to a pocket, not to the album: it marks no book (decor.js brought, `!d.packet`).
  assert.match(thank, /if \(answer\.desktop\) \{[^}]*!answer\.gift\.packet[^}]*markNew\('gift'\)/);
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
  assert.match(wish, /inTurn\(thank\(answer, received, before\)\)/);
  assert.doesNotMatch(wish, /setTimeout\(/, 'no step on a timer of its own');
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /seenNow\(\)/, 'the app says when the yard is seen again');
});

// Feedback: a wish the person sees cannot come today stayed until midnight. Only the clock ends
// one: a time of day picked by hand can be picked again, and a place with no lake can be left.
test('a wish stays while the day can still give it, and fades once the clock has passed it', () => {
  const wish = (book, kind) => ({ day: '2026-07-15', friend: 'pip', book, kind, since: 0, granted: false });
  const at = (hour, more = {}) => ({
    season: 'summer',
    event: null,
    period: 'auto',
    hour,
    plants: [],
    now: new Date(2026, 6, 15, hour).getTime(),
    dayEnds: rules.dayEnds(new Date(2026, 6, 15)),
    ...more,
  });
  // A bitterling bites in the morning and by day, a cabbage white flies then, a firefly at night.
  assert.ok(rules.stillPossible(wish('fish', 'bitterling'), at(12)), 'by day there is still the day');
  assert.ok(!rules.stillPossible(wish('fish', 'bitterling'), at(18)), 'by evening its time has gone');
  assert.ok(!rules.stillPossible(wish('bug', 'cabbage_white'), at(19)));
  assert.ok(rules.stillPossible(wish('bug', 'firefly'), at(23)), 'the night lasts until midnight');
  assert.ok(rules.stillPossible(wish('bug', 'cabbage_white'), at(9, { period: 'day' })), 'any weather may come');
  assert.ok(
    rules.stillPossible(wish('fish', 'bitterling'), at(18, { period: 'evening' })),
    'a time picked by hand can change',
  );
  const bloomsAt = STAGES.at(-1).at,
    tulip = bloomsIn => ({ id: 't', kind: 'tulip', planted: at(12).now - bloomsAt + bloomsIn });
  assert.ok(rules.stillPossible(wish('flower', 'tulip'), at(12, { plants: [tulip(30 * MIN)] })));
  assert.ok(!rules.stillPossible(wish('flower', 'tulip'), at(12)), 'pulled up, it cannot bloom');
  const late = at(23);
  assert.ok(bloomsAt > 60 * MIN);
  const seed = { id: 't', kind: 'tulip', planted: late.now };
  assert.ok(
    !rules.stillPossible(wish('flower', 'tulip'), { ...late, plants: [seed] }),
    'planted late, it blooms tomorrow',
  );
  assert.ok(!rules.stillPossible(wish('flower', 'tulip'), at(12, { plants: [{ ...tulip(-MIN), bloomed: true }] })));
});

// The yard and its friends for the card tests: one friend, Pip, who wished for a carp today.
function wished(ctx, more = {}, now = Date.now()) {
  installDom(ctx, { anyId: true });
  const before = state.data,
    label = document.createElement('div'),
    bubble = document.createElement('div');
  bubble.hidden = true;
  const v = { pet: { id: 'pip', name: 'Pip' }, label, bubble, px: 0, py: 0 };
  state.views.set('pip', v);
  const wish = { day: '2026-07-15', friend: 'pip', book: 'fish', kind: 'carp', since: 0, granted: false, ...more };
  state.setData({ ...before, pets: [{ id: 'pip', name: 'Pip' }], garden: { wish } });
  ctx.after(() => {
    clearTimeout(v.bubbleTimer);
    state.setData(before);
    state.views.delete('pip');
  });
  renderWish('2026-07-15', now);
  const mark = label.children.find(node => node.classList?.contains('wish-mark'));
  return { v, wish, mark };
}

test('a press on the wish tag opens a card that says what the wish is and how it comes true', ctx => {
  const talked = [];
  const { mark } = wished(ctx);
  wishes.setupWishCard({ talk: id => talked.push(id), hint: () => document.createElement('div') });
  mark.dispatch('click');
  const card = document.getElementById('wish-card');
  assert.equal(card.hidden, false, 'the card opens');
  assert.equal(document.getElementById('wish-card-title').textContent, t('wish.card_title', { name: 'Pip' }));
  assert.equal(document.getElementById('wish-card-name').textContent, t('catch.fish_carp'));
  assert.equal(document.getElementById('wish-card-about').textContent, t('wish.about_fish'));
  assert.equal(document.getElementById('wish-talk').textContent, t('friend.talk_short'));
  assert.equal(document.getElementById('wish-let-go').textContent, t('wish.let_go'));
  document.getElementById('wish-talk').onclick();
  assert.deepEqual(talked, ['pip'], 'Talk opens the chat with the friend who wished');
  assert.equal(card.hidden, true, 'and the card closes');
});

test('the wish card stays beside its tag when the yard changes size', ctx => {
  const { mark } = wished(ctx);
  wishes.setupWishCard({ talk() {}, hint: () => document.createElement('div') });
  const yard = document.getElementById('yard');
  yard.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 700 });
  mark.getBoundingClientRect = () => ({ left: 200, top: 300, bottom: 320, width: 40, height: 20 });
  mark.dispatch('click');
  const card = document.getElementById('wish-card'),
    first = [card.style.left, card.style.top];
  yard.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1400, height: 900 });
  mark.getBoundingClientRect = () => ({ left: 500, top: 420, bottom: 440, width: 40, height: 20 });
  wishes.placeWishCard();
  assert.notDeepEqual([card.style.left, card.style.top], first);
  assert.equal(card.style.top, '446px', 'under the tag where it is now');
  wishes.closeWishCard();
  const closed = [card.style.left, card.style.top];
  mark.getBoundingClientRect = () => ({ left: 10, top: 10, bottom: 30, width: 40, height: 20 });
  wishes.placeWishCard();
  assert.deepEqual([card.style.left, card.style.top], closed, 'a closed card stays put');
});

test('letting a wish go from its card ends it for the day, and its friend takes it kindly', async ctx => {
  const { mark, wish, v } = wished(ctx);
  wishes.setupWishCard({ talk: () => {}, hint: () => null });
  calls.length = 0;
  mark.dispatch('click');
  await document.getElementById('wish-let-go').onclick();
  assert.deepEqual(calls, [['letGoWish', '2026-07-15']], 'for its own day');
  assert.equal(wish.letGo, true);
  assert.ok(mark.removed, 'the tag comes off');
  assert.equal(document.getElementById('wish-card').hidden, true);
  assert.ok(list('wish.let_go_said').includes(v.bubble.textContent), 'its friend takes it kindly');
});

test('a friend that says in the chat it can let its wish go asks before the wish goes', async ctx => {
  const { wish } = wished(ctx);
  calls.length = 0;
  wishes.heardLetGo('pip', '2026-07-15');
  const line = document
    .getElementById('toast')
    .children.find(l => typeof l === 'object' && l.dataset.words === t('wish.let_go_ask', { name: 'Pip' }));
  assert.ok(line, 'asks the owner');
  assert.deepEqual(calls, [], 'nothing goes before the answer');
  const go = line.children.find(c => c.className === 'toast-action');
  assert.equal(go.textContent, t('wish.let_go'));
  await go.onclick({ stopPropagation() {} });
  assert.deepEqual(calls, [['letGoWish', '2026-07-15']]);
  assert.equal(wish.letGo, true);
  calls.length = 0;
  wishes.heardLetGo('miso', '2026-07-15');
  wishes.heardLetGo('pip', '2026-07-15');
  assert.equal(
    document
      .getElementById('toast')
      .children.filter(l => typeof l === 'object' && l.dataset.words === t('wish.let_go_ask', { name: 'Pip' })).length,
    0,
    'the answered line is gone, and none comes for another friend or a wish let go already',
  );
});

test('a wish the day cannot give any more fades, and its friend says so', async ctx => {
  const { mark, wish, v } = wished(ctx, { kind: 'bitterling' });
  calls.length = 0;
  const evening = new Date(2026, 6, 15, 19);
  await wishes.fadeLost(evening, { season: 'summer', event: null, period: 'auto', plants: [] });
  assert.deepEqual(calls, [['letGoWish', '2026-07-15']]);
  assert.equal(wish.letGo, true);
  assert.ok(mark.removed);
  assert.ok(list('wish.faded').includes(v.bubble.textContent), 'its friend says so');
});

// Feedback: the tag stayed on its friend all day. It shows for a few minutes after the wish, then
// rests: it comes back under the pointer or the keyboard (as the name tag does), when the rod is in
// hand for a fish, when what it asks for comes back to the yard, and once when the day is about to
// pass it. Hide for today on the card keeps it off until the day ends.
const at = (hour, minute = 0) => new Date(2026, 6, 15, hour, minute);
const resting = mark => mark.classList.contains('resting');

test('the wish tag shows for a few minutes, then rests until it is wanted', ctx => {
  const { mark } = wished(ctx, {}, at(12).getTime());
  assert.ok(!resting(mark), 'it shows when the wish comes');
  renderWish('2026-07-15', at(12, 4).getTime());
  assert.ok(!resting(mark), 'for a few minutes');
  renderWish('2026-07-15', at(12, 6).getTime());
  assert.ok(resting(mark), 'then it rests');
  const css = readFileSync(new URL('../src/styles/friends.css', import.meta.url), 'utf8').replace(/\s+/g, ' ');
  // Hidden unless pointed at, focused or its card is open; one hiding rule, so the tag still hides
  // while its friend speaks or plays.
  assert.match(
    css,
    /\.pet-label:not\(\.pointing, \.focused\) \.wish-mark\.resting:not\(:hover, \[aria-expanded="true"\]\) \{[^}]*visibility: hidden/,
  );
  assert.doesNotMatch(css, /\.wish-mark\.resting[^{]*\{[^}]*visibility: visible/);
});

test('a resting fish wish comes back while a friend fishes', ctx => {
  const { mark } = wished(ctx, {}, at(12).getTime());
  renderWish('2026-07-15', at(12, 6).getTime());
  wishes.wakeWish('bug', at(12, 6).getTime());
  assert.ok(resting(mark), 'not for another book');
  wishes.wakeWish('fish', at(12, 6).getTime());
  assert.ok(!resting(mark), 'the rod is in hand');
  renderWish('2026-07-15', at(12, 10).getTime());
  assert.ok(!resting(mark), 'for a few minutes');
  renderWish('2026-07-15', at(12, 12).getTime());
  assert.ok(resting(mark));
  const fishing = readFileSync(new URL('../src/yard/catch.js', import.meta.url), 'utf8');
  assert.match(fishing, /wakeWish\('fish'\)/, 'catch.js wakes it when fishing starts');
});

test('a resting tag comes back when its wish can come again, and once before the day passes it', ctx => {
  const { mark } = wished(ctx, { kind: 'bitterling' }, at(12).getTime());
  const place = (fishing, more = {}) => ({
    season: 'summer',
    period: 'day',
    weather: 'clear',
    event: null,
    fishing,
    wildlife: true,
    plants: [],
    chosen: 'auto',
    ...more,
  });
  renderWish('2026-07-15', at(12, 6).getTime());
  wishes.lookAgain(at(12, 6), place(false));
  assert.ok(resting(mark), 'away from the water it stays resting');
  wishes.lookAgain(at(12, 7), place(true));
  assert.ok(!resting(mark), 'back by the water, the bitterling can bite again');
  renderWish('2026-07-15', at(12, 13).getTime());
  wishes.lookAgain(at(12, 13), place(true));
  assert.ok(resting(mark), 'still there, it rests again');
  // A bitterling bites in the morning and by day: past five the evening has come.
  wishes.lookAgain(at(16, 40), place(true));
  assert.ok(!resting(mark), 'the last half hour it can come');
  renderWish('2026-07-15', at(16, 46).getTime());
  wishes.lookAgain(at(16, 46), place(true));
  assert.ok(resting(mark), 'said once');
  wishes.lookAgain(at(16, 40), place(true, { chosen: 'day' }));
  assert.ok(resting(mark), 'a time of day picked by hand does not end it');
});

test('Hide for today takes the tag off until the day ends, and the wish can still come true', async ctx => {
  const { mark, wish } = wished(ctx);
  wishes.setupWishCard({ talk: () => {}, hint: () => null });
  calls.length = 0;
  mark.dispatch('click');
  const hide = document.getElementById('wish-hide');
  assert.equal(hide.textContent, t('wish.hide_today'));
  await hide.onclick();
  assert.deepEqual(calls, [['hideWish', '2026-07-15']], 'for its own day');
  assert.equal(wish.hidden, true);
  assert.ok(mark.removed, 'the tag comes off');
  assert.equal(document.getElementById('wish-card').hidden, true);
  assert.ok(rules.answers(wish, '2026-07-15', 'fish', 'carp'), 'still open');
  renderWish('2026-07-15');
  wishes.wakeWish('fish');
  assert.ok(!state.views.get('pip').wishMark, 'nothing brings it back that day');
});

test('every wish line and word is in all four languages', async () => {
  try {
    for (const language of ['ko', 'en', 'ja', 'zh-hans']) {
      await setLanguageForTests(language);
      for (const key of [
        'wish.card_title',
        'wish.about_fish',
        'wish.about_bug',
        'wish.about_flower',
        'wish.let_go',
        'wish.let_go_ask',
        'wish.hide_today',
      ])
        assert.notEqual(t(key, { name: 'Pip' }), key, `${language} ${key}`);
      assert.ok(t('wish.card_title', { name: 'Pip' }).includes('Pip'));
      assert.ok(t('wish.let_go_ask', { name: 'Pip' }).includes('Pip'));
      assert.ok(list('wish.let_go_said').length >= 2 && list('wish.faded').length >= 2, language);
    }
  } finally {
    await setLanguageForTests('en');
  }
});

test("the card is wired once, the chat sends its day, and the friend's word reaches the yard", () => {
  const source = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
  const app = source('app.js');
  assert.match(app, /setupWish\(\{ talk: openChat, hint: findHint \}\)/);
  assert.match(app, /'wish-let-go': e => heardLetGo\(e\.petId\)/);
  assert.match(source('panel/chat.js'), /call\('chat', [^)]*localDay\(new Date\(\)\)\)/, "the page's own day");
  const html = source('index.html');
  for (const id of [
    'wish-card',
    'wish-card-title',
    'wish-card-art',
    'wish-card-name',
    'wish-card-about',
    'wish-card-hint',
    'wish-talk',
    'wish-let-go',
    'wish-hide',
  ])
    assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /id="wish-card"[^>]*role="dialog"[^>]*aria-labelledby="wish-card-title"[^>]*hidden/);
  const css = source('styles/friends.css').replace(/\s+/g, ' ');
  assert.match(css, /\.wish-card \{[^}]*position: absolute/);
});
