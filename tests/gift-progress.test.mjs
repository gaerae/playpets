import assert from 'node:assert/strict';
import test from 'node:test';
import './support/content.mjs';
import { element, installDom, installStorage } from './support/dom.mjs';

const calls = [];
const events = [];
// What the page told the backend of the yard being seen, per call (commands/friends.rs yard_seen).
const aways = [];
let failGift = false;
let refuseThanks = false;
// Where the backend says a gift went (commands/friends.rs): out on the desktop while the yard is
// not seen and its friend is out there; and the closeness it brought with it.
let answer = { desktop: false, up: false, level: 1 };
globalThis.playPets = {
  receiveGift: async (_x, _y, day, event, from, away) => {
    events.push(event);
    aways.push(away);
    calls.push(['gift', day, from]);
    if (failGift) return { ok: false, error: 'fixture failure' };
    state.data.garden.giftDay = day;
    state.data.garden.giftWait = null;
    return {
      ok: true,
      data: { id: `gift-${calls.length}`, kind: 'bench', x: 0.5, y: 0.5, from, boxed: false, ...answer },
    };
  },
  thanksGift: async (from, level, _x, _y, _day, away, event) => {
    calls.push(['thanks', from, level]);
    events.push(event);
    aways.push(away);
    if (refuseThanks) return { ok: false, error: 'fixture refusal' };
    state.data.garden.thanked = { ...state.data.garden.thanked, [from]: level };
    const memento = level >= 4;
    return {
      ok: true,
      data: {
        id: `thanks-${calls.length}`,
        kind: 'bench',
        x: 0.5,
        y: 0.5,
        from,
        memento,
        boxed: false,
        desktop: answer.desktop,
      },
    };
  },
  waitForGift: async (after, dueAt) => {
    state.data.garden.giftWait = { after, dueAt };
    return { ok: true, data: null };
  },
  befriend: async (id, reason) => {
    calls.push(['befriend', id, reason]);
    return { ok: true, data: {} };
  },
};
const state = await import('../src/core/state.js');
const { measureYard } = await import('../src/yard/field.js');
const { scene } = await import('../src/yard/world.js');
const { daysBetween, giftDue, localDay } = await import('../src/yard/growth.js');
let imports = 0;
const fresh = () => import(`../src/yard/decor.js?gift-progress=${++imports}`);
const flush = () => new Promise(resolve => setImmediate(resolve));
const MIN = 60_000;
const DAY = 86_400_000;
const gifts = () => calls.filter(c => c[0] === 'gift');
const pet = { id: 'gift-friend', size: 100 };

function fixture(t, start = new Date(2026, 0, 5, 12)) {
  let wall = start.getTime();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(Date, 'now', () => wall);
  t.mock.method(Math, 'random', () => 0);
  installDom(t, { anyId: true });
  document.getElementById('yard').getBoundingClientRect = () => ({ width: 1000, height: 700 });
  measureYard();
  calls.length = 0;
  events.length = 0;
  failGift = false;
  refuseThanks = false;
  answer = { desktop: false, up: false, level: 1 };
  const previous = state.data;
  state.setData({
    pets: [pet],
    assets: [],
    bonds: {},
    garden: { giftDay: '2026-01-03', received: ['bench'], decor: [], boxed: [], thanked: {} },
  });
  state.views.clear();
  state.views.set(pet.id, { pet, px: 100, py: 400, bubble: element('span') });
  t.after(() => {
    state.views.clear();
    state.setData(previous);
  });
  const clock = {
    advance(ms) {
      wall += ms;
    },
    get now() {
      return wall;
    },
    get today() {
      return localDay(new Date(wall));
    },
    // Something done together today, as the backend counts it (bond.rs today).
    together(points = 3) {
      state.data.bonds[pet.id] = { ...state.data.bonds[pet.id], day: clock.today, today: points };
    },
  };
  return clock;
}

test('an everyday gift may come every other day, counted in calendar days', () => {
  assert.equal(daysBetween('2026-12-31', '2027-01-02'), 2);
  assert.equal(daysBetween('2026-01-05', '2026-01-04'), -1);
  assert.equal(giftDue('', '2026-01-05', 2), true, 'the first gift has no day before it');
  assert.equal(giftDue('2026-01-04', '2026-01-05', 2), false);
  assert.equal(giftDue('2026-01-03', '2026-01-05', 2), true);
  assert.equal(giftDue('not a day', '2026-01-05', 2), false, 'as the backend, a malformed day gives no gift');
});

