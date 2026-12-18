// A little tree's grand look on Christmas night, drawn alike in the yard (christmas-night.js) and out
// on the desktop (overlay/wear.js): a layer inside the small tree's own button, sized from the two
// drawings and standing on the same foot. The `xmas-grand` class shows it and `xmas-rise` is the
// change (worn.css); this only makes the layer. Each tree that grows names its look in the catalogue
// (`night`): the Christmas tree its own drawing, a ribbon or retro tree the big gift it grows into
// (`as`), whose drawing, size and name it takes.

import { span } from '../core/dom.js';
import { percent } from '../core/math.js';
import { artSize, artSvg } from './art.js';
import { giftKind } from './catalog.js';

/** How long the change takes (worn.css .xmas-rise). */
export const RISE_MS = 2600;

/** The grand look of the little tree `kind` (catalog.json `night`), with the drawing and size of the
 * big gift it grows into when it names one; null for a gift that does not grow. */
export function nightLook(kind) {
  const night = giftKind(kind)?.night;
  if (!night) return null;
  const as = night.as && giftKind(night.as);
  return as ? { ...night, art: as.art, size: as.size, foot: as.foot, shade: as.shade } : night;
}
/** The string key of the little tree `kind`'s name while it stands grand: the big gift it grows
 * into, else its own grand name. */
export function grandNameKey(kind) {
  const as = giftKind(kind)?.night?.as;
  return as ? `decor.kind_${as}` : `decor.kind_${kind}_grand`;
}
/** The small tree's size and the grand one's, in the catalogue's units, and the grand look. Each is
 * its own `size`, else its drawing's: the small Christmas tree stands as tall as a tree and the grand
 * one half again, not the drawings' own 2.2 times. */
export function treeSizes(kind = 'xmas_tree') {
  const gift = giftKind(kind),
    night = nightLook(kind);
  return {
    small: gift.size || artSize(gift.art),
    big: night.size || artSize(night.art),
    night,
  };
}
/** How far up the small tree `kind`'s box the grand drawing's bottom stands, as a share of that box,
 * so a big tree that names its foot stands it on the small one's; 0 for a grand drawing with no foot
 * of its own, which stands on the bottom of the box. */
function lift(kind) {
  const { small, big, night } = treeSizes(kind),
    gift = giftKind(kind);
  return night.foot ? ((1 - gift.foot) * small[1] - (1 - night.foot) * big[1]) / small[1] : 0;
}
/** The grand tree's drawing over a small tree `kind` drawn `w` by `h`, its foot `foot` of the way
 * down: as grandLayers sizes and lifts it, so its foot is the same point. */
export function grandBox(w, h, foot = 1, kind = 'xmas_tree') {
  const { small, big } = treeSizes(kind),
    width = (w * big[0]) / small[0],
    height = (h * big[1]) / small[1];
  return { w: width, h: height, foot: (height - h * (1 - foot) + h * lift(kind)) / height };
}
// How many glints light bulbs in a run (christmas-night.js), and how many sparkles climb the tree
// as it grows.
export const GLINTS = 3;
const CLIMBERS = 6;

/** The grand tree's layer inside the little tree `kind`'s `button`, made the first time it is asked
 * for: the big tree's own shade when it has one (the yard draws it, garden.css), the light pooling on
 * the snow, the drawing behind the window it is revealed through, the veil
 * and the sparkles that climb with it, the star's glow (the top bow or finial on a tree with no star)
 * and the rays it opens as it swells, the glints for the bulbs, and over them all the tree-shaped
 * handle that takes presses while it stands grand (garden.css .xmas-hit). */
export function grandLayers(button, kind = 'xmas_tree') {
  const made = button.querySelector('.xmas-night');
  if (made) return made;
  const { small, big, night } = treeSizes(kind);
  const layer = span('xmas-night'),
    reveal = span('xmas-reveal'),
    art = span('xmas-art'),
    star = span('xmas-star');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.width = percent(big[0] / small[0]);
  layer.style.height = percent(big[1] / small[1]);
  if (lift(kind)) layer.style.bottom = percent(lift(kind));
  art.innerHTML = artSvg(night.art);
  reveal.append(art);
  star.style.left = percent(night.star[0]);
  star.style.top = percent(night.star[1]);
  const rays = span('xmas-rays'),
    climb = span('xmas-climb');
  rays.style.left = star.style.left;
  rays.style.top = star.style.top;
  for (let i = 0; i < CLIMBERS; i++) climb.append(span(`c${i}`));
  const glints = Array.from({ length: GLINTS }, () => span('xmas-glint'));
  const shade = night.shade ? [contactShade(night.shade)] : [];
  layer.append(...shade, span('xmas-pool'), reveal, span('xmas-veil'), climb, rays, star, ...glints, span('xmas-hit'));
  button.append(layer);
  return layer;
}
/** A contact shade (garden.css .decor-shade) from a catalogue `shade`: its width, its height and the
 * height its centre is at, as shares of the drawing's box, and how far across when the foot is off
 * the middle. `wide` is the soft one under furniture on spread feet. The little gifts' (decor.js)
 * and a big tree's here are drawn alike. */
export function contactShade([w, h, y, x], wide = false) {
  const shade = span(wide ? 'decor-shade wide' : 'decor-shade');
  shade.style.setProperty('--shade-w', String(w));
  shade.style.setProperty('--shade-h', String(h));
  shade.style.setProperty('--shade-y', String(y));
  // A foot off the middle of the drawing (a kite's stand) keeps its shade under it.
  if (x !== undefined) shade.style.setProperty('--shade-x', String(x));
  return shade;
}
