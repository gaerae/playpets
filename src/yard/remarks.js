// What friends say on their own, without an AI: a word now and then about the hour and the weather,
// a remark when the weather changes, once on a later day what the sky did or what happened in the
// yard last time (memories.js), and (level 5, bond.js) something for the person. The lines are the
// string tables' (chatter.*, memory.*, bond.dear and its lines for each relationship), chosen by
// scene.js chatterFor and voice.js lineFor.

import { list } from '../core/i18n.js';
import { between, pick, shuffle } from '../core/math.js';
import { unseen } from '../core/seen.js';
import { data, game, ownsWebview, recall, remember, views } from '../core/state.js';
import { stateOf } from '../core/status.js';
import { cadence } from '../core/ticker.js';
import { levelOf } from './bond.js';
import { createMemories, newsBetween } from './memories.js';
import { chatterFor } from './scene.js';
import { bubble } from './views.js';
import { lineFor } from './voice.js';
import { scene } from './world.js';
import { worldAllows, worldFor } from './worlds.js';

const remarkTimers = new Set();
// Kept in the webview's storage only when it is this data folder's own (state.js ownsWebview): a
// test data folder shares the installed app's, and only remembers while it runs.
const memories = createMemories({
  get: key => (ownsWebview() ? recall(key) : null),
  set: (key, value) => ownsWebview() && remember(key, value),
});
/** The yard shows `thing` (a sky moment, rain or snow) now: something to remember, if someone can
 * see it (core/seen.js, which knows a minimized window is not seen). */
export function noteSeen(thing) {
  if (!(globalThis.document && unseen())) memories.saw(thing, Date.now());
}
/** The app pushed the state `after` over `before`: what the person did there (a friend who joined, a
 * new gift, a new find) is something to remember, as the sky is. */
export function noteNews(before, after) {
  for (const thing of newsBetween(before, after)) noteSeen(thing);
}
// A moment's line on its way (momentRemark): the weather that brought the moment waits for it.
let pointing = null;
/** A place change cancels remarks queued for its previous weather. */
export function cancelRemarks() {
  for (const timer of remarkTimers) clearTimeout(timer);
  remarkTimers.clear();
  pointing = null;
}

// A change in the weather is worth a remark from a friend or two.
// Its first draw is 0, which makes chatterFor talk about the weather; the rest are random.
function aboutTheWeather() {
  let first = true;
  return () => {
    if (!first) return Math.random();
    first = false;
    return 0;
  };
}
/** The weather changed: a friend or two say something about it. */
export function remark() {
  if (
    pointing ||
    game ||
    !worldAllows(scene.world, 'sky') ||
    !worldAllows(scene.world, 'weather') ||
    scene.weather === 'clear'
  )
    return;
  cancelRemarks();
  const when = { world: scene.world, period: scene.period, weather: scene.weather };
  const speakers = shuffle([...views.values()]).slice(0, 2);
  speakers.forEach((v, i) => {
    const timer = setTimeout(
      () => {
        remarkTimers.delete(timer);
        if (
          !game &&
          views.get(v.pet.id) === v &&
          worldAllows(scene.world, 'sky') &&
          worldAllows(scene.world, 'weather') &&
          scene.world === when.world &&
          scene.period === when.period &&
          scene.weather === when.weather
        )
          bubble(v, chatterFor(when.period, when.weather, aboutTheWeather()), 3500);
      },
      700 + i * 900,
    );
    remarkTimers.add(timer);
  });
}
/** A moment in the sky (sky-moments.js) as it begins: one friend points it out, if `still()` says it
 * is still there by then. */
export function momentRemark(id, still) {
  if (game) return;
  cancelRemarks();
  const [v] = shuffle([...views.values()]),
    world = scene.world;
  if (!v) return;
  const timer = setTimeout(() => {
    remarkTimers.delete(timer);
    pointing = null;
    if (!game && views.get(v.pet.id) === v && scene.world === world && still())
      bubble(v, pick(list(`chatter.${id}`)), 3500);
  }, 1200);
  remarkTimers.add(timer);
  pointing = timer;
}
const CHATTER_DELAY = [40000, 110000];
const chatter = cadence(() => between(Math.random, CHATTER_DELAY));
/** Called by the frame loop: now and then a quiet friend says something about the hour or the weather. */
export function idleChatter(now) {
  if (!chatter.due(now)) return;
  const quiet = [...views.values()].filter(v => v.bubble.hidden && !v.drag && stateOf(data, v.pet.id) === 'idle');
  if (!quiet.length) return;
  const v = pick(quiet);
  // What the sky did or what happened last time, once, on a later day.
  const memory = memories.toSay(Date.now());
  if (memory) {
    memories.said(Date.now());
    return bubble(v, pick(list(`memory.${memory}`)), 3500);
  }
  // The closest friends (level 5, bond.js) now and then say something to the person instead, and
  // during a seasonal event friends often talk about it.
  const dear = levelOf(v.pet.id) >= 5 && Math.random() < 0.35,
    festive = !dear && scene.event && Math.random() < 0.4;
  bubble(
    v,
    dear
      ? lineFor(v.pet, 'bond.dear')
      : festive
        ? pick(list(`event.${scene.event}.lines`))
        : worldFor(scene.world).chatter
          ? pick(list(worldFor(scene.world).chatter))
          : chatterFor(scene.period, scene.weather, Math.random),
    3500,
  );
}
