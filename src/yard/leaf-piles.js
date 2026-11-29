// Leaf piles in the falling leaves event (the rules are leaf-pile-rules.js's): while the yard shows
// the event, a few piles of fallen leaves lie on the grass of an outdoor place. Now and then a free
// friend runs over and jumps into one, and the leaves fly up and drift down; a click on a pile sends
// a friend to do it then.
//
// - Looked up with the scene once a minute (app.js seasonChanged) and drawn again with the ground
//   (redrawGround): the frame loop's tick does nothing while there are none.
// - The leaves fly only while the jump plays (garden.css leaf-scatter), and the class that flies
//   them goes when it ends; with reduced motion the friend still jumps and nothing flies.
// - Nothing is saved: no counts, no rewards, as for a tree visit.
import { animationSpec } from '../core/animation.js';
import { list, t } from '../core/i18n.js';
import { between, pick, seeded } from '../core/math.js';
import { reduced } from '../core/sprites.js';
import { aiming, data, game, views } from '../core/state.js';
import { cadence } from '../core/ticker.js';
import { artHref } from './art.js';
import { errands, friendFor } from './errands.js';
import { depthAt, fieldToYard, footTarget } from './field.js';
import { groundProfile } from './ground.js';
import { localDay } from './growth.js';
import { JUMP_CHANCE, JUMP_EVERY, LEAF_BITS, pileSeed, pileSpots, pilesHere } from './leaf-pile-rules.js';
import { propButton, propScale, reconcile, setDown } from './props.js';
import { cue } from './sound.js';
import { release, rest, sendTo } from './trips.js';
import { freeFriends, viewing, yardBusy } from './viewing.js';
import { bubble, pose } from './views.js';
import { holdAtWork, stopWork } from './work.js';
import { scene } from './world.js';

const NS = 'http://www.w3.org/2000/svg';
// A gift's unit in yard pixels at the front (props.js giftSize): a pile is sized as a gift is.
const UNIT = 1.05;
// The jump every pet has, and how long the leaves fly (garden.css leaf-scatter).
const JUMP_MS = Math.round(animationSpec('jump').seconds * 1000);
export const SCATTER_MS = 1400;
// Its line comes as it lands in the leaves.
const LINE_MS = 2600;

// The piles of the day and place shown, worked out once for each ({ key, spots }).
let laid = { key: '', spots: [] };
// The buttons on the yard, by pile id, and the friends on their way to one or jumping in.
const shown = new Map();
const jumps = errands(shown);
// When a friend next thinks of jumping into a pile.
let jumping = cadence(() => between(Math.random, JUMP_EVERY));

/** Wiring: a fresh wait. Called once, by app.js. */
export function setupLeafPiles() {
  laid = { key: '', spots: [] };
  jumping = cadence(() => between(Math.random, JUMP_EVERY));
}

/** Whether a friend is on its way to a pile or jumping in. */
export const leafJumping = () => jumps.busy();

// The piles lying now: none unless the yard shows an event that lays them, outdoors; the same ones
// all day in each place.
function lying() {
  const piles = pilesHere(scene),
    ground = piles ? groundProfile() : null;
  if (!piles || !ground?.soil) return [];
  const day = localDay(new Date()),
    key = `${day}|${scene.world}`;
  if (laid.key !== key)
    laid = { key, spots: pileSpots(seeded(pileSeed(day, scene.world)), ground, piles.count, piles.size[0]) };
  return laid.spots;
}

