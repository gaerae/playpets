// The ⋯ on a thing (docs/design/2026-12-19-resize-things.md): one small button that comes to the
// corner of the friend, gift, flower or tree under the pointer or the keyboard focus, and opens the
// menu a right-click there opens. A touch screen has no pointing, so a tap leaves it until another
// tap lands elsewhere. Keyboards already have the menu key and Shift+F10, so it takes no Tab stop.

import { clamp } from '../core/math.js';
import { $, aiming, game } from '../core/state.js';
import { moveTo } from '../core/ticker.js';

const THINGS = '.yard-pet, .decor, .plant, .planted-tree';
// How far the button reaches past the thing's right edge and above its top.
const OUT = 8,
  UP = 4;
// How long it waits once the pointer leaves the thing: the way to it may cross grass, or a tree's
// see-through gap, which takes no pointer.
const LINGER = 400;

let hide = () => {},
  follow = () => {};

/** Takes the ⋯ away: it stood at a thing's box, which a new frame moves (app.js refit). */
export function hideThingMore() {
  hide();
}

/** Moves the ⋯ by a step `thing` took (`dx`, `dy`, gliding over `ms` as it does), when it is on it:
 * a friend keeps walking while it is pointed at (views.js place). */
export function followThingMore(thing, dx, dy, ms = 0) {
  follow(thing, dx, dy, ms);
}

/** Wires the ⋯ once, from the yard's entry point. `busy` says when the yard's things take no menu. */
export function setupThingMore({ busy = () => aiming || game } = {}) {
  const yard = $('yard'),
    more = $('thing-more');
  if (!yard || !more) return;
  let thing = null,
    held = false,
    linger = 0,
    reached = false,
    shift = [0, 0];
  hide = () => {
    clearTimeout(linger);
    more.hidden = true;
    thing = null;
    held = false;
  };
  const hideSoon = () => {
    clearTimeout(linger);
    linger = setTimeout(() => reached || hide(), LINGER);
  };
  const show = to => {
    if (busy()) return hide();
    clearTimeout(linger);
    thing = to;
    more.hidden = false;
    const r = to.getBoundingClientRect(),
      { width, height } = more.getBoundingClientRect();
    more.style.left = `${Math.round(clamp(r.right - width + OUT, 4, innerWidth - width - 4))}px`;
    more.style.top = `${Math.round(clamp(r.top - UP, 4, innerHeight - height - 4))}px`;
    shift = [0, 0];
    moveTo(more, 'translate', shift);
  };
  follow = (to, dx, dy, ms) => {
    if (to !== thing || more.hidden) return;
    shift = [shift[0] + dx, shift[1] + dy];
    moveTo(more, 'translate', shift, ms);
  };
  const over = (e, sticky) => {
    if (e.target === more || more.contains?.(e.target)) return;
    const to = e.target.closest?.(THINGS);
    if (to) {
      held = sticky;
      return show(to);
    }
    if (sticky) hide();
    else if (!held && !more.hidden) hideSoon();
  };
  yard.addEventListener('pointerover', e => over(e, e.pointerType === 'touch'));
  yard.addEventListener('focusin', e => over(e, false));
  more.addEventListener('pointerenter', () => {
    reached = true;
    clearTimeout(linger);
  });
  more.addEventListener('pointerleave', () => {
    reached = false;
  });
  // A mouse press on the thing is a pat or the start of a drag, which the ⋯ would sit on. Heard on
  // the way down, as a gift's drag keeps its press to itself.
  yard.addEventListener(
    'pointerdown',
    e => {
      if (e.pointerType !== 'touch' && e.target !== more) hide();
    },
    true,
  );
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
