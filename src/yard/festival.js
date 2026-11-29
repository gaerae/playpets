// A seasonal event as the person meets it: its name beside the scene label, a card the first time
// it comes each year, and a friend who mentions it. What the events are and when: events.js. A new
// season is met the same way, once each time it comes (seasonCame).
import { joinSentences, list, t } from '../core/i18n.js';
import { pick } from '../core/math.js';
import { seasonYear, systemSouth } from '../core/season.js';
import { unseen, whenSeen } from '../core/seen.js';
import { $, recall, remember, views } from '../core/state.js';
import { artSvg } from './art.js';
import { showCard } from './card.js';
import { eventGifts, giftKind } from './catalog.js';
import { byDate } from './events.js';
import { isFree, release, rest, stay, strolling } from './trips.js';
import { bubble, cheer } from './views.js';
import { scene } from './world.js';
import { worldAllows } from './worlds.js';

/** The friend who says something of the news among `friends`: one standing free, else one out on a
 * stroll, which stops to hop where it stands; never one held, away or busy with what the person
 * started. It rests before wandering on, so the line is said standing. Null when nobody is free. */
export function newsTeller(friends, rng = Math.random) {
  const free = friends.filter(isFree),
    v = free.length ? pick(free, rng) : pick(friends.filter(strolling), rng);
  if (!v) return null;
  if (v.target) {
    release(v);
    stay(v);
  }
  rest(v);
  return v;
}

// The event whose card waits for the window to be shown.
let waiting = null,
  revealTimer;
const eventSeen = () => waiting && eventChanged(waiting);
/** The seasonal event changed (sky.js, when it paints the scene): `event` is the new one, or null. */
export function eventChanged(event) {
  clearTimeout(revealTimer);
  const chip = $('event-chip');
  chip.hidden = !event;
  if (!event) {
    waiting = null;
    return;
  }
  // Its gifts keep to its dates; a scene picked by hand calls up only the look (events.js).
  const name = t(`event.${event.id}.name`),
    about = byDate(event.id, new Date(), systemSouth())
      ? joinSentences([t(`event.${event.id}.about`), t(`event.${event.id}.gift`)])
      : t(`event.${event.id}.about`);
  chip.textContent = name;
  chip.title = about;
  // Once a year, the first time the yard is seen with it: a window started hidden (with desktop
  // mode at login) waits until it is shown, and the friends have come in by then.
  const seen = `event-${event.id}-${new Date().getFullYear()}`;
  if (recall(seen) === '1') return;
  if (unseen()) {
    waiting = event;
    whenSeen(eventSeen);
    return;
  }
  waiting = null;
  revealTimer = setTimeout(() => {
    if (!worldAllows(scene.world, 'seasonalEffects') || scene.event !== event.id) return;
    if (unseen()) {
      eventChanged(event);
      return;
    }
    remember(seen, '1');
    const art = event.art || giftKind(eventGifts(event.id)[0])?.art;
    showCard(art ? artSvg(art, 'class="decor-art"') : '', t('event.started', { name }), about, false);
    const friend = newsTeller([...views.values()]);
    if (friend) bubble(friend, pick(list(`event.${event.id}.lines`)), 4000);
  }, 1800);
}

// The season last told (seasonKey), so each comes with its card once.
const SEASON_TOLD = 'season-told';
/** Names one coming of `season` around `date`, by the year its run began (core/season.js
 * seasonYear): a northern winter or a southern summer past New Year is the one from the year before. */
export const seasonKey = (season, date, south = false) => `${season}-${seasonYear(date, south)}`;
// The season whose card waits for the window to be shown.
let seasonTimer,
  seasonWaiting = null;
function seasonSeen() {
  const season = seasonWaiting;
  seasonWaiting = null;
  if (season && scene.season === season) seasonCame(season);
}
/** The yard's season is `season` (sky.js, as it changes and once at start): a card says what it
 * brings, and a friend hops and says something about it, once per season. The first run only notes
 * it, and a season picked by hand (`chosen`) is no news. A hidden window waits until it is shown. */
export function seasonCame(season, { chosen = false } = {}) {
  if (chosen || !season) return;
  const key = seasonKey(season, new Date(), systemSouth()),
    last = recall(SEASON_TOLD);
  if (last === key) return;
  if (last === null) return remember(SEASON_TOLD, key);
  if (unseen()) {
    seasonWaiting = season;
    whenSeen(seasonSeen);
    return;
  }
  clearTimeout(seasonTimer);
  // After an event's card (1.8 s), which, when both come on one day, goes first.
  seasonTimer = setTimeout(() => {
    if (scene.season !== season || recall(SEASON_TOLD) === key) return;
    if (unseen()) return seasonCame(season);
    remember(SEASON_TOLD, key);
    showCard(
      `<img class="decor-art" src="art/ui/${season}.webp" alt="">`,
      t(`season.${season}.came`),
      t(`season.${season}.about`),
      false,
      null,
      null,
      // What the season brings is the news, so it stays in view.
      { keep: true },
    );
    const friend = newsTeller([...views.values()]);
    if (friend) cheer(friend, `season.${season}.lines`, { say: 4000 });
  }, 2400);
}
