// Things that open from a button. A dropdown opens and closes a panel (a click on the button, a
// click outside or Esc closes it). A popup menu is a dropdown whose items are a menu: the arrow
// keys move between them and choosing one closes it; the items keep their own handlers.

import { onEscape } from './keys.js';

/** Wires `button` to open and close `panel`; `opened` runs each time it opens (to move the focus). */
export function dropdown(
  button,
  panel,
  opened = () => {},
  closed = () => {},
  { toggleOnClick = true, dismissOnTrigger = !toggleOnClick } = {},
) {
  const show = open => {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) opened();
    else return closed();
  };
  if (toggleOnClick)
    button.addEventListener('click', e => {
      e.stopPropagation();
      show(panel.hidden);
    });
  onPressOutside(
    target => panel.hidden || panel.contains(target) || (!dismissOnTrigger && button.contains(target)),
    () => show(false),
  );
  // Esc closes it from inside, or from the button that opened it (focus can stay there).
  const close = e => {
    if (panel.hidden) return;
    e.preventDefault();
    e.stopPropagation();
    const focus = show(false);
    (focus || button).focus();
  };
  onEscape(close, panel);
  onEscape(close, button);
  return { open: () => show(true), close: () => show(false) };
}

/** Runs `close` on a press whose target `inside(target)` does not claim. It listens on the way down,
 * because a friend, a gift or a plant keeps its own press from going on up and a press there is
 * still a press away. Returns the way to stop listening. */
export function onPressOutside(inside, close) {
  const run = event => {
    if (!inside(event.target)) close(event);
  };
  document.addEventListener('pointerdown', run, true);
  return () => document.removeEventListener('pointerdown', run, true);
}
/** Where a panel of `size` starts at `point`, measured from `bounds` and kept whole inside them. */
export function panelSpot(point, size, bounds) {
  const inside = (at, room, own) => Math.max(8, Math.min(at, room - own - 8));
  return {
    left: inside(point.x - bounds.left, bounds.width, size.width),
    top: inside(point.y - bounds.top, bounds.height, size.height),
  };
}

/** Shared keyboard navigation for ordinary, checked and one-of-several menu actions. */
export function menuNavigation(menu) {
  const items = () =>
    [...menu.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')].filter(
      item => !item.disabled && !item.hidden && !item.closest('[hidden]'),
    );
  menu.addEventListener('keydown', e => {
    // A menu laid out as a row (a thing's bar, controls.js) is walked along with the side arrows.
    const row = menu.getAttribute('aria-orientation') === 'horizontal';
    const [next, back] = row ? ['ArrowRight', 'ArrowLeft'] : ['ArrowDown', 'ArrowUp'];
    if (![next, back, 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const list = items();
    if (!list.length) return;
    const at = list.indexOf(document.activeElement);
    const index =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? list.length - 1
          : (at + (e.key === next ? 1 : -1) + list.length) % list.length;
    list[index]?.focus();
  });
  return items;
}

/** Wires a button to a menu; selecting an action retains the action's own handler. */
export function popup(button, menu) {
  const items = menuNavigation(menu);
  const box = dropdown(button, menu, () => items()[0]?.focus());
  menu.addEventListener('click', e => {
    if (e.target.closest('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')) box.close();
  });
  return box;
}
