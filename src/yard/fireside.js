// Evening by the campfire: from evening on, an idle friend now and then goes to sit by a campfire
// the yard shows, and stays longer than a sit anywhere else, watching the flames. Up to four sit at
// once, two beside the fire and two behind it. One that comes to the fire with a friend there says
// a word and is answered; alone, it may say something to itself. The trip and the sit are the
// friend's own (trips.js `own`), so its agent's state, a game or what the person asks takes it at once.
import { playCompanionAction } from '../core/companion-actions.js';
import { list } from '../core/i18n.js';
import { between, pick } from '../core/math.js';
import { views } from '../core/state.js';
import { shownDecor } from './decor.js';
import { footTarget, sizeOf } from './field.js';
import { sendTo, setDoing } from './trips.js';
import { bubble, gaze } from './views.js';
import { scene } from './world.js';

/** How often an idle friend's turn goes to the fire, while the fire is lit. */
export const FIRE_CHANCE = 0.5;
/** How long a friend sits by the fire, in ms. */
export const FIRE_SIT = [25_000, 50_000];
/** How long after setting off for the fire before a friend goes again. */
export const FIRE_AGAIN = 3 * 60_000;
// How long after the first word the friend already there answers.
const REPLY_MS = 1800;
// How long a friend without a sit of its own looks at the fire.
const LOOK = { x: 40, y: 12 };

const lit = () => scene.period === 'evening' || scene.period === 'night';

/** The seats round a fire whose foot and size are `at` (yard pixels), for a friend `width` wide
 * (its picture's box, the body about half of it): beside it on the left and the right with a hand's
 * room to the flames, then behind it halfway out, so a friend there shows between the flames and
 * the friend in front, its legs behind the fire as if sitting past it. */
export function fireSeats(at, width) {
  const beside = at.w / 2 + width * 0.42,
    back = beside / 2,
    behind = at.y - Math.max(at.h * 0.55, width * 0.3);
  return [
    { x: at.x - beside, y: at.y },
    { x: at.x + beside, y: at.y },
    { x: at.x - back, y: behind },
    { x: at.x + back, y: behind },
  ];
}

/** Now and then, from evening on, an idle friend goes to sit by the campfire instead of strolling:
 * the target, or null. `clear(v)` gives the strolls the ground allows that friend (motion.js); by
 * day, with no fire, or soon after its last sit it returns null without drawing on `rng`. */
export function fireTarget(v, now, { rng = Math.random, clear, fire = shownDecor('campfire') } = {}) {
  if (!lit() || !fire || now < (v.fireAgain ?? 0)) return null;
  if (rng() >= FIRE_CHANCE) return null;
  const taken = new Set([...views.values()].filter(o => o !== v && o.fire).map(o => o.fire.seat)),
    from = { x: v.x, y: v.y },
    middle = v.px + sizeOf(v.pet) / 2;
  const free = fireSeats(fire.at, sizeOf(v.pet))
    .map((at, seat) => ({ seat, at }))
    .filter(({ seat }) => !taken.has(seat))
    .sort((a, b) => Math.hypot(a.at.x - middle, a.at.y - v.py) - Math.hypot(b.at.x - middle, b.at.y - v.py));
  for (const { seat, at } of free) {
    const to = footTarget(v, at.x, at.y);
    if (clear && !clear(v)(from, to)) continue;
    sendTo(v, to, { save: false, slow: true, own: true, arrive: sitDown, cancel: leave });
    v.fire = { seat, x: fire.at.x };
    v.fireAgain = now + FIRE_AGAIN;
    return v.target;
  }
  return null;
}

// Arrived: it sits (its own sit, held on its resting frame) or stands looking at the fire.
function sitDown(v, now) {
  const fire = v.fire,
    ms = between(Math.random, FIRE_SIT),
    action = playCompanionAction(v, 'sit', now, { hold: ms }),
    stay = action?.duration ?? ms;
  setDoing(v, { until: now + stay, world: scene.world, end: leave }, true);
  v.fire = fire;
  const toward = Math.sign(fire.x - (v.px + sizeOf(v.pet) / 2)) || 1;
  if (!action) gaze(v, { x: toward * LOOK.x, y: LOOK.y }, stay);
  const other = [...views.values()].find(o => o !== v && o.fire && o.doing && !o.target);
  if (other) return talk(v, other);
  if (Math.random() < 0.4) bubble(v, pick(list('fireside.alone')), 3200);
}
// The one who came asks to join; the one already there looks up and answers.
function talk(v, other) {
  const toward = Math.sign(other.px - v.px) * 40 || 40;
  gaze(v, { x: toward, y: 0 }, 6000);
  gaze(other, { x: -toward, y: 0 }, 6000);
  bubble(v, pick(list('fireside.invite')), 3000);
  setTimeout(() => {
    if (views.get(other.pet.id) === other && other.fire && !other.target)
      bubble(other, pick(list('fireside.reply')), 3000);
  }, REPLY_MS);
}
// Gets up, whatever ended the sit or the trip there: its seat is free again.
function leave(v) {
  v.fire = null;
}
