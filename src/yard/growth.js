// The garden's rules, apart from the page so they can be checked on their own: how a plant grows
// with time, what flowers in which season, and when an everyday gift comes.
// Design: docs/design/2026-10-09-a-yard-that-grows.md.

import { between } from '../core/math.js';
import { FLOWERS, flowerKind, STAGES, weighted } from './catalog.js';

const MIN = 60 * 1000;

// A plant's stages come from the catalogue (catalog.js STAGES).
export { STAGES };
/** The stage a plant planted at `planted` (ms) is in at `now`, and how long until the next one. */
export function stageOf(planted, now) {
  const age = Math.max(0, now - planted);
  let i = 0;
  while (i + 1 < STAGES.length && age >= STAGES[i + 1].at) i++;
  const next = STAGES[i + 1];
  return { name: STAGES[i].name, index: i, untilNext: next ? next.at - age : 0 };
}
/** Whether a flower kind can bloom as a planted patch (catalog.json "patch") as well as one bloom. */
export const hasPatch = kind => !!flowerKind(kind)?.patch;
/** Whether a plant at a stage offers one bloom or its planted patch: in bloom (before, its kind is
 * still a surprise), outdoors (indoors it is one bloom in a pot), and of a kind that has a patch. */
export const offersPatch = (plant, stage, outdoors) => stage === 'bloom' && outdoors && hasPatch(plant.kind);
/** How a plant looks at a stage (a name from stageOf): its drawing (`art`), how much taller than
 * that it stands (`tall`: a tall flower once it buds) and where its drawing ends (`foot`, a share
 * of its height from the top). In bloom it is its flower's drawing, or the planted patch of a kind
 * that has one unless it is set to one bloom (`single`); `outdoors` false, it stands in a pot as one
 * bloom at its box's edge. The yard and the desktop draw it the same (desktop/items.rs sizes it). */
export function plantLook(plant, stage, { outdoors = true } = {}) {
  const kind = flowerKind(plant.kind),
    grown = stage === 'bloom' || stage === 'bud',
    patch = stage === 'bloom' && outdoors && !plant.single ? kind?.patch : null;
  if (patch) return { art: patch.art, tall: 1, foot: patch.foot ?? 1 };
  return {
    art: STAGES.find(s => s.name === stage)?.art || kind?.art || '',
    tall: grown ? kind?.stature || 1 : 1,
    foot: stage === 'bloom' && outdoors ? (kind?.foot ?? 1) : 1,
  };
}
// How wide one bloom's drawing is, in drawing units (src/art/flowers): every flower's is.
const ONE_BLOOM = 40;
/** How many times one bloom's width `plant` at `stage` is drawn (plantLook): its patch's width, or
 * one bloom's, times its stature. What it stands on and where a friend waters it from follow it. */
export function plantBreadth(plant, stage, options) {
  const { art, tall } = plantLook(plant, stage, options),
    patch = flowerKind(plant.kind)?.patch;
  return ((patch && art === patch.art ? patch.size[0] : ONE_BLOOM) / ONE_BLOOM) * tall;
}
/** How long until it flowers (0 once it has). */
export const untilBloom = (planted, now) => Math.max(0, STAGES.at(-1).at - Math.max(0, now - planted));
/** The flowers a seed planted in this season may grow into (the album marks them as there now): its
 * everyday ones, and while an event is on (the yard's, scene.event) the season's flowers of it, as
 * the rainy season's lacecap hydrangea. */
export const seasonFlowers = (season, event = null) =>
  FLOWERS.filter(f => f.season === season && (!f.event || f.event === event));
/** What a seed planted in this season (and event) grows into: one of its flowers, each as likely as
 * its weight (catalog.json "weight", 1 if left out). */
export function flowerFor(season, rng = Math.random, event = null) {
  const here = seasonFlowers(season, event);
  return here.length ? weighted(here, f => f.weight ?? 1, rng).id : FLOWERS[0].id;
}
/** A duration said briefly: "1 h 20 min" style parts, for a plant's tooltip. */
export function hoursMinutes(ms) {
  const minutes = Math.ceil(ms / MIN);
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}
// An everyday gift comes every other day (limits giftEveryDays), from a friend the person did
// something with that day: time alone brings nothing. Once one may come, the first gift waits 5
// minutes and later ones 10 to 20; the backend keeps the deadline (garden giftWait), so closing
// the app keeps its progress.
export const FIRST_GIFT = 5 * MIN;
export const GIFT_WAIT = [10 * MIN, 20 * MIN];
// What a friend says of a packet it brought once every everyday gift came (garden.rs packet), in
// the yard and on the desktop alike: seeds unless it is a sapling.
export const packetLine = packet => (packet === 'sapling' ? 'decor.packet_sapling' : 'decor.packet_seeds');
export function giftWait(rng, first = false) {
  return first ? FIRST_GIFT : between(rng, GIFT_WAIT);
}
/** Days from one YYYY-MM-DD to another (negative when `to` is earlier); NaN for a malformed one. */
export function daysBetween(from, to) {
  const day = s => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)) : NaN);
  return Math.round((day(to) - day(from)) / 86_400_000);
}
/** Whether an everyday gift may come `today`, the last having come on `last` ('' for never). */
export const giftDue = (last, today, every) => !last || daysBetween(last, today) >= every;
/** The day as the person's clock has it, as the backend keeps it: YYYY-MM-DD. */
export function localDay(date) {
  const two = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
