// Leaf piles on the desktop's grass in the falling leaves event, as the yard has (yard/leaf-piles.js;
// the rules are yard/leaf-pile-rules.js's): the day's piles lie along the strip, and a friend whose
// stroll stops on one jumps in, the leaves flying up as in the yard. Nothing is clicked or saved;
// the strip lets the screen's clicks through as before.
//
// - Laid with the state and once a minute (overlay.js); the same piles all day.
// - A friend is looked at only when its stroll stops (overlay.js settle), never in the frame loop.
// - The leaves fly only while the jump plays (fly), never with reduced motion.
import { seeded } from '../core/math.js';
import { artHref, loadArt } from '../yard/art.js';
import { pilesOf } from '../yard/events.js';
import {
  DESK_JUMP_REST,
  DESK_PILE_SCALE,
  deskPileSpots,
  LEAF_BITS,
  pileSeed,
  pileUnder,
} from '../yard/leaf-pile-rules.js';

const NS = 'http://www.w3.org/2000/svg';

// The pile squashes and springs back while its leaves fly up and to the side and drift down, as in
// the yard (garden.css leaf-scatter), in pixels from its own size so the motion stays on the
// compositor: a leaf is a fifth of the pile across, and --dx/--dy there are piles' widths and heights.
function fly(pile) {
  const w = pile.offsetWidth,
    h = pile.offsetHeight,
    leaf = 0.22 * w,
    at = (x, y, turn, scale = 1) => `translate(${x}px, ${y}px) rotate(${turn}turn) scale(${scale})`;
  pile.firstElementChild.animate(
    [
      { transform: 'none' },
      { transform: 'scale(1.12, 0.72)', offset: 0.12 },
      { transform: 'scale(0.95, 1.05)', offset: 0.34 },
      { transform: 'scale(1.02, 0.98)', offset: 0.6 },
      { transform: 'none' },
    ],
    { duration: SCATTER_MS, easing: 'ease-out' },
  );
  [...pile.querySelectorAll('.leaf-bit')].forEach((bit, i) => {
    const { dx, dy, spin } = LEAF_BITS[i];
    bit.animate(
      [
        { opacity: 0, transform: at(0, 0, 0, 0.6), easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        { opacity: 1, transform: at(dx * w * 0.24, dy * h * 0.24, spin * 0.12, 0.7), offset: 0.1 },
        {
          opacity: 1,
          transform: at(dx * w, dy * h, spin * 0.5),
          offset: 0.42,
          easing: 'cubic-bezier(0.4, 0, 0.7, 0.6)',
        },
        { opacity: 1, transform: at(dx * w * 1.18, dy * h + 1.2 * leaf, spin * 0.85), offset: 0.8 },
        { opacity: 0, transform: at(dx * w * 1.25, dy * h + 1.5 * leaf, spin) },
      ],
      { duration: SCATTER_MS },
    );
  });
}
// How long the leaves fly, as in the yard (garden.css leaf-scatter).
const SCATTER_MS = 1400;

/** Builds the piles inside the strip `host` (ground.js). `lay(event, day, width)` lays the event's
 * piles for a strip `width` pixels wide (none for an event without them), `under(mid, view)` is the
 * pile a friend whose middle is at `mid` stands in (or -1), and `jump(i)` sends its leaves up and
 * says whether it would take a jump now. */
export function setupDeskPiles({ host, reduced }) {
  let laid = { key: '', spots: [], buttons: [] };
  const rested = new Map();

  function draw(piles, spots) {
    for (const old of laid.buttons) old.remove();
    if (!piles) return [];
    const [w, h] = piles.size;
    return spots.map(at => {
      const pile = document.createElement('i'),
        svg = document.createElementNS(NS, 'svg'),
        use = document.createElementNS(NS, 'use');
      pile.className = 'desk-pile';
      pile.setAttribute('aria-hidden', 'true');
      pile.style.left = `${at * 100}%`;
      pile.style.width = `${Math.round(w * DESK_PILE_SCALE)}px`;
      pile.style.height = `${Math.round(h * DESK_PILE_SCALE)}px`;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      use.setAttribute('href', artHref(piles.art));
      svg.append(use);
      pile.append(svg);
      for (const bit of LEAF_BITS) {
        const leaf = document.createElement('i');
        leaf.className = 'leaf-bit';
        leaf.style.setProperty('--cell', String(bit.cell));
        leaf.style.setProperty('--dx', String(bit.dx));
        leaf.style.setProperty('--dy', String(bit.dy));
        leaf.style.setProperty('--spin', `${bit.spin}turn`);
        pile.append(leaf);
      }
      host.append(pile);
      return pile;
    });
  }

  return {
    lay(event, day, width) {
      const piles = pilesOf(event),
        // A strip a little wider or narrower keeps its piles; a much shorter one is laid again.
        room = Math.floor(width / 220),
        key = piles ? `${event}|${day}|${room}` : '';
      if (key === laid.key) return;
      // Its drawing joins this page's sprite once; the piles show it as it comes in.
      if (piles) loadArt([piles.art]).catch(() => {});
      const spots = piles ? deskPileSpots(seeded(pileSeed(day, 'desktop')), piles.count, width) : [];
      laid = { key, spots, buttons: draw(piles, spots) };
    },
    under: (mid, view) => (laid.spots.length && view ? pileUnder(laid.spots, mid, view) : -1),
    jump(i, now = Date.now()) {
      const pile = laid.buttons[i];
      if (!pile || now < (rested.get(laid.spots[i]) ?? 0)) return false;
      rested.set(laid.spots[i], now + DESK_JUMP_REST);
      if (!reduced.matches) fly(pile);
      return true;
    },
  };
}
