// The conversation: the AI a friend talks with, who else joins in, the messages and the composer.

import { logEntries } from '../core/chatlog.js';
import { confirmAction } from '../core/confirm.js';
import { newButton, put, putAttribute } from '../core/dom.js';
import { joinList, t } from '../core/i18n.js';
import { composing, onEscape } from '../core/keys.js';
import { dropdown } from '../core/menu.js';
import { canvas, drawStill, photoOver, spriteSource } from '../core/sprites.js';
import {
  $,
  asset,
  call,
  companions,
  data,
  guard,
  name,
  pet,
  providerLabel,
  selected,
  setData,
  showError,
  temporaryMessages,
  toast,
} from '../core/state.js';
import { blocks, plain, waitingLine } from '../core/text.js';
import { befriendAll } from '../yard/bond.js';
import { localDay } from '../yard/growth.js';
import { answered, letterEntries } from '../yard/letter.js';
import { markRead } from '../yard/messages.js';
import { noteEntries } from '../yard/notes.js';
import {
  CLI_LABELS,
  cliChoice,
  focusSignIn,
  recheckSignIn,
  renderSignIn,
  setupSignIn,
  signInEvent,
  signedOut,
} from './cli-login.js';
import {
  connectionEditorOpen,
  openConnectionDialog,
  quickConnect,
  refreshConnectionSignIn,
  sharedConnection,
} from './connection.js';

let providerKey = '',
  // What the companion chips were last built from (renderChat).
  chipsKey = '',
  chatEpoch = 0;
// The bridge may reject before its first busy-state update reaches the page.
const pendingChats = new Set();
// Group rounds on their way. Once a friend has answered, the question stands in the log, so a round
// that then fails does not hand it back to the message box.
const rounds = new Set();
// An answer shown with the styles its Markdown asked for. Every piece is set as text, never as markup.
const STYLE_TAGS = { bold: 'strong', italic: 'em', code: 'code' };
function rich(node, text) {
  let before = null;
  for (const block of blocks(text)) {
    if (before && before.type !== 'code' && block.type !== 'code') node.append('\n');
    before = block;
    if (block.type === 'code') {
      const code = document.createElement('code');
      code.className = 'code-block';
      code.textContent = block.text;
      node.append(code);
      continue;
    }
    const line = block.type === 'heading' ? node.appendChild(document.createElement('strong')) : node;
    if (block.type === 'item') line.append(`${block.marker} `);
    for (const piece of block.inline) {
      const tag = STYLE_TAGS[Object.keys(STYLE_TAGS).find(style => piece[style])];
      if (tag) {
        const styled = document.createElement(tag);
        styled.textContent = piece.text;
        line.append(styled);
      } else line.append(piece.text);
    }
  }
}
// While a friend's answer is on its way, the conversation ends with a bubble that says so.
// The words change a few times as the wait grows; the seconds beside them are not read aloud.
const waitingSince = new Map();
let waitingTimer = null;
let hasHistory = false;
function syncWaiting() {
  for (const id of waitingSince.keys()) if (!data.busy.includes(id)) waitingSince.delete(id);
  for (const id of data.busy) if (!waitingSince.has(id)) waitingSince.set(id, performance.now());
  const log = $('chat-log'),
    since = waitingSince.get(selected);
  let node = log.querySelector('.waiting');
  if (since === undefined) {
    node?.remove();
    clearInterval(waitingTimer);
    waitingTimer = null;
    return;
  }
  if (!node) {
    node = document.createElement('div');
    node.className = 'message assistant waiting';
    const dots = document.createElement('span'),
      words = document.createElement('span'),
      clock = document.createElement('span');
    dots.className = 'waiting-dots';
    dots.setAttribute('aria-hidden', 'true');
    dots.append(...[0, 1, 2].map(() => document.createElement('i')));
    words.className = 'waiting-words';
    clock.className = 'waiting-clock';
    clock.setAttribute('aria-hidden', 'true');
    node.append(dots, words, clock);
  }
  if (node !== log.lastElementChild) {
    log.append(node);
    log.scrollTop = log.scrollHeight;
  }
  const seconds = Math.floor((performance.now() - since) / 1000),
    line = waitingLine(seconds),
    words = node.querySelector('.waiting-words');
  if (words.textContent !== line) words.textContent = line;
  node.querySelector('.waiting-clock').textContent = seconds >= 6 ? t('chat.seconds', { seconds }) : '';
  waitingTimer ??= setInterval(syncWaiting, 1000);
}
// What is being written belongs to the friend it is written to, so it cannot go to the next one.
const drafts = new Map();
// The year-end letter being answered from the message box ({friend, year}), or null. The backend
// keeps at most ANSWER_MAX characters (pets/letters.rs); the box takes no more meanwhile.
let replying = null;
const ANSWER_MAX = 200,
  MESSAGE_MAX = 4000;
