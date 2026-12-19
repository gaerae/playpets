// The ⋯ on a thing (docs/design/2026-12-19-resize-things.md): one small button that comes to the
// corner of the friend, gift, flower or tree under the pointer or the keyboard focus, and opens the
// menu a right-click there opens. A touch screen has no pointing, so a tap leaves it until another
// tap lands elsewhere. Keyboards already have the menu key and Shift+F10, so it takes no Tab stop.

import { clamp } from '../core/math.js';
import { $, aiming, game } from '../core/state.js';

const THINGS = '.yard-pet, .decor, .plant, .planted-tree';
// How far the button reaches past the thing's right edge and above its top.
const OUT = 8,
  UP = 4;

let hide = () => {};

/** Takes the ⋯ away: it stood at a thing's box, which a new frame moves (app.js refit). */
export function hideThingMore() {
  hide();
}

/** Wires the ⋯ once, from the yard's entry point. `busy` says when the yard's things take no menu. */
export function setupThingMore({ busy = () => aiming || game } = {}) {
  const yard = $('yard'),
    more = $('thing-more');
  if (!yard || !more) return;
  let thing = null,
    held = false;
  hide = () => {
    more.hidden = true;
    thing = null;
    held = false;
  };
  const show = to => {
    if (busy()) return hide();
    thing = to;
    more.hidden = false;
    const r = to.getBoundingClientRect(),
      { width, height } = more.getBoundingClientRect();
    more.style.left = `${Math.round(clamp(r.right - width + OUT, 4, innerWidth - width - 4))}px`;
    more.style.top = `${Math.round(clamp(r.top - UP, 4, innerHeight - height - 4))}px`;
  };
  const over = (e, sticky) => {
    if (e.target === more || more.contains?.(e.target)) return;
    const to = e.target.closest?.(THINGS);
    if (to) {
      held = sticky;
      return show(to);
    }
    if (!held || sticky) hide();
  };
  yard.addEventListener('pointerover', e => over(e, e.pointerType === 'touch'));
  yard.addEventListener('focusin', e => over(e, false));
  // A mouse press on the thing is a pat or the start of a drag, which the ⋯ would sit on.
  yard.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' && e.target !== more) hide();
  });
  more.addEventListener('click', () => {
    const to = thing;
    hide();
    if (!to?.isConnected || busy()) return;
    const r = to.getBoundingClientRect();
    to.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: r.left + r.width / 2,
        clientY: r.top + r.height / 2,
      }),
    );
  });
}
