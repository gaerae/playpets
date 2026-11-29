// Numbers without the page: the rules modules (games, wander) and the page both use these.

/** `x` kept within [a, b]. */
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** A number between `lo` and `hi` at random, such as a wait in a range (`rng` gives numbers in [0, 1)). */
export const between = (rng, [lo, hi]) => lo + rng() * (hi - lo);

/** One of `list` at random (`rng` gives numbers in [0, 1)). */
export const pick = (list, rng = Math.random) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

/** A copy of `list` in random order (Fisher–Yates; `rng` gives numbers in [0, 1)). */
export function shuffle(list, rng = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** A share of a layer (0 to 1) as the percentage a style takes, to a tenth (or `places`): `0.29` is `29%`. */
export const percent = (share, places = 1) => `${+(share * 100).toFixed(places)}%`;

/** FNV-1a of `text` as an unsigned 32-bit number: a seed that is the same for the same words on
 * every page (the day's leaf piles and trails, a wish's line). */
export function fnv1a(text) {
  let h = 0x811c9dc5;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return h;
}
/** Chance from a seed: the same seed gives the same numbers (mulberry32). */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How far apart two points are. */
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
