// The rules of the falling leaves' leaf piles, apart from the page (leaf-piles.js draws them): the
// event that lays them ("piles" in events.json), where they lie, and the leaves a jump sends up.
//
// - A day and a place keep the same piles: their spots come from a number made of the date and the
//   place, so a restart or a visit elsewhere finds them where they were. Nothing is saved.
// - They lie on open ground the way a spring shoot does (shoot-rules.js), never behind or under
//   what stands in front, and apart from each other.

import { behind, freeSpot } from './discovery-rules.js';
import { pilesOf } from './events.js';
import { underBody } from './shoot-rules.js';

/** How far apart two piles lie, in field units. */
export const PILE_APART = 0.16;
/** A friend thinks of jumping into a pile every few minutes, half the time (leaf-piles.js). */
export const JUMP_EVERY = [4 * 60_000, 9 * 60_000];
export const JUMP_CHANCE = 0.5;
/** The leaves a jump sends up: `cell`, one of the falling leaves (the top row of
 * src/art/weather/seasonal.webp: a maple, a red maple, a birch leaf); `dx` and `dy`, how far up and
 * to the side it flies, in piles' widths and heights; `spin`, its turns on the way. garden.css
 * flies them; the pile's drawing is wider than tall, so `dx` reaches a little past its edge. */
export const LEAF_BITS = Object.freeze([
  { cell: 0, dx: -0.95, dy: -1.6, spin: -1.2 },
  { cell: 2, dx: -0.5, dy: -2.3, spin: 0.8 },
  { cell: 1, dx: -0.1, dy: -2.7, spin: -0.6 },
  { cell: 0, dx: 0.35, dy: -2.4, spin: 1.1 },
  { cell: 2, dx: 0.7, dy: -1.9, spin: -0.9 },
  { cell: 1, dx: 1.05, dy: -1.4, spin: 1.4 },
]);

/** The leaf piles the scene lays: its event's (pilesOf), or null. */
export const pilesHere = scene => pilesOf(scene?.event);

/** A whole number made of a day (YYYY-MM-DD) and a place, the same each time. */
export function pileSeed(day, world) {
  let h = 2166136261;
  for (const c of `${day}|${world}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
/** Numbers in [0, 1), the same run for the same seed. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Up to `count` spots on open ground (`ground`, ground.js) for piles `width` drawing pixels wide,
 * `PILE_APART` from each other, each with its id (`pile-0`…); fewer where the ground has no room. */
export function pileSpots(rng, ground, count, width = 0) {
  const spots = [];
  for (let i = 0; i < count; i++) {
    const p = freeSpot(
      rng,
      ground,
      { x: [0.14, 0.86], y: [0.35, 0.88] },
      q =>
        !behind(q, ground) &&
        !underBody(q, width, ground) &&
        spots.every(s => Math.hypot(q.x - s.x, q.y - s.y) >= PILE_APART),
    );
    if (p) spots.push({ id: `pile-${spots.length}`, ...p });
  }
  return spots;
}

// The desktop's grass (overlay/piles.js): the same day's piles lie along the strip, as fractions of
// its width, so they stay put on the grass when its ends are dragged.
/** How far apart two piles on the desktop lie, at least, in pixels. */
export const DESK_PILE_ROOM = 220;
/** A pile is drawn at the desktop's gift scale (desktop/items.rs DECOR_SCALE). */
export const DESK_PILE_SCALE = 1.05;
/** After a friend jumps into a pile on the desktop, that pile rests this long. */
export const DESK_JUMP_REST = 3 * 60_000;

/** Up to `count` spots, each a fraction of a strip `width` pixels wide, clear of its ends and
 * DESK_PILE_ROOM apart; a pile needs twice that of grass, room for the friends too, so a short strip
 * holds fewer and a stub none. */
export function deskPileSpots(rng, count, width) {
  const fits = Math.min(count, Math.floor(width / (2 * DESK_PILE_ROOM)));
  const spots = [];
  for (let tries = 0; spots.length < fits && tries < 40; tries++) {
    const at = 0.12 + rng() * 0.76;
    if (spots.every(s => Math.abs(s - at) * width >= DESK_PILE_ROOM)) spots.push(at);
  }
  return spots;
}

/** The index of the pile in `spots` that a friend whose middle is at `mid` stands in, on a strip
 * from `view.left` to `view.right` (desktop pixels), or -1. */
export function pileUnder(spots, mid, { left, right }) {
  const half = (64 * DESK_PILE_SCALE) / 2;
  return spots.findIndex(at => Math.abs(left + at * (right - left) - mid) <= half);
}