test('time alone brings no gift; a friend the person did something with today brings it', async t => {
  const clock = fixture(t);
  // The fixture's day is in the New Year days: their own gifts came already, so the everyday pace.
  const { eventGifts } = await import('../src/yard/catalog.js');
  state.data.garden.received = ['bench', ...eventGifts('newyear')];
  const decor = await fresh();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 0, 'no one did anything with the friend today');
  assert.equal(state.data.garden.giftWait, undefined, 'the wait starts only once someone plays');
  clock.together();
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 0, 'not the moment the person plays');
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.deepEqual(gifts(), [['gift', clock.today, pet.id]]);
  for (let i = 0; i < 3; i++) decor.giftTick();
  clock.advance(DAY);
  clock.together();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 1, 'not the next day');
  clock.advance(DAY);
  clock.together();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 2, 'the day after that');
});

// The loop asks every frame; the system's time zone (Intl) is dear to read that often (4.9 ms a
// second of the yard's idle frames in Chrome's profile), and a day's event changes at most once a
// minute: alone with no one played with it is not read at all, and while a gift waits, once a minute.
test('a gift waiting reads the time zone at most once a minute, and not at all before anyone plays', async t => {
  const clock = fixture(t);
  const decor = await fresh();
  let asked = 0;
  const real = Intl.DateTimeFormat;
  t.mock.method(Intl, 'DateTimeFormat', (...args) => {
    asked++;
    return new real(...args);
  });
  for (let i = 0; i < 20; i++) decor.giftTick();
  assert.equal(asked, 0, 'no one played today');
  clock.together();
  for (let i = 0; i < 20; i++) decor.giftTick();
  assert.equal(asked, 1);
  clock.advance(MIN);
  for (let i = 0; i < 20; i++) decor.giftTick();
  assert.equal(asked, 2);
});

test("the wait is the backend's, so a restart keeps it", async t => {
  const clock = fixture(t);
  clock.together();
  (await fresh()).giftTick();
  await flush();
  const wait = state.data.garden.giftWait;
  assert.equal(wait.after, '2026-01-03');
  assert.equal(wait.dueAt, clock.now + 10 * MIN, 'later gifts wait 10 to 20 minutes');
  clock.advance(10 * MIN - 1);
  (await fresh()).giftTick();
  await flush();
  assert.equal(gifts().length, 0);
  assert.equal(state.data.garden.giftWait, wait, 'the saved wait is kept, not drawn again');
  clock.advance(1);
  (await fresh()).giftTick();
  await flush();
  assert.equal(gifts().length, 1);
});

test('a wait set before the last gift, on an earlier day, malformed or too far ahead is drawn again', async t => {
  for (const saved of [
    { after: '2026-01-01', dueAt: 0 },
    { after: '2026-01-03', dueAt: 'later' },
    'future',
    'yesterday',
  ]) {
    await t.test(JSON.stringify(saved), async t => {
      const clock = fixture(t);
      const at = { future: clock.now + 10 * DAY, yesterday: clock.now - DAY };
      state.data.garden.giftWait = at[saved] ? { after: '2026-01-03', dueAt: at[saved] } : saved;
      clock.together();
      (await fresh()).giftTick();
      await flush();
      assert.equal(gifts().length, 0);
      assert.ok(state.data.garden.giftWait.dueAt <= clock.now + 20 * MIN);
      clock.advance(20 * MIN);
      (await fresh()).giftTick();
      await flush();
      assert.equal(gifts().length, 1);
    });
  }
});

test('the first gift waits five minutes', async t => {
  const clock = fixture(t);
  state.data.garden.giftDay = '';
  state.data.garden.received = [];
  t.mock.method(Math, 'random', () => 0.99);
  clock.together();
  const decor = await fresh();
  decor.giftTick();
  clock.advance(5 * MIN - 1);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 0);
  clock.advance(1);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 1);
});

