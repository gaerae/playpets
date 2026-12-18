// What a friend remembers without an AI: what the sky did on an earlier day the yard was seen (a
// rainbow, shooting stars, snow), to say once on a later day (remarks.js). Only what was seen
// counts (sky.js tells it while the page shows), and a day is the yard's (days.js: it begins with the
// morning). The lines say "last time", never "yesterday", so they are right however many days went
// by. Each memory is said once, and the same one not again within a week (rainbows come often after
// rain); a day that saw something gives the next its memory, a day that saw nothing leaves the last
// one waiting. The AI's chats have their own news (chat/today.rs).

import { yardDay } from './days.js';

/** What a friend can remember, most special first: the one it brings up from a day that saw several. */
export const MEMORABLE = ['rainbow', 'meteors', 'snowlight', 'sunshower', 'mist', 'snow', 'rain'];
const KEY = 'yard-memories';
/** How many days a memory waits before it may be told again. */
const AGAIN_DAYS = 7;

/** Memories kept in `store` (`get` and `set` of a string by key, as localStorage; null keeps them
 * only while the page runs). */
export function createMemories(store) {
  let kept = null;
  // What storage holds, in the shape this file writes; anything else is forgotten, not thrown over,
  // so the minutely repaint that tells what was seen goes on.
  function load() {
    if (kept) return kept;
    let stored = null;
    try {
      stored = JSON.parse(store?.get(KEY) ?? 'null');
    } catch {}
    const things = list => (Array.isArray(list) ? list.filter(thing => MEMORABLE.includes(thing)) : null),
      told = stored?.told && typeof stored.told === 'object' && !Array.isArray(stored.told) ? stored.told : {};
    kept = {
      day: Number.isInteger(stored?.day) ? stored.day : null,
      seen: things(stored?.seen) ?? [],
      last: things(stored?.last),
      told: Object.fromEntries(Object.entries(told).filter(([, day]) => Number.isInteger(day))),
    };
    return kept;
  }
  const save = () => store?.set(KEY, JSON.stringify(kept));
  // Today's record, after a new day has moved the last one that saw anything to `last`.
  function today(ms) {
    const k = load(),
      day = yardDay(ms);
    if (k.day !== day) {
      if (k.seen?.length) k.last = k.seen;
      k.day = day;
      k.seen = [];
    }
    return k;
  }
  return {
    /** The yard showed `thing` at `ms`. */
    saw(thing, ms) {
      if (!MEMORABLE.includes(thing)) return;
      const k = today(ms);
      if (k.seen.includes(thing)) return;
      k.seen.push(thing);
      save();
    },
    /** What a friend may bring up at `ms`: the most special thing seen on the last day that saw any,
     * until it has been said; null when there is none. */
    toSay(ms) {
      const k = today(ms),
        told = k.told || {};
      return (
        MEMORABLE.find(thing => k.last?.includes(thing) && !(k.day - (told[thing] ?? -Infinity) < AGAIN_DAYS)) ?? null
      );
    },
    /** What toSay gave was said: not again, nor the same thing for a week. */
    said(ms) {
      const thing = this.toSay(ms),
        k = today(ms);
      if (thing) k.told = { ...k.told, [thing]: k.day };
      k.last = null;
      save();
    },
  };
}
