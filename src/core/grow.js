// A new size is not a jump cut (docs/design/2026-12-19-resize-things.md): a thing settles from the
// size it was to the one it is drawn at now, about its feet, in the yard (yard/resize.js) and on
// the desktop (overlay/overlay.js).

import { reduced } from './sprites.js';

// How long a new size takes to settle, and how many frames it is looked for: the new state comes
// from the backend a moment after a save answers.
const GROW_MS = 240,
  LOOKS = 12;

/** Grows `button` from its box `before` to the size it is drawn at now, about its feet, in the frame
 * that size first shows, so a new size is not a jump cut. Nothing plays with reduced motion (`still`)
 * or when the size shows no change for a few frames (held to the yard's room). */
export function growFrom(button, before, { frame = f => requestAnimationFrame(f), still = reduced.matches } = {}) {
  if (!button?.animate || !(before?.height > 0) || still) return;
  const look = left =>
    frame(() => {
      const now = button.getBoundingClientRect();
      if (Math.abs(now.height - before.height) < 0.5) {
        if (left > 1) look(left - 1);
        return;
      }
      // A gift, a flower or a tree is placed by its transform (props.js setDown): the size goes
      // inside it, after the move, so the move is not scaled too. A friend is placed by translate
      // and keeps its depth in scale (views.js place), which stays as it is.
      const placed = button.style?.transform,
        base = placed ? 1 : Number.parseFloat(getComputedStyle(button).scale) || 1,
        from = (base * before.height) / now.height,
        origin = { transformOrigin: '50% 100%' };
      button.animate(
        placed
          ? [
              { transform: `${placed} scale(${from})`, ...origin },
              { transform: placed, ...origin },
            ]
          : [
              { scale: String(from), ...origin },
              { scale: String(base), ...origin },
            ],
        { duration: GROW_MS, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1.1)' },
      );
    });
  look(LOOKS);
}