// Gifts wait in the album without a limit of their own: a friend brings none only once every
// everyday kind is out or waiting already, since one of each waits (garden.rs give).
async function fullYard(t) {
  const clock = fixture(t);
  const { GIFTS, eventGifts } = await import('../src/yard/catalog.js');
  state.data.garden.decor = Array.from({ length: 12 }, (_, id) => ({ id: `${id}`, kind: 'bench', x: 0.5, y: 0.5 }));
  state.data.garden.boxed = GIFTS.filter(g => !g.event && !g.built && g.id !== 'bench').map(g => ({
    id: `w-${g.id}`,
    kind: g.id,
    x: 0.5,
    y: 0.5,
  }));
  // The fixture's day is in the New Year days: their own gift came already.
  state.data.garden.received = ['bench', ...eventGifts('newyear')];
  state.data.bonds[pet.id] = { points: 500 };
  return clock;
}

// Every everyday kind came: a friend brings seeds or a sapling instead, one a week after the last
// gift, whether the yard is full or not (garden.rs packet); a thanks gift for a level is one too.
test('once every everyday kind came, a packet comes a week after the last gift, full yard or not', async t => {
  const clock = await fullYard(t);
  const { GIFTS, eventGifts } = await import('../src/yard/catalog.js');
  state.data.garden.received = [...GIFTS.filter(g => !g.event && !g.built).map(g => g.id), ...eventGifts('newyear')];
  state.data.garden.boxed.push({ id: 'm', kind: 'swing', x: 0.5, y: 0.5, from: pet.id, memento: true });
  clock.together();
  const decor = await fresh();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 0, 'two days after the last is too soon');
  state.data.garden.giftDay = '2025-12-29';
  state.data.garden.giftWait = null;
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 1, 'a week after it');
  // The memento waits already: the level's thanks gift is a packet, asked for as any other.
  decor.thanksTick(1e12);
  decor.thanksTick(2e12);
  await flush();
  assert.deepEqual(
    calls.filter(c => c[0] === 'thanks'),
    [['thanks', pet.id, 4]],
  );
});

// An event with gifts of its own left brings one each day the person plays, not every other day.
test("an event's own gift comes the day after the last; with all of them in, the everyday pace again", async t => {
  const clock = fixture(t);
  state.data.garden.giftDay = '2026-01-04';
  clock.together();
  const decor = await fresh();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.deepEqual(gifts(), [['gift', clock.today, pet.id]]);
  assert.deepEqual(events, ['newyear']);
  const { eventGifts } = await import('../src/yard/catalog.js');
  state.data.garden.received = ['bench', ...eventGifts('newyear')];
  state.data.garden.giftDay = '2026-01-04';
  state.data.garden.giftWait = null;
  calls.length = 0;
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 0, 'an everyday gift waits its two days');
});

// What a full yard still takes, as the backend does: an event's own gift not yet received, and a
// friend's memento when it has none out or waiting (garden.rs gift, thanks).
test("with every kind out or waiting, an event's new gift and a friend's memento still come", async t => {
  const clock = await fullYard(t);
  state.data.garden.received = ['bench'];
  clock.together();
  const decor = await fresh();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.deepEqual(gifts(), [['gift', clock.today, pet.id]]);
  assert.deepEqual(events, ['newyear']);
  decor.thanksTick(1e12);
  decor.thanksTick(2e12);
  await flush();
  assert.deepEqual(
    calls.filter(c => c[0] === 'thanks'),
    [['thanks', pet.id, 4]],
  );
  assert.equal(events.at(-1), 'newyear', 'the thanks gift hears the event too');
});

test('finds set out from the album leave the gifts their room', async t => {
  const clock = fixture(t);
  state.data.garden.decor = Array.from({ length: 12 }, (_, id) => ({
    id: `${id}`,
    kind: 'fish_out',
    holds: ['carp'],
    x: 0.5,
    y: 0.5,
  }));
  state.data.garden.boxed = [];
  clock.together();
  const decor = await fresh();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 1);
});

test('a failed save waits a minute instead of retrying every frame', async t => {
  const clock = fixture(t);
  failGift = true;
  clock.together();
  const decor = await fresh();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 1);
  clock.advance(30_000);
  for (let i = 0; i < 5; i++) decor.giftTick();
  await flush();
  assert.equal(gifts().length, 1);
  clock.advance(30_000);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 2);
});

