// A window that changes size frames the picture anew (environment.js environmentFrame) while each
// friend keeps its place on the field (0 to 1 each way), and the two do not scale alike: in a room
// the furniture moved under a friend left standing, the desk a friend sat at moved away from it,
// and a way measured round the furniture (motion.js aimOf) led across it. (Outdoors the field
// always begins below the water, field.js topAt, so no size puts a friend in it.) Once the size
// settles, each friend is brought in line with the picture again: one at a seat or in line sits
// where that is now, a walk measures its way again and ends off the furniture, and one the
// furniture moved under stands on the free floor nearest it, fading in there instead of walking
// down off a desk. Its own place (where it walks back to) moves off the furniture too, and the
// backend keeps both, so the next
// state pushed (views.js syncViews) does not put the friend back. A friend in the hand, busy where
// it stands (fishing, digging), or in a game (whose own rules place it) is left alone.
import { replay } from '../core/dom.js';
import { reduced } from '../core/sprites.js';
import { game, views } from '../core/state.js';
import { spotNow } from './duty.js';
import { dockBox, feetAt, footTarget, underDock } from './field.js';
import { stay } from './trips.js';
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
// The same place within a hair: a seat measured again is a new number for the same spot.
const same = (a, b) => !!a && !!b && Math.abs(a.x - b.x) < 0.005 && Math.abs(a.y - b.y) < 0.005;

// Whether `v` may stand at `at` (a place): its feet off the furniture.
function clear(v, at) {
  const feet = feetAt(v.pet, at);
  return !blocked(feet.x, feet.y);
}
// The free floor nearest `at` (a place) for `v`, as a place, or null where none is near: off the
// furniture and not behind the dock.
function freeNear(v, at) {
  const feet = feetAt(v.pet, at),
    dock = dockBox(),
    reach = reachOf(v);
  for (const [dx, dy] of TRIES) {
    const spot = footTarget(v, feet.x + dx, feet.y + dy, 0),
      to = feetAt(v.pet, spot);
    if (clear(v, spot) && !underDock(to.x, to.y, reach, dock)) return spot;
  }
  return null;
}
// Stands `v` at `at` at once, fading in there unless motion is reduced.
function standAt(v, at) {
  v.x = at.x;
  v.y = at.y;
  place(v);
  // The fade (friends.css .resettled) runs once and leaves the button as it was.
  if (!reduced.matches) replay(v.button, 'resettled', 320);
}

/** Brings every friend in line with the picture as it is framed now. */
export function resettle() {
  if (game) return;
  for (const v of views.values()) {
    if (v.drag) continue;
    // Measured for the old size: measured again on the next step (motion.js).
    v.around = null;
    v.arcGround = null;
    const was = v.spot,
      seat = spotNow(v);
    // At its seat or on its way there, it follows the seat; sent elsewhere from it (an errand of
    // the person's), it keeps to the errand.
    if (seat && (v.target ? same(v.target, was) : same(v, was))) {
      if (v.target) v.target = seat;
      else if (seat.x !== v.x || seat.y !== v.y) standAt(v, seat);
    } else {
      if (v.target && !clear(v, v.target)) v.target = freeNear(v, v.target) ?? v.target;
      const free = !v.doing && !clear(v, v) && freeNear(v, v);
      if (free) {
        standAt(v, free);
        if (!v.spot && !v.target) stay(v);
      }
    }
    // Its own place, where it walks back to after a seat, a game or its agent's work.
    const home = { x: v.pet.x, y: v.pet.y };
    if (!same(home, v) && !clear(v, home)) {
      const free = freeNear(v, home);
      if (free) stay(v, free);
    }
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
