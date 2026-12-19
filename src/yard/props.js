// What the garden (garden.js), the gifts (decor.js) and the planted trees share: things kept on the
// field, drawn as buttons in the garden layer, kept in line with the backend's list, sized with the
// yard as the friends are, set down by their foot, dragged about (friends too, views.js), and taken
// away gently, with a moment to undo it. Each is drawn smaller farther back, about its foot, as a
// friend standing there is.
import { newButton } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { isMenuKey } from '../core/keys.js';
import { clamp } from '../core/math.js';
import { $, aiming, dropLine, game, showError, toast } from '../core/state.js';
import { artHref, artSize } from './art.js';
import { giftKind } from './catalog.js';
import {
  decorFloor,
  depthScaleAt,
  field,
  fieldAcross,
  fieldToYard,
  fitStep,
  propZoom,
  yardToDecor,
  yardZoom,
} from './field.js';
import { findScale, GIFT_SCALE, standsOut } from './find-out.js';
import { thingAt, thingGone } from './veil.js';
import { scene } from './world.js';

/** Brings `shown` (id → view) in line with `items`: views of items that went are removed, new ones
 * made with `create(item)`, and every view brought up to date with `update(view, item)`. */
export function reconcile(shown, items, create, update) {
  for (const [id, v] of shown)
    if (!items.some(item => item.id === id)) {
      v.button.remove();
      thingGone(v.button);
      shown.delete(id);
    }
  for (const item of items) {
    let v = shown.get(item.id);
    if (!v) {
      v = create(item);
      shown.set(item.id, v);
    }
    update(v, item);
    if (leaving.has(item.id)) v.button.hidden = true;
  }
}
/** How much a thing on the field shrinks in the yard as it is now (field.js propZoom), and, given
 * where its foot is (`at`, yard pixels), for how far back it stands (field.js depthScaleAt). */
export const propScale = at => propZoom() * (at ? depthScaleAt(at.x, at.y) : 1);
/** Sets a prop's box (w × h yard pixels) down with its foot at (x, y), in front of what is behind.
 * `foot` is the share of the box's height at which its drawing ends, when that is above its edge.
 * `drawn` ({ w, h, foot }) is what it draws, on the same foot, when that is larger than its box: the
 * grand tree inside the little one's button (grand-tree.js), which covers friends by its own size. */
export function setDown(button, x, y, w, h, z, foot = 1, drawn = null, reach = 0) {
  // Smaller than `reach`, the box gets a see-through border around its drawing to reach it, so a
  // Tiny thing (resize.js) is still easy to press and is drawn where it was. A border, not padding:
  // what is laid over the drawing by its box (a find's held layer, a grand tree) fills the padding box.
  const padX = Math.max(0, (reach - w) / 2),
    padY = Math.max(0, (reach - h) / 2),
    padded = padX || padY;
  button.style.width = `${w + padX * 2}px`;
  button.style.height = `${h + padY * 2}px`;
  button.style.borderWidth = padded ? `${padY}px ${padX}px` : '';
  button.style.borderStyle = padded ? 'solid' : '';
  button.style.borderColor = padded ? 'transparent' : '';
  button.style.transform = `translate(${x - w / 2 - padX}px,${y - h * foot - padY}px)`;
  button.style.zIndex = String(z);
  // What it draws ends at its foot: the box below it is empty.
  const art = drawn ?? { w, h, foot };
  thingAt(button, { x: x - art.w / 2, y: y - art.h * art.foot, width: art.w, height: art.h * art.foot, z });
}
// A tree's sway takes 7 s one way (garden.css breeze), so a start this far into it covers the swing.
const SWAY_SPAN = 7;
/** Where in the breeze a thing on the field starts, as a CSS delay: from its id, so it keeps its
 * beat while other things come and go in the layer, and neighbours do not sway together. */