const unanswered = p => (data.letters || []).findLast(l => l.friend === p?.id && l.text && !l.answer) || null;
/** Puts the box in answer mode for `year`'s letter, or back to the chat with null. */
function reply(year) {
  const p = pet();
  replying = year === null || !p ? null : { friend: p.id, year };
  for (const button of $('chat-log').querySelectorAll('.letter-reply'))
    putAttribute(button, 'aria-pressed', String(!!replying && Number(button.dataset.year) === year));
  if (!p) return;
  syncSignIn(p);
  // The line under the box goes with it: that an answer stays here, or the chat's own.
  syncNote(p);
}
// Without an AI a letter not yet answered is what the box is for: it starts as its answer. Another
// friend's, or one answered, puts the box back, and so does an AI given meanwhile, unless the
// person turned the box with Write back themselves.
function syncReply(p) {
  const letter = unanswered(p);
  if (replying && (replying.friend !== p.id || replying.year !== letter?.year)) replying = null;
  if (replying?.untilAI && p.providerId) replying = null;
  if (!replying && letter && !p.providerId) replying = { friend: p.id, year: letter.year, untilAI: true };
}
/** Moves the composer from one friend to another, called just before `selected` changes. */
export function swapDraft(from, to) {
  if (from) drafts.set(from, $('message').value);
  $('message').value = drafts.get(to) || '';
  syncSend();
}
// Which CLI this friend needs signed in before it can talk: its own, or the one a friend with no AI
// would be given (none when a saved connection would be used instead).
function signInFor(p) {
  // An answer to a letter is kept as it is written: no AI reads it now.
  if (replying?.friend === p?.id) return null;
  const provider = p?.providerId && data.providers.find(c => c.id === p.providerId);
  if (provider) return signedOut(provider.type) ? provider.type : null;
  if (!p || sharedConnection()) return null;
  const choice = cliChoice();
  return choice?.signedIn === false ? choice.type : null;
}
// The sign-in card above the message box. Until it is done nothing can be said, so the box waits
// (keeping what it holds) and the log's own buttons step aside, leaving the card the one thing to do.
function syncSignIn(p) {
  const kind = signInFor(p);
  renderSignIn($('chat-sign-in'), kind);
  for (const node of $('chat-log').querySelectorAll('.connect-cta, .chat-starters')) put(node, 'hidden', !!kind);
  put($('message'), 'disabled', !!kind);
  // The box itself says why it waits, or what it is for: a small window hides the note under it.
  put(
    $('message'),
    'placeholder',
    t(kind ? 'signin.note' : replying ? 'letter.answer_placeholder' : 'chat.placeholder'),
  );
  put($('message'), 'maxLength', replying ? ANSWER_MAX : MESSAGE_MAX);
  if (kind) note(t('signin.note'));
  syncSend();
}
// The line under the message box; with nothing to say it takes no room.
function note(text) {
  put($('chat-note'), 'textContent', text);
  put($('chat-note'), 'hidden', !text);
}
// The sign-in card's note stands while it shows (syncSignIn). The keys are said only until the
// first message: the send button's own title says them after that.
function syncNote(p) {
  if (signInFor(p)) return;
  // An answer stays on this computer; the note says so while one is written.
  if (replying) return note(t('letter.private'));
  const busy = data.busy.includes(p.id);
  note(busy ? t('chat.note_busy') : !p.providerId ? t('chat.note_connect') : hasHistory ? '' : t('chat.note_keys'));
}
export function renderChat(p) {
  syncReply(p);
  const key = JSON.stringify(data.providers);
  if (key !== providerKey) {
    providerKey = key;
    $('provider-select').replaceChildren(new Option(t('chat.no_ai'), ''));
    for (const c of data.providers) $('provider-select').append(new Option(providerLabel(c), c.id));
    $('provider-select').append(new Option(t('chat.new_ai'), '__new'));
  }
  $('provider-select').value = p.providerId || '';
  // The picker gives an AI to a friend that has none; a friend that can talk switches it from its
  // menu, so its model's name does not sit under the message box.
  put($('provider-select'), 'hidden', !!p.providerId);
  syncSend();
  // Who joins in is another friend with an AI: the one talked with now (picked again after a friend
  // left) and friends no longer here or without an AI drop out.
  for (const id of companions)
    if (id === p.id || !data.pets.some(q => q.id === id && q.providerId)) companions.delete(id);
  const others = data.pets.filter(q => q.id !== p.id && q.providerId);
  put($('companions'), 'hidden', !p.providerId || !others.length);
  // The chips are built again only when what they show changed: a push mostly changes none of it.
  const chips = JSON.stringify([p.id, others.map(q => [q.id, name(q)]), [...companions]]);
  if (chips !== chipsKey) {
    chipsKey = chips;
    $('companion-chips').replaceChildren();
    for (const q of others) {
      const chip = newButton('detect-chip');
      chip.setAttribute('aria-pressed', String(companions.has(q.id)));
      chip.textContent = name(q);
      chip.onclick = () => {
        if (companions.has(q.id)) companions.delete(q.id);
        else if (companions.size < 3) companions.add(q.id);
        else return toast(t('chat.max_companions'));
        const focused = document.activeElement === chip;
        // The friend as it is now: the chips outlive pushes that change what they do not show (its AI).
        renderChat(data.pets.find(friend => friend.id === p.id) ?? p);
        if (focused) $('companion-chips').children[others.indexOf(q)]?.focus();
      };
      $('companion-chips').append(chip);
    }
  }
  put(
    $('companion-summary'),
    'textContent',
    companions.size
      ? t('chat.with', {
          names: joinList(data.pets.filter(q => companions.has(q.id)).map(name)),
        })
      : t('chat.pick_companions'),
  );
  syncBusy();
  syncSignIn(p);
}
/** What says whether the friend talked with is waiting for an answer. A chat's start and end come
 * as a `busy` event, which changes only this, not the rest of the panel. */
