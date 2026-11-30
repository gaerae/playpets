// A friend's wish, apart from the page so it can be checked on its own: what a friend may wish for,
// by the yard's own rules (what bites, what flies, a flower in bud), so a wish can always come true
// the day it is made; when one comes; and the line it is said with. The page asks (wish.js); the
// backend keeps the day's one wish and grants it once (src-tauri/src/pets/wish.rs).
// Design: docs/design/2026-11-24-the-yard-plays-like-a-game.md (follow-up: a friend's wish).

import { lines, t } from '../core/i18n.js';
import { fnv1a } from '../core/math.js';
import { bugChances, fishHere, fishWeight, nameKey, weighted } from './catalog.js';
import { stageOf, untilBloom } from './growth.js';
import { periodFor, WEATHERS } from './scene.js';

/** Minutes the yard is seen on a day before a friend may wish. */
export const WISH_AFTER = 3;
/** After that, the chance each minute that a friend wishes, so it comes at no set time. */
export const WISH_CHANCE = 0.25;
// Each wishable book's catalogue list (catalog.js NAME_KEYS) and the lines a friend wishes with.
const LISTS = { fish: 'fish', bug: 'bugs', flower: 'flowers' };
const LINES = { fish: 'wish.fish', bug: 'wish.bug', flower: 'wish.flower' };

/** Whether `wish` is still open on `today`: made that day, not granted yet and not let go. */
export const wishOpen = (wish, today) => !!wish && wish.day === today && !wish.granted && !wish.letGo;
/** Whether `kind` of `book`, just caught or in bloom, is what the open wish asked for. */
export const answers = (wish, today, book, kind) => wishOpen(wish, today) && wish.book === book && wish.kind === kind;

/** Whether a friend wishes this minute: none yet today (a day after the last, so a clock set back
 * waits), the yard seen for a few minutes, nothing else going on, and a roll of `rng`. */
export function mayWish({ today, wish, seen, busy }, rng = Math.random) {
  if (!today || (wish && wish.day >= today) || seen < WISH_AFTER || busy) return false;
  return rng() < WISH_CHANCE;
}

/** What a friend may wish for now, each with how often it comes: the fish that bite and the bugs
 * that fly at this season, time, weather and event (where the place has water and wildlife), and the
 * flowers in bud that bloom before the day ends (`dayEnds`, ms). A flower still younger keeps its
 * kind a surprise, so it is not named. */
export function wishChoices({ season, period, weather, event = null, fishing, wildlife, plants = [], now, dayEnds }) {
  const fish = fishing
    ? fishHere(season, period, event).map(f => ({ book: 'fish', kind: f.id, weight: fishWeight(f, weather) }))
    : [];
  const bugs = wildlife
    ? bugChances(season, period, weather, event).map(b => ({ book: 'bug', kind: b.id, weight: b.chance }))
    : [];
  const buds = new Set();
  for (const plant of plants)
    if (!plant.bloomed && stageOf(plant.planted, now).name === 'bud' && now + untilBloom(plant.planted, now) < dayEnds)
      buds.add(plant.kind);
  const flowers = [...buds].map(kind => ({ book: 'flower', kind, weight: 1 }));
  return [...fish, ...bugs, ...flowers];
}

// The times of day still to come from `hour` to midnight.
const periodsLeft = hour => new Set(Array.from({ length: 24 - hour }, (_, i) => periodFor(hour + i)));
/** Whether the day can still give what `wish` asked for. Only the clock ends one: with the time of
 * day on Auto (`period`), a fish or bug that comes at none of the times left today (in any weather,
 * which may change), or a flower with no plant of its kind to bloom before the day ends (`dayEnds`,
 * ms). A time picked by hand can be picked again, and a place with no lake can be left, so neither
 * ends it. */
export function stillPossible(wish, { season, event = null, period, hour, plants = [], now, dayEnds }) {
  if (wish.book === 'flower')
    return plants.some(p => p.kind === wish.kind && !p.bloomed && now + untilBloom(p.planted, now) < dayEnds);
  if (period !== 'auto') return true;
  const left = [...periodsLeft(hour)];
  if (wish.book === 'fish') return left.some(p => fishHere(season, p, event).some(f => f.id === wish.kind));
  return left.some(p =>
    Object.keys(WEATHERS).some(w => bugChances(season, p, w, event).some(b => b.id === wish.kind && b.chance > 0)),
  );
}

/** One of `choices`: a book first, each as likely (a firefly wish is not drowned by every fish),
 * then a kind in it by how often it comes; null with none. */
export function pickWish(choices, rng = Math.random) {
  const books = [...new Set(choices.map(c => c.book))];
  if (!books.length) return null;
  const book = books[Math.min(books.length - 1, Math.floor(rng() * books.length))],
    { kind } = weighted(
      choices.filter(c => c.book === book),
      c => c.weight,
      rng,
    );
  return { book, kind };
}

/** The local midnight that ends `date`'s day, in ms. */
export const dayEnds = date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();

/** The name of what `wish` is for, as its album book calls it. */
export const wishName = wish => t(nameKey(LISTS[wish.book], wish.kind));

/** The line a friend says its wish with: the same in the yard and on the desktop. */
export function wishLine(wish) {
  // FNV-1a, so the same wish picks the same line on every page that says it.
  const said = lines(LINES[wish.book], { kind: wishName(wish) });
  return said.length ? said[fnv1a(`${wish.friend}|${wish.day}`) % said.length] : '';
}