export function swayDelay(id) {
  let hash = 0;
  for (const ch of String(id)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return `-${((hash % (SWAY_SPAN * 10)) / 10).toFixed(1)}s`;
}
/** The least a gift is pressed over, in pixels each way (docs/design/2026-12-19-resize-things.md). */
export const MIN_REACH = 28;
/** A new button for a prop in the garden layer; with an `id`, it sways to its own beat. */
export function propButton(className, kind, id) {
  const button = newButton();
  button.className = className;
  button.dataset.kind = kind;
  if (id !== undefined) button.style.setProperty('--sway', swayDelay(id));
  $('garden-layer').append(button);
  return button;
}
const NS = 'http://www.w3.org/2000/svg';
/** A thing a friend is sent to pick up (a spring shoot, fallen fruit, a leaf pile): a propButton
 * holding its picture (`art`, `size` its viewBox), labelled `title`, whose press calls `press`. With a
 * tool in hand or in a game the press is the yard's (garden.css lets it through). */
export function pickable(className, kind, { art, size, title, id, press }) {
  const button = propButton(className, kind, id),
    svg = document.createElementNS(NS, 'svg'),
    use = document.createElementNS(NS, 'use');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', `0 0 ${size.join(' ')}`);
  use.setAttribute('href', artHref(art));
  svg.append(use);
  button.append(svg);
  button.title = title;
  button.setAttribute('aria-label', title);
  button.addEventListener('click', event => {
    if (aiming || game) return;
    event.stopPropagation();
    press();
  });
  return button;
}
// How long Undo is offered before a taken-away thing is removed for good.
const UNDO_MS = 6000;
// What is leaving the yard with its Undo offered: id → { timer, finish }.
const leaving = new Map();
/** Whether `id` is leaving the yard, its Undo still offered. */
export const isLeaving = id => leaving.has(id);
/** Saves the removal of `id`, leaving with its Undo offered, now, as closing its notice does. */
export const leaveNow = id => leaving.get(id)?.finish();
/** Takes a thing on the field away without asking: it leaves at once, a notice offers Undo for a few
 * seconds, and only then is it removed for good (`commit`), or as soon as the notice is closed.
 * Closing the app before then keeps it.
 * `restored` runs when it shows again, by Undo or because the removal could not be saved. */
export function removeWithUndo(id, view, message, commit, restored = () => {}) {
  if (leaving.has(id)) return;
  view.button.hidden = true;
  let line = null;
  // Saved when its time is up, or at once when the person closes the notice: closing it says done.
  const finish = async () => {
    if (!leaving.has(id)) return;
    clearTimeout(leaving.get(id).timer);
    leaving.delete(id);
    // Its Undo goes with it, even with the pointer resting on the notice.
    if (line) dropLine(line);
    try {
      await commit();
    } catch (error) {
      view.button.hidden = false;
      restored();
      showError(error);
    }
  };
  leaving.set(id, { timer: setTimeout(finish, UNDO_MS), finish });
  line = toast(message, {
    ms: UNDO_MS,
    onClose: finish,
    action: {
      label: t('common.undo'),
      icon: 'undo',
      run: () => {
        clearTimeout(leaving.get(id)?.timer);
        leaving.delete(id);
        view.button.hidden = false;
        restored();
      },
    },
  });
}

/** How far an arrow key moves a gift or rolls a snowball, in yard pixels: [x, y]. */
export const KEY_STEPS = Object.freeze({
  ArrowLeft: [-16, 0],
  ArrowRight: [16, 0],
  ArrowUp: [0, -8],
  ArrowDown: [0, 8],
});
// A press that goes this far (screen pixels) is a drag; a shorter one is a click.
const DRAG_SLOP = 5;
/** Starts following a press on `target` (a prop, or a friend) that stands at the field point
 * `from`: the pointer is captured so the drag keeps up outside the button. `more` rides along. */
export function beginDrag(target, event, from, more = {}) {
  // A press that is not a live pointer (a script's) has nothing to capture.
  try {
    target.setPointerCapture(event.pointerId);
  } catch {}
  return { startX: event.clientX, startY: event.clientY, x: from.x, y: from.y, moved: false, ...more };
}
/** Where the pointer has dragged the thing to, as a field point: it moves by the pointer's travel
 * over the field's `width` × `height` pixels, never past the field (nor below `bottom`). Null while
 * the press has not gone far enough to be a drag. */
export function dragPoint(drag, event, width, height, bottom = 1) {
  const dx = event.clientX - drag.startX,
    dy = event.clientY - drag.startY;
  if (!drag.moved && Math.hypot(dx, dy) < DRAG_SLOP) return null;
  drag.moved = true;
  // The field begins higher where a path reaches back (field.js topAt), so a drag that knows where
  // it started in the yard (`foot`) follows the pointer there and takes the place under it.
  if (drag.toField) {
    const at = drag.toField(drag.foot.x + dx, drag.foot.y + dy);
    return { x: at.x, y: clamp(at.y, 0, bottom) };
  }
  return { x: clamp(drag.x + dx / width), y: clamp(drag.y + dy / height, 0, bottom) };
}
/** How far an arrow key moves a flower or a planted tree, as a share of the field: [x, y]. */
const FIELD_STEPS = Object.freeze({
  ArrowLeft: [-0.03, 0],
  ArrowRight: [0.03, 0],
  ArrowUp: [0, -0.05],
  ArrowDown: [0, 0.05],
});
/** Lets a saved thing on the field (a flower, a planted tree; `view` is { id, button, drag, busy },
 * and `at`, where its foot is drawn in yard pixels, once it is)
 * be dragged or moved with the arrow keys, its menu be opened by a right click, the menu key or
 * Shift+F10, and Delete take it away. `current()` is the saved thing now, or null once it is gone;
 * `show(point)` draws it at a field point while it is dragged; `save(point)` keeps a new spot;
 * `menu(point)` opens its menu at a window point; `remove()` takes it away; `settle()` draws the
 * field again after a drag; `allowed(point, drag)`, when given, marks a spot it may not stand on (it
 * is asked on every move of one drag with that drag, which may keep what it measured once);
 * `press(event)` is a click, which the click that ends a drop is not. While something is being
 * placed, or in a game, it is left alone. */
export function movable(view, { current, show, save, menu, remove, settle, allowed, press }) {
  const { button } = view;
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || aiming || game || view.busy || !current()) return;
    // As a gift's press: the webview starts no drag or selection of its own under the pointer.
    event.preventDefault();
    event.stopPropagation();
    const f = field();
    view.drag = beginDrag(button, event, current(), {
      width: fieldAcross(f).span,
      height: Math.max(1, f.bottom - f.top),
      world: scene.world,
      foot: view.at ?? fieldToYard(current()),
      // Down to where a gift may stand: no name tag hangs below a flower or a tree.
      toField: yardToDecor,
    });
  });
  button.addEventListener('pointermove', event => {
    const drag = view.drag;
    if (!drag || !current() || drag.world !== scene.world) return;
    const at = dragPoint(drag, event, drag.width, drag.height, Infinity);
    if (!at) return;
    drag.at = at;
    button.classList.add('dragging');
    if (allowed) button.classList.toggle('invalid', !allowed(at, drag));
    show(at);
  });
  const drop = async event => {
    const drag = endDrag(view, button, event);
    button.classList.remove('dragging', 'invalid');
    // Only a press let go is followed by a click; after a cancel the next click is a press. A drag
    // the yard let go of (letGo) still ends in a drag's click, not a press.
    const cut = view.cut;
    view.cut = false;
    view.dragged = event.type === 'pointerup' && (!!drag?.moved || cut);
    if (!drag?.moved) return;
    if (view.dragged && drag.at && drag.world === scene.world && !aiming && !game) await save(drag.at);
    settle();
  };
  button.addEventListener('pointerup', drop);
  button.addEventListener('pointercancel', drop);
  button.addEventListener('dragstart', event => event.preventDefault());
  button.addEventListener('click', event => {
    if (view.dragged) {
      view.dragged = false;
      event.stopPropagation();
      return;
    }
    press?.(event);
  });
  button.addEventListener('contextmenu', event => {
    event.preventDefault();
    event.stopPropagation();
    if (!aiming && !game) menu({ x: event.clientX, y: event.clientY, from: button });
  });
  button.addEventListener('keydown', event => {
    const item = current();
    if (!item || aiming || game) return;
    const step = FIELD_STEPS[event.key];
    if (step) {
      event.preventDefault();
      // From where it is drawn: one kept whole at the yard's side moves at the first press.
      const from = view.at ? yardToDecor(view.at.x, view.at.y) : item,
        x = clamp(from.x + step[0]);
      return save({ x, y: clamp(from.y + step[1], 0, decorFloor(fieldToYard({ x, y: 0 }).x)) });
    }
    if (isMenuKey(event)) {
      event.preventDefault();
      const r = button.getBoundingClientRect();
      return menu({ x: r.left, y: r.bottom, from: button });
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      return remove();
    }
  });
}
/** The yard was framed anew under a drag (app.js refit): each of `views` in the hand is let go,
 * drawn at its own place again by the ground's next drawing, and its drop keeps nothing, since the
 * drag measured the old frame; the click that ends a moved one is still not a press (`cut`). */
