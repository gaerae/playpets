// The page's keyboard shortcuts, in one table: the same keys the macOS menu bar shows
// (src-tauri/src/menu.rs; a test keeps the two alike). Each part of the page says what its key
// does with `onShortcut`. On a Mac the menu bar takes the keys of the switches (`menu: true`) before
// the page sees them, so the page answers those only elsewhere; the rest only open a panel, which
// is the same however many times it happens.

const onMac = /Mac/.test(globalThis.navigator?.platform || '');

/** A key the input method took. macOS WebKit ends a composition before that key's keydown, so
 * `isComposing` is false there and only its key code says so. */
export const composing = event => event.isComposing || event.keyCode === 229;

/** A key typed into a field, which the yard's own keys leave alone. */
export const typing = event => !!event.target?.closest?.('input, textarea, select, [contenteditable="true"]');

/**
 * Runs `run(event)` when Esc is pressed for the yard: not when it only ends a composition (Korean
 * or Japanese in the message box), and not when a panel or dropdown nearer the key has already
 * answered it. `target` is where to listen; the window hears the key after the document does.
 */
export function onEscape(run, target = document) {
  target.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || composing(event) || event.defaultPrevented) return;
    return run(event);
  });
}

/** `mod` is Cmd on a Mac and Ctrl elsewhere (either is taken, as the menu bar's CmdOrCtrl). */
/** The menu key, or Shift+F10 (a Mac keyboard has no menu key): every platform's key for an item's
 * menu. `menuKey: false` for an item that already opens its menu from the browser's contextmenu,
 * which the menu key also fires, so it would open twice. */
export const isMenuKey = (event, { menuKey = true } = {}) =>
  (menuKey && event.key === 'ContextMenu') || (event.key === 'F10' && !!event.shiftKey);
export const SHORTCUTS = {
  controls: { keys: 'mod+shift+p', menu: true },
  friends: { keys: 'mod+1' },
  invite: { keys: 'mod+2' },
  play: { keys: 'mod+3' },
  scene: { keys: 'mod+4' },
  settings: { keys: 'mod+,' },
  alwaysOnTop: { keys: 'mod+shift+m', menu: true },
  desktop: { keys: 'mod+shift+d', menu: true },
  sound: { keys: 'mod+shift+s', menu: true },
  fitWindow: { keys: 'mod+0', menu: true },
};

/** Whether a key press is `keys` ("mod+shift+s"): the modifiers named and no others. */
export function matches(e, keys) {
  const parts = keys.split('+'),
    key = parts.pop();
  return (
    (e.metaKey || e.ctrlKey) === parts.includes('mod') &&
    e.shiftKey === parts.includes('shift') &&
    !e.altKey &&
    e.key.toLowerCase() === key
  );
}

const handlers = new Map();
let listening = false;
/** Runs `run` when the shortcut `name` (a key of SHORTCUTS) is pressed. */
export function onShortcut(name, run) {
  const { menu } = SHORTCUTS[name];
  if (menu && onMac) return;
  handlers.set(name, run);
  if (listening) return;
  listening = true;
  document.addEventListener('keydown', e => {
    for (const [n, handler] of handlers) {
      if (!matches(e, SHORTCUTS[n].keys)) continue;
      e.preventDefault();
      handler();
      return;
    }
  });
}
