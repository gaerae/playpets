// The year-end letter: from December 15 to 31 the closest friend writes one, and from January 1 to
// 15 it brings back the answer the person left. When, who writes and what the letter says come
// first, without the page; then the lines it adds to the writer's conversation (panel/chat.js
// draws them, and the answer is written there); then how it comes, at the scene's minute check
// (setupLetters). The page owns the calendar; the backend keeps the record
// (src-tauri/src/pets/letters.rs) and decides whether the friend's AI writes it (chat/letter.rs).
// No line of the letter asks whether a plan was done.

import { list, t } from '../core/i18n.js';
import { pick } from '../core/math.js';
import { call, data, recall, remember, views } from '../core/state.js';
import { levelOf } from './bond.js';
import { markDecor, shownDecor } from './decor.js';
import { localDay } from './growth.js';
import { bubble, cheer, setLettered } from './views.js';

/** 'write' from December 15 to 31, 'back' from January 1 to 15, otherwise null (local date). */
export function letterTime(date) {
  const month = date.getMonth() + 1,
    day = date.getDate();
  if (month === 12 && day >= 15) return 'write';
  if (month === 1 && day <= 15) return 'back';
  return null;
}

/** The year whose letter `date` belongs to: this year in December, the year before in January. */
export const letterYear = date => (date.getMonth() === 0 ? date.getFullYear() - 1 : date.getFullYear());

/** The newest letter not yet read (`read(letter)`) that still has its text and whose writer is
 * here, or null. A letter is read once its writer's conversation opens, whatever the date. */
export function unreadLetter(letters, pets, read) {
  let newest = null;
  for (const letter of letters)
    if (
      letter.text &&
      !read(letter) &&
      pets.some(pet => pet.id === letter.friend) &&
      letter.year > (newest?.year ?? -1)
    )
      newest = letter;
  return newest;
}

/** The friend with the most closeness; on a tie the one earlier in the list. */
export function writerOf(pets, bonds) {
  let best = null,
    most = -1;
  for (const pet of pets) {
    const points = bonds[pet.id]?.points || 0;
    if (points > most) {
      best = pet;
      most = points;
    }
  }
  return best;
}

// The books the letter counts, with the string family that names what is in each. The secrets are
// left out so the letter never gives one away.
const BOOKS = ['fish', 'bugs', 'flowers', 'treasures', 'trees', 'tracks', 'shoots'];
const THING = {
  fish: id => t(`catch.fish_${id}`),
  bugs: id => t(`catch.bug_${id}`),
  flowers: id => t(`garden.kind_${id}`),
  treasures: id => t(`treasure.${id}`),
  trees: id => t(`tree.${id}`),
  tracks: id => t(`track.${id}`),
  shoots: id => t(`shoot.${id}`),
};

