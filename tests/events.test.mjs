// Seasonal events: when each is on, north and south of the equator (src/yard/events.js).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import './support/content.mjs';
import { setLanguageForTests } from '../src/core/i18n.js';
import { bite, bugChances } from '../src/yard/catalog.js';
import { boostOf, eventDates, eventOn, eventStart, giftEvent, inEvent, rainOf } from '../src/yard/events.js';
import { autoWeather } from '../src/yard/scene.js';

const on = (iso, south = false) => eventOn(new Date(`${iso}T12:00:00`), south)?.id ?? null;

test('each event is on from its first day to its last, and not around it', () => {
  assert.equal(on('2026-04-01'), 'blossom');
  assert.equal(on('2026-04-20'), 'blossom');
  assert.equal(on('2026-04-21'), null);
  assert.equal(on('2026-08-01'), 'fireflies');
  assert.equal(on('2026-10-01'), 'harvest');
  assert.equal(on('2026-11-14'), null);
  assert.equal(on('2026-11-15'), 'lights', 'the lights start in mid-November');
  assert.equal(on('2026-12-31'), 'lights');
  assert.equal(on('2027-01-03'), 'newyear');
  assert.equal(on('2026-05-15'), null);
  assert.equal(on('2026-06-15'), 'rainy', 'the rainy season in early summer');
  assert.equal(on('2026-07-11'), null);
  assert.equal(on('2026-10-16'), null);
  assert.equal(on('2026-11-01'), 'leaves', 'falling leaves in late autumn');
  assert.equal(on('2026-11-13'), null);
});

test('south of the equator the seasons come six months later, the new year and the winter lights do not', () => {
  assert.equal(on('2026-10-05', true), 'blossom', 'spring in October');
  assert.equal(on('2026-04-05', true), 'harvest', 'the harvest moon in April');
  assert.equal(on('2027-01-03', true), 'newyear');
  assert.equal(on('2026-06-20', true), null, 'no winter lights in June');
  assert.equal(on('2026-12-20', true), 'lights', 'the winter lights keep December');
  // Six months on, the rainy season would fall under the winter lights and the new year, which come
  // first, so there it keeps dates of its own: between the new year and the firefly nights.
  assert.equal(on('2027-01-08', true), 'rainy');
  assert.equal(on('2027-01-19', true), 'rainy');
  assert.equal(on('2027-01-20', true), 'fireflies');
  assert.equal(on('2026-05-01', true), 'leaves', 'falling leaves in May');
  // Dates that cross the end of the year.
  assert.ok(inEvent({ from: '12-20', to: '01-05' }, '1-2'));
  assert.ok(!inEvent({ from: '12-20', to: '01-05' }, '6-2'));
  // Six months on stays inside the month it lands in: August 31 is the last of February.
  assert.ok(inEvent({ from: '08-31', to: '09-10' }, '2-28', true), 'the first day is not lost');
  assert.ok(!inEvent({ from: '08-31', to: '09-10' }, '2-27', true));
  assert.ok(inEvent({ from: '08-20', to: '08-31' }, '2-29', true), 'a leap day at the end');
});

test('an event knows the first day of this time round, at midnight, north or south', () => {
  const day = (iso, south = false) =>
    eventStart(eventOn(new Date(`${iso}T12:00:00`), south), new Date(`${iso}T12:00:00`), south);
  assert.equal(day('2026-10-01').getTime(), new Date('2026-09-08T00:00:00').getTime());
  assert.equal(day('2027-04-05', true).getTime(), new Date('2027-03-08T00:00:00').getTime(), 'six months on');
  // Dates that cross the end of the year began the year before.
  const winter = { from: '12-20', to: '01-05' };
  assert.equal(
    eventStart(winter, new Date('2027-01-02T12:00:00')).getTime(),
    new Date('2026-12-20T00:00:00').getTime(),
  );
});

test('an event brings more small life and kinds of its own, only while it is on', () => {
  assert.ok(boostOf('fireflies', 'fireflies') > 1, 'richer in its own event');
  assert.equal(boostOf('fireflies', 'petals'), 1);
  assert.equal(boostOf(null, 'petals'), 1);
  const golden = event => bugChances('summer', 'night', 'clear', event).some(b => b.id === 'golden_firefly');
  assert.equal(golden(null), false, 'not without the event');
  assert.equal(golden('fireflies'), true);
  for (let i = 0; i < 200; i++)
    assert.notEqual(
      bite('autumn', 'night', 'clear', Math.random).fish.id,
      'moon_carp',
      'the moonlight carp waits for its moon',
    );
});

// The same dates the backend is checked against (src-tauri/src/pets/content.rs), so the two cannot
// drift apart: every boundary of every event, north and south.
test('the page sees each event on the dates the backend checks', () => {
  const { cases } = JSON.parse(readFileSync(new URL('./fixtures/event-dates.json', import.meta.url), 'utf8'));
  for (const { day, south, event } of cases) assert.equal(on(day, south), event, `${day} ${south ? 'south' : 'north'}`);
});

