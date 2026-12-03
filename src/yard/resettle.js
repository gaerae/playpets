// A window that changes size frames the picture anew (environment.js environmentFrame) while each
// friend keeps its place on the field (0 to 1 each way), and the two do not scale alike: in a room
// the furniture moved under a friend left standing, the desk a friend sat at moved away from it,
// and a way measured round the furniture (motion.js aimOf) led across it. Once the size settles,
// each friend is brought in line with the picture again: one at a seat or in line sits where that
// is now, a walk measures its way again and ends off the furniture, and one the furniture moved
// under stands on the free floor nearest it, fading in there instead of walking down off a desk.
// A friend in the hand, or in a game (whose own rules place it), is left alone.
import { reduced } from '../core/sprites.js';
import { game, views } from '../core/state.js';
import { spotNow } from './duty.js';
import { dockBox, feetAt, footTarget, underDock } from './field.js';
import { place, reachOf } from './views.js';
import { blocked } from './workspace.js';

/** How long after the last change of size the friends are brought in line: as the picture is
 * painted again (easel.js), so the two settle together. */
export const SETTLE_MS = 250;
// Where else to stand, in yard pixels round the feet, nearest first: rings far enough to clear the
// workshop's widest table.
const TRIES = [24, 48, 80, 120, 170, 230, 300].flatMap(reach =>
  Array.from({ length: 16 }, (_, i) => [Math.cos((i / 8) * Math.PI) * reach, Math.sin((i / 8) * Math.PI) * reach]),
);

const onFurniture = (v, at) => {
  const feet = feetAt(v.pet, at);
  return blocked(feet.x, feet.y);
};
// The free floor nearest `at` (a place) for `v`, as a place, or null where none is near: off the
// furniture and not behind the dock.
function freeNear(v, at) {
  const feet = feetAt(v.pet, at),
    dock = dockBox(),
    reach = reachOf(v);
  for (const [dx, dy] of TRIES) {
    const spot = footTarget(v, feet.x + dx, feet.y + dy, 0),
      to = feetAt(v.pet, spot);
    if (!blocked(to.x, to.y) && !underDock(to.x, to.y, reach, dock)) return spot;
  }
  return null;
}
// Stands `v` at `at` at once, fading in there unless motion is reduced.
function standAt(v, at) {
  v.x = at.x;
  v.y = at.y;
  place(v);
  if (reduced.matches) return;
  v.button.classList.remove('resettled');
  void v.button.offsetWidth;
  v.button.classList.add('resettled');
}

/** Brings every friend in line with the picture as it is framed now. */
export function resettle() {
  if (game) return;
  for (const v of views.values()) {
    if (v.drag) continue;
    // Measured for the old size: measured again on the next step (motion.js).
    v.around = null;
    v.arcGround = null;
    const seat = spotNow(v);
    if (seat) {
      if (v.target) v.target = seat;
      else if (seat.x !== v.x || seat.y !== v.y) standAt(v, seat);
      continue;
    }
    if (v.target && onFurniture(v, v.target)) v.target = freeNear(v, v.target) ?? v.target;
    if (!onFurniture(v, v)) continue;
    const free = freeNear(v, v);
    if (free) standAt(v, free);
  }
}

let timer = null;
/** The yard changed size: the friends are brought in line once it has stopped changing. */
export function settleSoon() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    resettle();
  }, SETTLE_MS);
}
