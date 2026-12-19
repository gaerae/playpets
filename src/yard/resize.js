// A thing's own size from its menu's Size row (core/controls.js): a gift, a find, a flower or a tree
// keeps one of five steps (field.js SIZE_STEPS), a friend its own size in pixels, named with the same
// five words (docs/design/2026-12-19-resize-things.md).

import { SIZE_WORDS } from '../core/controls.js';
import { reduced } from '../core/sprites.js';
import { call, data, views } from '../core/state.js';
import { decorButton } from './decor.js';
import { SIZE_STEPS } from './field.js';
import { plantButton } from './garden.js';
import { treeButton } from './planted-trees.js';

export { SIZE_WORDS };
// A friend's sizes (pets/model.rs: 64 to 192 in steps of 32), one for each word.
const FRIEND_SIZES = [64, 96, 128, 160, 192];

const ownList = forWhat =>
  ({ decor: data.garden?.decor, plant: data.garden?.plants, tree: data.garden?.trees })[forWhat];

/** Which of the five sizes the `forWhat` ("friend", "decor", "plant", "tree") `id` is, 0 to 4;
 * null for one not there. */
export function sizeIndex(forWhat, id) {
  if (forWhat === 'friend') {
    const pet = data.pets?.find(p => p.id === id);
    if (!pet) return null;
    const at = FRIEND_SIZES.indexOf(pet.size);
    return at < 0 ? 2 : at;
  }
  const thing = ownList(forWhat)?.find(d => d.id === id);
  if (!thing) return null;
  const at = SIZE_STEPS.indexOf(thing.scale ?? 1);
  return at < 0 ? 2 : at;
}

// How long a new size takes to settle, and how many frames it is looked for once saved: the new
// state comes from the backend a moment after the save answers.
const GROW_MS = 240,
  LOOKS = 12;

const thingButton = (forWhat, id) =>
  forWhat === 'friend'
    ? (views.get(id)?.button ?? null)
    : ({ decor: decorButton, plant: plantButton, tree: treeButton }[forWhat]?.(id) ?? null);

/** Grows `button` from its box `before` to the size it is drawn at now, about its feet, in the frame
 * that size first shows, so a new size is not a jump cut. Nothing plays with reduced motion (`still`)
 * or when the size shows no change for a few frames (held to the yard's room). */
export function growFrom(button, before, { frame = f => requestAnimationFrame(f), still = reduced.matches } = {}) {
  if (!button?.animate || !(before?.height > 0) || still) return;
  const look = left =>
    frame(() => {
      const now = button.getBoundingClientRect();
      if (Math.abs(now.height - before.height) < 0.5) {
        if (left > 1) look(left - 1);
        return;
      }
      // A gift, a flower or a tree is placed by its transform (props.js setDown): the size goes
      // inside it, after the move, so the move is not scaled too. A friend is placed by translate
      // and keeps its depth in scale (views.js place), which stays as it is.
      const placed = button.style?.transform,
        base = placed ? 1 : Number.parseFloat(getComputedStyle(button).scale) || 1,
        from = (base * before.height) / now.height,
        origin = { transformOrigin: '50% 100%' };
      button.animate(
        placed
          ? [
              { transform: `${placed} scale(${from})`, ...origin },
              { transform: placed, ...origin },
            ]
          : [
              { scale: String(from), ...origin },
              { scale: String(base), ...origin },
            ],
        { duration: GROW_MS, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1.1)' },
      );
    });
  look(LOOKS);
}

/** Saves the `index`-th size (0 Tiny to 4 Huge) for the `forWhat` `id`; whether it was saved. The
 * backend sends the new state to every window, which draws it. */
export async function resizeThing(forWhat, id, index) {
  if (!Number.isInteger(index) || index < 0 || index >= SIZE_WORDS.length) return false;
  const button = thingButton(forWhat, id),
    before = button?.getBoundingClientRect();
  try {
    if (forWhat === 'friend') await call('updatePet', id, { size: FRIEND_SIZES[index] });
    else await call('setScale', forWhat, id, SIZE_STEPS[index]);
    growFrom(button, before);
    return true;
  } catch {
    return false;
  }
}