test('a friend that grew closer brings one gift for the level it reached', async t => {
  const clock = fixture(t);
  const decor = await fresh();
  state.data.bonds[pet.id] = { points: 500 };
  decor.thanksTick(1);
  decor.thanksTick(1e9);
  await flush();
  assert.equal(calls.length, 0, 'not on a day the person did nothing with it');
  clock.together();
  state.data.bonds[pet.id].points = 0;
  const tick = async now => {
    decor.thanksTick(now);
    await flush();
  };
  await tick(0);
  await tick(1e9);
  assert.equal(calls.length, 0, 'level 1 brings none');
  state.data.bonds[pet.id] = { ...state.data.bonds[pet.id], points: 500 };
  await tick(2e9);
  assert.deepEqual(calls, [['thanks', pet.id, 4]], 'a friend already at 4 brings one gift, for 4');
  await tick(3e9);
  assert.equal(calls.length, 1, 'once a level');
  state.data.bonds[pet.id] = { ...state.data.bonds[pet.id], points: 1000 };
  refuseThanks = true;
  await tick(4e9);
  await tick(5e9);
  assert.equal(calls.length, 2, 'a refused level is not asked again at once');
  refuseThanks = false;
  clock.advance(10 * 60_000);
  await tick(6e9);
  assert.deepEqual(calls.at(-1), ['thanks', pet.id, 5], 'but is asked again after a while');
});

test('a level reached while there was no room still brings its gift, one level at a time', async t => {
  const clock = fixture(t);
  const decor = await fresh();
  state.data.garden.thanked = { [pet.id]: 2 };
  clock.together();
  state.data.bonds[pet.id].points = 500;
  for (const now of [1e9, 2e9, 3e9, 4e9]) {
    decor.thanksTick(now);
    await flush();
  }
  assert.deepEqual(calls, [
    ['thanks', pet.id, 3],
    ['thanks', pet.id, 4],
  ]);
});

test('the card says where a gift went: set out, or in the box, a memento as such', async () => {
  const { broughtCard } = await fresh();
  assert.equal(broughtCard({}, 'decor.brought'), 'decor.brought');
  assert.equal(broughtCard({ boxed: true }, 'decor.brought'), 'decor.brought_boxed');
  assert.equal(broughtCard({ memento: true }, 'decor.brought_thanks'), 'decor.brought_memento');
  assert.equal(broughtCard({ memento: true, boxed: true }, 'decor.brought_thanks'), 'decor.brought_memento_boxed');
  assert.equal(broughtCard({ packet: 'seeds', count: 3 }, 'decor.brought'), 'decor.brought_packet_seeds');
  assert.equal(broughtCard({ packet: 'sapling', kind: 'oak' }, 'decor.brought_thanks'), 'decor.brought_packet_sapling');
});

test('no thanks gift is asked for while another gift is on its way', async t => {
  const clock = fixture(t);
  const decor = await fresh();
  clock.together();
  state.data.bonds[pet.id].points = 500;
  decor.thanksTick(1);
  // Both before the first answer comes back: the second waits.
  decor.thanksTick(1e9);
  decor.thanksTick(2e9);
  assert.equal(calls.length, 1);
  await flush();
  assert.deepEqual(calls, [['thanks', pet.id, 4]]);
});

test('during the winter lights the gift asks for them in the garden workshop too', async t => {
  for (const [start, giftDay, expected] of [
    [new Date(2026, 11, 15, 12), '2026-12-01', ['lights']],
    [new Date(2026, 3, 5, 12), '2026-03-20', [null]],
  ]) {
    await t.test(`${start.toDateString()}`, async t => {
      const clock = fixture(t, start);
      const before = { world: scene.world, event: scene.event };
      t.after(() => Object.assign(scene, before));
      state.data.garden.giftDay = giftDay;
      scene.world = 'workshop';
      scene.event = null;
      clock.together();
      const decor = await fresh();
      decor.giftTick();
      clock.advance(20 * MIN);
      decor.giftTick();
      await flush();
      assert.deepEqual(events, expected);
    });
  }
});

// The closeness a gift brings is counted with it, in the backend's one change (receive_gift), so a
// level it brings is cheered where the gift came: the yard cheers it only for a gift it was shown.
test("a gift's closeness comes with it, not in a call of its own", async t => {
  const clock = fixture(t);
  clock.together();
  const decor = await fresh();
  decor.giftTick();
  clock.advance(20 * MIN);
  decor.giftTick();
  await flush();
  assert.equal(gifts().length, 1);
  assert.deepEqual(
    calls.filter(c => c[0] === 'befriend'),
    [],
    'the backend counted it',
  );
});

