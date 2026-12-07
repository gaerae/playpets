// A friend linked to a coding agent shows the agent's state in what it does, not only in its dot
// (docs/design/2026-11-11-agent-workspaces.md). Anywhere: working or failed, it stays where it
// stands; waiting for the person, it comes to the front of the yard; done, it rests a moment and
// strolls on. In a workspace (workspace.js stations) it works and fails at a desk, waits at the
// approval spot and rests in the rest corner until its agent's next word. A friend only sitting
// there on its own (lounge.js) gives its seat or the bench to one seeing to its agent.
import { data, game, views } from '../core/state.js';
import { agentStateOf } from '../core/status.js';
import { dockBox, footTarget, geometry, petHeight, sizeOf, underDock } from './field.js';
import { followBoss } from './helpers.js';
import { release, rest, sendTo, stay } from './trips.js';
import { stationAt, stations } from './workspace.js';

// The states that keep a friend at its agent's side (`v.duty`); trips.js isFree passes it over.
const DUTIES = new Set(['working', 'waiting', 'error']);

// Taken by something the person started (a hold, a game, an errand or a task of theirs): the friend
// sees to its agent once that lets go. What it started on its own (`v.own`) gives way at once.
const held = v => !!v.drag || !!game || (!!v.away && !v.gathered) || ((!!v.target || !!v.doing) && !v.own);

/** Called for each friend by the frame loop: acts when its agent's state changed, or once whatever
 * held the friend then lets go. A friend whose state did not change costs one comparison. */
export function keepDuty(v) {
  const state = agentStateOf(data, v.pet.id);
  if (state !== v.agent) {
    // Away from its own place at a spot (`v.spot`), a friend walks back to it after, unless the new
    // state has a spot of its own; the spot never changed the place it keeps.
    v.back = !!v.spot;
    v.agent = state;
    v.duty = DUTIES.has(state) || (state === 'done' && !!stations()?.rest) ? state : null;
    v.spot = null;
    v.due = true;
  }
  if (!v.due || held(v)) return;
  v.due = false;
  if (v.duty) release(v);
  const spot = spotFor(v, state);
  // Its own trip: the agent's next word may send it elsewhere on the way.
  if (spot) sendTo(v, spot, { save: false, own: true });
  else if (v.back) sendTo(v, { x: v.pet.x, y: v.pet.y }, { save: false, slow: true, own: true });
  else if (v.duty) stay(v);
  // Its helpers go where it goes.
  if (v.target) followBoss(v);
  if (!spot && state === 'done') rest(v);
}

/** A new place for the friends (app.js worldChanged): the station a friend held stays behind, and
 * its agent's state is seen to afresh there, so a friend already at work sits down in a room and
 * stands at its own place again outdoors. */
export function dutyAfresh(v) {
  v.spot = null;
  v.back = false;
  v.agent = undefined;
}

// Where the state sends the friend, or null to leave it be.
function spotFor(v, state) {
  const here = stations();
  if (state === 'waiting') {
    const approval = here?.approval && station(v, here.approval);
    if (!approval) return frontSpot(v);
    for (const o of views.values()) if (o !== v && sitting(o) && o.spot.kind === 'waiting') standUp(o);
    return inLine(v, 'waiting', approval);
  }
  if ((state === 'working' || state === 'error') && here?.desks?.length) return desk(v, here.desks);
  const corner = state === 'done' && here?.rest && station(v, here.rest);
  return corner ? inLine(v, 'done', corner) : null;
}
/** A station as a friend's place, or null where the window crops it away: a friend sent there would
 * stop at the floor's edge, often behind the very furniture that shows (a short, wide window). */
export const station = (v, point) => {
  const at = stationAt(point),
    { left, w } = geometry(v.pet),
    x = (at.x - left - sizeOf(v.pet) / 2) / w,
    { h, top } = geometry(v.pet, x),
    y = (at.y - top - petHeight(v.pet)) / h;
  return x < -0.05 || x > 1.05 || y < -0.05 || y > 1.05 ? null : footTarget(v, at.x, at.y, 0);
};

/** Where a waiting friend stands outside a workspace: on the friends' lowest row, nearest the
 * middle first, a body apart from the others waiting, never behind the dock. */
export const frontSpot = v => inLine(v, 'waiting', { x: 0.5, y: 1 });

