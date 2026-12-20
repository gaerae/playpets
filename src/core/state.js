// What every part of the app shares: the latest state from the backend, who is selected,
// and the few helpers everything else is built from. Other modules read these bindings live
// and change them only through the setters.

import { styledAsset } from './appearance.js';
import { closeButton, clue, isCompact, newButton } from './dom.js';
import { t } from './i18n.js';
import { icon } from './icons.js';
import { displayName } from './names.js';
import { noteProblem } from './problems.js';
import { spoken } from './text.js';

export const $ = id => document.getElementById(id);
// The bridge to the backend (set by the backend before the modules load; absent where there is no
// page, as in a test, so importing this module never fails).
export const api = globalThis.playPets;
export let data = { pets: [], assets: [], providers: [], statuses: {}, busy: [] };
export let selected = null;
// What the next click in the yard puts down: false, 'treat' or 'seed'.
export let aiming = false;
export let game = null;
export function setData(value) {
  data = value;
}
export function setSelected(value) {
  selected = value;
}
export function setAiming(value) {
  aiming = value;
}
export function setGame(value) {
  game = value;
}
// views: friends in the yard by id. companions: friends invited into the current chat.
// temporaryMessages: per friend, the message just sent (or its error) until the backend's history has it.
export const views = new Map();
export const companions = new Set();
export const temporaryMessages = new Map();
export const labels = {
  idle: t('status.idle'),
  working: t('status.working'),
  waiting: t('status.waiting'),
  done: t('status.done'),
  error: t('status.error'),
};
export const pet = () => data.pets.find(p => p.id === selected);
/** Who to start with: the friend talked to last, if still here, or the first. */
export const lastFriend = () => {
  const last = recall('friend');
  return data.pets.find(p => p.id === last)?.id ?? data.pets[0]?.id ?? null;
};
export const asset = p =>
  styledAsset(
    data.assets?.find(a => a.id === p?.assetId),
    p?.visualStyle,
  );
export const name = p => displayName(p, asset(p), t('friend.default'));
/** An AI connection as the lists show it: the name, and the model when it has one. */
export const providerLabel = c => (c?.model ? `${c.name} (${c.model})` : c?.name || '');
const noticeHomes = new WeakMap();
function placeNotice() {
  const notice = $('toast');
  if (!noticeHomes.has(notice)) noticeHomes.set(notice, notice.parentNode);
  // A z-index cannot put a yard notice above a modal's top layer.
  const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
  const actions = dialog?.querySelector('.dialog-actions');
  const host = actions?.parentNode || dialog || noticeHomes.get(notice);
  if (host && notice.parentNode !== host) {
    if (actions) host.insertBefore(notice, actions);
    else host.append(notice);
  }
  if (dialog) notice.dataset.inDialog = 'true';
  else delete notice.dataset.inDialog;
}
export function setupToast() {
  const followDialog = () => {
    if (!$('toast').hidden) placeNotice();
  };
  document.addEventListener('close', followDialog, true);
  // A notice that was already visible also follows a newly opened modal.
  if (globalThis.MutationObserver) {
    const observer = new MutationObserver(followDialog);
    for (const dialog of document.querySelectorAll('dialog'))
      observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }
}
/** How long a message stays to be read: 2.5 s and 50 ms a character, between 3 and 8 seconds. The
 * notices and cards in the lane above the dock and the friends' bubbles all keep to it. */
export const readingTime = text => Math.max(3000, Math.min(8000, 2500 + [...String(text)].length * 50));
// Notices stack at most two lines along the bottom (one in a small window, where two would cover
// the friends); a line already there is refreshed, not repeated, and the oldest gives way. Each
// stays its reading time, and longer while the pointer rests on it.
const noticeLines = () => (isCompact() ? 1 : 2);
const lineTimers = new WeakMap();
// A line stays while it is read: with the keyboard on it (Undo), for as long as that lasts, as the
// catch card does; under the pointer a few times over, since a pointer left where a notice appeared
// is not reading it for ever, and the notice may sit on the very thing just pressed.
function keepLine(line, ms, holds = 4) {
  clearTimeout(lineTimers.get(line));
  lineTimers.set(
    line,
    setTimeout(() => {
      if (line.matches?.(':focus-within')) return keepLine(line, 1500, holds);
      if (holds && line.matches?.(':hover')) return keepLine(line, 1500, holds - 1);
      dropLine(line);
    }, ms),
  );
}
/** Takes one notice line away now (a pending Undo once its removal is saved). */
export function dropLine(line) {
  clearTimeout(lineTimers.get(line));
  const notice = $('toast');
  notice.replaceChildren(...[...notice.children].filter(other => other !== line));
  if (!notice.children.length) notice.hidden = true;
}
/** Says something short along the bottom of the yard; `error` marks a failure apart from news, and
 * `action` ({ label, run, icon }) adds one button, such as Undo (drawn as its `icon` when given), for `ms` (or the reading time). Every
 * line has a close button, and a plain line also closes on a press anywhere on it; one with an action
 * does not, so a press that misses Undo saves nothing. `onClose` runs when the person closes it (a
 * pending removal is saved then). `pictures` ([{ icon, text }]) shows the message as gestures, each
 * with one word, the message still read aloud. Returns the line, which a line with an action
 * keeps for itself. */