export function syncBusy() {
  const p = pet();
  if (!p) return;
  const busy = data.busy.includes(p.id);
  put($('provider-select'), 'disabled', busy);
  put($('send'), 'hidden', busy);
  put($('cancel'), 'hidden', !busy);
  // A friend with no AI can still be written to: sending connects one first.
  // Read-only, not disabled: a disabled box drops the focus, and every turn would need a click.
  put($('message'), 'readOnly', busy);
  // Nothing said yet, nothing to clear.
  put($('clear-chat'), 'disabled', busy || !hasHistory);
  putAttribute($('chat-log'), 'aria-busy', String(busy));
  syncNote(p);
  for (const chip of $('companion-chips').children) put(chip, 'disabled', busy);
  syncWaiting();
}
// The log shows one friend's conversation. A new message is added at the end rather than the whole
// log redrawn, so a screen reader announces only what is new and someone reading further up is not
// pulled down; switching friends, clearing, or a reset starts the log over. `keys` are the whole
// conversation's, `entries` its lines, and `from` the first line drawn.
let shown = { pet: null, keys: [], entries: [], from: 0 };
// The friend's letters and notes as last drawn: one kept later (a letter written, a note left, an
// answer brought back) comes in a push, and the conversation is drawn again (messagesChanged).
let drawnMessages = '';
const messagesOf = id =>
  JSON.stringify([...(data.letters || []), ...(data.notes || [])].filter(kept => kept.friend === id));
/** Whether the selected friend's letters or notes changed since its conversation was drawn, for
 * app.js to draw it again: the first friend is selected the moment it comes, before any of them. */
export const messagesChanged = () => !!selected && messagesOf(selected) !== drawnMessages;
/** How many of a conversation's last lines are drawn when it opens; scrolled to the top, the log
 * draws as many again before them (showEarlier). A long one would otherwise build every line. */
