// An event's dates as numbers (MM * 100 + DD), north and south of the equator, with nothing else
// to them: events.js reads them for the yard, and the website's cards for their dates (YearStory.vue),
// so this module imports nothing.

/** A month-day (MM-DD) as MM * 100 + DD. */
export const day = text => {
  const [m, d] = text.split('-').map(Number);
  return m * 100 + d;
};
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// Six months on, the last day of a month that is shorter there kept to its end (`last`: February
// 29 for an event that ends on the 31st).
const later = (md, last) => {
  const month = ((Math.floor(md / 100) + 5) % 12) + 1,
    days = month === 2 && last ? 29 : DAYS[month - 1];
  return month * 100 + Math.min(md % 100, days);
};

/** An event's first and last days as numbers: its own southern dates (`south`) when it has them,
 * else six months on, unless it keeps its dates everywhere (`fixed`). */
export function datesOf(event, south) {
  if (south && event.south) return [day(event.south.from), day(event.south.to)];
  const from = day(event.from),
    to = day(event.to);
  return south && !event.fixed ? [later(from, false), later(to, true)] : [from, to];
}

/** An event's first and last days as month-days (MM-DD), north or (`south`) south of the equator,
 * as the app keeps them: the website's cards show both. */
export function monthDays(event, south = false) {
  const md = n => `${String(Math.floor(n / 100)).padStart(2, '0')}-${String(n % 100).padStart(2, '0')}`;
  return datesOf(event, south).map(md);
}
