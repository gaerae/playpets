// What the year-end letter (letter.js) and the notes (notes.js) share as messages a friend leaves at
// the top of its conversation (panel/chat.js draws them): each waits to be read until that
// conversation opens, the friend's name tag carries an envelope meanwhile, and a letter also puts
// its mark on the mailbox. Read is kept per message in the page's storage.

import { data, recall, remember } from '../core/state.js';
import { markDecor } from './decor.js';
import { setLettered } from './views.js';

/** A message's own name for its read mark: a letter by its year and when it came (so another data
 * folder's letter of the same year is not taken as read), a note by its friend, day and time. */
export const messageKey = ({ letter, note }) =>
  letter ? `letter-opened-${letter.year}-${letter.at}` : `note-opened-${note.friend}-${note.days}-${note.at}`;

// Every message still drawn in a conversation of a friend who is here, as { friend, at, letter } or
// { friend, at, note }. A letter cleared with its conversation keeps no text; a note is marked.
function shown(letters, notes, pets) {
  const here = id => pets.some(pet => pet.id === id);
  return [
    ...letters
      .filter(letter => letter.text && here(letter.friend))
      .map(letter => ({ friend: letter.friend, at: letter.at, letter })),
    ...notes
      .filter(note => !note.cleared && here(note.friend))
      .map(note => ({ friend: note.friend, at: note.at, note })),
  ];
}

/** The newest message not yet read (`read(key)`), or null. */
export function unreadMessage(letters, notes, pets, read) {
  let newest = null;
  for (const message of shown(letters, notes, pets))
    if (!read(messageKey(message)) && message.at > (newest?.at ?? -Infinity)) newest = message;
  return newest;
}

const isRead = key => recall(key) === '1';
const unread = () => unreadMessage(data.letters || [], data.notes || [], data.pets || [], isRead);
const unreadLetter = () => unreadMessage(data.letters || [], [], data.pets || [], isRead);

// Where a message leads: its friend's conversation (app.js openChat, given by setupLetters and
// setupNotes).
let talk = () => {};
/** Sets what opens a friend's conversation. */
export function setTalk(opener) {
  talk = opener;
}
/** Opens `friend`'s conversation, where its messages are. */
export const talkTo = friend => talk(friend);

/** Shows the ways in as they are now: an envelope on the name tag of the newest unread message's
 * friend, and the mailbox's mark while a letter waits. */
export function syncMessages() {
  setLettered(unread()?.friend ?? null);
  markDecor('mailbox', unreadLetter() ? 'letter' : null);
}

/** A press on the mailbox (decor.js): true when it opened the conversation of a letter not read
 * yet, else a friend visits it. */
export function mailboxPress() {
  const waiting = unreadLetter();
  if (!waiting) return false;
  talk(waiting.friend);
  return true;
}

/** `friend`'s conversation is in view (chat.js): its messages are read. */
export function markRead(friend) {
  let changed = false;
  for (const message of shown(data.letters || [], data.notes || [], data.pets || [])) {
    const key = messageKey(message);
    if (message.friend !== friend || isRead(key)) continue;
    remember(key, '1');
    changed = true;
  }
  if (changed) syncMessages();
}
