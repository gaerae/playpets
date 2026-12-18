// Every day in the yard has a look of its own, made only of what the yard already draws and plays:
// where the two clouds stand in a clear sky (clouds.js), how hard the breeze blows through the trees,
// the flowers and the grass (garden.css, scenery.css: `data-wind` on the yard), and which birds
// call (sound.js). Nothing new is drawn, so nothing stands apart from the painting.
// A day begins with the morning, at five on the clock (scene.js periodFor). The yard shows a new
// day's look only where nobody sees it change (showDay): a cloud moving or every sway restarting at
// once in front of someone would look like a glitch. The same day always looks the same.

import { seeded } from '../core/math.js';

/** When a yard day begins, in hours after midnight: the morning's start. */
const MORNING = 5;

/** The number of the yard day `ms` falls in, by the person's clock: from five one morning to five
 * the next on the clock, on the days the clocks go forward or back too. */
export function yardDay(ms) {
  const date = new Date(ms),
    day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return date.getHours() < MORNING ? day - 1 : day;
}

// The day whose look the yard shows (showDay).
let shown = null;
/** Shows the day `ms` falls in if `unwatched` (nobody sees the yard, or it is repainted whole, as
 * on its first paint or a change of place); otherwise the day already shown stays. */
export function showDay(ms, unwatched) {
  if (unwatched || shown === null) shown = yardDay(ms);
}
/** The day the yard shows. */
export const shownDay = () => shown ?? yardDay(Date.now());
/** The look of the day the yard shows. */
export const shownLook = () => dayLook(shownDay());

/** Where the big cumulus and the small cloud stand in a clear sky: each one's left, top and width, as
 * shares of the yard. The first is the sky as it always was; each was checked on every outdoor place
 * at a wide and a small window, clear of the hills and apart from the other. */
export const CLOUD_LAYOUTS = [
  { cumulus: [0.07, 0.13, 0.27], small: [0.58, 0.2, 0.19] },
  { cumulus: [0.64, 0.12, 0.26], small: [0.2, 0.19, 0.18] },
  { cumulus: [0.3, 0.14, 0.25], small: [0.74, 0.18, 0.17] },
  { cumulus: [0.46, 0.11, 0.28], small: [0.05, 0.2, 0.17] },
  { cumulus: [0.12, 0.16, 0.22], small: [0.68, 0.21, 0.16] },
];

/** How often birds call on a day of each wind, against the scene's own rate: more on a still day. */
const BIRD_RATE = { calm: 1.2, light: 1, breezy: 0.75 };

// Two draws of day `day`, from a seed spread over the day's number (neighbouring days' first draws
// would run alike), the first draw let go for the same reason.
function draws(day) {
  const rng = seeded(Math.imul(day, 2654435761) ^ 0x5bd1e995);
  rng();
  return [rng(), rng()];
}
// The wind a day draws: a light breeze half the days, calm or breezy a quarter each.
function drawnWind(day) {
  const [r] = draws(day);
  return r < 0.25 ? 'calm' : r < 0.75 ? 'light' : 'breezy';
}

/** The look of yard day `day`: its cloud layout (an index of CLOUD_LAYOUTS, never the day before's),
 * its wind (calm, light or breezy, never calm or breezy three days running), the birds it keeps of
 * a scene's `kinds` (all but one, the one left out changing day to day) and how often they call. */
export function dayLook(day) {
  const drawn = drawnWind(day),
    wind = drawn !== 'light' && drawnWind(day - 1) === drawn && drawnWind(day - 2) === drawn ? 'light' : drawn,
    // Steps of 2 or 3 round the layouts: the next day's is never the same.
    clouds =
      (((day * 2 + Math.floor(day / CLOUD_LAYOUTS.length)) % CLOUD_LAYOUTS.length) + CLOUD_LAYOUTS.length) %
      CLOUD_LAYOUTS.length,
    [, left] = draws(day);
  return {
    clouds,
    wind,
    birdRate: BIRD_RATE[wind],
    birds: kinds => (kinds.length < 2 ? kinds : kinds.filter((_, i) => i !== Math.floor(left * kinds.length))),
  };
}

/** The yard's mark for the wind of the day `ms` (a Date or a time) falls in (garden.css, scenery.css). */
export const windMark = () => `wind-${shownLook().wind}`;
