// The notes a friend leaves on a day the two have been together a while: the 100th, 200th, 300th,
// 500th and 1,000th day after the first thing done together (the bond's `met`), and that date every
// year; opened within a week after, the yard still brings it. What a note says comes from the
// string tables, not an AI, and it asks nothing back. The
// backend keeps which day each was for (src-tauri/src/pets/notes.rs); the page says when, at the
// scene's minute check, and draws them at the top of the friend's conversation with the year-end
// letter (messages.js, panel/chat.js).

import { list, t } from '../core/i18n.js';
import { pick } from '../core/math.js';
import { call, data, views } from '../core/state.js';
import { daysBetween, localDay } from './growth.js';
import { setTalk, syncMessages, talkTo } from './messages.js';
import { bubble } from './views.js';

/** The days after the bond was made that bring a note, besides each year's date (as notes.rs). */
export const NOTE_DAYS = [100, 200, 300, 500, 1000];
/** How many days, the day itself included, a note still comes when the yard was closed on it. */
export const NOTE_LATE_DAYS = 7;
const leap = year => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/** The note `day` brings for a bond made on `met` (both YYYY-MM-DD): { days, years }, or null. A
 * bond made on February 29 has its date on February 28 in the other years. */
export function noteDay(met, day) {
  if (!met || !day) return null;
  const days = daysBetween(met, day);
  if (!(days > 0)) return null;
  const years = Number(day.slice(0, 4)) - Number(met.slice(0, 4)),
    date = met.slice(5) === '02-29' && !leap(Number(day.slice(0, 4))) ? '02-28' : met.slice(5);
  if (years >= 1 && day.slice(5) === date) return { days, years };
  return NOTE_DAYS.includes(days) ? { days, years: 0 } : null;
}

/** What a note says, in the friend's own voice. */
export function noteText({ days, years }) {
  if (years === 1) return t('note.year_one');
  if (years > 1) return t('note.years', { years });
  return t('note.days', { days });
}

/** The lines `friend`'s notes add at the top of its conversation, as text, each with when it came
 * (`at`) so they keep their place among the letters. */
export function noteEntries(notes, friend) {
  return notes
    .filter(note => note.friend === friend && !note.cleared)
    .map(note => ({
      role: 'assistant',
      content: noteText(note),
      note: note.days,
      plain: true,
      at: note.at,
      key: `note|${note.days}`,
    }));
}

// The latest day of the last week that brings `friend` a note not left yet, or null.
function dueDay(met, now, notes, friend) {
  for (let back = 0; back < NOTE_LATE_DAYS; back++) {
    const day = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, 12)),
      due = noteDay(met, day);
    if (due && !notes.some(note => note.friend === friend && note.days === due.days)) return day;
  }
  return null;
}

/** Starts the notes, called by app.js before the sky. `talk(id)` opens a friend's conversation;
 * `visible()` says whether the yard is seen: a note is left only then. Returns `check()`, for each
 * repaint of the scene: the first only shows the ways in, each later one leaves the note a friend
 * has for today, once. */
export function setupNotes({ talk = () => {}, visible = () => !document.hidden } = {}) {
  setTalk(talk);
  let armed = false,
    busy = false;
  // Friends and days asked about this run, so one the backend refused is not asked every minute.
  const asked = new Set();
  return function check() {
    const first = !armed;
    armed = true;
    if (busy || !visible()) return;
    syncMessages();
    if (first) return;
    const now = new Date(),
      notes = data.notes || [];
    for (const pet of data.pets || []) {
      const day = dueDay(data.bonds?.[pet.id]?.met, now, notes, pet.id),
        ask = `${pet.id}|${day}`;
      if (!day || asked.has(ask)) continue;
      asked.add(ask);
      busy = true;
      call('keepNote', pet.id, day)
        .then(note => {
          if (!note) return;
          if (!(data.notes || []).some(kept => kept.friend === note.friend && kept.days === note.days))
            data.notes = [...(data.notes || []), note];
          syncMessages();
          const v = views.get(note.friend);
          if (v) bubble(v, pick(list('note.bubble')), 9000, () => talkTo(note.friend));
        })
        // A friend that could not leave it changes nothing kept.
        .catch(() => {})
        .finally(() => {
          busy = false;
        });
      return;
    }
  };
}