const dayNumber = ymd => {
  const [y, m, d] = String(ymd).split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

/** What is true of `year`: finds, the newest one, a tree grown, closeness, and days since meeting. */
export function letterFacts({ album, trees, bond, level, year, today }) {
  let finds = 0,
    newest = null,
    latest = -Infinity;
  for (const book of BOOKS)
    for (const [id, entry] of Object.entries(album?.[book] || {})) {
      if (!entry?.first || new Date(entry.first).getFullYear() !== year) continue;
      finds++;
      if (entry.first > latest) {
        latest = entry.first;
        newest = { book, id };
      }
    }
  let tree = null,
    planted = -Infinity;
  for (const grown of trees || [])
    if (grown.matured && new Date(grown.planted).getFullYear() === year && grown.planted > planted) {
      planted = grown.planted;
      tree = grown.kind;
    }
  const count = bond?.met ? dayNumber(today) - dayNumber(bond.met) : NaN;
  return { finds, newest, tree, level, days: count >= 1 ? count : null };
}

// Named one by one so the string-table test sees every key used.
const CLOSE = [
  'letter.fact_close_1',
  'letter.fact_close_2',
  'letter.fact_close_3',
  'letter.fact_close_4',
  'letter.fact_close_5',
];

/** The true things to say, in order, each only when there is something to say. */
export function factLines({ finds, newest, tree, level, days }) {
  const lines = [];
  if (finds > 0 && newest) {
    const thing = THING[newest.book](newest.id);
    lines.push(finds === 1 ? t('letter.fact_finds_one', { thing }) : t('letter.fact_finds', { count: finds, thing }));
  }
  if (tree) lines.push(t('letter.fact_tree', { tree: t(`tree.${tree}`) }));
  if (CLOSE[level - 1]) lines.push(t(CLOSE[level - 1]));
  if (days) lines.push(days === 1 ? t('letter.fact_days_one', { days }) : t('letter.fact_days', { days }));
  return lines;
}

/** The letter: a greeting, the lines, last year's answer when there is one, then the question.
 * One sentence to a line, so no language needs spaces between them. */
export function composeLetter(lines, lastAnswer) {
  const out = [pick(list('letter.hello')), ...lines];
  if (lastAnswer) out.push(t('letter.recall', { answer: lastAnswer }));
  out.push(t('letter.ask'));
  return out.join('\n');
}

/** The lines `friend`'s letters add at the top of its conversation, older years first: the letter
 * (which can be written back to until it is answered), the person's answer, the friend's thanks
 * from the string tables, and from January 1 the answer brought back. All drawn as text. `key`
 * names each line for the log (chat.js), and changes when the letter is answered so it is drawn
 * again without its button. */
export function letterEntries(letters, friend) {
  const lines = [];
  for (const letter of letters.filter(kept => kept.friend === friend && kept.text).sort((x, y) => x.year - y.year)) {
    const { year, answer } = letter;
    lines.push({
      role: 'assistant',
      content: letter.text,
      letter: year,
      reply: !answer,
      plain: true,
      key: `letter|${year}|${answer ? 'answered' : 'open'}`,
    });
    if (!answer) continue;
    lines.push({ role: 'user', content: answer, plain: true, key: `letter-answer|${year}` });
    const thanks = list('letter.thanks');
    lines.push({ role: 'assistant', content: thanks[year % thanks.length], plain: true, key: `letter-thanks|${year}` });
    if (letter.back)
      lines.push({
        role: 'assistant',
        content: `${t('letter.back_quote', { answer })}\n${t('letter.back_cheer')}`,
        plain: true,
        key: `letter-back|${year}`,
      });
  }
  return lines;
}

// Where a letter goes: its writer's conversation (`talk(id)`, app.js openChat; setupLetters).
let talk = () => {};
// Read is kept per letter, by its year and when it came, so another data folder's letter of the
// same year (the webview's storage is shared) is not taken as read.
const readKey = letter => `letter-opened-${letter.year}-${letter.at}`;
const isRead = letter => recall(readKey(letter)) === '1';
const unread = () => unreadLetter(data.letters || [], data.pets, isRead);

/** A press on the mailbox (decor.js): true when it opened the conversation of a letter not read
 * yet, else a friend visits it. */
export function letterPress() {
  const letter = unread();
  if (!letter) return false;
  talk(letter.friend);
  return true;
}

/** Shows the ways in as they are now: an envelope on the writer's name tag and on the mailbox
 * while a letter waits to be read. */
export function syncLetter() {
  const letter = unread();
  setLettered(letter?.friend ?? null);
  markDecor('mailbox', letter ? 'letter' : null);
}

/** `friend`'s conversation is in view (chat.js): its letters are read. */
export function markLetterRead(friend) {
  let changed = false;
  for (const letter of data.letters || [])
    if (letter.friend === friend && letter.text && !isRead(letter)) {
      remember(readKey(letter), '1');
      changed = true;
    }
  if (changed) syncLetter();
}

// The friend the backend kept it from says so: that it is in the mailbox when the yard has one, or
// in a bubble that opens its conversation. A letter cleared meanwhile comes back without its text:
// nothing is said.
function deliver(letter) {
  const v = views.get(letter.friend);
  if (!letter.text || !v) return;
  if (shownDecor('mailbox')) bubble(v, pick(list('letter.mailbox_bubble')));
  else bubble(v, pick(list('letter.bubble')), 9000, () => talk(letter.friend));
}

/** An answer just sent: written from January 1 to 15, it is not "remembered" a minute later, so it
 * counts as brought back already. A failure only means the cheer may come, which is harmless. */
export function answered(year, now = new Date()) {
  if (letterTime(now) !== 'back' || year !== letterYear(now)) return Promise.resolve();
  return call('letterBack', year)
    .then(() => {
      data.letters = (data.letters || []).map(kept => (kept.year === year ? { ...kept, back: true } : kept));
    })
    .catch(() => {});
}

/** Starts the letter, called by app.js before the sky. `talk(id)` opens a friend's conversation;
 * `visible()` says whether the yard is seen: nothing is written or said while it is not, so the
 * friend's AI is asked only then. Returns `check()`, for each repaint of the scene: the first only
 * shows the ways in, the next writes this year's letter once, from December 15, or from January 1
 * to 15 brings its answer back once. */
export function setupLetters({ talk: opener = () => {}, visible = () => !document.hidden } = {}) {
  talk = opener;
  let armed = false,
    busy = false;
  // Years whose answer was brought back this run, kept until the app closes; let go once when saving
  // that it was failed, so a later check tries again, but not every minute.
  const bringing = new Set(),
    retried = new Set();
  // The friend who wrote cheers, from the string tables only: no AI, so the New Year never turns
  // into a question about whether a plan was done. Its conversation quotes the answer once it is
  // kept as brought back (letterEntries).
  function bringBack(letters, now) {
    const year = letterYear(now),
      letter = letters.find(kept => kept.year === year && kept.answer && !kept.back),
      v = letter && views.get(letter.friend);
    if (!v || bringing.has(year)) return;
    bringing.add(year);
    cheer(v, 'letter.back_bubble', { say: 4000 });
    call('letterBack', year)
      .then(() => {
        data.letters = (data.letters || []).map(kept => (kept.year === year ? { ...kept, back: true } : kept));
      })
      .catch(() => {
        if (retried.has(year)) return;
        retried.add(year);
        bringing.delete(year);
      });
  }
  return function check() {
    const first = !armed;
    armed = true;
    if (busy) return;
    const now = new Date(),
      year = now.getFullYear(),
      letters = data.letters || [];
    if (!visible()) return;
    syncLetter();
    if (first) return;
    const time = letterTime(now);
    if (time === 'back') {
      bringBack(letters, now);
      return;
    }
    // A year whose letter was cleared with its conversation keeps its record, so it is not written
    // again.
    if (time !== 'write' || letters.some(letter => letter.year === year)) return;
    const writer = writerOf(data.pets, data.bonds || {});
    if (!writer) return;
    const id = writer.id,
      facts = letterFacts({
        album: data.album,
        trees: data.garden?.trees || [],
        bond: data.bonds?.[id],
        level: levelOf(id),
        year,
        today: localDay(now),
      }),
      lines = factLines(facts),
      lastAnswer = letters.find(letter => letter.year === year - 1)?.answer;
    busy = true;
    call('writeLetter', year, id, lines, composeLetter(lines, lastAnswer))
      .then(letter => {
        // Kept at once, so the next check does not ask again; the backend's change event follows.
        if (!(data.letters || []).some(kept => kept.year === letter.year))
          data.letters = [...(data.letters || []), letter];
        // A window hidden while it was written: the name tag and the mailbox still lead to it, but
        // nobody says it to an empty room.
        syncLetter();
        if (visible()) deliver(letter);
      })
      // Still being written, a connection being saved, or another passing reason: a later check
      // asks again, with nothing on screen. A friend that could not say it changes nothing kept.
      .catch(() => {})
      .finally(() => {
        busy = false;
      });
  };
}