export function toast(message, { error = false, action = null, ms = 0, onClose = null, pictures = null } = {}) {
  const words = String(message);
  // A form that already says it beside its field does not need it said twice over its buttons.
  const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (dialog && [...dialog.querySelectorAll('.form-error')].some(e => !e.hidden && e.textContent === words)) return;
  const notice = $('toast');
  // The same words say it once, unless the line carries an action: each Undo belongs to one thing.
  let line = action
    ? null
    : [...notice.children].find(
        other => !other.querySelector?.('.toast-action') && (other.dataset.words ?? other.textContent) === words,
      );
  if (!line) {
    line = document.createElement('span');
    line.dataset.words = words;
    if (pictures) {
      // Shown rather than written: each gesture a picture with one word; the sentence stays for a
      // screen reader and for a pointer resting on the line.
      const shown = document.createElement('span'),
        said = document.createElement('span');
      shown.className = 'toast-clues';
      shown.setAttribute('aria-hidden', 'true');
      shown.append(...pictures.map(clue));
      said.className = 'sr-only';
      said.textContent = words;
      line.title = words;
      line.append(shown, said);
    } else line.textContent = words;
    const closed = line,
      close = event => {
        event?.stopPropagation?.();
        dropLine(closed);
        onClose?.();
      };
    if (!action) line.addEventListener('click', close);
    const button = closeButton({ quiet: true, className: 'toast-close' });
    button.addEventListener('click', close);
    line.append(button);
    notice.append(line);
  }
  if (action) {
    const button = newButton(action.icon ? 'icon-button quiet toast-action' : 'toast-action');
    // A well-known act (Undo) is its picture, named aloud and under the pointer as a Close is.
    if (action.icon) {
      button.append(icon(action.icon));
      button.title = action.label;
      button.setAttribute('aria-label', action.label);
    } else button.textContent = action.label;
    button.onclick = event => {
      // The press is the action's, not a close of the line it sits on.
      event?.stopPropagation();
      dropLine(line);
      return action.run();
    };
    // Before the close, so the close stays last on the line.
    line.insertBefore(button, line.querySelector?.('.toast-close') ?? null);
  }
  line.classList.toggle('error', error);
  // Plain lines take turns in the room there is; a line with an action stays until it is done, at
  // most two of them (an older Undo gives way; its removal still happens on time).
  const lines = [...notice.children],
    acting = lines.filter(other => other.querySelector?.('.toast-action')),
    plain = lines.filter(other => !acting.includes(other)),
    gone = new Set([
      ...plain.slice(0, Math.max(0, plain.length - noticeLines())),
      ...acting.slice(0, Math.max(0, acting.length - 2)),
    ]);
  if (gone.size) notice.replaceChildren(...[...notice.children].filter(other => !gone.has(other)));
  placeNotice();
  notice.hidden = false;
  keepLine(line, Math.max(ms, readingTime(words)));
  return line;
}
export async function call(method, ...args) {
  const result = await api[method](...args);
  if (!result.ok) {
    // The backend's errors are whole sentences in the app's language; spoken() shows them as they are.
    const error = new Error(result.error);
    error.spoken = true;
    throw error;
  }
  return result.data;
}
export const guard =
  fn =>
  async (...args) => {
    try {
      await fn(...args);
    } catch (e) {
      showError(e);
    }
  };
/** A failure as the person reads it, the backend's own sentence or `fallback`'s; a page's own
 * error goes into the problem report, as the backend's are already (problems.rs). */
export function failure(e, fallback = 'error.generic') {
  if (!e?.spoken) noteProblem(e);
  return spoken(e, t(fallback));
}
/** Says a failure (failure() above) along the bottom of the yard. */
export function showError(e, fallback = 'error.generic', say = '') {
  const error = failure(e, fallback);
  // `say` sets it inside a sentence of its own ({error} in the string).
  toast(say ? t(say, { error }) : error, { error: true });
}
export const remember = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
export const forget = key => {
  try {
    localStorage.removeItem(key);
  } catch {}
};
/** What only this run of the app keeps: a reload stays where it was, a new start begins on the yard. */
export const rememberRun = (key, value) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {}
};
export const recallRun = key => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
export const recall = key => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
// Whether the webview's storage is this data folder's own. A data folder other than the system's
// own shares the webview with the installed app (`ownsWebviewStorage`, app/load.rs): it copies
// what it has none of and leaves that storage as the installed app's (sky.js, background-store.js).
export const ownsWebview = (d = data) => d.ownsWebviewStorage !== false;
/** A scene value (place, season, time, weather) as the yard reads it: the webview's copy is newer
 * than the app's (a version before 1.4.0 wrote it, or the app could not save it) where it is ours. */
export const sceneValue = (key, d = data) =>
  ownsWebview(d) ? (recall(key) ?? d.scene?.[key]) : (d.scene?.[key] ?? recall(key));