// With the yard not seen, a gift that is due goes to a friend out on the desktop: the hidden loop
// looks now and then, only friends out there bring it, and the yard shows nothing of it (the
// desktop does, overlay.js). One timer asks, and the backend says where it went, so it never
// comes twice.
test('while the yard is not seen, a due gift comes only through a friend out on the desktop', async t => {
  const clock = fixture(t);
  clock.together();
  // Never one of these yet: the first that comes is new.
  state.data.garden.received = [];
  installStorage(t);
  const decor = await fresh();
  const v = state.views.get(pet.id);
  let frame = 0;
  // The hidden loop's frames, a second apart.
  const away = async (frames = 1) => {
    for (let i = 0; i < frames; i++) {
      frame += 1000;
      decor.awayGiftTick(frame);
      await flush();
    }
  };
  await away(30);
  clock.advance(20 * MIN);
  await away(30);
  assert.equal(gifts().length, 0, 'the friend is in the yard only: the gift waits for the yard');
  state.data.pets = [{ ...pet, onDesktop: true }];
  answer = { desktop: true, up: true, level: 2 };
  // Its wait starts at the next look, as in the yard.
  await away(10);
  clock.advance(20 * MIN);
  let frames = 0;
  while (!gifts().length && frames < 60) {
    await away();
    frames++;
  }
  assert.deepEqual(gifts(), [['gift', clock.today, pet.id]]);
  // A macOS window covered by other apps is still shown to the backend; the page says nobody sees it.
  assert.equal(aways.at(-1), true, 'the backend hears the yard is not seen');
  assert.ok(frames > 1 && frames <= 15, `looked for now and then, not every frame (${frames})`);
  assert.equal(v.bubble.textContent, '', 'the yard says nothing of a gift the desktop shows, nor of its level');
  // A first one of its kind waits in the album as new, as it would after a card in the yard.
  const { newBooks } = await import('../src/yard/card.js');
  assert.ok(newBooks().includes('gift'), 'the album marks the gift new');
  await away(60);
  assert.equal(gifts().length, 1, 'once');
});

test('while the yard is not seen, a thanks gift comes through a friend out on the desktop too', async t => {
  const clock = fixture(t);
  clock.together();
  state.data.bonds[pet.id].points = 60;
  const decor = await fresh();
  const v = state.views.get(pet.id);
  let frame = 0;
  const away = async () => {
    frame += 60_000;
    decor.awayGiftTick(frame);
    await flush();
  };
  for (let i = 0; i < 10; i++) await away();
  assert.equal(calls.filter(c => c[0] === 'thanks').length, 0, 'not from a friend in the yard only');
  state.data.pets = [{ ...pet, onDesktop: true }];
  answer = { desktop: true };
  for (let i = 0; i < 10; i++) await away();
  assert.deepEqual(
    calls.filter(c => c[0] === 'thanks'),
    [['thanks', pet.id, 2]],
  );
  assert.equal(aways.at(-1), true, 'the backend hears the yard is not seen');
  assert.equal(v.bubble.textContent, '');
});

// A packet that a friend out on the desktop brings is said there (overlay.js); it goes to a pocket,
// so the album's Gifts book has nothing new in it.
test('a packet brought on the desktop marks no book new', async t => {
  const clock = fixture(t);
  const { GIFTS, eventGifts } = await import('../src/yard/catalog.js');
  state.data.garden.received = [...GIFTS.filter(g => !g.event && !g.built).map(g => g.id), ...eventGifts('newyear')];
  state.data.garden.giftDay = '2025-12-29';
  state.data.pets = [{ ...pet, onDesktop: true }];
  clock.together();
  installStorage(t);
  answer = { desktop: true, packet: 'seeds', count: 3, kind: undefined };
  const decor = await fresh();
  let frame = 0;
  const away = async (frames = 1) => {
    for (let i = 0; i < frames; i++) {
      frame += 1000;
      decor.awayGiftTick(frame);
      await flush();
    }
  };
  await away(30);
  clock.advance(20 * MIN);
  await away(30);
  assert.equal(gifts().length, 1);
  const { newBooks } = await import('../src/yard/card.js');
  assert.deepEqual(newBooks(), []);
});
