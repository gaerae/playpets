// A friend's own lines in the voice of who it is to the person, for the yard and the desktop alike:
// the desktop says them without loading the yard's closeness (bond.js) and all it draws.

import { list } from '../core/i18n.js';
import { pick } from '../core/math.js';

/** A friend's line for a moment (`key`: bond.welcome, bond.up_line, bond.dear), in the voice of who
 * it is to the person: a partner, a senior or a younger sibling has lines of its own (key_relation),
 * a friend the plain ones. */
export function lineFor(pet, key) {
  const own = pet.relation ? list(`${key}_${pet.relation}`) : [];
  return pick(own.length ? own : list(key));
}