/** A place in line at `at` (a friend's place, 0 to 1 each way) for friends at the same kind of spot:
 * `at` itself, else a body to the right, the left, two to the right..., never behind the dock. Kept
 * as `v.spot` while the friend is there. */
export function inLine(v, kind, at) {
  const { w, left } = geometry(v.pet),
    size = sizeOf(v.pet),
    step = Math.min(0.5, size / Math.max(1, w)),
    feetAt = x => {
      const { h, top } = geometry(v.pet, x);
      return top + at.y * h + petHeight(v.pet);
    },
    taken = [...views.values()].filter(o => o !== v && o.spot?.kind === kind).map(o => o.spot.x),
    dock = dockBox();
  for (let i = 0; i <= 2 / step; i++) {
    const x = at.x + (i % 2 ? (i + 1) / 2 : -i / 2) * step;
    if (x < 0 || x > 1 || taken.some(other => Math.abs(other - x) < step * 0.9)) continue;
    if (underDock(left + x * w + size / 2, feetAt(x), size / 2, dock)) continue;
    v.spot = { kind, x, y: at.y };
    return { x, y: at.y };
  }
  v.spot = { kind, ...at };
  return { ...at };
}

// A desk for a working friend: its own one again when no friend at work sits there, else the first
// free one (friends are seen to in the order they were added); a friend only sitting there gets up.
// With more working friends than desks, the next stand beside one, a desk each side in turn; past
// that, a friend works where it stands.
function desk(v, desks) {
  const seated = [...views.values()].filter(o => o !== v && o.spot?.kind === 'desk' && !sitting(o)),
    taken = new Set(seated.map(o => o.desk));
  if (!(v.desk >= 0 && v.desk < desks.length) || taken.has(v.desk)) v.desk = desks.findIndex((_, i) => !taken.has(i));
  let at;
  if (v.desk >= 0) {
    at = station(v, desks[v.desk]);
    if (at)
      for (const o of views.values())
        if (o !== v && sitting(o) && o.spot.kind === 'desk' && o.desk === v.desk) standUp(o);
  } else at = besideDesk(v, desks, seated.filter(o => o.desk < 0).length);
  // A desk cropped away: the friend works where it stands.
  if (!at) return null;
  v.spot = { kind: 'desk', ...at };
  return at;
}

// The place beside a desk for the `nth` friend at work without one (0 first), or null past two a
// desk or where the window crops the desk away.
function besideDesk(v, desks, nth) {
  if (nth >= desks.length * 2) return null;
  const point = desks[nth % desks.length],
    side = nth < desks.length ? 1 : -1,
    { x, y } = stationAt(point);
  return station(v, point) && footTarget(v, x + side * sizeOf(v.pet), y, 0);
}

/** Where the spot a friend holds (`v.spot`) is now that the picture was framed anew (resettle.js): its
 * desk, or its place in line at the approval spot or the rest corner, measured again and kept as its
 * spot. Null for no spot, or a station the window now crops away. */
export function spotNow(v) {
  const here = stations(),
    was = v.spot;
  if (!here || !was) return null;
  if (was.kind === 'desk') {
    const point = v.desk >= 0 ? here.desks?.[v.desk] : null,
      at = point ? station(v, point) : here.desks?.length ? besideDesk(v, here.desks, besideBefore(v)) : null;
    if (at) v.spot = { ...was, ...at };
    return at || null;
  }
  const point = was.kind === 'done' ? here.rest : was.kind === 'waiting' ? here.approval : null,
    at = point && station(v, point);
  if (!at) return null;
  // inLine keeps only the kind and the place: what else the spot said (lounge.js `idle`) stays.
  const placed = inLine(v, was.kind, at);
  v.spot = { ...was, ...v.spot };
  return placed;
}

// How many friends at work beside a desk come before `v` (friends are seen to in the order they
// were added), so each keeps its own side of its own desk.
function besideBefore(v) {
  let n = 0;
  for (const o of views.values()) {
    if (o === v) break;
    if (o.spot?.kind === 'desk' && !sitting(o) && !(o.desk >= 0)) n++;
  }
  return n;
}

/** Whether a friend is only sitting somewhere on its own (lounge.js), or on its way there. */
export const sitting = v => !!v.spot?.idle;
// A friend only sitting gives way: it lets go of its seat and walks back to its own place.
function standUp(v) {
  release(v);
  v.spot = null;
  sendTo(v, { x: v.pet.x, y: v.pet.y }, { save: false, slow: true, own: true });
}
