// Friendship: each friend grows closer to the person through time together in the yard and what
// they do together. The backend keeps the points and decides what each thing is worth and how much
// a day can bring (src-tauri/src/pets/bond.rs); this tells it what happened, shows how close each
// friend is (a bar in the Friend panel), celebrates a new level, and holds
// what the levels open: a welcome back (2), fishing alone (3, catch.js), a memento (4, decor.js),
// a flower on the tag and words of its own (5, remarks.js).
// Design: docs/design/2026-10-09-a-yard-that-grows.md.

import { joinList, t } from '../core/i18n.js';
import { limit } from '../core/limits.js';
import { percent } from '../core/math.js';
import { $, call, data, name, views } from '../core/state.js';
import { cadence } from '../core/ticker.js';
import { showCard } from './card.js';
import { heartSvg } from './creatures.js';
import { sizeOf } from './field.js';
import { localDay } from './growth.js';
import { cue } from './sound.js';
import { bubble, effect, pose } from './views.js';
import { lineFor } from './voice.js';

// Time together is said every 10 minutes; the backend counts it at most every 9 (bond.rs
// TIME_EVERY_MS), so a tick that comes a little early still counts (tests/limits.test.mjs).
const TIME_EVERY = 10 * 60 * 1000;
const levels = () => limit(data, 'bondLevels');
/** A friend's points. */
const pointsOf = id => data.bonds?.[id]?.points || 0;
/** How close `points` are on the levels' `steps` (where each level begins): the level, 1 to 5, the
 * share of the way to the next (1 at the last) and the points left to it (0 at the last). */
export function bondProgress(points, steps) {
  const level = steps.filter(at => points >= at).length,
    from = steps[level - 1],
    to = steps[level];
  return { level, share: to ? (points - from) / (to - from) : 1, left: to ? to - points : 0 };
}
/** A friend's closeness as it is now (bondProgress). */
export const progressOf = id => bondProgress(pointsOf(id), levels());
/** A friend's level, 1 to 5. */
export const levelOf = id => progressOf(id).level;

/** A friend grew closer, to `level`: it jumps and says so, and the card tells what the level opens.
 * Only for what the yard itself saw: a level reached on the desktop is cheered there (overlay.js). */
export function celebrate(id, level) {
  const v = views.get(id);
  if (!v) return;
  pose(v, 'jump', 1300);
  cue('level');
  for (let k = 0; k < 3; k++) setTimeout(() => views.has(id) && effect(v, 'heart'), k * 220);
  bubble(v, lineFor(v.pet, 'bond.up_line'), 3200);
  showCard(
    heartSvg(level),
    t('bond.up_card', { name: name(v.pet) }),
    joinList([t(`bond.level_${level}`), t(`bond.unlock_${level}`)]),
    false,
  );
}
// How long the bar shows over a friend growing closer: the fill, then a moment to read it.
const CLOSER_MS = 2400;
// The bars showing now, each with its friend's id: a new frame moves them (placeCloser).
const closer = new Map();
function place(pop, v) {
  pop.style.left = `${v.px + sizeOf(v.pet) / 2}px`;
  pop.style.top = `${Math.max(4, v.py - 30)}px`;
}
/** Friend `id` grew closer, from `before` points to `after`, without reaching a new level (a level
 * has its own card, celebrate): a heart and the closeness bar show over it for a moment, filling. */
export function showCloser(id, before, after) {
  const v = views.get(id),
    steps = levels();
  if (!v || !(after > before)) return;
  const from = bondProgress(before, steps),
    to = bondProgress(after, steps);
  if (from.level !== to.level) return;
  const pop = document.createElement('span'),
    bar = document.createElement('span');
  pop.className = 'bond-pop';
  pop.setAttribute('role', 'img');
  pop.setAttribute('aria-label', t('bond.closer', { name: name(v.pet) }));
  bar.className = 'bond-pop-bar';
  bar.append(document.createElement('i'));
  pop.append(bar);
  place(pop, v);
  pop.style.setProperty('--closer-from', percent(from.share));
  pop.style.setProperty('--closer-to', percent(to.share));
  $('yard').append(pop);
  closer.set(pop, id);
  setTimeout(() => {
    closer.delete(pop);
    pop.remove();
  }, CLOSER_MS);
}
/** A new frame (app.js refit): each closeness bar showing goes over its friend again, or with it
 * when the friend has left the yard. */
export function placeCloser() {
  for (const [pop, id] of closer) {
    const v = views.get(id);
    if (v) place(pop, v);
    else {
      closer.delete(pop);
      pop.remove();
    }
  }
}
/** Something done together with a friend: `reason` is time, pat, treat, chat, water, catch, dig, play
 * or gift. */
export function befriend(id, reason) {
  if (!id) return;
  call('befriend', id, reason, localDay(new Date()))
    .then(r => {
      if (r?.up) celebrate(id, r.level);
    })
    .catch(() => {});
}

/** Something done with several friends at once: one call, so the backend saves and tells every
 * page once rather than once a friend. */
export function befriendAll(ids, reason) {
  if (!ids.length) return;
  call('befriendMany', ids, reason, localDay(new Date()))
    .then(results => {
      for (const [id, r] of Object.entries(results ?? {})) if (r?.up) celebrate(id, r.level);
    })
    .catch(() => {});
}

// Time together: every ten minutes the yard is seen, each friend in it.
const together = cadence(() => TIME_EVERY);
/** Called by the frame loop while the yard is seen. */
export function bondTick(now) {
  if (together.due(now)) befriendAll([...views.keys()], 'time');
}

// A welcome back (level 2 and up): after the app starts, and when the yard is seen again after a
// while away.
const AWAY = 20 * 60 * 1000;
let hiddenAt = 0;
function welcome() {
  const close = [...views.values()].filter(v => levelOf(v.pet.id) >= 2).slice(0, 3);
  for (const [i, v] of close.entries()) {
    setTimeout(
      () => {
        if (!views.has(v.pet.id)) return;
        pose(v, 'wave', 1500);
        bubble(v, lineFor(v.pet, 'bond.welcome'), 3200);
      },
      600 + i * 700,
    );
  }
}
/** The yard was hidden or shown again (app.js passes on the window's and the page's signals). */
export function seen(visible) {
  if (!visible) {
    hiddenAt ||= Date.now();
    return;
  }
  if (hiddenAt && Date.now() - hiddenAt >= AWAY) welcome();
  hiddenAt = 0;
}

/** The flower the dearest friends wear on their name tag. How close each friend is shows in the
 * Friend panel only (friend.js): hearts on every tag made the names long and busy. */
export function renderBonds() {
  for (const [id, v] of views) v.button.classList.toggle('dear', levelOf(id) >= 5);
}
/** Starts the welcome after the app opens. Called once, by app.js, once the friends are drawn. */
export function setupBond() {
  setTimeout(welcome, 1500);
  document.addEventListener('visibilitychange', () => seen(!document.hidden));
}