test('an event names its dates in the person language, six months on in the south', t => {
  t.after(() => setLanguageForTests('en'));
  setLanguageForTests('en');
  assert.equal(eventDates('harvest'), 'Sep 8 – Oct 15');
  assert.equal(eventDates('harvest', true), 'Mar 8 – Apr 15');
  assert.equal(eventDates('newyear', true), 'Jan 1 – Jan 7', 'the new year keeps its date');
  assert.equal(eventDates('lights', true), 'Nov 15 – Dec 31');
  assert.equal(eventDates('rainy', true), 'Jan 8 – Jan 19', 'the rainy season has dates of its own there');
  setLanguageForTests('ja');
  assert.equal(eventDates('lights'), '11月15日～12月31日');
  setLanguageForTests('ko');
  assert.equal(eventDates('lights'), '11월 15일~12월 31일');
  assert.equal(eventDates('missing'), '');
});

test('a gift during a calendar festival brings its event in any world', () => {
  const at = iso => new Date(`${iso}T12:00:00`);
  assert.equal(giftEvent(at('2026-12-15'), false, null), 'lights');
  assert.equal(giftEvent(at('2026-12-15'), true, null), 'lights');
  assert.equal(giftEvent(at('2027-01-03'), false, null), 'newyear');
  assert.equal(giftEvent(at('2026-04-05'), false, null), null, 'a seasonal festival still needs its season');
  assert.equal(giftEvent(at('2026-04-05'), false, 'blossom'), 'blossom');
  assert.equal(giftEvent(at('2026-06-15'), false, null), null);
  // An event a picked scene calls up shows, but its gifts keep to its dates (the backend checks
  // them by the day too, src-tauri/src/pets/content.rs).
  assert.equal(giftEvent(at('2026-06-15'), false, 'blossom'), null, 'no cherry sapling in June');
  assert.equal(giftEvent(at('2026-04-05'), false, 'fireflies'), null, 'nor a watermelon in April');
});

// The rainy season rains more often when the weather is on Auto, and its snails and frogs come out
// in the rain as well as between showers; nothing else of the bugs comes out in the rain.
test('the rainy season rains more, and its snails and frogs come out in the rain', () => {
  assert.ok(rainOf('rainy') > 0.4, 'more rain than a summer day');
  assert.equal(rainOf('blossom'), null);
  const blocks = Array.from({ length: 4000 }, (_, i) => i * 1_200_000),
    share = rain => blocks.filter(ms => autoWeather(ms, 'summer', rain) === 'rain').length / blocks.length;
  assert.ok(share(rainOf('rainy')) > share(null) + 0.1, `${share(rainOf('rainy'))} > ${share(null)}`);
  assert.ok(
    blocks.every(ms => autoWeather(ms, 'summer', rainOf('rainy')) !== 'snow'),
    'never snow in summer',
  );
  const wet = (weather, event) => bugChances('summer', 'day', weather, event).map(b => b.id);
  assert.deepEqual(wet('rain', null), [], 'no bugs in the rain otherwise');
  assert.deepEqual(wet('rain', 'rainy').sort(), ['garden_snail', 'tree_frog']);
  for (const id of ['garden_snail', 'tree_frog']) {
    assert.ok(wet('clear', 'rainy').includes(id), `${id} between showers`);
    assert.ok(!wet('clear', null).includes(id), `${id} only in its season`);
  }
  assert.ok(Math.abs(bugChances('summer', 'day', 'rain', 'rainy').reduce((sum, b) => sum + b.chance, 0) - 1) < 1e-12);
  assert.deepEqual(bugChances('summer', 'night', 'rain', 'rainy'), [], 'they sleep at night');
  // The pale chub bites only in its event, and more in the rain.
  const chub = weather =>
    Array.from({ length: 3000 }, () => bite('summer', 'day', weather, Math.random, 'rainy').fish.id).filter(
      id => id === 'pale_chub',
    ).length;
  assert.ok(chub('rain') > chub('clear'), 'likelier in the rain');
  for (let i = 0; i < 300; i++) assert.notEqual(bite('summer', 'day', 'rain', Math.random).fish.id, 'pale_chub');
});

// The landing's cards give each event's dates north and south as the app keeps them.
test('an event gives its month-days north and south', async () => {
  const { monthDays } = await import('../src/yard/event-dates.js');
  const { events } = JSON.parse(readFileSync(new URL('../src/content/events.json', import.meta.url), 'utf8'));
  const of = id => events.find(e => e.id === id);
  assert.deepEqual(monthDays(of('rainy'), true), ['01-08', '01-19'], 'its own southern dates');
  assert.deepEqual(monthDays(of('blossom'), true), ['10-01', '10-20'], 'six months on');
  assert.deepEqual(monthDays(of('blossom'), false), ['04-01', '04-20']);
  assert.deepEqual(monthDays(of('newyear'), true), monthDays(of('newyear'), false), 'a fixed one keeps its dates');
});