export function letGo(views) {
  for (const view of views.values()) {
    if (!view.drag) continue;
    view.cut = !!view.drag.moved;
    view.drag = null;
    view.button.classList.remove('dragging', 'invalid');
  }
}
/** Ends `view`'s drag and lets the pointer go; returns the drag that was on, or null. */
export function endDrag(view, target, event) {
  const drag = view.drag;
  view.drag = null;
  try {
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
  } catch {}
  return drag;
}
/** Moves a saved thing (`item`) to `at` at once and only then asks the backend (`send`), so it does
 * not jump back while it is saved; a refusal puts it back where it was, unless `current()` says the
 * backend's list has since replaced it. `show` draws the move, `settle` everything once answered. */
export async function moveSaved(view, item, at, { send, current, show, settle }) {
  const previous = { x: item.x, y: item.y };
  view.busy = true;
  Object.assign(item, at);
  show();
  try {
    await send();
  } catch (error) {
    if (current() === item) Object.assign(item, previous);
    throw error;
  } finally {
    view.busy = false;
    settle();
  }
}

/** Full rendered gift dimensions, shared by drawing, visiting and ground placement: its box, w × h
 * yard pixels, for a foot at `at` (yard pixels; none, as at the front), and the share of the box's
 * height at which its drawing ends (`foot`, catalog.json). A find out is sized by what it `holds`
 * (find-out.js findScale: a fish by its length). One that stands by a friend's height follows the
 * friends' zoom, which a room's picture does not. Its own size `step` (field.js fitStep) comes last. */
export function giftSize(kind, at, holds = [], step = 1) {
  const gift = giftKind(kind),
    [w, h] = gift?.size || artSize(gift?.art),
    friends = standsOut(kind, holds) ? yardZoom() / propZoom() : 1,
    medium = GIFT_SCALE * propScale(at) * findScale(kind, holds) * friends,
    scale = medium * fitStep(step, h * medium);
  return { w: w * scale, h: h * scale, foot: gift?.foot ?? 1 };
}