export const CHAT_PAGE = 50;
// Within this many pixels of the top counts as at the top.
const TOP_SLACK = 40;
// The log's lines, without the waiting bubble or what an empty log shows.
const lineNodes = log =>
  [...log.children].filter(n => n.classList?.contains('message') && !n.classList.contains('waiting'));
let endUnseen = false;
const keyOf = m => m.key ?? `${m.role}|${m.name || ''}|${m.content}`;
// Which friend said it: the friend talked with, or a friend in the group by its id (lines kept
// before ids were, by its name); none for the person, or a friend no longer here.
const friendOf = m =>
  m.role === 'assistant'
    ? pet()
    : m.name
      ? data.pets.find(p => p.id === m.petId) || (!m.petId && data.pets.find(p => name(p) === m.name)) || null
      : null;
// Who said it, so a turn is one speaker's run of lines however each line names it.
const speaker = m => friendOf(m)?.id || m.petId || m.name || m.role;
// As in a messenger, a friend's turn opens with its picture beside the first message (the rest of
// the turn lines up under it).
function avatar(m) {
  const friend = friendOf(m);
  const frame = document.createElement('span');
  frame.className = 'chat-avatar';
  frame.dataset.friendId = friend?.id || '';
  paintAvatar(frame, friend && asset(friend));
  return frame;
}
const appearanceKey = art => JSON.stringify([spriteSource(art), art?.portraitUrl]);
function paintAvatar(frame, art) {
  frame.dataset.appearance = appearanceKey(art);
  const c = canvas();
  frame.replaceChildren(c);
  drawStill(c, art);
  if (art?.portraitUrl) {
    const image = document.createElement('img');
    image.alt = '';
    frame.append(image);
    photoOver(image, c, art.portraitUrl);
  }
}
function refreshAvatars(log) {
  for (const frame of log.querySelectorAll('.chat-avatar')) {
    const friend = data.pets.find(p => p.id === frame.dataset.friendId);
    const art = friend && asset(friend);
    if (frame.dataset.appearance !== appearanceKey(art)) paintAvatar(frame, art);
  }
}
// A letter or a note on paper: whose it is, its words as text, and while a letter is not answered
// a button that turns the message box to its answer.
function letterNode(m) {
  const node = document.createElement('div');
  node.className = `message assistant letter${m.note ? ' note' : ''}`;
  const from = document.createElement('b'),
    words = document.createElement('p');
  from.textContent = t(m.note ? 'note.title' : 'letter.title', { name: name(pet()) });
  // An AI's letter may carry Markdown marks; it shows plain words, as a bubble does.
  words.textContent = plain(m.content);
  node.append(from, words);
  if (m.reply) {
    const button = newButton('button chip letter-reply');
    button.textContent = t('letter.answer_label');
    button.dataset.year = String(m.letter);
    button.setAttribute('aria-pressed', String(replying?.year === m.letter));
    button.onclick = () => {
      reply(replying?.year === m.letter && pet()?.providerId ? null : m.letter);
      $('message').focus();
    };
    node.append(button);
  }
  return node;
}
function messageNode(m, prev) {
  const node = m.letter || m.note ? letterNode(m) : document.createElement('div');
  if (m.letter || m.note) {
    // The letter's own class and button are set; its turn and picture follow below.
  } else if (m.plain) {
    node.className = `message ${m.role}`;
    node.textContent = m.content;
  } else if (m.name) {
    node.className = 'message peer';
    const who = document.createElement('b');
    who.textContent = m.name;
    node.append(who);
    rich(node, m.content.replace(`[${m.name}] `, ''));
  } else {
    node.className = `message ${m.role}`;
    if (m.role === 'assistant') rich(node, m.content);
    else node.textContent = m.content;
  }
  if ((m.name || m.role === 'assistant') && speaker(m) !== (prev && speaker(prev))) {
    node.classList.add('turn');
    node.prepend(avatar(m));
  }
  return node;
}
function placeholder(p) {
  const log = $('chat-log');
  const hint = document.createElement('p');
  hint.className = 'chat-placeholder';
  hint.textContent = p.providerId ? t('chat.empty_connected') : t('chat.empty_no_ai');
  log.append(hint);
  // With an AI, a few first lines to pick from, so a new friend is not met with a blank box.
  if (p.providerId) {
    const starters = document.createElement('div');
    starters.className = 'chat-starters';
    starters.setAttribute('role', 'group');
    starters.setAttribute('aria-label', t('chat.starters'));
    for (const key of ['chat.starter_1', 'chat.starter_2', 'chat.starter_3']) {
      const line = newButton('button chip');
      line.textContent = t(key);
      line.onclick = () => {
        $('message').value = t(key);
        $('chat-form').requestSubmit();
      };
      starters.append(line);
    }
    starters.hidden = !!signInFor(p);
    log.append(starters);
  } else {
    // A CLI found and signed in connects in one press; otherwise the dialog lets the person choose.
    const ready = !!cliChoice()?.signedIn;
    const cta = newButton('button secondary connect-cta');
    cta.textContent = ready ? t('steps.go_connect') : t('connection.title_new');
    cta.onclick = ready ? guard(quickConnect) : () => $('configure').click();
    cta.hidden = !!signInFor(p);
    log.append(cta);
  }
}
export async function refreshChat() {
  const p = pet();
  const epoch = ++chatEpoch;
  if (!p) return;
  const log = $('chat-log');
  if (shown.pet !== p.id) {
    log.replaceChildren();
    shown = { pet: p.id, keys: [], entries: [], from: 0 };
  }
  syncWaiting();
  try {
    const history = await call('getChat', p.id);
    if (selected !== p.id || epoch !== chatEpoch) return;
    const pendingMessage = temporaryMessages.get(p.id);
    // The friend's year-end letters and notes open its conversation in the order they came, kept
    // apart from the session's lines (which live in memory only) and cleared with them.
    const messages = [...letterEntries(data.letters || [], p.id), ...noteEntries(data.notes || [], p.id)].sort(
      (x, y) => x.at - y.at,
    );
    drawnMessages = messagesOf(p.id);
    const entries = [...messages, ...logEntries(history, pendingMessage)];
    hasHistory = entries.length > 0;
    $('clear-chat').disabled = data.busy.includes(p.id) || !hasHistory;
    syncNote(p);
    const keys = entries.map(keyOf);
    const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
    // Only the same conversation, grown at its end, keeps what is on screen. A full log drops its
    // oldest messages as new ones come: those leave the top and the rest stays where it is.
    const follows = from =>
      shown.keys.length - from <= keys.length && shown.keys.slice(from).every((k, n) => k === keys[n]);
    let dropped = 0;
    while (dropped < shown.keys.length && !follows(dropped)) dropped++;
    const grows = shown.keys.length > dropped;
    if (grows && dropped) {
      // Only the dropped lines that were drawn have nodes to take away.
      for (const node of lineNodes(log).slice(0, Math.max(0, dropped - shown.from))) node.remove();
      shown.from = Math.max(0, shown.from - dropped);
      shown.keys = shown.keys.slice(dropped);
    }
    if (!grows) {
      log.replaceChildren();
      shown.keys = [];
      shown.from = Math.max(0, entries.length - CHAT_PAGE);
      if (!entries.length) placeholder(p);
    }
    const waiting = log.querySelector('.waiting');
    // The first line drawn opens its speaker's turn, with its picture, whoever spoke before it.
    for (let n = Math.max(shown.keys.length, shown.from); n < entries.length; n++)
      log.insertBefore(messageNode(entries[n], n > shown.from ? entries[n - 1] : null), waiting);
    shown.keys = keys;
    shown.entries = entries;
    refreshAvatars(log);
    syncWaiting();
    if (!grows || atBottom) {
      log.scrollTop = log.scrollHeight;
      endUnseen = !log.clientHeight;
    }
    if (messages.length && !$('panel-pet').hidden) markRead(p.id);
  } catch (e) {
    showError(e, 'error.history');
  }
}
/** Draws the lines before the first one drawn, when the log is scrolled to its top: what was on
 * screen stays where it was. Called on the log's scroll. */
