// The seasons, shared by the yard, the sprites and the desktop overlay: which one the calendar or
// the person's choice gives, and which side of the equator the system's time zone is on.

/** The four seasons, in the order of the year north of the equator. */
export const SEASONS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);
/** A new yard and desktop wardrobe share spring until a different season or Auto is chosen. */
export const DEFAULT_SEASON = 'spring';
/** Whether a value is one of the four seasons (an 'auto' or unknown choice is not). */
export const isSeason = value => SEASONS.includes(value);
// The season by the month: March to May is spring north of the equator, autumn south of it.
const BY_MONTH = [
  'winter',
  'winter',
  'spring',
  'spring',
  'spring',
  'summer',
  'summer',
  'summer',
  'autumn',
  'autumn',
  'autumn',
  'winter',
];
export function seasonFor(date, south = false) {
  return BY_MONTH[(date.getMonth() + (south ? 6 : 0)) % 12];
}
/** The year the run of the season at `date` began: a winter north of the equator, or a summer
 * south of it, runs across New Year and belongs to the year it began in. */
export function seasonYear(date, south = false) {
  const shift = south ? 6 : 0,
    season = seasonFor(date, south);
  let month = date.getMonth(),
    year = date.getFullYear();
  for (let i = 0; i < 11 && BY_MONTH[(month + 11 + shift) % 12] === season; i++) {
    month -= 1;
    if (month < 0) [month, year] = [11, year - 1];
  }
  return year;
}
export function selectedSeason(date, south = false, choice = 'auto') {
  return isSeason(choice) ? choice : seasonFor(date, south);
}
// South of the equator, by the time zone the system is set to: no location is asked for.
const SOUTH =
  /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea|Efate|Port_Moresby)|^America\/(Argentina|Buenos_Aires|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Lima|Bahia|Recife|Maceio|Campo_Grande|Cuiaba|Punta_Arenas)|^Africa\/(Johannesburg|Maputo|Harare|Windhoek|Lusaka|Gaborone|Maseru|Mbabane|Blantyre|Lubumbashi)|^Indian\/(Mauritius|Reunion|Antananarivo)|^Atlantic\/Stanley/;
export const southern = zone => SOUTH.test(zone || '');
/** Whether the system's own time zone is south of the equator; read when needed, not as a module loads. */
export const systemSouth = () => southern(Intl.DateTimeFormat().resolvedOptions().timeZone);

// The choice comes with the app's state, so the window calls the returned function when that
// changes; storage changes (where a version before 1.4.0 kept it) and the minute tick still count.
export function setupSeason({ read, apply, minute, events = window, now = () => new Date(), south = false }) {
  const refresh = date => apply(selectedSeason(date, south, read() ?? DEFAULT_SEASON));
  refresh(now());
  minute(refresh);
  events.addEventListener('storage', event => {
    if (event.key === 'season' || event.key === null) refresh(now());
  });
  return () => refresh(now());
}
