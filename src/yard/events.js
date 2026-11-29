// Seasonal events: a cherry blossom festival, the rainy season, firefly nights, the harvest moon,
// falling leaves, winter lights and the new year. What there is, when, and what each brings comes
// from src/content/events.json: its dates (month-day, north of the equator; south of it they come
// six months later, except the ones fixed to the calendar and the ones with "south" dates of their
// own, where six months on would fall under a fixed one), the scene that calls it up on any day
// when the season is picked by hand ("scene": seasons, and periods and weathers when it names
// them), its gifts (the decorations marked with it in catalog.json "event", brought in catalogue
// order), what it adds to the scenery ("boost": more petals, butterflies or fireflies), how it looks
// ("looks": a class on the yard whose rules are in scenery.css), how often Auto's weather rains
// ("rain") and the leaf piles it lays on the grass ("piles", leaf-piles.js). Fish, bugs and flowers
// marked with an event come only during it. Rules only, apart from the page; festival.js shows an
// event, the backend checks its gifts (src-tauri/src/pets/content.rs). How to add one:
// docs/how-to/add-to-the-yard.md.

import { joinList, language, t } from '../core/i18n.js';
import { seasonFor } from '../core/season.js';

/** The events, filled in place from events.json once at start (content.js) or by a test. */
const EVENTS = [];
/** Takes the events (the parsed src/content/events.json). */
export function useEvents(json) {
  EVENTS.splice(0, EVENTS.length, ...(json.events || []));
}

// A month-day as a number (April 1 is 401), and six months on for the south, kept inside the month
// it lands in (August 31 is the last of February: the 28th as a first day, so no year loses it,
// the 29th as a last). The same rule as src-tauri/src/pets/content.rs.
const day = text => {
  const [m, d] = text.split('-').map(Number);
  return m * 100 + d;
};
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const later = (md, last) => {
  const month = ((Math.floor(md / 100) + 5) % 12) + 1,
    days = month === 2 && last ? 29 : DAYS[month - 1];
  return month * 100 + Math.min(md % 100, days);
};

// An event's first and last month-day, north or (`south`) south of the equator: its "south" dates
// when it has them, else six months on unless it is fixed to the calendar.
function datesOf(event, south) {
  if (south && event.south) return [day(event.south.from), day(event.south.to)];
  const from = day(event.from),
    to = day(event.to);
  return south && !event.fixed ? [later(from, false), later(to, true)] : [from, to];
}

/** Whether a month-day (MM-DD) falls in an event's dates, north or (`south`) south of the equator. */
export function inEvent(event, monthDay, south = false) {
  const [from, to] = datesOf(event, south);
  const md = day(monthDay);
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}
/** Midnight on the first day of the time round of an event that `date` falls in. */
export function eventStart(event, date, south = false) {
  const [from, to] = datesOf(event, south);
  const md = (date.getMonth() + 1) * 100 + date.getDate(),
    // dates that cross the end of the year began the year before
    year = date.getFullYear() - (from > to && md < from ? 1 : 0);
  return new Date(year, Math.floor(from / 100) - 1, from % 100);
}
/** An event's dates in the person's language ("Sep 8 – Oct 15"), six months on in the south; ''
 * for no event. Each end is formatted alone: a Japanese range would be bare numbers (09/08～10/15). */
export function eventDates(id, south = false) {
  const event = EVENTS.find(e => e.id === id);
  if (!event) return '';
  const [from, to] = datesOf(event, south);
  // A leap year holds the south's February 29.
  const format = new Intl.DateTimeFormat(language(), { month: 'short', day: 'numeric' }),
    date = md => format.format(new Date(2004, Math.floor(md / 100) - 1, md % 100));
  return t('catch.dates', { from: date(from), to: date(to) });
}
/** The scene that calls an event up when the season is picked by hand, in the person's language
 * ("Summer, Evening, Night, Clear"); '' for no event. */
export function eventScene(id) {
  const asks = EVENTS.find(e => e.id === id)?.scene;
  if (!asks) return '';
  return joinList([
    ...(asks.seasons || []).map(s => t(`catch.season_${s}`)),
    ...(asks.periods || []).map(p => t(`period.${p}`)),
    ...(asks.weathers || []).map(w => t(`weather.${w}`)),
  ]);
}
/** The event on at this date (the person's own clock), or null. */
export function eventOn(date, south = false) {
  const md = `${date.getMonth() + 1}-${date.getDate()}`;
  return EVENTS.find(e => inEvent(e, md, south)) || null;
}
/** Whether a scene is the one an event asks for ("scene" in events.json: its seasons, and its
 * periods and weathers when it names them). */
function sceneCalls(event, { season, period, weather }) {
  const asks = event.scene;
  return (
    !!asks?.seasons?.includes(season) &&
    (!asks.periods || asks.periods.includes(period)) &&
    (!asks.weathers || asks.weathers.includes(weather))
  );
}
/** The event the yard shows: the calendar's, when it is fixed or the yard shows its season; or,
 * with the season picked by hand (`chosen`), the one the scene calls up on any day
 * (docs/decisions/2026-11-12-scenes-before-dates.md). Gifts keep to the dates (giftEvent). */
export function sceneEvent(
  date,
  south = false,
  season = seasonFor(date, south),
  { chosen = false, period, weather } = {},
) {
  const event = eventOn(date, south);
  if (event && (event.fixed || season === seasonFor(date, south))) return event;
  return chosen ? EVENTS.find(e => sceneCalls(e, { season, period, weather })) || null : null;
}
/** Whether the yard's event is the calendar's own today, not one a picked scene called up. */
export const byDate = (id, date, south = false) => !!id && eventOn(date, south)?.id === id;
/** The event a gift asks for: the calendar's when it is fixed (the same in every place and season,
 * so a room or a kept season never costs the winter lights), otherwise the scene's `shown` while it
 * is on by the calendar too: a scene picked by hand calls up the look, not the gifts. */
export function giftEvent(date, south, shown) {
  const event = eventOn(date, south);
  if (event?.fixed) return event.id;
  return byDate(shown, date, south) ? shown : null;
}
/** An event by its id. */
const eventById = id => EVENTS.find(e => e.id === id) || null;
/** The season the yard has to show for an event's gifts to come (giftEvent): its scene's, or null
 * for an event fixed to the calendar, whose gifts come wherever the yard is. */
export function giftSeason(id) {
  const event = eventById(id);
  return event && !event.fixed ? event.scene?.seasons?.[0] || null : null;
}
/** The drawing an event is shown by, if it has one of its own (catalog.json). */
export const eventArt = id => eventById(id)?.art ?? null;
/** How much an event adds to a kind of small life (1 when it adds nothing). */
export const boostOf = (id, what) => eventById(id)?.boost?.[what] ?? 1;
/** The share of Auto's weather blocks that rain while an event is on ("rain", the rainy season's),
 * or null for an event that leaves the weather to its season. */
export const rainOf = id => eventById(id)?.rain ?? null;
/** The leaf piles an event lays on the grass ("piles": their drawing, size and how many), or null. */
export const pilesOf = id => eventById(id)?.piles ?? null;