export function showEarlier() {
  const log = $('chat-log');
  if (!shown.from || log.scrollTop > TOP_SLACK) return;
  const { entries } = shown,
    to = shown.from,
    from = Math.max(0, to - CHAT_PAGE),
    first = lineNodes(log)[0],
    height = log.scrollHeight;
  for (let n = from; n < to; n++) log.insertBefore(messageNode(entries[n], n > from ? entries[n - 1] : null), first);
  // The line that opened the drawn part opened a turn of its own; with what came before it now
  // drawn, it may be the same speaker going on.
  if (first && speaker(entries[to]) === speaker(entries[to - 1]) && first.classList.contains('turn'))
    first.replaceWith(messageNode(entries[to], entries[to - 1]));
  shown.from = from;
  log.scrollTop += log.scrollHeight - height;
}
/** The panel just opened: a log filled while hidden could not scroll, so it goes to its end now. */
export function chatShown() {
  if (unmeasured) syncSend();
  if (pet()) markRead(pet().id);
  if (!endUnseen) return;
  endUnseen = false;
  const log = $('chat-log');
  log.scrollTop = log.scrollHeight;
}
// What the backend tells the chat about.
export function chatEvent(event) {
  signInEvent(event);
  if (event.type === 'history-reset') {
    for (const id of event.petIds) temporaryMessages.delete(id);
    if (event.petIds.includes(selected)) refreshChat();
  }
  if (event.type === 'persona-saved') {
    const p = data.pets.find(q => q.id === event.petId);
    if (p) toast(t('toast.persona_saved', { name: name(p) }));
  }
  if (event.type === 'chat-message' && event.name)
    for (const round of rounds) if (round.friends.includes(event.petId)) round.answered = true;
  if (event.type === 'chat-message' && (event.petId === selected || companions.has(event.petId))) refreshChat();
}
// The composer grows with the text; the send button wakes up once there is something to send.
// Its height is measured again only for other text or another window width: measuring lays the
// page out, and every push comes here with neither changed. A box out of sight cannot be measured;
// it is measured when its tab shows (chatShown).
let measuredFor = '',
  unmeasured = false;
