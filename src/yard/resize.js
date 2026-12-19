// A thing's own size from its menu's Size row (core/controls.js): a gift, a find, a flower or a tree
// keeps one of five steps (field.js SIZE_STEPS), a friend its own size in pixels, named with the same
// five words (docs/design/2026-12-19-resize-things.md).

import { SIZE_WORDS } from '../core/controls.js';
import { growFrom } from '../core/grow.js';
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

const thingButton = (forWhat, id) =>
  forWhat === 'friend'
    ? (views.get(id)?.button ?? null)
    : ({ decor: decorButton, plant: plantButton, tree: treeButton }[forWhat]?.(id) ?? null);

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