function create(spot) {
  const piles = pilesHere(scene),
    button = propButton('leaf-pile', 'leaves', spot.id),
    svg = document.createElementNS(NS, 'svg'),
    use = document.createElementNS(NS, 'use');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', `0 0 ${piles.size.join(' ')}`);
  use.setAttribute('href', artHref(piles.art));
  svg.append(use);
  button.append(svg);
  // The leaves a jump sends up, still until it does (garden.css).
  for (const bit of LEAF_BITS) {
    const leaf = document.createElement('i');
    leaf.className = 'leaf-bit';
    leaf.setAttribute('aria-hidden', 'true');
    leaf.style.setProperty('--cell', String(bit.cell));
    leaf.style.setProperty('--dx', String(bit.dx));
    leaf.style.setProperty('--dy', String(bit.dy));
    leaf.style.setProperty('--spin', `${bit.spin}turn`);
    button.append(leaf);
  }
  button.title = t('leaves.pile');
  button.setAttribute('aria-label', button.title);
  button.addEventListener('animationend', event => {
    if (event.animationName === 'leaf-pile-squash') button.classList.remove('scatter');
  });
  // With a tool in hand or in a game the press is the yard's (garden.css lets it through).
  button.addEventListener('click', event => {
    if (aiming || game) return;
    event.stopPropagation();
    jumpIn(spot.id, true);
  });
  return { button };
}

function update(v, spot) {
  const [w, h] = pilesHere(scene).size,
    { x, y } = fieldToYard(spot),
    scale = UNIT * propScale({ x, y });
  setDown(v.button, x, y, w * scale, h * scale, depthAt(y));
  v.button.classList.toggle('picking', jumps.has(spot.id));
}

/** Draws the piles lying in this place, and lets go of a friend going for a pile that is gone (the
 * event or the day over, another place). */
export function renderLeafPiles() {
  const here = data.garden ? lying() : [];
  reconcile(shown, here, create, update);
  jumps.cancelAll(id => !here.some(s => s.id === id));
}

/** Ends every jump under way (a new window size or land): the friends are let go where they are. */
export function cancelLeafJumps() {
  jumps.cancelAll();
}

/** Called by the frame loop beside the other yard life: now and then a free friend jumps in. */
export function leafPileTick(now) {
  if (!shown.size || !jumping.due(now) || Math.random() >= JUMP_CHANCE) return;
  if (yardBusy() || viewing() || jumps.busy()) return;
  const free = freeFriends(true);
  if (free.length) jumpIn(pick([...shown.keys()]), false, pick(free));
}

/** Sends a friend into the pile `id`: for a click (`asked`) the selected friend when it is free,
 * else the nearest free one; on its own, `friend`. Returns whether a friend set off. */
export function jumpIn(id, asked, friend = null) {
  const spot = laid.spots.find(s => s.id === id);
  if (game || aiming || !spot || jumps.has(id)) return false;
  const at = fieldToYard(spot),
    v = friend || (asked ? friendFor(at, 'leaves.no_friend') : null);
  if (!v) return false;
  const world = scene.world,
    task = { v, end: null };
  let timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  // The task's one end, however it comes (taken away, another place, a game, done).
  const end = () => {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    stopWork(v);
    jumps.finish(id, task);
  };
  task.end = end;
  const live = () => jumps.get(id) === task && views.get(v.pet.id) === v && scene.world === world && shown.has(id);
  sendTo(v, footTarget(v, at.x, at.y), {
    cancel: end,
    arrive: () => {
      if (!live()) return end();
      holdAtWork(v, end);
      pose(v, 'jump', JUMP_MS);
      cue('press');
      const button = shown.get(id)?.button;
      // The leaves fly as it lands, only while that plays, and never with reduced motion.
      if (button && !reduced.matches) {
        button.classList.add('scatter');
      }
      later(Math.round(JUMP_MS / 2), () => {
        if (live()) bubble(v, pick(list('leaves.jump')), LINE_MS);
      });
      later(Math.max(JUMP_MS, reduced.matches ? 0 : SCATTER_MS), () => {
        if (!live()) return release(v);
        jumps.finish(id, task);
        release(v);
        rest(v);
      });
    },
    // A friend that went of its own accord gives way to what the person asks.
    ...(asked ? {} : { yields: true, own: true }),
  });
  jumps.start(id, task);
  return true;
}