function syncSend() {
  const box = $('message');
  // With no AI yet, sending opens the connection first (see the form's submit).
  put($('send'), 'disabled', box.disabled || !box.value.trim() || pendingChats.has(selected));
  const key = `${globalThis.innerWidth}|${box.value}`;
  if (key === measuredFor) return;
  unmeasured = !!box.closest?.('[hidden]');
  measuredFor = unmeasured ? '' : key;
  if (unmeasured) return;
  box.style.height = 'auto';
  box.style.height = `${Math.min(140, box.scrollHeight + 2)}px`;
}
// A sign-in started here ended well: a friend with no AI is connected (with every other one
// without), and the box opens for the first word. A word kept in it waits for the person to send.
async function afterSignIn() {
  // Signed in from the connection editor: its Save makes the connection, so none is made here too.
  if (connectionEditorOpen()) return;
  const p = pet();
  if (p && !p.providerId && !sharedConnection()) await quickConnect();
  $('message').focus();
}
// The answer to `year`'s letter, kept as written (pets/letters.rs answer): the friend's thanks is a
// line of the string tables (letterEntries), so nothing goes to an AI.
async function answer(id, year, text) {
  pendingChats.add(id);
  syncSend();
  try {
    await call('answerLetter', year, text);
    const line = text.replace(/\s+/g, ' ');
    data.letters = (data.letters || []).map(l => (l.year === year ? { ...l, answer: line } : l));
    if (selected === id) {
      $('message').value = '';
      replying = null;
    }
    // Written from January 1 to 15, it counts as brought back already (letter.js).
    await answered(year);
  } catch (error) {
    showError(error);
  } finally {
    pendingChats.delete(id);
  }
  if (selected !== id) return;
  renderChat(pet());
  refreshChat();
}
// Wires the conversation: the AI choice, the composer and the chat buttons. Called once, by app.js.
export function setupChat() {
  setupSignIn({
    signedIn: guard(afterSignIn),
    changed() {
      if (pet()) syncSignIn(pet());
      refreshConnectionSignIn();
    },
  });
  // Who joins in opens above the composer.
  dropdown($('companion-toggle'), $('companion-chips'));
  // A long conversation draws its earlier lines as it is read up to the top.
  $('chat-log').addEventListener('scroll', showEarlier, { passive: true });
  $('configure').onclick = () =>
    openConnectionDialog(data.providers.find(c => c.id === pet()?.providerId) || null, refreshChat);
  $('provider-select').onchange = guard(async () => {
    if ($('provider-select').value === '__new') {
      $('provider-select').value = pet()?.providerId || '';
      openConnectionDialog(null, refreshChat);
      return;
    }
    const id = selected;
    $('provider-select').disabled = true;
    try {
      await call('updatePet', id, { providerId: $('provider-select').value });
    } catch (error) {
      if (selected === id && pet()) $('provider-select').value = pet().providerId || '';
      throw error;
    } finally {
      if (selected === id) $('provider-select').disabled = data.busy.includes(id);
    }
    refreshChat();
  });
  // The conversation itself.
  $('chat-form').onsubmit = async e => {
    e.preventDefault();
    const id = selected,
      text = $('message').value.trim();
    if (!text || data.busy.includes(id) || pendingChats.has(id)) return;
    if (replying?.friend === id) return answer(id, replying.year, text);
    // A word for a friend with no AI yet is kept: connecting one sends it.
    if (!pet()?.providerId) {
      const shared = sharedConnection();
      // A CLI that has to sign in first (the box is closed then, so only a word sent another way).
      if (!shared && signInFor(pet())) return focusSignIn($('chat-sign-in'));
      if (!shared && !cliChoice()?.signedIn) {
        openConnectionDialog(null, async () => {
          setData(await call('bootstrap'));
          refreshChat();
          if (selected === id && pet()?.providerId && $('message').value.trim()) $('chat-form').requestSubmit();
        });
        return;
      }
      // Pending from here: a second press while the connection is given would send the words twice.
      pendingChats.add(id);
      try {
        // With nothing saved yet, a signed-in CLI is connected as the first-run card's button does.
        if (shared) await call('updatePet', id, { providerId: shared });
        else await quickConnect();
      } catch (error) {
        pendingChats.delete(id);
        showError(error);
        return;
      }
    }
    pendingChats.add(id);
    $('message').value = '';
    syncSend();
    temporaryMessages.set(id, { role: 'user', content: text });
    refreshChat();
    const group = [...companions].filter(friend => friend !== id);
    const round = { friends: [id, ...group], answered: false };
    rounds.add(round);
    try {
      if (group.length) await call('chatWith', round.friends, text);
      // The page's own day: the friend knows its wish of the day (chat/mod.rs wish_turn).
      else await call('chat', id, text, localDay(new Date()));
      // Talking is time together too, with each friend in the conversation: one call, one save.
      befriendAll([id, ...group], 'chat');
      temporaryMessages.delete(id);
    } catch (error) {
      temporaryMessages.set(id, { role: 'error', content: error.message });
      // A CLI that signed out says so only by failing: the backend looks again, and the card follows.
      const provider = data.providers.find(c => c.id === data.pets.find(q => q.id === id)?.providerId);
      if (Object.hasOwn(CLI_LABELS, provider?.type || '')) recheckSignIn();
      // Nobody is looking at the log that says so.
      if (selected !== id || $('panel-pet').hidden) showError(error);
      if (!round.answered) {
        if (selected !== id) drafts.set(id, drafts.get(id)?.trim() ? drafts.get(id) : text);
        else if (!$('message').value.trim()) $('message').value = text;
      }
    } finally {
      rounds.delete(round);
      pendingChats.delete(id);
      if (selected === id) syncSend();
    }
    if (selected === id) refreshChat();
  };
  $('message').addEventListener('input', syncSend);
  // With an AI the box can go back to the chat; without one it is the letter's until answered.
  onEscape(e => {
    if (!replying || !pet()?.providerId) return;
    e.preventDefault();
    reply(null);
  }, $('message'));
  $('message').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !composing(e)) {
      e.preventDefault();
      $('chat-form').requestSubmit();
    }
  });
  $('cancel').onclick = guard(() => call('cancelChat', selected));
  $('clear-chat').onclick = guard(async () => {
    const p = pet();
    if (!p) return;
    const sure = await confirmAction({
      title: t('chat.clear_confirm', { name: name(p) }),
      body: t('chat.clear_body'),
      action: t('chat.clear'),
      danger: true,
    });
    if (!sure) return;
    await call('clearChat', p.id);
    temporaryMessages.delete(p.id);
    refreshChat();
    // The clear button is disabled now (nothing left to clear): the focus goes to the message box.
    $('message').focus();
  });
}
