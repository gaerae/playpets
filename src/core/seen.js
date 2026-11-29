// Whether someone can see the yard, for news that would be lost on an empty screen (a season's or an
// event's card, a friend's thanks). The page's own `document.hidden` is not enough: WebView2 keeps a
// minimized window's page visible, so app.js marks what the backend says on the root (data-unseen).

/** Nobody can see the yard now. */
export const unseen = () => document.hidden || !!document.documentElement?.hasAttribute('data-unseen');

const waiting = new Set();
/** Runs `fn` now if the yard is seen, or once it is seen again; the same `fn` waits once. */
export function whenSeen(fn) {
  if (!unseen()) return fn();
  waiting.add(fn);
}
/** The yard may have been seen again (app.js, from the backend's word and the page's own). */
export function seenNow() {
  if (unseen() || !waiting.size) return;
  const due = [...waiting];
  waiting.clear();
  for (const fn of due) fn();
}
